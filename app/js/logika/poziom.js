// Opis poziomu planu na tygodnie 1–4: skąd wziął się obecny poziom i czego trzeba do awansu.
//
// Reguły są w logika/harmonogram.js i ten plik ich nie zmienia: poziom idzie w górę po tygodniu, w którym wszystkie ciężkie
// sesje zrobiono w całości i nie zaznaczono objawów pogorszenia po wysiłku; inaczej poziom się powtarza, a po poziomie 4
// zostaje 4. Tu te same fakty (`przegladTygodnia`) są ułożone tak, żeby dało się je pokazać: tydzień po tygodniu oraz
// stan bieżącego tygodnia. Czyste funkcje, niczego nie zapisują.
//
// Ciężką sesję właściciel może wybrać każdego dnia (jego decyzja z 24.12.2026), więc opis rozróżnia dwie rzeczy: dni,
// w które ciężka sesja wypada z harmonogramu (`pozostale`), i dni, w które da się ją jeszcze wybrać samemu (`doWyboru`).
import { przegladTygodnia, ciezkaZrobiona, typDniaPoSesji } from './harmonogram.js';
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
 *    biezacy: { ciezkieZrobione, ciezkiePlan, brakuje, flaga, pozostale, doWyboru, wolneDoWyboru, zamkniete, stan }
 *      brakuje: ile ciężkich sesji brakuje do kompletu;
 *      pozostale: dni, w które ciężka sesja wypada jeszcze z harmonogramu (także dzisiejszy, dopóki wizyta się nie
 *        skończyła). Dzień ciężkiej sesji zrobionej dzień wcześniej do nich nie należy: z harmonogramu wypada w nim
 *        wczorajsza wizyta;
 *      doWyboru: dni od dziś do niedzieli, w które ciężką sesję da się jeszcze zrobić, także z własnego wyboru: bez dnia
 *        ze skończoną wizytą albo odpoczynkiem (jedna wizyta dziennie) i bez zaplanowanych dni wolnych;
 *      wolneDoWyboru: to samo dla zaplanowanych dni wolnych. Wizyta w takim dniu liczy się normalnie i ciężką sesję
 *        da się w nim wybrać, więc dzień wolny nie zamyka kompletu ostatecznie;
 *      zamkniete: dni ciężkich sesji z harmonogramu, w które pełnej sesji z harmonogramu już nie będzie: { dzien, powod },
 *        gdzie powod to 'minal' (dzień minął albo wizyta skończyła się inaczej), 'sprzed' (dzień sprzed instalacji
 *        aplikacji), 'wolny' (zaplanowany dzień wolny) albo 'regula' (dziś reguła oceny porannej skraca plan
 *        z harmonogramu: `opcje.dzisBezPelnej`);
 *      stan: 'ostatni' (od poniedziałku działa plan 5–16, który nie ma poziomów), 'najwyzszy' (poziom 4),
 *            'flaga' (objawy w tym tygodniu), 'komplet' (wszystkie ciężkie sesje zrobione),
 *            'mozliwy' (komplet wyjdzie z samego harmonogramu), 'z-wyboru' (komplet jest możliwy tylko z ciężką sesją
 *            wybraną samemu), 'z-wolnymi' (komplet jest możliwy tylko z treningiem w dniu zaplanowanym jako wolny),
 *            'brak-sesji' (do niedzieli nie zostało dość dni, nawet razem z dniami wolnymi). */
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
  const b = przegladTygodnia(plan, ustawienia, dane, tydzien), pozostale = [], zamkniete = [], doWyboru = [], wolneDoWyboru = [];
  for (let i = 0; i < 7; i++) {
    const d = dodajDni(b.od, i), wizyty = dane.wizyty.filter((w) => w.dzien === d);
    const zrobiona = wizyty.some(ciezkaZrobiona), wolny = dzienWolny(ustawienia, d);
    // Dziś wizyta skończona inaczej niż pełną ciężką sesją albo odpoczynek z reguły (jedna wizyta dziennie). Sesję
    // z kolejki przerwaną przed końcem da się jeszcze dziś dokończyć („Wróć do wizyty” na ekranie po wizycie), więc ona
    // dnia nie zamyka.
    const dzisSkonczona = d === dzis && wizyty.some((w) => w.stan !== 'w-toku' && (w.wsteczny || cosZrobiono(w) || w.stan === 'odpoczynek') && !(w.kolejka != null && w.stan === 'niepelna'));
    if (d >= dzis && !dzisSkonczona) (wolny ? wolneDoWyboru : doWyboru).push(d);
    // Dalej tylko dni, w które ciężka sesja wypada z harmonogramu (po uwzględnieniu sesji zrobionej dzień wcześniej).
    if (typDniaPoSesji(plan, ustawienia.wariant, dane, d).typ !== 'ciezka') continue;
    if (zrobiona) continue;                                          // ta sesja jest już w liczbie zrobionych
    // Dzień, który minął: tej sesji z harmonogramu już nie będzie. Dzień sprzed instalacji aplikacji ma własny powód.
    if (d < dzis) zamkniete.push({ dzien: d, powod: pierwszy && d < pierwszy ? 'sprzed' : 'minal' });
    else if (dzisSkonczona) zamkniete.push({ dzien: d, powod: 'minal' });
    // Dziś reguła oceny porannej skraca plan z harmonogramu: z harmonogramu pełnej ciężkiej sesji nie będzie.
    else if (d === dzis && opcje.dzisBezPelnej) zamkniete.push({ dzien: d, powod: 'regula' });
    else if (wolny) zamkniete.push({ dzien: d, powod: 'wolny' });
    else pozostale.push(d);
  }
  // Od poniedziałku po tym tygodniu działa plan 5–16: awansu poziomu już nie będzie, cokolwiek się w tym tygodniu stanie.
  const ostatni = !!opcje.p516 && aktywny516(ustawienia, dodajDni(b.do, 1)), brakuje = Math.max(0, b.ciezkiePlan - b.ciezkieZrobione);
  const stan = ostatni ? 'ostatni' : poziom >= POZIOM_MAKS ? 'najwyzszy' : b.flaga ? 'flaga' : brakuje === 0 ? 'komplet'
    : pozostale.length >= brakuje ? 'mozliwy' : doWyboru.length >= brakuje ? 'z-wyboru'
    : doWyboru.length + wolneDoWyboru.length >= brakuje ? 'z-wolnymi' : 'brak-sesji';
  return { tydzien, poziom, maks: POZIOM_MAKS, historia, biezacy: { ciezkieZrobione: b.ciezkieZrobione, ciezkiePlan: b.ciezkiePlan, brakuje, flaga: b.flaga, pozostale, doWyboru, wolneDoWyboru, zamkniete, stan } };
}
