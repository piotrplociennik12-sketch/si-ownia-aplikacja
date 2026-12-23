// Regularność: jaki stan ma dzień w siatce. W punkcie kontrolnym 2A liczy się tylko bieżący tydzień;
// passa, 12 tygodni i ekran powrotu dochodzą w kroku B1 i korzystają z tych samych kodów.
//
// Kody kratki (te same litery co klasy .cell.s-… w stylach):
//   F wizyta pełna, P niepełna, S wersja skrócona, W dom albo walking pad, Z odpoczynek z reguły,
//   M dzień opuszczony, R wolne z planu, 'pre' dzień sprzed pierwszego uruchomienia aplikacji, '' dzień przed nami.

import { typDnia } from './harmonogram.js';
import { poniedzialek, dodajDni } from './czas.js';
import { aktywny516, sesjaDnia516, rdzenDzienPozniej } from './plan516.js';

export const ZALICZONE = new Set(['F', 'P', 'S', 'W', 'Z']);

/** Czy w czasie wizyty cokolwiek zrobiono: choć jedna seria albo potwierdzona bieżnia czy walking pad. */
export function cosZrobiono(w) { return w.zr > 0 || !!(w.rozgrzewka && w.rozgrzewka.zrobioneMin); }

/** Kod kratki dla wizyty. Wizyta w toku i wizyta, w której nic nie zrobiono, nie dają kratki. */
export function kodWizyty(w) {
  if (!w || w.stan === 'w-toku') return null;
  if (w.stan === 'odpoczynek') return 'Z';
  if (!cosZrobiono(w)) return null;
  if (w.stan === 'niepelna') return 'P';
  if (w.stan === 'skrocona') return 'S';
  // Sesja zrobiona w domu (Dom D, zamiennik wizyty L, sesja planu 5–16 z wariantami domowymi) i walking pad mają jeden stan.
  if (w.rodzaj === 'dom' || w.rodzaj === 'chod' || w.miejsce === 'dom') return 'W';
  return 'F';
}
const WAGA = { F: 5, W: 4, S: 3, P: 2, Z: 1 };
/** Wizyta, która daje dniowi kratkę (gdy danego dnia jest kilka zapisów, wygrywa pełniejszy). */
export function wizytaDniaDoSiatki(dane, dzien) {
  let naj = null, kod = null;
  for (const w of dane.wizyty) {
    if (w.dzien !== dzien) continue;
    const k = kodWizyty(w);
    if (k && (!kod || WAGA[k] > WAGA[kod])) { naj = w; kod = k; }
  }
  return naj ? { wizyta: naj, kod } : null;
}
/** Stan dnia w siatce. `dzis` to bieżący dzień planu, `pierwszyDzien` to dzień pierwszego uruchomienia aplikacji,
 *  `opcje.p516` to dane planu 5–16 (bez nich każdy dzień liczy się z planu 1–4). */
export function kodDnia(plan, ustawienia, dane, dzien, dzis, pierwszyDzien, opcje = {}) {
  const z = wizytaDniaDoSiatki(dane, dzien);
  if (z) return z.kod;
  if (pierwszyDzien && dzien < pierwszyDzien) return 'pre';
  if (opcje.p516 && aktywny516(ustawienia, dzien)) {
    // Plan 5–16: dzień bez sesji ma opcjonalny walking pad (jak niedziela planu podstawowego). Dzień sesji rdzenia jest
    // dniem przerwy, gdy rdzeń zrobiono dzień wcześniej, i nie jest opuszczony, gdy zrobiono go dzień później w dniu bez sesji.
    if (dzien >= dzis) return '';
    return bezSesji516(opcje.p516, ustawienia, dane, dzien) || rdzenDzienPozniej(opcje.p516, ustawienia, dane, dzien) ? 'R' : 'M';
  }
  const typ = typDnia(plan, ustawienia.wariant, dzien);
  if (typ === 'wolne') return 'R';
  if (dzien >= dzis) return '';
  return typ === 'chod-lub-wolne' ? 'R' : 'M';
}
/** Dzień planu 5–16 bez sesji: z trybu tygodnia, po sesji rdzenia zrobionej dzień wcześniej (gdy nie było czego przejąć
 *  z poprzedniego dnia) albo z wyboru właściciela. Wybór (ustawienia.dniBezSesji) liczy się tylko w dniu, na który po
 *  wcześniejszej sesji rdzenia przeszła wczorajsza wizyta lekka albo dodatek; inaczej wpis niczego nie zmienia. */
function bezSesji516(p516, ustawienia, dane, dzien) {
  const s = sesjaDnia516(p516, ustawienia, dane, dzien);
  return s.typ === 'brak' || (s.zamiastRdzenia && (ustawienia.dniBezSesji || []).includes(dzien));
}
/** Czy plan przewiduje na ten dzień wizytę (sesję, wizytę lekką albo walking pad). Dzień wolny i dzień „do wyboru”
 *  (niedziela planu podstawowego, dzień bez sesji w planie 5–16) nie są planowe: liczą się dopiero, gdy coś w nich zrobiono. */
export function dzienPlanowy(plan, ustawienia, dane, dzien, opcje = {}) {
  if (opcje.p516 && aktywny516(ustawienia, dzien)) return !bezSesji516(opcje.p516, ustawienia, dane, dzien);
  const typ = typDnia(plan, ustawienia.wariant, dzien);
  return typ !== 'wolne' && typ !== 'chod-lub-wolne';
}
/** Licznik „ten tydzień”: ile dni zaliczono i na ile dni plan przewiduje wizytę. Do planowych dochodzi dzień „do wyboru”,
 *  w którym coś zrobiono, a odpada dzień, który po przesunięciu sesji stał się wolny (kratka „wolne z planu”). */
export function licznikTygodnia(tydz) {
  return { zaliczone: tydz.filter((x) => ZALICZONE.has(x.kod)).length, planowe: tydz.filter((x) => ZALICZONE.has(x.kod) || (x.planowy && x.kod !== 'R')).length };
}
/** Siedem dni tygodnia (poniedziałek–niedziela), w którym leży `dzis`: [{ dzien, kod, planowy }].
 *  Tydzień planu zaczyna się w poniedziałek, więc tydzień kalendarzowy i tydzień planu to te same dni. */
export function tydzienSiatki(plan, ustawienia, dane, dzis, pierwszyDzien, opcje = {}) {
  const pon = poniedzialek(dzis);
  return Array.from({ length: 7 }, (_, i) => {
    const d = dodajDni(pon, i);
    return { dzien: d, kod: kodDnia(plan, ustawienia, dane, d, dzis, pierwszyDzien, opcje), planowy: dzienPlanowy(plan, ustawienia, dane, d, opcje) };
  });
}
