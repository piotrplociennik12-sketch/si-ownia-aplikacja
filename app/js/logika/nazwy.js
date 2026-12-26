// Nazwy i cechy ćwiczeń, których nie ma w danych planu. Dane planu (data/*.json) opisują plan ustalony poza repozytorium
// i nie są tu zmieniane; ten plik dodaje tylko to, czego potrzebuje interfejs.

/** Krótkie nazwy do list i nagłówków (pełne nazwy z kart bywają za długie na ekran telefonu). */
export const NAZWY = {
  T01: 'Wyciskanie na maszynie', T02: 'Rozpiętki na maszynie', T03: 'Ściąganie drążka', T04: 'Wiosłowanie siedząc',
  T05: 'Odwrotne rozpiętki', T06: 'Wznosy bokiem', T07: 'Prostowanie ramion na wyciągu', T08: 'Uginanie ramion',
  T09: 'Spięcia brzucha', T10: 'Unoszenie kolan w podporze', T11: 'Pallof press', T12: 'Suwnica',
  T13: 'Prostowanie nóg', T14: 'Uginanie nóg', T15: 'Pompki od podwyższenia', T16: 'Wiosłowanie hantlem',
  T17: 'Prostowanie ramienia nad głową', T18: 'Dead bug', T19: 'Deska bokiem', T20: 'Przysiad z hantlem',
  T21: 'Przyciąganie liny do twarzy', T22: 'Dipy z asystą',
  // Karty planu 5–16.
  T23: 'Pullover z hantlem', T24: 'Odwrotne spięcia brzucha', T25: 'Spięcia brzucha z obciążeniem', T26: 'Pompki wąskie',
  T27: 'Rumuński martwy ciąg', T28: 'Przysiad bułgarski', T29: 'Wyciskanie hantli na skosie', T30: 'Wyciskanie hantli nad głowę',
  T31: 'Wyciskanie hantli na podłodze',
  // Karty wersji domowych (dokument autora planu z 26.12.2026).
  T32: 'Podciąganie na drążku', T33: 'Negatywne podciąganie', T34: 'Dipy na poręczach', T35: 'Prostowanie ramion leżąc',
  T36: 'Unoszenie kolan w zwisie', T37: 'Spacer z kettlebellem', T38: 'Rozciąganie gumy przed sobą', T39: 'Przysiad sissy',
  T40: 'Ślizgowe uginanie nóg', T41: 'Wyciskanie kettlebella nad głowę', T42: 'Martwy ciąg na jednej nodze',
};
/** Nazwy wariantów, w których krótka nazwa wprowadzałaby w błąd (np. „Rozpiętki na maszynie” na bramie). */
export const NAZWY_WARIANTOW = {
  'T02:brama': 'Rozpiętki na bramie', 'T01:talerze-skos': 'Wyciskanie na maszynie na talerze', 'T03:talerze': 'Ściąganie na maszynie na talerze',
  'T09:wyciag-kleczac': 'Spięcia brzucha na wyciągu', 'T06:wyciag': 'Wznosy bokiem na wyciągu', 'T06:hantle': 'Wznosy bokiem z hantlami',
  // Plan 5–16: karta T15 to „pompki od podwyższenia”, a slot klatki używa jej na podłodze; T31 ma dwa ruchy na jednej karcie.
  'T15:podloga': 'Pompki na podłodze', 'T15:pauza-2s': 'Pompki z pauzą na dole', 'T31:rozpietki': 'Rozpiętki na podłodze',
  // Wersje domowe: ta sama karta, inny sprzęt albo ułożenie.
  'T05:hantle': 'Odwrotne rozpiętki z hantlami', 'T06:lezac': 'Wznosy bokiem leżąc', 'T08:hantle': 'Uginanie ramion z hantlami',
  'T08:mlotkowy': 'Uginanie ramion młotkowe', 'T10:wieza': 'Unoszenie kolan na wieży', 'T11:guma': 'Pallof press z gumą',
  'T16:kettlebell': 'Wiosłowanie kettlebellem', 'T20:kettlebell': 'Przysiad z kettlebellem', 'T25:nogi-krzeslo': 'Spięcia brzucha, nogi na krześle',
};
/** Moduł „Ramiona” łączy dwie funkcje, więc zamiennik musi mieć tę samą (triceps nie zamienia się w biceps). */
export const FUNKCJA = { T07: 'triceps', T22: 'triceps', T17: 'triceps', T08: 'biceps' };
/** Ćwiczenia bez dokładanego ciężaru: zapisuje się same powtórzenia albo sekundy. W domu dochodzą ćwiczenia z masą ciała
 *  na drążku i poręczach, przysiad sissy, ślizgowe uginanie nóg i rozciąganie gumy. */
export const BEZ_OBCIAZENIA = new Set(['T10', 'T15', 'T18', 'T19', 'T24', 'T26', 'T32', 'T33', 'T34', 'T36', 'T38', 'T39', 'T40']);
/** Warianty bez dokładanego ciężaru w ćwiczeniu, które na siłowni go ma (Pallof press na wyciągu a z krótką gumą). */
const WARIANTY_BEZ_OBCIAZENIA = new Set(['T11:guma']);
/** Czy w tym wariancie zapisuje się same powtórzenia albo sekundy. */
export function bezObciazenia(id, wariant) { return BEZ_OBCIAZENIA.has(id) || WARIANTY_BEZ_OBCIAZENIA.has(id + ':' + wariant); }
/** Warianty robione stroną po stronie: zapis serii mówi wtedy „na stronę”. */
export const NA_STRONE = new Set(['T06:wyciag', 'T06:hantel-jednoracz', 'T08:hantel-jednoracz', 'T16:hantel', 'T16:oparcie-lawka', 'T05:hantel-dom',
  'T11:wyciag', 'T18:mata', 'T19:mata', 'T28:silownia', 'T28:dom',
  // wersje domowe z dokumentu autora planu
  'T06:lezac', 'T11:guma', 'T16:kettlebell', 'T37:kettlebell', 'T41:kettlebell', 'T42:kettlebell']);
/** Warianty sprzętowe bez maszyny i bez regulacji: mata, blat, hantle. Dla nich nie ma ustawienia ani zdjęcia. */
const BEZ_MASZYNY = new Set(['mata', 'blat', 'krzeslo', 'podloga', 'hantel', 'hantle', 'hantel-jednoracz', 'hantel-dom',
  // plan 5–16: wolne ciężary i podłoga; ławka skośna i ławka z oparciem mają ustawienie (kąt), więc ich tu nie ma
  'pauza-2s', 'oparcie-lawka', 'silownia', 'dom', 'wyciskanie', 'rozpietki',
  // wersje domowe: kettlebell, drążek i poręcze wieży, krótka guma, ułożenie ciała
  'kettlebell', 'nogi-krzeslo', 'podchwyt', 'drazek', 'porecze', 'guma', 'podparcie', 'lezac', 'mlotkowy', 'wieza']);
export function maMaszyne(c) { return !BEZ_MASZYNY.has(c.wariant); }
/** Ćwiczenia planu 5–16 robione w leżeniu albo w podporze: po nich też przypomnienie o powolnym wstawaniu.
 *  Plan 5–16 pomija uwagi o bezpieczeństwie; zasada „z ławki, maszyny i podłogi wstawaj powoli” pochodzi z planów 1–4. */
export const WOLNE_WSTAWANIE_516 = new Set(['T23', 'T24', 'T25', 'T26', 'T29', 'T31']);
/** Partie, przed których pierwszym ćwiczeniem idzie seria rozgrzewkowa (założenie 8 z 15.12.2026): klatka, plecy, nogi. */
export const MODULY_Z_ROZGRZEWKA = new Set(['M1', 'M2', 'M3', 'M7']);

/** Tekst z planu, w którym ćwiczenia są podane numerami kart („gdy T32 wychodzi na mniej niż 3 powtórzenia”), z nazwami
 *  zamiast numerów. */
export function zNazwami(tekst) { return String(tekst).replace(/T\d\d/g, (id) => (NAZWY[id] ? NAZWY[id].charAt(0).toLowerCase() + NAZWY[id].slice(1) : id)); }
/** Nazwa ćwiczenia w wariancie sprzętowym. */
export function nazwa(c) { return NAZWY_WARIANTOW[c.id + ':' + c.wariant] || NAZWY[c.id] || c.id; }
/** Opis wariantu sprzętowego z danych planu, np. „maszyna na stos”. */
export function nazwaWariantu(plan, id, klucz) {
  const w = (plan.warianty[id] || []).find((x) => x.klucz === klucz);
  return w ? w.nazwa : '';
}
/** Ćwiczenia, których właściciel nie chce (decyzja z 23.12.2026: „żadnych asyst”). Dane planów zostają takie jak
 *  w dokumentach; aplikacja nie podaje tych kart jako zamienników ani wariantów i nie wymienia ich w bibliotece.
 *  Zapisane wcześniej serie takich ćwiczeń zostają w historii. */
export const WYKLUCZONE = new Set(['T22']);
export function wykluczone(id) { return WYKLUCZONE.has(id); }

/** Punkty kluczowe ćwiczenia w wariancie. Karta może opisywać dwa ruchy (T31: wyciskanie i rozpiętki na podłodze);
 *  drugi ma wtedy własną notatkę „Wykonanie (nazwa wariantu)” i to ona jest jego opisem, a nie kroki pierwszego ruchu. */
export function krokiWariantu(karta, wariant) {
  const wlasne = wykonanieWariantu(karta, wariant);
  return wlasne ? [wlasne.text] : karta.steps;
}
/** Uwagi karty do pokazania przy wariancie: bez tej, która stała się jego punktami kluczowymi (nie powtarza się niżej),
 *  i bez uwagi „Zamiennik”, która wskazuje wyłącznie ćwiczenia wykluczone przez właściciela. */
export function notatkiWariantu(karta, wariant) {
  const wlasne = wykonanieWariantu(karta, wariant);
  const doWykluczonych = (n) => { const karty = String(n.text || '').match(/T\d\d/g); return n.label === 'Zamiennik' && !!karty && karty.every(wykluczone); };
  return (karta.notes || []).filter((n) => n !== wlasne && !doWykluczonych(n));
}
/** Notatka „Wykonanie (nazwa wariantu)” pasująca do klucza wariantu, albo null. */
function wykonanieWariantu(karta, wariant) {
  const bezOgonkow = (t) => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ł/g, 'l').toLowerCase().trim();
  if (!wariant) return null;
  return (karta.notes || []).find((n) => { const m = /^Wykonanie \((.+)\)$/.exec(n.label || ''); return !!m && bezOgonkow(m[1]) === bezOgonkow(wariant); }) || null;
}
/** Jeden spis wariantów sprzętowych dla ekranów: warianty planu 1–4 i te, które dopisał plan 5–16 (bez powtórzeń).
 *  Nie zmienia danych wejściowych. Z `nadpisuj` wariant o tym samym kluczu dostaje nowy opis: tak wchodzą nazwy z wersji
 *  domowych, w których doszedł kettlebell („hantel ciężki” to teraz „kettlebell lub hantel”). */
export function wariantyRazem(warianty14, warianty516, nadpisuj = false) {
  const wynik = { ...warianty14 };
  for (const [id, lista] of Object.entries(warianty516 || {})) {
    const sa = wynik[id] || [], nowe = (k) => lista.find((w) => w.klucz === k);
    wynik[id] = [...sa.map((x) => (nadpisuj && nowe(x.klucz)) || x), ...lista.filter((w) => !sa.some((x) => x.klucz === w.klucz))];
  }
  return wynik;
}
/** Klucz ćwiczenia w wariancie: „T01:maszyna”. */
export function klucz(c) { return c.id + ':' + c.wariant; }
