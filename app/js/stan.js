// Stan interfejsu: który ekran, jaki arkusz, komunikat. Dane (wizyty, serie, oceny) leżą w baza/magazyn.js.
// Każda zmiana stanu kończy się wywołaniem zmiana(), które zleca jedno odświeżenie ekranu.

export const stan = {
  gotowe: false,          // dane planu i baza są wczytane
  blad: null,             // błąd startu aplikacji: { rodzaj: 'pliki' | 'baza', tekst }
  plan: null,             // data/plan.json (ze spisem wariantów sprzętowych rozszerzonym o warianty planu 5–16)
  plan516: null,          // data/plan-5-16.json: plan na tygodnie 5–16
  karty: {},              // karty ćwiczeń po identyfikatorze (T01…)
  filmy: {},              // data/filmy.json
  ekran: 'dzis',          // z adresu: dzis, sesja, po, regularnosc, postep, cwiczenia, ustawienia, start, instalacja
  parametr: null,         // dalsza część adresu, np. identyfikator ćwiczenia
  arkusz: null,           // otwarty arkusz: { typ, … }
  toast: null,            // krótki komunikat na górze ekranu
  wersja: null,           // wersja aplikacji z wersja.json
  nowaWersja: false,      // service worker pobrał nowszą wersję
  wPrzegladarce: false,   // aplikacja otwarta w karcie Safari, a nie z ekranu głównego
  podglad: false,         // podgląd w aplikacji Claude (artefakt): bez filmu w oknie, aparatu, kopii do pliku i pracy bez sieci
  blokadaEkranu: null,    // true: ekran nie zgaśnie; false: telefon odmówił; null: nie próbowano
  bladZapisu: false,      // zapis do bazy się nie udaje i czeka na naprawę (ostrzeżenie widać na każdym ekranie)
  bezSieciGotowe: false,  // komplet plików jest w pamięci telefonu, więc aplikacja uruchomi się bez sieci
  ui: {},                 // drobny stan ekranów, np. czy otwarta jest edycja oceny porannej
};

let sluchacz = () => {}, zlecone = false, toastId = null;
/** Aplikacja podaje tu funkcję, która rysuje ekran. */
export function ustawOdswiezanie(fn) { sluchacz = fn; }
/** Zleca odświeżenie ekranu. Kilka zmian w jednym zdarzeniu daje jedno rysowanie. */
export function zmiana() {
  if (zlecone) return;
  zlecone = true;
  queueMicrotask(() => { zlecone = false; sluchacz(); });
}
/** Zmienia pola stanu i odświeża ekran. */
export function ustaw(pola) { Object.assign(stan, pola); zmiana(); }
/** Zmienia drobny stan ekranu (stan.ui). */
export function ustawUi(pola) { stan.ui = { ...stan.ui, ...pola }; zmiana(); }

/** Bieżąca chwila. Jedno miejsce, z którego aplikacja bierze czas. */
export function teraz() { return Date.now(); }

export function toast(tekst, ms = 2400) {
  stan.toast = { tekst, id: Date.now() };
  clearTimeout(toastId);
  toastId = setTimeout(() => { stan.toast = null; zmiana(); }, ms);
  zmiana();
}
/** Otwiera arkusz. Drobny stan poprzedniego arkusza (wpisywana liczba, włączony film) jest przy tym czyszczony. */
export function otworzArkusz(arkusz) { stan.arkusz = { ...arkusz, otwarty: teraz() }; stan.ui = { ...stan.ui, klaw: null, film: null }; zmiana(); }
export function zamknijArkusz() { if (stan.arkusz) { stan.arkusz = null; zmiana(); } }

/** Nawigacja przez adres: #/dzis, #/cwiczenia/T01. Przycisk „wstecz” i gest cofania działają same. */
export function idz(sciezka, { zastap = false } = {}) {
  const cel = '#/' + sciezka;
  if (location.hash === cel) { zAdresu(); return; }
  if (zastap) location.replace(cel); else location.hash = cel;
}
export function zAdresu() {
  const cz = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean);
  stan.ekran = cz[0] || 'dzis'; stan.parametr = cz[1] ? decodeURIComponent(cz[1]) : null; stan.arkusz = null;
  if (stan.ui.kopiaBlad) stan.ui = { ...stan.ui, kopiaBlad: null };       // komunikat o odrzuconym pliku kopii dotyczy ekranu, na którym powstał
  zmiana();
}
