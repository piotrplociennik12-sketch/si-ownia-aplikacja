// Opis poziomu planu na tygodnie 1–4: skąd wziął się obecny poziom i czego trzeba do awansu.
//
// Reguły są w logika/harmonogram.js i ten plik ich nie zmienia: poziom idzie w górę po tygodniu, w którym wszystkie ciężkie
// sesje zrobiono w całości i nie zaznaczono objawów pogorszenia po wysiłku; inaczej poziom się powtarza, a po poziomie 4
// zostaje 4. Tu te same fakty (`przegladTygodnia`) są ułożone tak, żeby dało się je pokazać: tydzień po tygodniu oraz
// stan bieżącego tygodnia. Czyste funkcje, niczego nie zapisują.
import { przegladTygodnia, ciezkaZrobiona, typDnia } from './harmonogram.js';
import { tydzienPlanu, dodajDni } from './czas.js';
import { aktywny516 } from './plan516.js';
import { dzienWolny, cosZrobiono } from './regularnosc.js';

export const POZIOM_MAKS = 4;

/** Opis poziomu dla tygodnia, w którym leży `dzis`. Zwraca null, gdy poziomów nie ma: w rozruchu i w planie 5–16
 *  (`opcje.p516`). `opcje.pierwszyDzien` (dzień pierwszego uruchomienia aplikacji) oznacza tygodnie sprzed aplikacji.
 *
 *  Wynik: { tydzien, poziom, maks, historia, biezacy }.
 *    historia: tygodnie 1..tydzien-1, każdy { tydzien, poziom, ciezkieZrobione, ciezkiePlan, flaga, awans, sprzedAplikacji },
 *      gdzie sprzedAplikacji to 'caly', 'czesc' albo null.
 *    biezacy: { ciezkieZrobione, ciezkiePlan, flaga, pozostale, zamkniete, stan }
 *      pozostale: dni ciężkich sesji, które są jeszcze przed nami (także dzisiejszy, dopóki wizyta się nie skończyła);
 *      zamkniete: dni ciężkich sesji, których w całości już nie będzie: { dzien, powod }, gdzie powod to 'minal' (dzień
 *        minął albo wizyta skończyła się inaczej), 'sprzed' (dzień sprzed instalacji aplikacji), 'wolny' (zaplanowany dzień
 *        wolny) albo 'regula' (dziś reguła oceny porannej skraca wizytę: `opcje.dzisBezPelnej`);
 *      stan: 'ostatni' (od poniedziałku działa plan 5–16, który nie ma poziomów), 'najwyzszy' (poziom 4),
 *            'flaga' (objawy w tym tygodniu), 'komplet' (wszystkie ciężkie sesje zrobione),
 *            'mozliwy' (komplet jest jeszcze osiągalny), 'brak-sesji' (kompletu już nie będzie). */
export function opisPoziomu(plan, ustawienia, dane, dzis, opcje = {}) {
  if (opcje.p516 && aktywny516(ustawienia, dzis)) return null;
  const tydzien = tydzienPlanu(dzis, ustawienia.dataStartu);
  if (tydzien < 1) return null;
  const pierwszy = opcje.pierwszyDzien || null, historia = [];
  let poziom = 1;
  for (let n = 1; n < tydzien; n++) {
    const p = przegladTygodnia(plan, ustawienia, dane, n), awans = poziom < POZIOM_MAKS && p.awans;
    historia.push({ tydzien: n, poziom, ciezkieZrobione: p.ciezkieZrobione, ciezkiePlan: p.ciezkiePlan, flaga: p.flaga, awans,
      sprzedAplikacji: !pierwszy ? null : p.do < pierwszy ? 'caly' : p.od < pierwszy ? 'czesc' : null });
    if (awans) poziom++;
  }
  const b = przegladTygodnia(plan, ustawienia, dane, tydzien), pozostale = [], zamkniete = [];
  for (let i = 0; i < 7; i++) {
    const d = dodajDni(b.od, i);
    if (typDnia(plan, ustawienia.wariant, d) !== 'ciezka') continue;
    const wizyty = dane.wizyty.filter((w) => w.dzien === d);
    if (wizyty.some(ciezkaZrobiona)) continue;                       // ta sesja jest już w liczbie zrobionych
    // Dzień, który minął: tej sesji już nie będzie. Dzień sprzed instalacji aplikacji ma własny powód.
    if (d < dzis) zamkniete.push({ dzien: d, powod: pierwszy && d < pierwszy ? 'sprzed' : 'minal' });
    // Dziś wizyta skończona inaczej niż pełną ciężką sesją. Sesję z kolejki przerwaną przed końcem da się jeszcze dziś
    // dokończyć („Wróć do wizyty” na ekranie po wizycie), więc ona dnia nie zamyka.
    else if (wizyty.some((w) => w.stan !== 'w-toku' && (w.wsteczny || cosZrobiono(w)) && !(w.kolejka != null && w.stan === 'niepelna'))) zamkniete.push({ dzien: d, powod: 'minal' });
    // Dziś reguła oceny porannej skraca wizytę: pełnej ciężkiej sesji nie będzie, a „do zrobienia” zachęcałoby do zaniżania oceny.
    else if (d === dzis && opcje.dzisBezPelnej) zamkniete.push({ dzien: d, powod: 'regula' });
    else if (dzienWolny(ustawienia, d)) zamkniete.push({ dzien: d, powod: 'wolny' });
    else pozostale.push(d);
  }
  // Od poniedziałku po tym tygodniu działa plan 5–16: awansu poziomu już nie będzie, cokolwiek się w tym tygodniu stanie.
  const ostatni = !!opcje.p516 && aktywny516(ustawienia, dodajDni(b.do, 1));
  const stan = ostatni ? 'ostatni' : poziom >= POZIOM_MAKS ? 'najwyzszy' : b.flaga ? 'flaga' : b.ciezkieZrobione >= b.ciezkiePlan ? 'komplet'
    : b.ciezkieZrobione + pozostale.length >= b.ciezkiePlan ? 'mozliwy' : 'brak-sesji';
  return { tydzien, poziom, maks: POZIOM_MAKS, historia, biezacy: { ciezkieZrobione: b.ciezkieZrobione, ciezkiePlan: b.ciezkiePlan, flaga: b.flaga, pozostale, zamkniete, stan } };
}
