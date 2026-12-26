// Sterowanie wizytą: start, bieżnia, zapis serii, przerwa, zamiana ćwiczenia, zakończenie.
// Stan wizyty w toku jest częścią rekordu wizyty (pole `roboczy`) i zapisuje się po każdym dotknięciu,
// więc po przeładowaniu aplikacji albo powrocie z odtwarzacza muzyki wszystko jest tam, gdzie było.
//
// Rekord wizyty:
//   id, dzien, sesja (np. 'CODZ_A', w planie 5–16 '516_A'), nazwa, rodzaj ('ciezka' | 'lekka' | 'dom' | 'chod'),
//   kolejka (miejsce w kolejce sesji ciężkich albo null), plan ('1-4' | '5-16'), miejsce ('silownia' | 'dom'),
//   zamiast (nazwa sesji zastąpionej wersją domową albo null),
//   w planie 5–16 także: sesja516 ('A'…'L4'), blok, tydzienBloku, deload, trybTygodnia, przesuniety,
//   tydzien, poziom, tryb ('pelna' | 'mniej' | 'skrot' | 'bieznia' | 'chod'), korekta, zReguly, naZadanie, zaplanowana,
//   reczna (true, gdy to ciężka sesja wybrana przez właściciela poza harmonogramem albo mimo korekty z oceny porannej),
//   stan ('w-toku' | 'pelna' | 'niepelna' | 'skrocona' | 'odpoczynek'), start, koniec,
//   rozgrzewka { co, minuty, predkosc, start, zrobioneMin }, schlodzenie,
//   pozycje (lista pozycji; przy zamianie na parę może urosnąć), kolej (kolejność wykonywania: indeksy w pozycje), zr, ws,
//   roboczy { faza ('bieznia' | 'cw' | 'koniec'), i, edycja, przerwa { do, razem, przejscie }, ost { pozycja, seriaId }, blysk,
//             bezSuperserii (po „Zrób później” w superserii: ćwiczenia pary idą już zwykłymi seriami) }
// Rekord serii:
//   id, wizytaId, dzien, sesja, tydzien, poziom, pozycja, cwiczenie, wariant, zamiennikZa, nr, obciazenie,
//   jednostka ('kg' | 'otwor' | 'brak'), powtorzenia, sekundy, rir, rirWpisany (false: RIR jest domyślny z planu), czas,
//   plan, miejsce, slot (plan 5–16; w planie 1–4 null), a w planie 5–16 także kategoria, blok, tydzienBloku, trybTygodnia.
//   Seria ma wszystko, czego potrzebuje płaska tabela do eksportu, bez sięgania do rekordu wizyty.

import { dane, zapisz, zmien, usun, usunWizyte, znajdz, noweId, ustawienie, zapiszUstawienie, usunUstawienie } from './baza/magazyn.js';
import { stan, teraz, zmiana, toast, idz, ustaw } from './stan.js';
import { dzienPlanu, minutyDnia, minutyDniaPlanu } from './logika/czas.js';
import { pierwszyDzienZ, przerwaPrzed, wizytaDniaDoSiatki, STAN_WSTECZNY, kodDnia, kodBezZapisu } from './logika/regularnosc.js';
import { opisPoziomu } from './logika/poziom.js';
import { poPrzelaczeniu } from './logika/wolne.js';
import { historiaPoZmianie, miejsceZ } from './logika/historia.js';
import { zapiszBlad } from './platforma/bledy.js';
import { opcjeDnia } from './logika/wybor.js';
import { superseriaPoSerii, pozycjaWariantu } from './logika/plan516.js';
import { punktOdniesienia, wartosciStartowe } from './logika/progresja.js';
import { pozycjaZamiennika, planowa } from './logika/zamienniki.js';
import { nazwa } from './logika/nazwy.js';
import { kluczPamieci, pozycjaZamiennikaDomowego, opcjeDomowe, daSieZapamietac } from './logika/dom14.js';
import { zakres, mala, minutyZ } from './logika/tekst.js';
import { blokadaEkranu, zwolnijEkran, przygotujDzwiek, sygnal } from './platforma/urzadzenie.js';

export const DOMYSLNE = { wariant: 'codzienny', dataStartu: '2026-12-21', godzinaWyjscia: '21:50', czasDojscia: 20, cel: 'Sylwetka do zdjęć i modelingu w ok. 6 miesięcy.', pierwszaCiezka: 0 };

/** Ustawienia planu z bazy, z wartościami domyślnymi tam, gdzie czegoś jeszcze nie zapisano. */
export function ustawieniaPlanu() {
  return {
    wariant: ustawienie('wariant', DOMYSLNE.wariant), dataStartu: ustawienie('dataStartu', DOMYSLNE.dataStartu),
    godzinaWyjscia: ustawienie('godzinaWyjscia', DOMYSLNE.godzinaWyjscia), czasDojscia: ustawienie('czasDojscia', DOMYSLNE.czasDojscia),
    cel: ustawienie('cel', DOMYSLNE.cel), pierwszaCiezka: ustawienie('pierwszaCiezka', DOMYSLNE.pierwszaCiezka),
    // Gdzie właściciel trenuje, gdy nie wybierze inaczej na jeden dzień: 'silownia' albo 'dom' (decyzja z 26.12.2026).
    miejsce: miejsceZ({ miejsce: ustawienie('miejsce', null) }),
    // Plan 5–16 działa od poniedziałku, który właściciel ustawi jako start tygodnia 5, w wybranym trybie (3x, 4x, codzienny).
    plan516Start: ustawienie('plan516Start', null), plan516Tryb: ustawienie('plan516Tryb', null), plan516Tryby: ustawienie('plan516Tryby', null),
    // Dni, które właściciel zamienił na dzień bez sesji (plan 5–16, po sesji rdzenia zrobionej dzień wcześniej).
    dniBezSesji: ustawienie('dniBezSesji', null) || [],
    // Wcześniejsze ustawienia planu z dniem, od którego przestały obowiązywać (logika/historia.js).
    historiaPlanu: ustawienie('historiaPlanu', null) || [],
    // Planowane dni wolne zaznaczone przez właściciela (logika/wolne.js).
    dniWolne: ustawienie('dniWolne', null) || [],
  };
}
export function dzis() { return dzienPlanu(teraz()); }
/** Wizyta w toku (jest najwyżej jedna). */
export function aktywna() { return dane.wizyty.find((w) => w.stan === 'w-toku') || null; }
/** Zmienia ustawienia planu (wariant, plan 5–16) tak, żeby zmiana działała od dziś: stan sprzed zmiany trafia do
 *  historii, a wcześniejsze dni w siatce, passie i na ekranie powrotu zostają takie, jakie były. Wartość null usuwa
 *  ustawienie. Tylko tędy wolno zmieniać pola, które pamięta historia (logika/historia.js). */
export function zmienPlan(pola) {
  const przed = ustawieniaPlanu();
  for (const [klucz, wartosc] of Object.entries(pola)) { if (wartosc == null) usunUstawienie(klucz); else zapiszUstawienie(klucz, wartosc); }
  // Wybór przy pierwszym uruchomieniu nie jest zmianą planu: przed nim żaden plan nie obowiązywał, więc dni sprzed
  // aplikacji (uzupełniane wstecznie) czyta się wariantem, który właściciel wtedy wybrał.
  if (ustawienie('skonfigurowano', false) === true) zapiszUstawienie('historiaPlanu', historiaPoZmianie(przed.historiaPlanu, przed, ustawieniaPlanu(), dzis()));
  zmiana();
}

/** Wizyta danego dnia: ta w toku, a gdy jej nie ma, ostatnio zaczęta. Wpis wsteczny wizytą dnia nie jest, nawet gdyby
 *  po cofnięciu zegara w telefonie jego data stała się dzisiejsza. */
export function wizytaDnia(dzien = dzis()) {
  const tego = dane.wizyty.filter((w) => w.dzien === dzien && !w.wsteczny);
  return tego.find((w) => w.stan === 'w-toku') || tego.sort((a, b) => (b.start || 0) - (a.start || 0))[0] || null;
}
/** Wybór właściciela na dany dzień: { co, gdzie } albo null, gdy dzień idzie według planu.
 *  Starszy zapis „wersja skrócona na żądanie” (klucz skrot:<dzień>) czyta się tak samo, a starsza nazwa pozycji
 *  „sesja rdzenia przesunięta na dziś” (rdzen) jako ciężka sesja z wyboru. */
export function wyborDnia(dzien = dzis()) {
  const w = ustawienie('wybor:' + dzien, null);
  if (w && typeof w === 'object') return { co: w.co === 'rdzen' ? 'ciezka' : (w.co || 'plan'), gdzie: w.gdzie || null };
  return ustawienie('skrot:' + dzien, false) === true ? { co: 'skrot', gdzie: null } : null;
}
/** Zapamiętane warianty slotów planu 5–16: { 'A:KL_PRESS:silownia': 'T29:lawka-skos' } (klucz: sesja, slot, miejsce). */
export function pamiecWariantow() {
  const wynik = {};
  for (const [k, v] of Object.entries(dane.ustawienia)) if (k.startsWith('w516:') && typeof v === 'string') wynik[k.slice(5)] = v;
  return wynik;
}
/** Zapamiętane zamienniki domowe planu 1–4: { 'A:T03': 'T33:drazek' } (klucz: sesja i ćwiczenie siłowniane, które
 *  pozycja zastępuje). */
export function pamiecDomowa() {
  const wynik = {};
  for (const [k, v] of Object.entries(dane.ustawienia)) if (k.startsWith('wdom:') && typeof v === 'string') wynik[k.slice(5)] = v;
  return wynik;
}
/** Co można dziś wybrać i co jest wybrane (lista do arkusza „Plan na dziś”). */
export function opcjeNaDzis() {
  const d = dzis();
  return opcjeDnia(stan.plan, ustawieniaPlanu(), dane, d, { p516: stan.plan516, pamiec: pamiecWariantow(), pamiecDom: pamiecDomowa(), wybor: wyborDnia(d) });
}
/** Plan na dziś po wyborze właściciela i po korektach z oceny porannej. */
export function planNaDzis() { const o = opcjeNaDzis(); return o.plan(o.wybrane.co, o.wybrane.gdzie); }
/** Zapisuje wybór na dziś. Wybór działa do startu wizyty; trwającej wizyty nie zmienia. */
export function ustawWybor(co, gdzie) {
  if (aktywna() || wizytaDnia()) return;
  const d = dzis();
  usunUstawienie('skrot:' + d);
  zapiszUstawienie('wybor:' + d, { co: co || 'plan', gdzie: gdzie || null });
  zapiszDzienBezSesji(d, co === 'wolne');
  zmiana();
}
/** Wpis „dzień bez sesji z wyboru”. W odróżnieniu od wyboru na dziś zostaje na stałe: po nim siatka wie, że dzień był
 *  wolny z decyzji właściciela, a nie opuszczony. O tym, czy wpis w ogóle ma zastosowanie, rozstrzyga logika planu. */
function zapiszDzienBezSesji(dzien, jest) {
  const lista = (ustawienie('dniBezSesji', null) || []).filter((x) => x !== dzien);
  if (jest) lista.push(dzien);
  if (lista.length) zapiszUstawienie('dniBezSesji', lista.sort()); else usunUstawienie('dniBezSesji');
}
/** „Jak w planie”: dzień wraca do tego, co wynika z harmonogramu. */
export function wyczyscWybor() {
  if (aktywna() || wizytaDnia()) return;
  const d = dzis();
  usunUstawienie('wybor:' + d); usunUstawienie('skrot:' + d);
  zapiszDzienBezSesji(d, false);
  zmiana();
}

// ---------- regularność: pierwszy dzień, przerwa, powrót, wpis wsteczny ----------
/** Dzień, od którego aplikacja ocenia dni. Starsze bazy nie mają go zapisanego: wtedy liczy się dzień pierwszej wizyty. */
export function pierwszyDzien() { return pierwszyDzienZ(dane, ustawienie('pierwszyDzien', null), dzis()); }
/** Opuszczone dni bezpośrednio przed podanym dniem (domyślnie przed dziś): [{ dzien, co }]. */
export function przerwaPrzedDniem(dzien = dzis()) {
  return przerwaPrzed(stan.plan, ustawieniaPlanu(), dane, dzien, dzis(), pierwszyDzien(), { p516: stan.plan516 });
}
/** Czy minęła planowa godzina startu wizyty, liczona w dobie planu: na siłowni wyjście z domu plus dojście, w domu sama
 *  godzina z Ustawień (tak samo liczy karta dnia na ekranie Dziś). */
export function poGodzinieStartu() {
  const u = ustawieniaPlanu(), wyjscie = minutyZ(u.godzinaWyjscia), dojscie = planNaDzis().miejsce === 'dom' ? 0 : (u.czasDojscia || 0);
  return minutyDniaPlanu(minutyDnia(teraz())) >= minutyDniaPlanu(wyjscie == null ? 21 * 60 + 50 : wyjscie) + dojscie;
}
/** Ekran powrotu: co najmniej dwa opuszczone dni z rzędu przed dziś, dziś jeszcze bez wizyty i bez dotkniętego „Wracam”.
 *  Pyta o to strażnik ekranu Dziś przy każdym rysowaniu, więc błąd w liczeniu przerwy nie może odciąć ekranu Dziś:
 *  zostaje zapisany do wglądu w Ustawieniach, a ekran powrotu po prostu się nie pojawia. */
export function pokazPowrot() {
  try {
    const d = dzis();
    if (aktywna() || wizytaDnia(d) || ustawienie('powrot:' + d, false) === true) return false;
    // W dniu, który właściciel sam zaplanował jako wolny, aplikacja nie namawia do powrotu: ekran poczeka do pierwszego
    // zwykłego dnia. Przerwa sprzed dni wolnych zostaje przerwą.
    if (dzisWolny()) return false;
    return przerwaPrzedDniem(d).length >= 2;
  } catch (e) {
    if (!bladPowrotu) { bladPowrotu = true; zapiszBlad('ekran powrotu', e); }
    return false;
  }
}
/** Błąd strażnika zapisuje się raz na uruchomienie aplikacji, a nie przy każdym rysowaniu. */
let bladPowrotu = false;
/** Ekran powrotu nie pojawi się już dziś. */
export function oznaczPowrot() { zapiszUstawienie('powrot:' + dzis(), true); }
/** Czy „Wracam” od razu zaczyna wizytę (decyzja 19A: „wieczorem ten przycisk od razu zaczyna wizytę”): od planowej
 *  godziny startu, w dniu z wizytą. Wcześniej prowadzi na ekran Dziś, bo start wizyty uruchamia stoper bieżni. Na Dziś
 *  prowadzi też w dniu wolnym, w dniu z samym opcjonalnym walking padem i wtedy, gdy reguła oceny porannej pozwala
 *  odpocząć: tam jest wybór, którego ekran powrotu nie ma. Oceny porannej start nie wymaga: wpisuje się ją na ekranie
 *  Dziś, a ten jest za ekranem powrotu, więc taki warunek odcinałby tę drogę całkowicie. Wizytę bez oceny da się zacząć
 *  także z ekranu Dziś; korekty z poprzednich dni (flaga) działają w obu przypadkach. */
export function powrotOdRazu() {
  const p = planNaDzis();
  return poGodzinieStartu() && p.tryb !== 'wolne' && !p.opcjonalna && !p.odpoczynekDozwolony;
}
/** „Wracam”: ekran powrotu nie wraca już dziś. */
export function wracam() {
  const odRazu = powrotOdRazu();
  oznaczPowrot();
  if (odRazu) zacznij(); else idz('dzis');
}
/** Czy dziś jest planowany dzień wolny: zaznaczony, z wizytą w planie i jeszcze bez wizyty. Pyta o to ekran Dziś przy
 *  każdym rysowaniu, więc błąd w liczeniu kratki nie może go odciąć: zostaje zapisany, a odpowiedź brzmi „nie”. */
export function dzisWolny() {
  try {
    const d = dzis();
    return !aktywna() && kodDnia(stan.plan, ustawieniaPlanu(), dane, d, d, pierwszyDzien(), { p516: stan.plan516 }) === 'U';
  } catch (e) {
    if (!bladPowrotu) { bladPowrotu = true; zapiszBlad('dzień wolny', e); }
    return false;
  }
}
/** Opis poziomu planu dla podanego dnia (logika/poziom.js) albo null, gdy plan nie ma poziomów. Pyta o niego nagłówek
 *  ekranu Dziś przy każdym rysowaniu, więc błąd w liczeniu nie może go odciąć: zostaje zapisany, a opisu po prostu nie ma. */
export function opisPoziomuNa(dzien = dzis()) {
  try {
    // Dziś reguła oceny porannej może skracać plan z harmonogramu: wtedy pełnej ciężkiej sesji z harmonogramu dziś
    // nie będzie (z własnego wyboru nadal tak; po takim wyborze plan dnia nie jest już „z reguły”).
    let dzisBezPelnej = false;
    if (dzien === dzis()) { const p = planNaDzis(); dzisBezPelnej = !!p.zReguly && (p.tryb === 'skrot' || p.tryb === 'bieznia'); }
    return opisPoziomu(stan.plan, ustawieniaPlanu(), dane, dzien, { p516: stan.plan516, pierwszyDzien: pierwszyDzien(), dzisBezPelnej });
  } catch (e) {
    if (!bladPoziomu) { bladPoziomu = true; zapiszBlad('poziom planu', e); }
    return null;
  }
}
let bladPoziomu = false;
/** Zaznacza albo zdejmuje planowany dzień wolny. Reguły (tylko dziś i dni przyszłe, limit tygodnia, dzień bez zapisu)
 *  są w logika/wolne.js; niedozwolona zmiana niczego nie zapisuje. */
export function przelaczDzienWolny(dzien) {
  const nowa = poPrzelaczeniu(stan.plan, ustawieniaPlanu(), dane, dzis(), dzien, { p516: stan.plan516 });
  if (!nowa) return;
  if (nowa.length) zapiszUstawienie('dniWolne', nowa); else usunUstawienie('dniWolne');
  zmiana();
}
/** Wpis wsteczny: dzień przeszły bez zapisu z aplikacji dostaje stan (pelna, skrocona, chod, opuszczona; `dom` to
 *  starszy wpis, którego arkusz już nie tworzy, ale umie zdjąć), bez serii.
 *  Drugie wywołanie z tym samym stanem zdejmuje wpis. Wpis nie ma miejsca w kolejce, więc nie rusza kolejki ani awansu. */
export function wpiszWstecznie(dzien, stanDnia) {
  if (!(stanDnia in STAN_WSTECZNY) || !(dzien < dzis())) return;
  const zapis = wizytaDniaDoSiatki(dane, dzien);
  if (zapis && !zapis.wizyta.wsteczny) return;                       // dzień ma zapis z aplikacji
  const id = 'wst-' + dzien, jest = znajdz('wizyty', id);
  // „Nie było” w zaplanowanym dniu wolnym niczego nie wnosi: dzień wolny mówi to samo i nie jest przerwą.
  if (stanDnia === 'opuszczona' && !jest && kodBezZapisu(stan.plan, ustawieniaPlanu(), dane, dzien, dzis(), pierwszyDzien(), { p516: stan.plan516 }) === 'U') return;
  if (jest && jest.stan === stanDnia) usunWizyte(id);
  else zapisz('wizyty', { id, dzien, wsteczny: true, stan: stanDnia, nazwa: 'Wpis wsteczny', rodzaj: 'wsteczny', kolejka: null, plan: null, zr: 0, ws: 0, start: null, koniec: null, pozycje: [], kolej: [] });
  zmiana();
}

// ---------- odczyt stanu wizyty ----------
export function serieWizyty(w) { return dane.serie.filter((s) => s.wizytaId === w.id); }
export function seriePozycji(w, idx) { return dane.serie.filter((s) => s.wizytaId === w.id && s.pozycja === idx).sort((a, b) => a.nr - b.nr); }
export function zrobiona(w, idx) { return seriePozycji(w, idx).length >= w.pozycje[idx].serie; }
export function licznik(w) {
  return { zr: w.kolej.reduce((a, i) => a + seriePozycji(w, i).length, 0), ws: w.kolej.reduce((a, i) => a + w.pozycje[i].serie, 0) };
}
export function biezacyIdx(w) { return w.kolej[w.roboczy.i]; }
export function biezaca(w) { return w.pozycje[biezacyIdx(w)]; }
/** Miejsce w kolejce następnego niezrobionego ćwiczenia (szuka od bieżącego w przód, potem od początku) albo -1. */
export function nastepnyK(w) {
  const n = w.kolej.length;
  for (let k = 1; k <= n; k++) { const p = (w.roboczy.i + k) % n; if (!zrobiona(w, w.kolej[p])) return p; }
  return -1;
}
/** Wartości bieżącej serii: to, co pokazuje kontrolka zapisu. Kolejność źródeł: korekta wpisana przed chwilą,
 *  poprzednia seria tej wizyty, ostatnia wizyta z tym ćwiczeniem w tym wariancie, dolna granica zakresu z planu. */
export function wartosci(w) {
  const idx = biezacyIdx(w), c = biezaca(w), e = w.roboczy.edycja || {};
  const tu = seriePozycji(w, idx).filter((s) => s.cwiczenie === c.id && s.wariant === c.wariant), ost = tu[tu.length - 1] || null;
  const ostatnie = punktOdniesienia(dane, c.id, c.wariant, w), start = wartosciStartowe(c, ostatnie, tu.length);
  return {
    obciazenie: c.bezObc ? null : (e.obciazenie != null ? e.obciazenie : (ost ? ost.obciazenie : start.obciazenie)),
    jednostka: c.bezObc ? 'brak' : (e.jednostka || (ost && ost.jednostka) || start.jednostka),
    ile: e.ile != null ? e.ile : start.ile,
    podnies: start.podnies && !tu.length, ostatnie, nr: tu.length,
  };
}

function popraw(w, pola) { return zmien('wizyty', w.id, pola); }
function roboczy(w, pola) { return popraw(w, { roboczy: { ...w.roboczy, ...pola } }); }
const swiezy = (w) => dane.wizyty.find((x) => x.id === w.id);

// ---------- start i bieżnia ----------
/** Zaczyna dzisiejszą wizytę albo wraca do rozpoczętej. */
export function zacznij() {
  przygotujDzwiek();
  domknijZalegle();
  let w = aktywna();
  if (!w) {
    const p = planNaDzis(), t = teraz();
    if (p.tryb === 'wolne') return null;
    const bezCwiczen = !p.pozycje.length;
    w = {
      id: noweId(), dzien: p.dzien, sesja: p.sesjaId, nazwa: p.nazwa, rodzaj: p.typ === 'lekka' ? 'lekka' : p.typ === 'dom' ? 'dom' : p.typ === 'ciezka' ? 'ciezka' : 'chod',
      // Wersja skrócona zamiast ciężkiej sesji nie przesuwa kolejki: sesja A albo B wraca na następny ciężki dzień.
      // `zaplanowana` to sesja z harmonogramu sprzed wyboru właściciela (np. Sesja A, gdy zrobił Dom D).
      kolejka: p.tryb === 'pelna' || p.tryb === 'mniej' ? p.kolejka : null, zaplanowana: p.zaplanowana,
      tydzien: p.tydzien, poziom: p.poziom, tryb: p.tryb, korekta: p.korekta.rodzaj, zReguly: p.zReguly, naZadanie: p.naZadanie,
      plan: p.generacja, miejsce: p.miejsce, zamiast: p.zamiast || null,
      // „Dom D” wybrany jako krótka sesja awaryjna zamiast ciężkiej sesji: bez miejsca w kolejce (sesja zostaje następna).
      ...(p.awaryjna ? { awaryjna: true } : {}),
      // Ciężka sesja z wyboru właściciela (decyzja z 24.12.2026): zapis mówi, że była wybrana ręcznie, a pole `korekta`
      // wyżej, co wynikało tego dnia z oceny porannej. Dzięki temu da się później sprawdzić, jak takie dni się kończyły.
      ...(p.reczna ? { reczna: true } : {}),
      ...(p.generacja === '5-16' ? { sesja516: p.sesja516, blok: p.blok, tydzienBloku: p.tb, deload: p.deload, trybTygodnia: p.trybTygodnia, przesuniety: p.przesuniety } : {}),
      stan: 'w-toku', start: t, koniec: null,
      rozgrzewka: p.rozgrzewka ? { ...p.rozgrzewka, start: t, zrobioneMin: null } : null, schlodzenie: p.schlodzenie,
      pozycje: p.pozycje, kolej: p.pozycje.map((_, i) => i), zr: 0, ws: p.pozycje.reduce((a, c) => a + c.serie, 0),
      roboczy: { faza: p.rozgrzewka ? 'bieznia' : (bezCwiczen ? 'koniec' : 'cw'), i: 0, edycja: {}, przerwa: null, ost: null, blysk: false },
    };
    zapisz('wizyty', w);
    stan.ui = { ...stan.ui, poWizycie: null };
  }
  blokadaEkranu().then((ok) => ustaw({ blokadaEkranu: ok }));
  idz('sesja');
  return w;
}
/** „Licz od teraz”: gdy wizyta została zaczęta jeszcze w domu, zegar bieżni i czas wizyty ruszają od tej chwili. */
export function bieznieOdNowa() {
  const w = aktywna(); if (!w || !w.rozgrzewka || w.roboczy.faza !== 'bieznia') return;
  const t = teraz();
  popraw(w, { start: t, rozgrzewka: { ...w.rozgrzewka, start: t } });
  toast('Zegar liczy od teraz');
}
/** Koniec bieżni: zapisuje minuty i przechodzi do ćwiczeń. Wizyta bez ćwiczeń (sama bieżnia albo walking pad) od razu się kończy. */
export function biezniaZrobiona() {
  const w = aktywna(); if (!w || !w.rozgrzewka) return;
  const min = Math.max(1, Math.round((teraz() - w.rozgrzewka.start) / 60000)), rozgrzewka = { ...w.rozgrzewka, zrobioneMin: min };
  // Wizyta bez ćwiczeń kończy się jednym zapisem: nie ma chwili, w której rekord mówi „ćwiczenia”, a pozycji brak.
  if (!w.pozycje.length) { zamknij(w, { rozgrzewka }); return; }
  popraw(w, { rozgrzewka, roboczy: { ...w.roboczy, faza: 'cw' } });
  // Na walking padzie już się maszeruje, więc komunikat mówi tylko o zwolnieniu; liczba minut ta sama co na ekranie.
  toast((w.rozgrzewka.co === 'Walking pad' ? 'Zwolnij na ' : 'Zwolnij do marszu na ') + schlodzenieMin(w) + ' min');
  zmiana();
}
/** Ile minut marszu po bieżni: z planu wizyty (L1 i L2 mają 2–3 min), a gdy plan nie podaje, ogólna zasada 1–2 min. */
export function schlodzenieMin(w) { return w.schlodzenie && w.schlodzenie.minuty ? zakres(w.schlodzenie.minuty) : '1–2'; }

// ---------- zapis serii ----------
/** Minus albo plus przy ciężarze albo powtórzeniach. Krok ciężaru: 2,5 kg albo 1 otwór; czasu: 5 s. */
export function krok(pole, d) {
  const w = aktywna(); if (!w) return;
  const c = biezaca(w), v = wartosci(w), e = { ...w.roboczy.edycja };
  if (pole === 'obciazenie') e.obciazenie = Math.max(0, (v.obciazenie == null ? 0 : v.obciazenie) + d * (v.jednostka === 'otwor' ? 1 : 2.5));
  else e.ile = Math.max(c.czas ? 5 : 1, v.ile + d * (c.czas ? 5 : 1));
  roboczy(w, { edycja: e }); zmiana();
}
/** Wpisuje wartość wprost (klawiatura w arkuszu korekty). Pole: 'obciazenie' albo 'ile'; null czyści wpis. */
export function ustawWartosc(pole, wartosc) {
  const w = aktywna(); if (!w) return;
  const e = { ...w.roboczy.edycja };
  if (wartosc == null) delete e[pole]; else e[pole] = wartosc;
  roboczy(w, { edycja: e }); zmiana();
}
export function ustawJednostke(jednostka) {
  const w = aktywna(); if (!w) return;
  roboczy(w, { edycja: { ...w.roboczy.edycja, jednostka } }); zmiana();
}
/** Ile milisekund po zmianie układu ekranu (start albo koniec przerwy) dotknięcia są ignorowane. Przycisk „Zrobione”
 *  i przyciski przerwy zajmują to samo miejsce, więc dotknięcie wymierzone w jeden mogłoby trafić w drugi. */
const OCHRONA_MS = 650;
/** Zapisuje bieżącą serię i uruchamia przerwę. Zwraca 'ok', 'brak-ciezaru' (pierwszy raz na maszynie: trzeba wpisać
 *  ciężar) albo 'pominieto' (nic do zapisania albo dotknięcie tuż po końcu przerwy). */
export function zapiszSerie() {
  let w = aktywna(); if (!w) return 'pominieto';
  const idx = biezacyIdx(w), c = biezaca(w), v = wartosci(w), n = seriePozycji(w, idx).length;
  if (n >= c.serie || w.roboczy.przerwa) return 'pominieto';
  if (w.roboczy.koniecO && teraz() - w.roboczy.koniecO < OCHRONA_MS) return 'pominieto';
  if (!c.bezObc && v.obciazenie == null) return 'brak-ciezaru';
  przygotujDzwiek();
  const t = teraz(), s = {
    id: noweId(), wizytaId: w.id, dzien: w.dzien, sesja: w.sesja, tydzien: w.tydzien, poziom: w.poziom, pozycja: idx,
    cwiczenie: c.id, wariant: c.wariant, zamiennikZa: planowa(c) ? null : c.plan.id, nr: n + 1,
    obciazenie: c.bezObc ? null : v.obciazenie, jednostka: v.jednostka,
    powtorzenia: c.czas ? null : v.ile, sekundy: c.czas ? v.ile : null, rir: c.rir, rirWpisany: false, czas: t,
    plan: w.plan || '1-4', miejsce: w.miejsce || null, slot: c.slot || null,
    ...(c.slot ? { kategoria: c.kategoria, blok: w.blok, tydzienBloku: w.tydzienBloku, trybTygodnia: w.trybTygodnia } : {}),
  };
  zapisz('serie', s);
  const rob = { ...w.roboczy, ost: { pozycja: idx, seriaId: s.id }, edycja: c.bezObc ? {} : { obciazenie: v.obciazenie, jednostka: v.jednostka }, blysk: false };
  const para = superseriaPoSerii(w.pozycje, idx, (i) => seriePozycji(w, i).length, !!w.roboczy.bezSuperserii), kPary = para ? w.kolej.indexOf(para.idx) : -1;
  if (kPary >= 0) {
    // Superseria: po tej serii idzie seria drugiego ćwiczenia pary. Ekran od razu należy do niego, a przerwa trwa.
    if (!seriePozycji(w, para.idx).length) toast('Superseria: serie na zmianę z: ' + mala(nazwa(w.pozycje[para.idx])), 3200);
    rob.i = kPary; rob.edycja = {}; rob.przerwa = { do: t + para.przerwa * 1000, razem: para.przerwa, przejscie: true };
  } else if (n + 1 < c.serie) rob.przerwa = { do: t + c.przerwa * 1000, razem: c.przerwa, przejscie: false };
  else {
    // Ostatnia seria ćwiczenia: ekran od razu należy do następnego, a przerwa trwa. Dzięki temu „Zajęta?”, film
    // i ustawienie dotyczą maszyny, do której właśnie idziesz.
    popraw(w, { roboczy: rob }); w = swiezy(w);
    const k = nastepnyK(w);
    if (k >= 0) { rob.i = k; rob.edycja = {}; rob.przerwa = { do: t + c.przerwa * 1000, razem: c.przerwa, przejscie: true }; toast('Dalej: ' + nazwa(w.pozycje[w.kolej[k]])); }
    else rob.przerwa = null;
  }
  const l = licznik(w);
  popraw(w, { roboczy: rob, zr: l.zr, ws: l.ws }); zmiana();
  return 'ok';
}
/** RIR dotyczy ostatnio zapisanej serii. */
export function ustawRir(n) {
  const w = aktywna() || doPodsumowania(); if (!w || !w.roboczy.ost) return;
  zmien('serie', w.roboczy.ost.seriaId, { rir: n, rirWpisany: true }); zmiana();
}
/** Cofa ostatnio zapisaną serię i wraca do jej ćwiczenia z tymi samymi wartościami. */
export function cofnijSerie() {
  const w = aktywna(); if (!w || !w.roboczy.ost) return;
  const s = dane.serie.find((x) => x.id === w.roboczy.ost.seriaId); if (!s) return;
  usun('serie', s.id);
  const zostaly = seriePozycji(w, s.pozycja), poprzednia = zostaly[zostaly.length - 1];
  const l = licznik(w);
  popraw(w, {
    zr: l.zr, ws: l.ws,
    roboczy: { ...w.roboczy, i: w.kolej.indexOf(s.pozycja), przerwa: null, blysk: false, ost: poprzednia ? { pozycja: s.pozycja, seriaId: poprzednia.id } : null,
      edycja: s.jednostka === 'brak' ? { ile: s.sekundy != null ? s.sekundy : s.powtorzenia } : { obciazenie: s.obciazenie, jednostka: s.jednostka, ile: s.sekundy != null ? s.sekundy : s.powtorzenia } },
  });
  toast('Cofnięto zapis serii');
}

// ---------- przerwa ----------
/** Przerwa zaczęła się przed chwilą: dotknięcie mogło być drugim stuknięciem w „Zrobione”. */
function swiezaPrzerwa(p) { return teraz() - (p.do - p.razem * 1000) < OCHRONA_MS; }
export function plus15() { const w = aktywna(), p = w && w.roboczy.przerwa; if (p && !swiezaPrzerwa(p)) { roboczy(w, { przerwa: { ...p, do: p.do + 15000, razem: p.razem + 15 } }); zmiana(); } }
export function pominPrzerwe() { const w = aktywna(), p = w && w.roboczy.przerwa; if (p && !swiezaPrzerwa(p)) { roboczy(w, { przerwa: null, koniecO: teraz() }); zmiana(); } }
/** Wołane przez zegar aplikacji, gdy czas przerwy minął. */
export function koniecPrzerwy() {
  const w = aktywna(); if (!w || !w.roboczy.przerwa) return;
  roboczy(w, { przerwa: null, blysk: true, koniecO: teraz() });
  sygnal(); toast('Koniec przerwy');
  setTimeout(() => { const x = aktywna(); if (x && x.roboczy.blysk) { roboczy(x, { blysk: false }); zmiana(); } }, 3000);
}

// ---------- poruszanie się po wizycie ----------
function idzDo(w, k, pola = {}) { return roboczy(w, { i: k, edycja: {}, ...pola }); }
export function dalej() { const w = aktywna(); if (!w) return; const k = nastepnyK(w); if (k >= 0) { idzDo(w, k, { przerwa: null }); zmiana(); } }
export function skocz(k) { const w = aktywna(); if (!w) return; idzDo(w, k, { przerwa: null }); stan.arkusz = null; zmiana(); }
/** „Zrób później”: bieżące ćwiczenie idzie na koniec kolejki, ekran przechodzi do pierwszego niezrobionego innego. Przerwa biegnie dalej. */
export function zrobPozniej() {
  const w = aktywna(); if (!w) return;
  const idx = biezacyIdx(w), kolej = w.kolej.filter((x) => x !== idx).concat(idx), n = kolej.length;
  let znal = -1;
  for (let k = 0; k < n; k++) { const p = (w.roboczy.i + k) % n; if (kolej[p] !== idx && seriePozycji(w, kolej[p]).length < w.pozycje[kolej[p]].serie) { znal = p; break; } }
  const i = znal >= 0 ? znal : kolej.indexOf(idx);
  // Ćwiczenie z superserii odłożone na później: para idzie już zwykłymi seriami, żeby aplikacja nie odsyłała do zajętego sprzętu.
  popraw(w, { kolej, roboczy: { ...w.roboczy, i, edycja: {}, bezSuperserii: w.roboczy.bezSuperserii || !!w.pozycje[idx].superseria } });
  stan.arkusz = null;
  toast('Przesunięte na koniec wizyty. Teraz: ' + nazwa(w.pozycje[kolej[i]]));
}
/** Zamiana ćwiczenia na odpowiednik („T02:maszyna”), parę („T13:maszyna+T14:maszyna”) albo powrót do planu („plan”). */
export function zamien(arg) {
  const w = aktywna(); if (!w) return;
  const idx = biezacyIdx(w), c = biezaca(w), wariantPlanu = ustawieniaPlanu().wariant;
  let pozycje = w.pozycje.slice(), kolej = w.kolej.slice(), komunikat;
  if (arg === 'plan') {
    if (!c.plan) return;
    // Druga połowa pary znika z kolejki, jeśli nie ma jeszcze zapisanych serii.
    if (c.para != null && !seriePozycji(w, c.para).length) kolej = kolej.filter((k) => k !== c.para);
    pozycje[idx] = { ...c.plan, plan: null };
    komunikat = 'Wracasz do planu: ' + nazwa(pozycje[idx]);
  } else {
    const opcje = arg.split('+'), n = pozycjaZamiennika(stan.plan, c, opcje[0], opcje.length > 1, w.poziom, wariantPlanu);
    pozycje[idx] = n;
    for (let i = 1; i < opcje.length; i++) {
      const d = { ...pozycjaZamiennika(stan.plan, c, opcje[i], true, w.poziom, wariantPlanu), plan: n.plan, dodane: true };
      pozycje.push(d); n.para = pozycje.length - 1; kolej.splice(kolej.indexOf(idx) + i, 0, pozycje.length - 1);
    }
    komunikat = 'Zamieniono na: ' + opcje.map((z) => { const p = z.split(':'); return nazwa({ id: p[0], wariant: p[1] }); }).join(' i ');
  }
  popraw(w, { pozycje, kolej, ws: kolej.reduce((a, i) => a + pozycje[i].serie, 0), roboczy: { ...w.roboczy, i: kolej.indexOf(idx), edycja: {} } });
  stan.arkusz = null;
  toast(komunikat);
}

/** Wersja skrócona wizyty lekkiej: plan dopuszcza w niej dead bug zamiast pierwszego ćwiczenia. */
export function skroconaLekka(w) { return w.tryb === 'skrot' && w.rodzaj === 'lekka'; }
/** Klucz ustawienia z zapamiętanym zamiennikiem domowym pozycji planu 1–4. */
export function kluczDomowy(c) { return 'wdom:' + kluczPamieci(c); }
/** Plan 1–4 w domu: zamiana bieżącego ćwiczenia na zamiennik domowy z tego samego wiersza planu albo powrót do wersji
 *  z planu („T33:drazek”). Działa na tę wizytę; zapisane serie zostają, a liczba serii i przerwa się nie zmieniają. */
export function zamienDomowy(kluczNowego) {
  const w = aktywna(); if (!w) return;
  const idx = biezacyIdx(w), n = pozycjaZamiennikaDomowego(stan.plan, biezaca(w), kluczNowego, w.poziom, { tryb: w.tryb, skroconaL: skroconaLekka(w) });
  if (!n) return;
  const pozycje = w.pozycje.slice(); pozycje[idx] = n;
  popraw(w, { pozycje, roboczy: { ...w.roboczy, edycja: {} } });
  stan.arkusz = null;
  toast('Zamieniono na: ' + mala(nazwa(n)));
}
/** Zapamiętuje bieżące ćwiczenie jako stałe dla tej pozycji sesji w domu (np. negatywy zamiast podciągania, dopóki
 *  podciąganie nie wychodzi) albo cofa zapamiętanie: wtedy następnym razem wraca wersja z planu. */
export function zapamietajDomowy(wlacz) {
  const w = aktywna(); if (!w) return;
  const c = biezaca(w); if (!c.dom || (wlacz && !daSieZapamietac(stan.plan, c))) return;
  // Wersja z planu jest domyślna, więc „zapamiętanie” jej to po prostu usunięcie wcześniejszego wyboru.
  const pierwsza = opcjeDomowe(stan.plan, c)[0], zPlanu = !!pierwsza && pierwsza.id + ':' + pierwsza.wariant === c.id + ':' + c.wariant;
  if (wlacz && !zPlanu) { zapiszUstawienie(kluczDomowy(c), c.id + ':' + c.wariant); toast('Zapamiętane dla tej sesji w domu: ' + mala(nazwa(c))); }
  else { usunUstawienie(kluczDomowy(c)); toast('Następnym razem wraca wersja z planu'); }
  zmiana();
}
/** Klucz ustawienia z zapamiętanym wariantem slotu: osobno dla sesji i miejsca (siłownia, dom). */
export function kluczWariantu(w, c) { return 'w516:' + w.sesja516 + ':' + c.slot + ':' + w.miejsce; }
/** Plan 5–16: zamiana bieżącego ćwiczenia na inny wariant tego samego slotu („T29:lawka-skos”). Działa na tę wizytę;
 *  zapisane serie zostają, a liczba serii i RIR się nie zmieniają. */
export function zamienWariant(kluczNowego) {
  const w = aktywna(); if (!w || !stan.plan516 || !w.sesja516) return;
  const idx = biezacyIdx(w), n = pozycjaWariantu(stan.plan516, stan.plan, w.sesja516, { blok: w.blok, tb: w.tydzienBloku }, w.miejsce, biezaca(w), kluczNowego, { tryb: w.tryb });
  if (!n) return;
  const pozycje = w.pozycje.slice(); pozycje[idx] = n;
  popraw(w, { pozycje, roboczy: { ...w.roboczy, edycja: {} } });
  stan.arkusz = null;
  toast('Wariant: ' + nazwa(n));
}
/** Zapamiętuje bieżący wariant jako stały dla tej sesji w tym miejscu (plan każe trzymać wariant w obrębie bloku) albo
 *  cofa zapamiętanie: wtedy następnym razem wraca wariant z planu. */
export function zapamietajWariant(wlacz) {
  const w = aktywna(); if (!w || !w.sesja516) return;
  const c = biezaca(w); if (!c.slot) return;
  if (wlacz) { zapiszUstawienie(kluczWariantu(w, c), c.id + ':' + c.wariant); toast('Zapamiętane dla tej sesji: ' + mala(nazwa(c))); }
  else { usunUstawienie(kluczWariantu(w, c)); toast('Następnym razem wraca wariant z planu'); }
  zmiana();
}
/** Ile sekund potrwa przerwa po zapisaniu bieżącej serii. W superserii zależy od tego, które ćwiczenie pary jest następne. */
export function przerwaPoSerii(w) {
  const idx = biezacyIdx(w), para = superseriaPoSerii(w.pozycje, idx, (i) => seriePozycji(w, i).length, !!w.roboczy.bezSuperserii);
  return para ? para.przerwa : biezaca(w).przerwa;
}

// ---------- koniec ----------
/** Kończy wizytę. Stan liczy się z zapisanych serii, nie z pozycji na liście. */
export function zakoncz() { const w = aktywna(); if (w) zamknij(w); }
function zamknij(w, pola = {}) {
  const l = licznik(w), skrocona = w.tryb === 'skrot' || w.tryb === 'bieznia';
  const koncowy = l.zr < l.ws ? 'niepelna' : skrocona ? 'skrocona' : 'pelna';
  popraw(w, { ...pola, stan: koncowy, koniec: teraz(), zr: l.zr, ws: l.ws, roboczy: { ...w.roboczy, faza: 'koniec', przerwa: null, blysk: false } });
  zwolnijEkran(); stan.arkusz = null;
  stan.ui = { ...stan.ui, poWizycie: w.id };
  idz('po');
}
/** Wizyta, której dotyczy ekran podsumowania: właśnie zakończona (także wtedy, gdy skończyła się po 4:00, czyli należy
 *  do poprzedniego dnia planu), a gdy takiej nie ma, dzisiejsza skończona. */
export function doPodsumowania() {
  const id = stan.ui.poWizycie, wskazana = id ? dane.wizyty.find((x) => x.id === id) : null;
  // „Właśnie zakończona” znaczy: w ciągu ostatnich trzech godzin. Później podsumowanie wraca do wizyty dzisiejszego dnia.
  const swieza = wskazana && wskazana.koniec && teraz() - wskazana.koniec < 3 * 36e5 ? wskazana : null;
  const w = swieza || wizytaDnia();
  return w && w.stan !== 'w-toku' && w.stan !== 'odpoczynek' ? w : null;
}
/** Wizyta, której dotyczy „Usuń zapis tej wizyty”: ta w toku, a gdy jej nie ma, ta z podsumowania. */
export function doUsuniecia() { return aktywna() || doPodsumowania(); }
/** Wraca do skończonej wizyty dzisiejszego dnia (np. zakończonej za wcześnie). */
export function wznow() {
  const w = doPodsumowania(); if (!w || aktywna()) return;
  popraw(w, { stan: 'w-toku', koniec: null, roboczy: { ...w.roboczy, faza: 'cw', przerwa: null } });
  const x = swiezy(w), k = zrobiona(x, biezacyIdx(x)) ? nastepnyK(x) : x.roboczy.i;
  if (k >= 0) idzDo(x, k);
  blokadaEkranu().then((ok) => ustaw({ blokadaEkranu: ok }));
  idz('sesja');
}
/** Usuwa dzisiejszą wizytę razem z seriami. Wołane dopiero po drugim, potwierdzającym dotknięciu. */
export function usunDzisiejsza() {
  const w = doUsuniecia(); if (!w) return;
  usunWizyte(w.id); zwolnijEkran(); stan.arkusz = null;
  stan.ui = { ...stan.ui, poWizycie: null };
  toast('Zapis wizyty usunięty'); idz('dzis');
}
/** Cofa „Odpoczywam dziś”: usuwa wpis odpoczynku, więc dzień wraca do tego, co wynika z planu i oceny porannej. */
export function cofnijOdpoczynek() {
  const w = wizytaDnia(); if (!w || w.stan !== 'odpoczynek') return;
  usunWizyte(w.id);
  toast('Odpoczynek cofnięty');
}
/** Odpoczynek dozwolony przez regułę oceny porannej: dzień jest zaliczony bez wizyty. */
export function odpoczynekZReguly() {
  const p = planNaDzis(); if (!p.odpoczynekDozwolony || wizytaDnia()) return;
  const t = teraz();
  zapisz('wizyty', { id: noweId(), dzien: p.dzien, sesja: p.sesjaId, nazwa: p.nazwa, rodzaj: 'odpoczynek', kolejka: null, zaplanowana: p.zaplanowana, tydzien: p.tydzien, poziom: p.poziom, tryb: p.tryb, korekta: p.korekta.rodzaj, zReguly: true, naZadanie: false, plan: p.generacja, miejsce: null, stan: 'odpoczynek', start: t, koniec: t, rozgrzewka: null, schlodzenie: null, pozycje: [], kolej: [], zr: 0, ws: 0, roboczy: { faza: 'koniec', i: 0, edycja: {}, przerwa: null, ost: null, blysk: false } });
  toast('Dzień zaliczony: odpoczynek z reguły'); zmiana();
}
/** Wizyty zostawione „w toku” z poprzednich dni są domykane przy starcie aplikacji: stan z zapisanych serii, koniec w chwili ostatniej serii. */
export function domknijZalegle() {
  const d = dzis(), t = teraz();
  for (const w of dane.wizyty.filter((x) => x.stan === 'w-toku' && x.dzien < d)) {
    const s = serieWizyty(w), l = licznik(w), skrocona = w.tryb === 'skrot' || w.tryb === 'bieznia';
    const koniec = s.length ? Math.max(...s.map((x) => x.czas)) : w.start;
    // Wizyta, która trwa przez granicę doby (4:00), nie jest zaległa: zaległa to taka, w której od 3 godzin nic się nie dzieje.
    if (t - koniec < 3 * 36e5) continue;
    popraw(w, { stan: l.zr < l.ws || (!l.ws && !(w.rozgrzewka && w.rozgrzewka.zrobioneMin)) ? 'niepelna' : skrocona ? 'skrocona' : 'pelna', koniec, zr: l.zr, ws: l.ws, roboczy: { ...w.roboczy, faza: 'koniec', przerwa: null, blysk: false } });
  }
}

// ---------- ocena poranna ----------
export function ocenaDnia(dzien = dzis()) { return dane.oceny.find((o) => o.dzien === dzien) || null; }
export function zapiszOcene(pola) {
  const d = dzis(), jest = ocenaDnia(d) || { dzien: d, ocena: null, flaga: false, masa: null };
  zapisz('oceny', { ...jest, ...pola, czas: teraz() }); zmiana();
}
