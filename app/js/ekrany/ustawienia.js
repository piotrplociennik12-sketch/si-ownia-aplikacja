// Ustawienia: plan (wariant, start, godzina wyjścia, zdanie celu), kopia danych, zasady bezpieczeństwa, stan aplikacji.
// Pola planu są wspólne z ekranem pierwszego uruchomienia.
import { html, nothing } from '../../vendor/lit-html/lit-html.js';
import { stan, idz, ustawUi, toast, zmiana } from '../stan.js';
import { dane, stanBazy, ustawienie, zapiszUstawienie } from '../baza/magazyn.js';
import { oddajKopie } from '../baza/kopia.js';
import { wejsciePrzywracania } from '../komponenty/arkusz-przywroc.js';
import { podsumowanie } from '../logika/kopia.js';
import * as W from '../wizyta.js';
import { czyDzien, poniedzialek, czesci, dzienTygodnia, dodajDni } from '../logika/czas.js';
import { aktywny516, tydzien516, TRYBY } from '../logika/plan516.js';
import { dniRdzenia, NAZWA_TRYBU } from './dzis.js';
import { kolejkaRuszyla } from '../logika/harmonogram.js';
import { MIESIACE_D, minutyZ, godzina, ile, WIZYTA, SERIA } from '../logika/tekst.js';
import { ikona } from '../komponenty/ikony.js';
import { sprawdzAktualizacje } from '../platforma/aktualizacja.js';
import { bledy, wyczyscBledy } from '../platforma/bledy.js';
import { opisEkranu } from '../platforma/urzadzenie.js';

const dwa = (n) => String(n).padStart(2, '0');
function dzienSlownie(d) { const c = czesci(d); return c.dzien + ' ' + MIESIACE_D[c.miesiac - 1] + ' ' + c.rok; }
function chwilaSlownie(ms) { const d = new Date(ms); return d.getDate() + ' ' + MIESIACE_D[d.getMonth()] + ', ' + d.getHours() + ':' + dwa(d.getMinutes()); }

/** Gdzie właściciel trenuje na co dzień (decyzja z 26.12.2026). Dom: każdy dzień od razu ma wersję domową z planu, bez
 *  wybierania w arkuszu „Plan na dziś”. Zmiana idzie przez W.zmienPlan, więc działa od dziś. */
function poleMiejsca() {
  const u = W.ustawieniaPlanu(), ustaw = (m) => { if (m !== u.miejsce) W.zmienPlan({ miejsce: m }); };
  return html`<div class="stack" style="gap:8px"><span class="t-label">Gdzie trenujesz</span>
    <div class="seg" role="group" aria-label="Gdzie trenujesz">
      <button aria-pressed=${u.miejsce !== 'dom'} @click=${() => ustaw('silownia')}>Siłownia<small>wyjście i dojście</small></button>
      <button aria-pressed=${u.miejsce === 'dom'} @click=${() => ustaw('dom')}>Dom<small>wersje domowe z planu</small></button>
    </div><span class="t-cap">${u.miejsce === 'dom' ? 'Każdy dzień ma od razu wersję domową.' : 'Każdy dzień ma od razu wersję na siłownię.'} Pojedynczy dzień zmienisz w „Inny plan na dziś”. Zmiana działa od dziś.</span></div>`;
}

/** Pola planu. Każda zmiana zapisuje się od razu. */
export function polaPlanu() {
  const u = W.ustawieniaPlanu();
  // Wariant i plan 5–16 zmienia się przez W.zmienPlan: zmiana działa od dziś, a wcześniejsze dni zostają w siatce bez zmian.
  const wariant = (w) => { if (w !== u.wariant) W.zmienPlan({ wariant: w }); };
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
  const wm = minutyZ(u.godzinaWyjscia) ?? 21 * 60 + 50, wDomu = u.miejsce === 'dom';
  return html`
    <div class="stack" style="gap:8px"><span class="t-label">Wariant planu</span>
      <div class="seg" role="group" aria-label="Wariant planu">
        <button aria-pressed=${u.wariant === 'codzienny'} @click=${() => wariant('codzienny')}>Codzienny<small>${wDomu ? '7 dni, 3 ciężkie sesje' : 'siłownia 7 dni, 3 ciężkie sesje'}</small></button>
        <button aria-pressed=${u.wariant === 'podstawowy'} @click=${() => wariant('podstawowy')}>Podstawowy<small>${wDomu ? '3 sesje, poza nimi walking pad' : '3 wizyty, w domu walking pad'}</small></button>
      </div>${ustawienie('skonfigurowano', false) === true ? html`<span class="t-cap">Zmiana wariantu działa od dziś: wcześniejsze dni zostają w siatce bez zmian.</span>` : nothing}</div>
    ${kolejkaRuszyla(dane) ? nothing : html`<div class="stack" style="gap:8px"><span class="t-label">Najbliższa ciężka sesja</span>
      <div class="seg" role="group" aria-label="Najbliższa ciężka sesja">
        <button aria-pressed=${u.pierwszaCiezka !== 1} @click=${() => { zapiszUstawienie('pierwszaCiezka', 0); zmiana(); }}>Sesja A</button>
        <button aria-pressed=${u.pierwszaCiezka === 1} @click=${() => { zapiszUstawienie('pierwszaCiezka', 1); zmiana(); }}>Sesja B</button>
      </div><span class="t-cap">Ciężkie sesje idą kolejką A, B, A… ${wDomu ? 'Jeśli którąś zrobiłeś już bez aplikacji' : 'Jeśli byłeś już na siłowni bez aplikacji'}, wybierz tę, która jest teraz następna.</span></div>`}
    <label class="pole"><span>Poniedziałek tygodnia 1</span><input type="date" .value=${u.dataStartu} @change=${start}>
      <small>Wizyty sprzed tej daty to rozruch: zapisują się, a liczenie tygodni planu zaczyna się od tego poniedziałku.</small></label>
    <div class="usual">
      <label class="pole"><span>${u.miejsce === 'dom' ? 'Start treningu' : 'Wyjście z domu'}</span><input type="time" .value=${dwa(Math.floor(wm / 60)) + ':' + dwa(wm % 60)} @change=${wyjscie}></label>
      <label class="pole"><span>${u.miejsce === 'dom' ? 'Dojście na siłownię, minuty' : 'Dojście, minuty'}</span><input type="number" inputmode="numeric" min="0" max="180" .value=${String(u.czasDojscia)} @change=${dojscie}></label>
    </div>
    <label class="pole"><span>Zdanie celu</span><textarea maxlength="160" .value=${u.cel} @change=${cel}></textarea>
      <small>Zobaczysz je na ekranie powrotu, gdy opuścisz dwie wizyty z rzędu.</small></label>`;
}

/** Plan na tygodnie 5–16: działa od poniedziałku, który właściciel tu ustawi, w wybranym trybie tygodnia. Do tego dnia
 *  (i bez tych dwóch ustawień) aplikacja prowadzi planem 1–4. Daty startu ani trybu plan nie podaje, więc nie ma domyślnych. */
function sekcjaPlanu516() {
  const u = W.ustawieniaPlanu(), p516 = stan.plan516, d = W.dzis();
  if (!p516) return nothing;
  const start = (e) => {
    const v = e.target.value;
    if (!v) { W.zmienPlan({ plan516Start: null }); return; }
    if (!czyDzien(v)) { e.target.value = u.plan516Start || ''; return; }
    const pon = poniedzialek(v);
    if (pon !== v) toast('Tydzień planu zaczyna się w poniedziałek: ' + dzienSlownie(pon), 3600);
    W.zmienPlan({ plan516Start: pon });
  };
  // Zmiana trybu działa od dziś: wpis w historii (plan516Tryby) sprawia, że wcześniejsze dni zostają przy trybie,
  // który wtedy obowiązywał. Druga zmiana tego samego dnia zastępuje pierwszą.
  const tryb = (t) => {
    const historia = (u.plan516Tryby || []).filter((z) => z && z.od !== d).concat([{ od: d, tryb: t }]).sort((a, b) => (a.od < b.od ? -1 : 1));
    W.zmienPlan({ plan516Tryby: historia, plan516Tryb: t });
  };
  const wylacz = () => { toast('Plan 5–16 wyłączony. Wraca plan 1–4.', 3200); W.zmienPlan({ plan516Start: null, plan516Tryb: null, plan516Tryby: null }); };
  const maTryb = TRYBY.includes(u.plan516Tryb);
  let stanPlanu;
  if (!u.plan516Start) stanPlanu = 'Wyłączony. Ustaw poniedziałek tygodnia 5 i tryb tygodnia.';
  else if (!maTryb) stanPlanu = 'Wybierz tryb tygodnia, żeby plan zaczął działać.';
  else if (!aktywny516(u, d)) stanPlanu = 'Zacznie działać ' + dzienSlownie(u.plan516Start) + '. Do tego dnia obowiązuje plan 1–4.';
  else {
    const k = tydzien516(d, u.plan516Start);
    stanPlanu = k.poPlanie ? 'Plan ukończony (tydzień ' + k.tydzien + '). Aplikacja powtarza jego blok 3; następny plan jest do ustalenia.'
      : 'Działa: tydzień ' + k.tydzien + ', blok ' + k.blok + (k.deload ? ' (deload)' : '') + ', tryb ' + NAZWA_TRYBU[u.plan516Tryb] + '.';
  }
  const OPIS_TRYBU = { '3x': 'rdzeń: ' + dniRdzenia('3x'), '4x': 'rdzeń i dodatek we wt.', codzienny: 'rdzeń i 4 wizyty lekkie' };
  const ETYKIETA = { '3x': '3×', '4x': '4×', codzienny: 'Codzienny' };
  return html`<section class="stack" style="gap:14px" data-dzial="plan516"><h2 class="t-h3">Plan 5–16</h2>
    <p class="t-sub">Plan na tygodnie 5–16: trzy bloki po 4 tygodnie, sesje rdzenia A, B i C, co czwarty tydzień deload. Status w dokumencie planu: ${p516.meta.status} (${p516.meta.stanNa}).</p>
    <div class="baner info">${ikona('info')}<span><b>${stanPlanu}</b></span></div>
    <label class="pole"><span>Poniedziałek tygodnia 5</span><input type="date" .value=${u.plan516Start || ''} @change=${start}>
      <small>Według kalendarza planu 1–4 tydzień 5 zaczyna się ${dzienSlownie(dodajDni(u.dataStartu, 28))}. Dni sprzed tej daty idą planem 1–4.</small></label>
    <div class="stack" style="gap:8px"><span class="t-label">Tryb tygodnia</span>
      <div class="seg" role="group" aria-label="Tryb tygodnia">${TRYBY.map((t) => html`<button aria-pressed=${u.plan516Tryb === t} @click=${() => tryb(t)}>${ETYKIETA[t]}<small>${OPIS_TRYBU[t]}</small></button>`)}</div>
      <span class="t-cap">Tryb można zmieniać w trakcie planu: działa od dnia zmiany, a numer tygodnia i kolejka sesji A, B, C zostają.</span></div>
    ${u.plan516Start || maTryb ? html`<button class="btn-quiet" @click=${wylacz}>${ikona('undo', 18)}<u>Wyłącz plan 5–16</u></button>` : nothing}
  </section>`;
}

const WYNIK_KOPII = { udostepniono: 'Kopia przekazana', pobrano: 'Kopia pobrana jako plik', anulowano: 'Kopia nie została zapisana', blad: 'Nie udało się przekazać pliku kopii. Spróbuj jeszcze raz.' };
/** Robi kopię danych i mówi, jak się skończyło. Używają jej Ustawienia i przypomnienie na ekranie po wizycie. */
export async function zrobKopie(zeZdjeciami) {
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
  const ost = ustawienie('ostatniaKopia', null), zdjec = dane.maszyny.filter((m) => m.zdjecie).length, ileJest = podsumowanie(dane);
  const ochrona = !stanBazy.trwale ? 'Ta przeglądarka nie zapisuje danych na stałe.' : stanBazy.chronione === true ? 'Telefon chroni te dane przed automatycznym usunięciem.' : 'Telefon nie potwierdził ochrony danych przed automatycznym usunięciem. Rób kopię po każdym tygodniu.';
  return html`<section class="stack" style="gap:10px"><h2 class="t-h3">Kopia danych</h2>
    <p class="t-sub">Na tym telefonie: ${ile(ileJest.wizyty, WIZYTA)}${ileJest.wsteczne ? ', ' + ile(ileJest.wsteczne, ['wpis wsteczny', 'wpisy wsteczne', 'wpisów wstecznych']) : ''}, ${ile(ileJest.serie, SERIA)}, zdjęcia maszyn: ${zdjec}. ${ochrona}</p>
    <p class="t-sub">${ost ? 'Ostatnia kopia: ' + chwilaSlownie(ost) + '.' : 'Kopii jeszcze nie było.'} Usunięcie ikony aplikacji z ekranu głównego usuwa także dane, więc kopia jest jedynym zabezpieczeniem.</p>
    <button class="btn btn-second" ?disabled=${!!stan.ui.kopiaWToku || stan.podglad} @click=${() => zrobKopie(false)}>${ikona('share', 20)}${stan.podglad ? 'Kopia działa w aplikacji z ikony' : 'Zrób kopię danych'}</button>
    ${zdjec ? html`<button class="btn-quiet" ?disabled=${!!stan.ui.kopiaWToku} @click=${() => zrobKopie(true)}><u>Kopia razem ze zdjęciami maszyn (większy plik)</u></button>` : nothing}
    <p class="t-cap">Kopia to jeden plik. Na iPhonie wybierz „Zachowaj w Plikach”.${zdjec ? ' Zwykła kopia nie zawiera zdjęć maszyn: żeby wróciły razem z danymi, użyj kopii ze zdjęciami.' : ''}</p>
    ${wejsciePrzywracania()}
    <p class="t-cap">Przywrócenie zastępuje wszystko, co jest w telefonie, zawartością wybranego pliku. Zanim cokolwiek się zmieni, zobaczysz porównanie kopii z telefonem.</p>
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
    <section class="stack" style="gap:14px"><h2 class="t-h3">Plan</h2>${poleMiejsca()}${polaPlanu()}</section>
    ${sekcjaPlanu516()}
    ${sekcjaKopii()}
    ${sekcjaBezpieczenstwa()}
    ${sekcjaAplikacji()}
  </section>`;
}
