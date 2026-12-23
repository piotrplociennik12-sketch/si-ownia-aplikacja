// Planowany dzień wolny (decyzja właściciela z 23.12.2026): dzień, w który z góry wiadomo, że treningu nie będzie
// (święta, wyjazd, choroba). W siatce ma własną kratkę („U”), nie przerywa passy i nie wywołuje ekranu powrotu.
//
// Zaznaczone dni leżą w ustawieniu `dniWolne` jako lista dat. Dwa ograniczenia pilnują, żeby dzień wolny był rezerwą,
// a nie gumką do dni opuszczonych: zaznaczyć można tylko dziś i dni przyszłe, najwyżej trzy w tygodniu.
// Wizyta zrobiona w zaznaczonym dniu liczy się normalnie: kratkę daje wizyta, a dzień nie zużywa limitu.
//
// Limit trzyma sama lista: w żadnym tygodniu nie ma na niej więcej niż trzech dni. Zaznaczenie, które zwolniło miejsce
// (dzień z zaliczoną wizytą), znika z listy przy następnym zaznaczeniu w tym tygodniu, więc późniejsze usunięcie zapisu
// wizyty nie zrobi czwartego dnia wolnego.
import { dodajDni, poniedzialek, tydzienPlanu } from './czas.js';
import { dzienWolny, dzienPlanowy, wizytaDniaDoSiatki, tydzienOsiagalny, ZALICZONE } from './regularnosc.js';

/** Najwyżej tyle planowanych dni wolnych w tygodniu liczonym od poniedziałku. */
export const LIMIT_WOLNYCH = 3;
/** Arkusz planowania pokazuje dziś i kolejne dni, razem tyle. */
export const DNI_NAPRZOD = 14;

const lista = (ustawienia) => (Array.isArray(ustawienia.dniWolne) ? ustawienia.dniWolne : []);
/** Czy dzień ma już zapis: wizytę z kratką (także odpoczynek z reguły albo wpis wsteczny) lub wizytę w toku. */
const maZapis = (dane, dzien) => !!wizytaDniaDoSiatki(dane, dzien) || dane.wizyty.some((w) => w.dzien === dzien && !w.wsteczny && w.stan === 'w-toku');

/** Czy zaznaczenie zwolniło miejsce w limicie: dzień ma zaliczoną wizytę (kratkę daje wtedy wizyta, nie zaznaczenie).
 *  Wizyta w toku, wizyta, w której nic nie zrobiono, i wpis „nie było” miejsca nie zwalniają. */
const zwalnia = (dane, dzien) => { const z = wizytaDniaDoSiatki(dane, dzien); return !!z && ZALICZONE.has(z.kod); };
const wTygodniu = (dzien) => { const od = poniedzialek(dzien), do_ = dodajDni(od, 6); return (d) => d >= od && d <= do_; };

/** Ile zaznaczonych dni zużywa limit w tygodniu podanego dnia. Liczy się każde zaznaczenie, którego nie zastąpiła
 *  zaliczona wizyta, także na dniu, który po zmianie planu przestał być dniem wizyty. */
export function dniWolneTygodnia(ustawienia, dane, dzien) {
  const tu = wTygodniu(dzien);
  return lista(ustawienia).filter((d) => tu(d) && !zwalnia(dane, d)).length;
}

/** Dni do arkusza „Zaplanuj dzień wolny”: dziś i 13 kolejnych, każdy z tym, czy jest zaznaczony i czy da się go zmienić.
 *  Wynik: [{ dzien, wolny, mozna, powod }], gdzie powod to 'jest-wizyta', 'wolne-z-planu', 'limit' albo null.
 *  Zaznaczenie, które się liczy, zawsze da się zdjąć, także z dnia, który przestał być dniem planu albo ma wizytę w toku:
 *  inaczej zajmowałoby miejsce w limicie bez możliwości zwolnienia go. */
export function dniDoZaplanowania(plan, ustawienia, dane, dzis, opcje = {}) {
  return Array.from({ length: DNI_NAPRZOD }, (_, i) => {
    const dzien = dodajDni(dzis, i), wolny = dzienWolny(ustawienia, dzien) && !zwalnia(dane, dzien);
    let powod = null;
    if (maZapis(dane, dzien)) powod = 'jest-wizyta';
    else if (!dzienPlanowy(plan, ustawienia, dane, dzien, opcje)) powod = 'wolne-z-planu';
    else if (!wolny && dniWolneTygodnia(ustawienia, dane, dzien) >= LIMIT_WOLNYCH) powod = 'limit';
    return { dzien, wolny, mozna: wolny || !powod, powod };
  });
}

/** Lista dni wolnych po dotknięciu dnia w arkuszu: zaznaczony dzień traci zaznaczenie, niezaznaczony je dostaje.
 *  Zwraca null, gdy zmiana jest niedozwolona: dzień przeszły (zaznaczenie z przeszłości zostaje, żeby historia siatki się
 *  nie zmieniała), dzień z zapisem, dzień wolny z planu, dzień poza arkuszem albo wyczerpany limit tygodnia. */
export function poPrzelaczeniu(plan, ustawienia, dane, dzis, dzien, opcje = {}) {
  if (!(dzien >= dzis)) return null;
  const dni = lista(ustawienia), wpis = dniDoZaplanowania(plan, ustawienia, dane, dzis, opcje).find((x) => x.dzien === dzien);
  if (!wpis || !wpis.mozna) return null;
  if (wpis.wolny) return dni.filter((d) => d !== dzien);
  // Nowe zaznaczenie zabiera z listy zaznaczenia tego tygodnia, które zwolniły miejsce.
  const tu = wTygodniu(dzien);
  return [...dni.filter((d) => d !== dzien && !(tu(d) && zwalnia(dane, d))), dzien].sort();
}

/** Czy to zaplanowane dni wolne zamykają tygodniowi (temu, w którym leży `dzien`) drogę do tygodnia ukończonego:
 *  z nimi próg jest już nieosiągalny, a gdyby właściciel w tych dniach trenował, byłby osiągalny. Arkusz mówi to od razu,
 *  żeby koszt zaznaczenia był widoczny przed decyzją, a nie po niej. */
export function wolneZamykajaTydzien(plan, ustawienia, dane, dzien, dzis, pierwszyDzien, opcje = {}) {
  const t = tydzienPlanu(dzien, ustawienia.dataStartu);
  return !tydzienOsiagalny(plan, ustawienia, dane, t, dzis, pierwszyDzien, opcje)
    && tydzienOsiagalny(plan, ustawienia, dane, t, dzis, pierwszyDzien, { ...opcje, gdybyBezWolnych: true });
}
