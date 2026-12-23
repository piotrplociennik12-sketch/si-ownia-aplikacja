// Planowany dzień wolny (decyzja właściciela z 23.12.2026): dzień, w który z góry wiadomo, że treningu nie będzie
// (święta, wyjazd, choroba). W siatce ma własną kratkę („U”), nie przerywa passy i nie wywołuje ekranu powrotu.
//
// Zaznaczone dni leżą w ustawieniu `dniWolne` jako lista dat. Dwa ograniczenia pilnują, żeby dzień wolny był rezerwą,
// a nie gumką do dni opuszczonych: zaznaczyć można tylko dziś i dni przyszłe, najwyżej trzy w tygodniu.
// Wizyta zrobiona w zaznaczonym dniu liczy się normalnie: kratkę daje wizyta, a dzień nie zużywa limitu.
import { dodajDni, poniedzialek } from './czas.js';
import { dzienWolny, dzienPlanowy, wizytaDniaDoSiatki } from './regularnosc.js';

/** Najwyżej tyle planowanych dni wolnych w tygodniu liczonym od poniedziałku. */
export const LIMIT_WOLNYCH = 3;
/** Arkusz planowania pokazuje dziś i kolejne dni, razem tyle. */
export const DNI_NAPRZOD = 14;

const lista = (ustawienia) => (Array.isArray(ustawienia.dniWolne) ? ustawienia.dniWolne : []);
/** Czy dzień ma już zapis: wizytę z kratką (także odpoczynek z reguły albo wpis wsteczny) lub wizytę w toku. */
const maZapis = (dane, dzien) => !!wizytaDniaDoSiatki(dane, dzien) || dane.wizyty.some((w) => w.dzien === dzien && !w.wsteczny && w.stan === 'w-toku');

/** Ile zaznaczonych dni zużywa limit w tygodniu podanego dnia. Dzień, w którym jednak jest zapis, limitu nie zużywa. */
export function dniWolneTygodnia(ustawienia, dane, dzien) {
  const od = poniedzialek(dzien), do_ = dodajDni(od, 6);
  return lista(ustawienia).filter((d) => d >= od && d <= do_ && !maZapis(dane, d)).length;
}

/** Dni do arkusza „Zaplanuj dzień wolny”: dziś i 13 kolejnych, każdy z tym, czy jest zaznaczony i czy da się go zmienić.
 *  Wynik: [{ dzien, wolny, mozna, powod }], gdzie powod to 'jest-wizyta', 'wolne-z-planu', 'limit' albo null. */
export function dniDoZaplanowania(plan, ustawienia, dane, dzis, opcje = {}) {
  return Array.from({ length: DNI_NAPRZOD }, (_, i) => {
    const dzien = dodajDni(dzis, i), zaznaczony = dzienWolny(ustawienia, dzien);
    let powod = null;
    if (maZapis(dane, dzien)) powod = 'jest-wizyta';
    else if (!dzienPlanowy(plan, ustawienia, dane, dzien, opcje)) powod = 'wolne-z-planu';
    else if (!zaznaczony && dniWolneTygodnia(ustawienia, dane, dzien) >= LIMIT_WOLNYCH) powod = 'limit';
    return { dzien, wolny: zaznaczony && !powod, mozna: !powod, powod };
  });
}

/** Lista dni wolnych po dotknięciu dnia w arkuszu: zaznaczony dzień traci zaznaczenie, niezaznaczony je dostaje.
 *  Zwraca null, gdy zmiana jest niedozwolona: dzień przeszły (zaznaczenie z przeszłości zostaje, żeby historia siatki się
 *  nie zmieniała), dzień z zapisem, dzień wolny z planu, dzień poza arkuszem albo wyczerpany limit tygodnia. */
export function poPrzelaczeniu(plan, ustawienia, dane, dzis, dzien, opcje = {}) {
  if (!(dzien >= dzis)) return null;
  const dni = lista(ustawienia);
  if (dni.includes(dzien)) return dni.filter((d) => d !== dzien);
  const wpis = dniDoZaplanowania(plan, ustawienia, dane, dzis, opcje).find((x) => x.dzien === dzien);
  return wpis && wpis.mozna ? [...dni, dzien].sort() : null;
}
