// Start aplikacji: wczytanie planu i danych z telefonu, rysowanie ekranu, zegar przerwy, powroty z tła.
import { html, render, nothing } from '../vendor/lit-html/lit-html.js';
import { keyed } from '../vendor/lit-html/directives/keyed.js';
import { stan, ustaw, ustawOdswiezanie, zmiana, zAdresu, idz, teraz, zamknijArkusz } from './stan.js';
import * as baza from './baza/magazyn.js';
import * as W from './wizyta.js';
import { dodajDni } from './logika/czas.js';
import { ikona } from './komponenty/ikony.js';
import { arkusz } from './komponenty/arkusze.js';
import { ekranDzis } from './ekrany/dzis.js';
import { ekranSesja } from './ekrany/sesja.js';
import { ekranPo } from './ekrany/po.js';
import { ekranRegularnosc } from './ekrany/regularnosc.js';
import { ekranPostep } from './ekrany/postep.js';
import { ekranCwiczenia } from './ekrany/cwiczenia.js';
import { ekranUstawienia } from './ekrany/ustawienia.js';
import { ekranStart } from './ekrany/start.js';
import { ekranInstalacja } from './ekrany/instalacja.js';
import { blokadaEkranu, zEkranuGlownego, czyIOS } from './platforma/urzadzenie.js';
import { rejestruj, sprawdzCoJakisCzas } from './platforma/aktualizacja.js';
import { zapiszBlad } from './platforma/bledy.js';

const korzen = document.getElementById('app');
const KARTY = [['dzis', 'today', 'Dziś'], ['regularnosc', 'grid', 'Regularność'], ['postep', 'chart', 'Postęp'], ['cwiczenia', 'book', 'Ćwiczenia']];
const EKRANY = { dzis: ekranDzis, sesja: ekranSesja, po: ekranPo, regularnosc: ekranRegularnosc, postep: ekranPostep, cwiczenia: ekranCwiczenia, ustawienia: ekranUstawienia, start: ekranStart, instalacja: ekranInstalacja };
const Z_PASKIEM = new Set(['dzis', 'regularnosc', 'postep', 'cwiczenia']);

/** Pilnuje, żeby przed ustawieniem planu dało się zobaczyć tylko pierwsze uruchomienie (a w karcie Safari najpierw instrukcję instalacji). */
function straznik() {
  if (!EKRANY[stan.ekran]) stan.ekran = 'dzis';
  const skonfigurowano = baza.ustawienie('skonfigurowano', false) === true;
  if (!skonfigurowano) { if (stan.ekran !== 'instalacja') stan.ekran = stan.wPrzegladarce && !stan.ui.podglad ? 'instalacja' : 'start'; return; }
  // Adres może pamiętać ekran, którego już nie ma do czego pokazać: wizytę domkniętą po północy albo podsumowanie z wczoraj.
  const dzisiejsza = W.wizytaDnia(), skonczona = !!dzisiejsza && dzisiejsza.stan !== 'w-toku' && dzisiejsza.stan !== 'odpoczynek';
  if (stan.ekran === 'start') przekieruj('dzis');
  else if (stan.ekran === 'sesja' && !W.aktywna()) przekieruj(skonczona ? 'po' : 'dzis');
  else if (stan.ekran === 'po' && !skonczona) przekieruj(W.aktywna() ? 'sesja' : 'dzis');
}
/** Zmienia ekran razem z adresem, bez dokładania kroku do historii. */
function przekieruj(ekran) {
  stan.ekran = ekran; stan.parametr = null;
  try { history.replaceState(null, '', '#/' + ekran); } catch (e) { /* adres zostaje, ekran i tak jest właściwy */ }
}

/** Liczba, która nie mieści się w swoim polu (np. 102,5 kg), dostaje mniejszy krój. */
function dopasuj() {
  /** @type {NodeListOf<HTMLElement>} */ (korzen.querySelectorAll('[data-fit]')).forEach((el) => {
    el.style.fontSize = '';
    let fs = parseFloat(getComputedStyle(el).fontSize);
    const min = fs * .4;
    // Do trzech przybliżeń: przeglądarki różnie liczą rozmiar kroju w powiększonym ekranie wizyty, więc po zmianie mierzymy jeszcze raz.
    for (let i = 0; i < 3 && fs > min; i++) {
      const max = el.clientWidth, trzeba = el.scrollWidth;
      if (!(max > 0 && trzeba > max + .5)) break;
      fs = Math.max(min, fs * max / trzeba * .98);
      el.style.fontSize = fs + 'px';
    }
  });
}

let poprzedni = { klucz: null, cw: null, arkusz: null }, fokusPrzedArkuszem = null, pierwszeRysowanie = true;
function poRysowaniu() {
  const scr = korzen.querySelector('.scr'), sheet = /** @type {HTMLElement | null} */ (korzen.querySelector('.sheet')), w = W.aktywna();
  const klucz = stan.ekran + '/' + (stan.parametr || ''), cw = stan.ekran === 'sesja' && w ? w.roboczy.faza + ':' + w.roboczy.i : null;
  if (scr && (klucz !== poprzedni.klucz || cw !== poprzedni.cw)) scr.scrollTop = 0;
  const a = stan.arkusz ? stan.arkusz.typ + ':' + (stan.arkusz.id || '') : null;
  if (a && a !== poprzedni.arkusz && sheet) {
    if (!poprzedni.arkusz) fokusPrzedArkuszem = document.activeElement;
    sheet.scrollTop = 0; sheet.focus({ preventScroll: true });
  }
  if (!a && poprzedni.arkusz) {
    if (fokusPrzedArkuszem && fokusPrzedArkuszem.isConnected) fokusPrzedArkuszem.focus({ preventScroll: true });
    fokusPrzedArkuszem = null;
  }
  poprzedni = { klucz, cw, arkusz: a };
  dopasuj();
}

function ekranBledu() {
  return html`<div class="scr"><section class="view" style="justify-content:center"><h1 class="t-title">Aplikacja się nie uruchomiła</h1>
    <p class="t-sub">${stan.blad}</p><p class="t-sub">Jeśli to pierwsze uruchomienie, potrzebna jest sieć. Dane zapisane na telefonie są nietknięte.</p>
    <button class="btn btn-primary" @click=${() => location.reload()}>Spróbuj ponownie</button></section></div>`;
}

function rysuj() {
  if (!stan.gotowe && !stan.blad) return;                 // do tego czasu widać statyczny ekran startowy z index.html
  if (pierwszeRysowanie) { korzen.replaceChildren(); pierwszeRysowanie = false; }
  if (stan.blad) { render(ekranBledu(), korzen); return; }
  straznik();
  const otwarty = !!stan.arkusz, wizyta = W.aktywna(), blysk = stan.ekran === 'sesja' && !!wizyta && wizyta.roboczy.blysk;
  render(html`
    <div class="pasek-stanu"></div>
    <main class="scr ${blysk ? 'flash' : ''}" data-screen=${stan.ekran} ?inert=${otwarty}>${keyed(stan.ekran + '/' + (stan.parametr || ''), EKRANY[stan.ekran]())}</main>
    ${Z_PASKIEM.has(stan.ekran) ? html`<nav class="tabbar" aria-label="Główne" ?inert=${otwarty}>${KARTY.map(([id, ik, etykieta]) => html`<a class="tab" href=${'#/' + id} aria-current=${stan.ekran === id ? 'page' : nothing}><span class="tab-ic">${ikona(ik)}</span>${etykieta}</a>`)}</nav>` : html`<div class="nav-none"></div>`}
    ${arkusz()}
    ${stan.toast ? html`<div class="toast wchodzi" role="status">${stan.toast.tekst}</div>` : nothing}`, korzen);
  poRysowaniu();
}

// ---------- zegar ----------
let minuta = -1;
/** Co pół sekundy: koniec przerwy, odświeżenie odliczania. Czas zawsze liczy się z zegara, nie z liczby tyknięć,
 *  więc po powrocie z innej aplikacji wszystko się zgadza. */
function tik() {
  if (!stan.gotowe || document.hidden) return;
  const w = W.aktywna(), t = teraz();
  if (w && w.roboczy.przerwa && t >= w.roboczy.przerwa.do) { W.koniecPrzerwy(); return; }
  if (stan.ekran === 'sesja' && w && (w.roboczy.przerwa || w.roboczy.faza === 'bieznia')) { zmiana(); return; }
  const m = Math.floor(t / 60000);
  // Raz na minutę odświeża się każdy ekran: odliczanie do wyjścia, a po zmianie dnia także to, co jest „dziś”.
  if (m !== minuta) { minuta = m; zmiana(); }
}
function poPowrocie() {
  if (document.hidden || !stan.gotowe) return;
  W.domknijZalegle();
  tik();
  // iOS zwalnia blokadę wygaszania po wyjściu z aplikacji, więc po powrocie trzeba poprosić o nią jeszcze raz.
  if (W.aktywna()) blokadaEkranu().then((ok) => ustaw({ blokadaEkranu: ok }));
  sprawdzCoJakisCzas();
  zmiana();
}

/** Listy rzeczy do torby i znaczniki wersji skróconej są zapisywane na dany dzień; starsze niż dwa tygodnie nie są potrzebne. */
function sprzatnij() {
  const granica = dodajDni(W.dzis(), -14);
  for (const k of Object.keys(baza.dane.ustawienia)) { const m = /^(pre|skrot):(\d{4}-\d{2}-\d{2})$/.exec(k); if (m && m[2] < granica) baza.usunUstawienie(k); }
}

async function wczytaj(adres) {
  const r = await fetch(adres);
  if (!r.ok) throw new Error('Nie udało się wczytać pliku ' + adres + ' (' + r.status + ')');
  return r.json();
}

/** `zachowane` to stan podglądu w aplikacji Claude sprzed przeładowania strony (w zwykłej aplikacji jest pusty). */
async function start(zachowane = {}) {
  ustawOdswiezanie(rysuj);
  stan.podglad = /** @type {any} */ (globalThis).__PODGLAD === true;
  baza.ustawObslugeBledu((e) => { zapiszBlad('zapis', e); ustaw({ bladZapisu: true }); });
  addEventListener('error', (e) => zapiszBlad('błąd', e.error || e.message));
  addEventListener('unhandledrejection', (e) => zapiszBlad('błąd', e.reason));
  try {
    const [plan, karty, filmy, wersja] = await Promise.all([wczytaj('dane/plan.json'), wczytaj('dane/cwiczenia.json'), wczytaj('dane/filmy.json'), wczytaj('wersja.json').catch(() => null)]);
    await baza.start();
    if (stan.podglad && !baza.stanBazy.trwale) {
      // Podgląd bez dostępu do bazy trzyma dane w pamięci; przeładowanie po nowej wersji podglądu ma ich nie wymazać.
      if (zachowane && zachowane.dane) await baza.zastapWszystko(zachowane.dane, null);
      if (hot && hot.snapshot) hot.snapshot(() => ({ dane: baza.dane }));
    }
    stan.plan = plan; stan.karty = Object.fromEntries(karty.map((k) => [k.id, k])); stan.filmy = filmy; stan.wersja = wersja;
    stan.wPrzegladarce = !stan.podglad && czyIOS() && !zEkranuGlownego();
    W.domknijZalegle(); sprzatnij();
    stan.gotowe = true;
  } catch (e) {
    stan.blad = String((e && e.message) || e);
  }
  addEventListener('hashchange', zAdresu);
  zAdresu();
  if (stan.gotowe) {
    // Wizyta w toku: po ponownym uruchomieniu (np. gdy telefon przeładował aplikację) wracamy prosto do niej.
    const w = W.aktywna();
    if (w && (stan.ekran === 'dzis' || !location.hash)) idz('sesja', { zastap: true });
    if (w) blokadaEkranu().then((ok) => ustaw({ blokadaEkranu: ok }));
    setInterval(tik, 500);
    document.addEventListener('visibilitychange', poPowrocie);
    addEventListener('pageshow', poPowrocie);
    addEventListener('resize', zmiana);
    addEventListener('keydown', (e) => { if (e.key === 'Escape' && stan.arkusz) zamknijArkusz(); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(zmiana);
    if (!stan.podglad) rejestruj();
  }
}

// W podglądzie w aplikacji Claude strona dostaje z powrotem stan sprzed przeładowania; w zwykłej aplikacji startuje od razu.
const hot = /** @type {any} */ (globalThis).claude && /** @type {any} */ (globalThis).claude.hot;
if (hot && hot.ready) hot.ready((d) => start(d || {})); else start((hot && hot.data) || {});
