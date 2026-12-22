// Ustawienia: plan (wariant, start, godzina wyjścia, zdanie celu), kopia danych, zasady bezpieczeństwa, stan aplikacji.
// Pola planu są wspólne z ekranem pierwszego uruchomienia.
import { html, nothing } from '../../vendor/lit-html/lit-html.js';
import { stan, idz, ustawUi, toast, zmiana } from '../stan.js';
import { dane, stanBazy, ustawienie, zapiszUstawienie } from '../baza/magazyn.js';
import { oddajKopie } from '../baza/kopia.js';
import * as W from '../wizyta.js';
import { czyDzien, poniedzialek, czesci, dzienTygodnia } from '../logika/czas.js';
import { kolejkaRuszyla } from '../logika/harmonogram.js';
import { MIESIACE_D, minutyZ, godzina, ile, WIZYTA, SERIA } from '../logika/tekst.js';
import { ikona } from '../komponenty/ikony.js';
import { sprawdzAktualizacje } from '../platforma/aktualizacja.js';
import { bledy, wyczyscBledy } from '../platforma/bledy.js';
import { opisEkranu } from '../platforma/urzadzenie.js';

const dwa = (n) => String(n).padStart(2, '0');
function dzienSlownie(d) { const c = czesci(d); return c.dzien + ' ' + MIESIACE_D[c.miesiac - 1] + ' ' + c.rok; }
function chwilaSlownie(ms) { const d = new Date(ms); return d.getDate() + ' ' + MIESIACE_D[d.getMonth()] + ', ' + d.getHours() + ':' + dwa(d.getMinutes()); }

/** Pola planu. Każda zmiana zapisuje się od razu. */
export function polaPlanu() {
  const u = W.ustawieniaPlanu();
  const wariant = (w) => { zapiszUstawienie('wariant', w); zmiana(); };
  const start = (e) => {
    const v = e.target.value;
    if (!czyDzien(v)) { e.target.value = u.dataStartu; return; }
    const pon = poniedzialek(v);
    zapiszUstawienie('dataStartu', pon);
    if (pon !== v) toast('Tydzień planu zaczyna się w poniedziałek: ' + dzienSlownie(pon), 3600);
    zmiana();
  };
  const wyjscie = (e) => { const m = minutyZ(e.target.value); if (m == null) { e.target.value = dwa(Math.floor(minutyZ(u.godzinaWyjscia) / 60)) + ':' + dwa(minutyZ(u.godzinaWyjscia) % 60); return; } zapiszUstawienie('godzinaWyjscia', godzina(m)); zmiana(); };
  const dojscie = (e) => { const n = Math.round(Number(e.target.value)); if (!(n >= 0 && n <= 180)) { e.target.value = u.czasDojscia; return; } zapiszUstawienie('czasDojscia', n); zmiana(); };
  const cel = (e) => { zapiszUstawienie('cel', String(e.target.value || '').trim().slice(0, 160) || W.DOMYSLNE.cel); zmiana(); };
  const wm = minutyZ(u.godzinaWyjscia) ?? 21 * 60 + 50;
  return html`
    <div class="stack" style="gap:8px"><span class="t-label">Wariant planu</span>
      <div class="seg" role="group" aria-label="Wariant planu">
        <button aria-pressed=${u.wariant === 'codzienny'} @click=${() => wariant('codzienny')}>Codzienny<small>siłownia 7 dni, 3 ciężkie sesje</small></button>
        <button aria-pressed=${u.wariant === 'podstawowy'} @click=${() => wariant('podstawowy')}>Podstawowy<small>3 wizyty, w domu walking pad</small></button>
      </div></div>
    ${kolejkaRuszyla(dane) ? nothing : html`<div class="stack" style="gap:8px"><span class="t-label">Najbliższa ciężka sesja</span>
      <div class="seg" role="group" aria-label="Najbliższa ciężka sesja">
        <button aria-pressed=${u.pierwszaCiezka !== 1} @click=${() => { zapiszUstawienie('pierwszaCiezka', 0); zmiana(); }}>Sesja A</button>
        <button aria-pressed=${u.pierwszaCiezka === 1} @click=${() => { zapiszUstawienie('pierwszaCiezka', 1); zmiana(); }}>Sesja B</button>
      </div><span class="t-cap">Ciężkie sesje idą kolejką A, B, A… Jeśli byłeś już na siłowni bez aplikacji, wybierz tę, która jest teraz następna.</span></div>`}
    <label class="pole"><span>Poniedziałek tygodnia 1</span><input type="date" .value=${u.dataStartu} @change=${start}>
      <small>Wizyty sprzed tej daty to rozruch: zapisują się, a liczenie tygodni planu zaczyna się od tego poniedziałku.</small></label>
    <div class="usual">
      <label class="pole"><span>Wyjście z domu</span><input type="time" .value=${dwa(Math.floor(wm / 60)) + ':' + dwa(wm % 60)} @change=${wyjscie}></label>
      <label class="pole"><span>Dojście, minuty</span><input type="number" inputmode="numeric" min="0" max="180" .value=${String(u.czasDojscia)} @change=${dojscie}></label>
    </div>
    <label class="pole"><span>Zdanie celu</span><textarea maxlength="160" .value=${u.cel} @change=${cel}></textarea>
      <small>Zobaczysz je na ekranie powrotu, gdy opuścisz dwie wizyty z rzędu.</small></label>`;
}

const WYNIK_KOPII = { udostepniono: 'Kopia przekazana', pobrano: 'Kopia pobrana jako plik', anulowano: 'Kopia nie została zapisana', blad: 'Nie udało się przekazać pliku kopii. Spróbuj jeszcze raz.' };
async function kopia(zeZdjeciami) {
  ustawUi({ kopiaWToku: true });
  // Arkusz udostępniania, który nie odpowie, nie może zostawić przycisku wyłączonego do końca dnia.
  const odblokuj = setTimeout(() => ustawUi({ kopiaWToku: false }), 20000);
  try {
    toast(WYNIK_KOPII[await oddajKopie({ zeZdjeciami, wersjaAplikacji: stan.wersja ? stan.wersja.wersja : null })], 3200);
  } catch (e) { toast('Nie udało się zrobić kopii'); }
  clearTimeout(odblokuj);
  ustawUi({ kopiaWToku: false });
}

function sekcjaKopii() {
  const ost = ustawienie('ostatniaKopia', null), zdjec = dane.maszyny.filter((m) => m.zdjecie).length;
  const ochrona = !stanBazy.trwale ? 'Ta przeglądarka nie zapisuje danych na stałe.' : stanBazy.chronione === true ? 'Telefon chroni te dane przed automatycznym usunięciem.' : 'Telefon nie potwierdził ochrony danych przed automatycznym usunięciem. Rób kopię po każdym tygodniu.';
  return html`<section class="stack" style="gap:10px"><h2 class="t-h3">Kopia danych</h2>
    <p class="t-sub">Na tym telefonie: ${ile(dane.wizyty.length, WIZYTA)}, ${ile(dane.serie.length, SERIA)}, zdjęcia maszyn: ${zdjec}. ${ochrona}</p>
    <p class="t-sub">${ost ? 'Ostatnia kopia: ' + chwilaSlownie(ost) + '.' : 'Kopii jeszcze nie było.'} Usunięcie ikony aplikacji z ekranu głównego usuwa także dane, więc kopia jest jedynym zabezpieczeniem.</p>
    <button class="btn btn-second" ?disabled=${!!stan.ui.kopiaWToku || stan.podglad} @click=${() => kopia(false)}>${ikona('share', 20)}${stan.podglad ? 'Kopia działa w aplikacji z ikony' : 'Zrób kopię danych'}</button>
    ${zdjec ? html`<button class="btn-quiet" ?disabled=${!!stan.ui.kopiaWToku} @click=${() => kopia(true)}><u>Kopia razem ze zdjęciami maszyn (większy plik)</u></button>` : nothing}
    <p class="t-cap">Kopia to jeden plik. Na iPhonie wybierz „Zachowaj w Plikach”. Przywracanie danych z pliku dojdzie w kolejnej wersji aplikacji; format pliku jest już ten sam.</p>
  </section>`;
}

function sekcjaBezpieczenstwa() {
  const b = stan.plan.bezpieczenstwo;
  return html`<section class="stack" style="gap:10px"><h2 class="t-h3">Zasady bezpieczeństwa</h2>
    <ul class="errs">${[b.przerwijNatychmiast, b.bieznia, b.wolneWstawanie.tekst + ' Dotyczy suwnicy oraz ćwiczeń w leżeniu i w klęku.', b.poBiezni, b.woda].map((t) => html`<li><span style="color:var(--text)">${t}</span></li>`)}</ul>
    <p class="t-cap">Aplikacja nie zastępuje lekarza. Objawy z tej listy zgłoś lekarzowi. Aplikacja nie przechowuje rozpoznań ani leków.</p>
  </section>`;
}

/** Błędy, które aplikacja złapała na tym telefonie. Opis da się skopiować i wkleić w rozmowie; nie zawiera danych o wizytach. */
function sekcjaBledow() {
  const lista = bledy();
  if (!lista.length) return nothing;
  const opis = lista.slice(0, 5).map((b) => chwilaSlownie(b.czas) + ' [' + b.rodzaj + '] ' + b.tekst).join('\n\n') + '\n\nWersja: ' + (stan.wersja ? stan.wersja.wersja + ' ' + stan.wersja.skrot : '?') + '\n' + navigator.userAgent;
  const kopiuj = async () => { try { await navigator.clipboard.writeText(opis); toast('Opis błędu skopiowany'); } catch (e) { ustawUi({ bledyPokaz: true }); } };
  return html`<div class="baner"><span class="grow stack" style="gap:8px"><span><b>Aplikacja zapisała ${lista.length === 1 ? 'błąd' : 'błędy: ' + lista.length}.</b> Ostatni: ${chwilaSlownie(lista[0].czas)}. Dane są nietknięte.</span>
    ${stan.ui.bledyPokaz ? html`<textarea readonly rows="6" style="width:100%;font:13px/1.35 ui-monospace,monospace;user-select:text;-webkit-user-select:text">${opis}</textarea>` : nothing}
    <span class="chips"><button class="chip" @click=${kopiuj}>Kopiuj opis</button><button class="chip" @click=${() => { wyczyscBledy(); ustawUi({ bledyPokaz: false }); }}>Wyczyść</button></span></span></div>`;
}

function sekcjaAplikacji() {
  const w = stan.wersja, blokada = stan.blokadaEkranu === true ? 'Ekran pozostaje włączony w trakcie wizyty.' : stan.blokadaEkranu === false ? 'Telefon nie pozwolił utrzymać włączonego ekranu, więc w trakcie wizyty może on zgasnąć.' : 'Blokada wygaszania ekranu włącza się po rozpoczęciu wizyty.';
  const WYNIK = { nowa: 'Jest nowa wersja: włącz ją na ekranie Dziś', aktualna: 'Masz najnowszą wersję', pobieram: 'Nowa wersja jeszcze się pobiera', nieudana: 'Nowa wersja jest, ale nie udało się jej pobrać. Spróbuj później.', blad: 'Nie udało się sprawdzić (brak sieci?)' };
  const sprawdz = async () => toast(WYNIK[await sprawdzAktualizacje()], 3200);
  // Wymiary ekranu służą do diagnozy układu na telefonie (np. pusty pas pod dolnym paskiem); wystarczy je skopiować do rozmowy.
  const ekran = opisEkranu();
  const kopiujEkran = async () => {
    try { await navigator.clipboard.writeText('Ekran: ' + ekran + '. Wersja ' + (w ? w.wersja + ' ' + w.skrot : '?') + '.'); toast('Wymiary ekranu skopiowane'); }
    catch (e) { toast('Nie udało się skopiować. Zrób zrzut tego ekranu.', 3200); }
  };
  return html`<section class="stack" style="gap:10px"><h2 class="t-h3">Aplikacja</h2>
    <div class="rows">
      <div class="row"><span class="grow"><b>Wersja</b><small>${w ? w.wersja + ' (' + w.skrot + ')' : 'nieznana'}</small></span><button class="chip" @click=${sprawdz}>Sprawdź</button></div>
      <div class="row"><span class="grow"><b>Praca bez sieci</b><small>${stan.podglad ? 'Nie działa w podglądzie.' : stan.bezSieciGotowe ? 'Gotowa: komplet plików jest w pamięci telefonu.' : 'Jeszcze niegotowa: pierwsze uruchomienie wymaga sieci i kilku sekund.'}</small></span></div>
      <div class="row"><span class="grow"><b>Ekran</b><small data-ekran>${ekran}</small></span><button class="chip" @click=${kopiujEkran}>Kopiuj</button></div>
      <a class="row" href="#/instalacja"><span class="grow"><b>Instalacja na ekranie głównym</b><small>${stan.wPrzegladarce ? 'Teraz aplikacja działa w przeglądarce.' : 'Instrukcja krok po kroku.'}</small></span>${ikona('right', 20)}</a>
      ${stan.podglad ? nothing : html`<a class="row" href="system/" target="_blank" rel="noopener"><span class="grow"><b>System projektowy</b><small>Kolory, kroje i komponenty tej aplikacji.</small></span>${ikona('ext', 20)}</a>`}
    </div>
    <p class="t-cap">${blokada} Dzień planu kończy się o 4:00, więc wizyta po północy liczy się do poprzedniego dnia.</p>
    ${sekcjaBledow()}
  </section>`;
}

export function ekranUstawienia() {
  const tydzienDnia = ['poniedziałek', 'wtorek', 'środa', 'czwartek', 'piątek', 'sobota', 'niedziela'][dzienTygodnia(W.dzis())];
  return html`<section class="view">
    <header class="pagehead"><div class="stack" style="gap:2px"><h1 class="t-title">Ustawienia</h1><span class="t-sub">Dziś ${tydzienDnia}, ${dzienSlownie(W.dzis())}</span></div>
      <button class="icon-btn" aria-label="Wróć do ekranu Dziś" @click=${() => idz('dzis')}>${ikona('x')}</button></header>
    <section class="stack" style="gap:14px"><h2 class="t-h3">Plan</h2>${polaPlanu()}</section>
    ${sekcjaKopii()}
    ${sekcjaBezpieczenstwa()}
    ${sekcjaAplikacji()}
  </section>`;
}
