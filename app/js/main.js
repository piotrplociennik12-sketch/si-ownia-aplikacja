// Start aplikacji: wczytanie planu i danych z telefonu, rysowanie ekranu, zegar przerwy, powroty z tła.
import { html, render, nothing } from '../vendor/lit-html/lit-html.js';
import { keyed } from '../vendor/lit-html/directives/keyed.js';
import { stan, ustaw, ustawOdswiezanie, zmiana, zAdresu, idz, teraz, zamknijArkusz, toast } from './stan.js';
import * as baza from './baza/magazyn.js';
import { oddajKopie } from './baza/kopia.js';
import * as W from './wizyta.js';
import { dodajDni } from './logika/czas.js';
import { wariantyRazem } from './logika/nazwy.js';
import { ikona } from './komponenty/ikony.js';
import { arkusz } from './komponenty/arkusze.js';
import { ekranDzis } from './ekrany/dzis.js';
import { ekranSesja } from './ekrany/sesja.js';
import { ekranPo } from './ekrany/po.js';
import { ekranRegularnosc, nowosci } from './ekrany/regularnosc.js';
import { komunikatPoPrzywroceniu } from './komponenty/arkusz-przywroc.js';
import { ekranPostep } from './ekrany/postep.js';
import { czeka as checkinCzeka } from './checkin.js';
import { ekranCwiczenia } from './ekrany/cwiczenia.js';
import { ekranUstawienia } from './ekrany/ustawienia.js';
import { ekranStart } from './ekrany/start.js';
import { ekranInstalacja } from './ekrany/instalacja.js';
import { ekranPowrot } from './ekrany/powrot.js';
import { blokadaEkranu, zEkranuGlownego, czyIOS } from './platforma/urzadzenie.js';
import { rejestruj, sprawdzCoJakisCzas } from './platforma/aktualizacja.js';
import { zapiszBlad } from './platforma/bledy.js';

const korzen = document.getElementById('app'), okno = /** @type {any} */ (globalThis);
const KARTY = [['dzis', 'today', 'Dziś'], ['regularnosc', 'grid', 'Regularność'], ['postep', 'chart', 'Postęp'], ['cwiczenia', 'book', 'Ćwiczenia']];
const EKRANY = { dzis: ekranDzis, sesja: ekranSesja, po: ekranPo, regularnosc: ekranRegularnosc, postep: ekranPostep, cwiczenia: ekranCwiczenia, ustawienia: ekranUstawienia, start: ekranStart, instalacja: ekranInstalacja, powrot: ekranPowrot };
const Z_PASKIEM = new Set(['dzis', 'regularnosc', 'postep', 'cwiczenia']);
/** Znacznik w pamięci karty: właściciel po błędzie bazy wybrał „otwórz bez zapisu”. Znika po zamknięciu aplikacji. */
const BEZ_ZAPISU = 'silownia-bez-zapisu';
const opis = (e) => String((e && e.message) || e || 'nieznany błąd');

/** Pilnuje, żeby przed ustawieniem planu dało się zobaczyć tylko pierwsze uruchomienie (a w karcie Safari najpierw instrukcję instalacji). */
function straznik() {
  if (!EKRANY[stan.ekran]) stan.ekran = 'dzis';
  const skonfigurowano = baza.ustawienie('skonfigurowano', false) === true;
  if (!skonfigurowano) { if (stan.ekran !== 'instalacja') stan.ekran = stan.wPrzegladarce && !stan.ui.podglad ? 'instalacja' : 'start'; return; }
  // Adres może pamiętać ekran, którego już nie ma do czego pokazać: wizytę domkniętą po północy albo podsumowanie z wczoraj.
  const skonczona = !!W.doPodsumowania();
  if (stan.ekran === 'start') przekieruj('dzis');
  else if (stan.ekran === 'sesja' && !W.aktywna()) przekieruj(skonczona ? 'po' : 'dzis');
  else if (stan.ekran === 'po' && !skonczona) przekieruj(W.aktywna() ? 'sesja' : 'dzis');
  // Po co najmniej dwóch opuszczonych dniach z rzędu zamiast ekranu Dziś pokazuje się ekran powrotu (raz dziennie).
  if (stan.ekran === 'dzis' && W.pokazPowrot()) przekieruj('powrot');
  else if (stan.ekran === 'powrot' && !W.pokazPowrot()) przekieruj(W.aktywna() ? 'sesja' : 'dzis');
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

let poprzedni = { klucz: null, cw: null, arkusz: null }, fokusPrzedArkuszem = null, pierwszeRysowanie = true, awarie = 0;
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

// ---------- kopia danych w sytuacji awaryjnej ----------
async function kopiaAwaryjna() {
  try {
    const wynik = await oddajKopie({ wersjaAplikacji: stan.wersja ? stan.wersja.wersja : null });
    toast(wynik === 'udostepniono' ? 'Kopia przekazana' : wynik === 'pobrano' ? 'Plik kopii pobrany' : 'Kopia nie została zapisana');
  } catch (e) { toast('Nie udało się zrobić kopii'); }
}

// ---------- ostrzeżenie o nieudanym zapisie: widoczne na każdym ekranie ----------
function banerZapisu() {
  if (!stan.bladZapisu) return nothing;
  const ponow = async () => { if (!(await baza.napraw({ odRazu: true }))) toast('Zapis jeszcze się nie udaje. Nie zamykaj aplikacji.'); };
  return html`<div class="baner baner-zapis" role="alert">${ikona('warn')}<span class="grow stack" style="gap:8px">
    <span><b>Zapis na telefonie się nie udaje.</b> Nie zamykaj aplikacji: wszystko jest w jej pamięci, a zapis ponawiam co kilka sekund.</span>
    <span class="chips"><button class="chip" @click=${ponow}>Ponów teraz</button><button class="chip" @click=${kopiaAwaryjna}>Zrób kopię danych</button></span></span></div>`;
}

// ---------- ekrany błędów ----------
function ekranBledu() {
  const b = stan.blad, napraw = () => (okno.__naprawAplikacje ? okno.__naprawAplikacje() : location.reload());
  if (b.rodzaj === 'baza') {
    const bezZapisu = () => { try { sessionStorage.setItem(BEZ_ZAPISU, '1'); } catch (e) { /* bez pamięci karty zostaje zwykłe ponowienie */ } location.reload(); };
    return html`<div class="scr"><section class="view" style="justify-content:center"><h1 class="t-title">Nie udało się otworzyć danych</h1>
      <p>Telefon nie otworzył bazy danych aplikacji. Twoje wizyty i serie są na telefonie i nie zostały zmienione.</p>
      <p class="t-sub">Zwykle pomaga ponowna próba albo zamknięcie aplikacji i otwarcie jej jeszcze raz. Szczegóły: ${b.tekst}</p>
      <button class="btn btn-primary" @click=${() => location.reload()}>Spróbuj ponownie</button>
      <button class="btn-quiet" @click=${bezZapisu}><u>Otwórz bez zapisu danych (tylko podgląd)</u></button></section></div>`;
  }
  return html`<div class="scr"><section class="view" style="justify-content:center"><h1 class="t-title">Aplikacja się nie uruchomiła</h1>
    <p class="t-sub">${b.tekst}</p><p class="t-sub">Jeśli to pierwsze uruchomienie, potrzebna jest sieć. Dane zapisane na telefonie są nietknięte.</p>
    <button class="btn btn-primary" @click=${() => location.reload()}>Spróbuj ponownie</button>
    <button class="btn btn-second" @click=${napraw}>Napraw aplikację</button></section></div>`;
}
/** Ekran pokazywany, gdy właściwy ekran rzucił błędem przy rysowaniu. Nie korzysta z logiki planu, więc ten sam błąd go nie zatrzyma. */
function ekranAwaryjny(e) {
  return html`<div class="pasek-stanu"></div><main class="scr" data-screen="awaria"><section class="view" style="justify-content:center">
    <h1 class="t-title">Ten ekran się nie wyświetlił</h1>
    <p>Dane są nietknięte. Błąd został zapisany i znajdziesz go w Ustawieniach.</p><p class="t-sub">${opis(e)}</p>
    <button class="btn btn-primary" @click=${() => { awarie = 0; stan.arkusz = null; przekieruj('dzis'); zmiana(); }}>Wróć na ekran Dziś</button>
    <button class="btn btn-second" @click=${kopiaAwaryjna}>${ikona('share', 20)}Zrób kopię danych</button>
    <button class="btn-quiet" @click=${() => location.reload()}><u>Uruchom aplikację ponownie</u></button></section></main>
    ${stan.toast ? html`<div class="toast wchodzi" role="status">${stan.toast.tekst}</div>` : nothing}`;
}

function narysuj() {
  straznik();
  const otwarty = !!stan.arkusz, wizyta = W.aktywna(), blysk = stan.ekran === 'sesja' && !!wizyta && wizyta.roboczy.blysk;
  render(html`
    <div class="pasek-stanu"></div>
    <main class="scr ${blysk ? 'flash' : ''}" data-screen=${stan.ekran} ?inert=${otwarty}>${banerZapisu()}${keyed(stan.ekran + '/' + (stan.parametr || ''), EKRANY[stan.ekran]())}</main>
    ${Z_PASKIEM.has(stan.ekran) ? html`<nav class="tabbar" aria-label="Główne" ?inert=${otwarty}>${KARTY.map(([id, ik, etykieta]) => { const kropka = id === 'regularnosc' ? !!nowosci() : id === 'postep' && checkinCzeka(); return html`<a class="tab" href=${'#/' + id} aria-current=${stan.ekran === id ? 'page' : nothing} aria-description=${id === 'postep' && kropka ? 'check-in tygodnia czeka' : nothing}><span class="tab-ic">${ikona(ik)}${kropka ? html`<i class="nowe" aria-hidden="true"></i>` : nothing}</span>${etykieta}</a>`; })}</nav>` : html`<div class="nav-none"></div>`}
    ${arkusz()}
    ${stan.toast ? html`<div class="toast wchodzi" role="status">${stan.toast.tekst}</div>` : nothing}`, korzen);
  poRysowaniu();
}
function rysuj() {
  if (!stan.gotowe && !stan.blad) return;                 // do tego czasu widać statyczny ekran startowy z index.html
  if (pierwszeRysowanie) { korzen.replaceChildren(); pierwszeRysowanie = false; }
  try {
    if (stan.blad) render(ekranBledu(), korzen);
    else if (awarie >= 2) return;                         // ekran awaryjny zostaje, dopóki właściciel z niego nie wyjdzie
    else { narysuj(); awarie = 0; }
  } catch (e) {
    // Błąd w jednym ekranie nie może zostawić starego, zamrożonego widoku bez słowa wyjaśnienia.
    zapiszBlad('rysowanie', e);
    awarie++;
    try {
      // Ekran powrotu, który się nie rysuje, nie może wracać przy każdej próbie wejścia na Dziś: dzień dostaje znacznik.
      if (stan.ekran === 'powrot') W.oznaczPowrot();
      if (awarie === 1 && stan.ekran !== 'dzis') { stan.arkusz = null; przekieruj('dzis'); narysuj(); awarie = 0; }
      else { awarie = 2; render(ekranAwaryjny(e), korzen); }
    } catch (e2) {
      awarie = 2; zapiszBlad('rysowanie', e2);
      try { render(ekranAwaryjny(e2), korzen); } catch (e3) { korzen.textContent = 'Aplikacja napotkała błąd. Zamknij ją i otwórz ponownie; dane są zapisane na telefonie.'; }
    }
  }
  // Sygnał dla siatki bezpieczeństwa (js/ratunek.js): aplikacja doszła do narysowania czegokolwiek.
  if (okno.__aplikacjaGotowa) okno.__aplikacjaGotowa();
}

// ---------- zegar ----------
let minuta = -1, ostatniaNaprawa = 0;
/** Co pół sekundy: koniec przerwy, odświeżenie odliczania. Czas zawsze liczy się z zegara, nie z liczby tyknięć,
 *  więc po powrocie z innej aplikacji wszystko się zgadza. */
function tik() {
  if (!stan.gotowe || document.hidden) return;
  const w = W.aktywna(), t = teraz();
  // Zaległy zapis ponawia się sam co kilka sekund, aż dysk znów zgodzi się z pamięcią.
  if (baza.stanBazy.zalegle && Date.now() - ostatniaNaprawa > 5000) { ostatniaNaprawa = Date.now(); baza.napraw(); }
  if (w && w.roboczy.przerwa && t >= w.roboczy.przerwa.do) { W.koniecPrzerwy(); return; }
  if (stan.ekran === 'sesja' && w && (w.roboczy.przerwa || w.roboczy.faza === 'bieznia')) { zmiana(); return; }
  const m = Math.floor(t / 60000);
  // Raz na minutę odświeża się każdy ekran: odliczanie do wyjścia, a po zmianie dnia także to, co jest „dziś”.
  if (m !== minuta) { minuta = m; zmiana(); }
}
function poPowrocie() {
  if (document.hidden || !stan.gotowe) return;
  // Po dłuższym pobycie w tle telefon potrafi zerwać połączenie z bazą: sprawdzamy je, zanim będzie potrzebne do zapisu serii.
  baza.sprawdzPolaczenie();
  W.domknijZalegle();
  tik();
  // iOS zwalnia blokadę wygaszania po wyjściu z aplikacji, więc po powrocie trzeba poprosić o nią jeszcze raz.
  if (W.aktywna()) blokadaEkranu().then((ok) => ustaw({ blokadaEkranu: ok }));
  if (stan.ui.kopiaWToku) stan.ui = { ...stan.ui, kopiaWToku: false };
  sprawdzCoJakisCzas();
  zmiana();
}

/** Listy rzeczy do torby i wybór planu na dzień są zapisywane na dany dzień; starsze niż dwa tygodnie nie są potrzebne. */
function sprzatnij() {
  const granica = dodajDni(W.dzis(), -14);
  for (const k of Object.keys(baza.dane.ustawienia)) { const m = /^(pre|skrot|wybor|powrot):(\d{4}-\d{2}-\d{2})$/.exec(k); if (m && m[2] < granica) baza.usunUstawienie(k); }
}

async function wczytaj(adres) {
  const r = await fetch(adres);
  if (!r.ok) throw new Error('Nie udało się wczytać pliku ' + adres + ' (' + r.status + ')');
  return r.json();
}
function bezZapisu() { try { return sessionStorage.getItem(BEZ_ZAPISU) === '1'; } catch (e) { return false; } }

/** `zachowane` to stan podglądu w aplikacji Claude sprzed przeładowania strony (w zwykłej aplikacji jest pusty). */
async function start(zachowane = {}) {
  ustawOdswiezanie(rysuj);
  stan.podglad = okno.__PODGLAD === true;
  baza.ustawObslugeBledu((e) => {
    if (e) { zapiszBlad('zapis', e); ustaw({ bladZapisu: true }); }
    else { ustaw({ bladZapisu: false }); toast('Zapis znów działa. Nic nie zginęło.'); }
  });
  addEventListener('error', (e) => zapiszBlad('błąd', e.error || e.message));
  addEventListener('unhandledrejection', (e) => zapiszBlad('błąd', e.reason));
  let pliki = null;
  try {
    pliki = await Promise.all([wczytaj('dane/plan.json'), wczytaj('dane/cwiczenia.json'), wczytaj('dane/filmy.json'), wczytaj('wersja.json').catch(() => null), wczytaj('dane/plan-5-16.json')]);
  } catch (e) { stan.blad = { rodzaj: 'pliki', tekst: opis(e) }; }
  if (pliki) {
    try {
      // Błąd otwarcia bazy nie może wyglądać jak pusta, nowa aplikacja: poza podglądem kończy się ekranem błędu.
      try { await baza.start({ pamiec: bezZapisu() }); } catch (e) { if (!stan.podglad) throw e; await baza.start({ pamiec: true }); }
      if (stan.podglad && !baza.stanBazy.trwale) {
        // Podgląd bez dostępu do bazy trzyma dane w pamięci; przeładowanie po nowej wersji podglądu ma ich nie wymazać.
        if (zachowane && zachowane.dane) await baza.zastapWszystko(zachowane.dane, null);
        if (hot && hot.snapshot) hot.snapshot(() => ({ dane: baza.dane }));
      }
      const [plan, karty, filmy, wersja, plan516] = pliki;
      // Ekrany mają jeden spis wariantów sprzętowych: te z planu 1–4, te, które dopisał plan 5–16, i nazwy z dokumentu
      // wersji domowych (nowe warianty oraz nowe opisy tam, gdzie doszedł kettlebell).
      stan.plan = { ...plan, warianty: wariantyRazem(wariantyRazem(plan.warianty, plan516.warianty), plan.dom ? plan.dom.warianty : null, true) }; stan.plan516 = plan516;
      stan.karty = Object.fromEntries(karty.map((k) => [k.id, k])); stan.filmy = filmy; stan.wersja = wersja;
      stan.wPrzegladarce = !stan.podglad && czyIOS() && !zEkranuGlownego();
      W.domknijZalegle(); sprzatnij();
      stan.gotowe = true;
    } catch (e) { stan.blad = { rodzaj: 'baza', tekst: opis(e) }; }
  }
  addEventListener('hashchange', zAdresu);
  zAdresu();
  if (stan.gotowe) {
    komunikatPoPrzywroceniu();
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
const hot = okno.claude && okno.claude.hot;
if (hot && hot.ready) hot.ready((d) => start(d || {})); else start((hot && hot.data) || {});
