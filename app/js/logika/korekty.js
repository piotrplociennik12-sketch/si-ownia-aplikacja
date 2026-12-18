// Ocena poranna: baza i korekta dnia. Reguły pochodzą z planu (plan.reguly.ocenaPoranna) i decyzji właściciela.
// Rekord oceny: { dzien, ocena (0–10 albo null), flaga (objawy pogorszenia po wysiłku), masa (opcjonalnie) }.

import { dodajDni } from './czas.js';

/** Ile dni, licząc od dnia flagi, wizyty lekkie są w wersji skróconej (decyzja właściciela: 4 dni).
 *  Dzień z flagą jest pierwszym z czterech: decyzja właściciela z 18.12.2026 (B3 w docs/DECYZJE.md). */
export const DNI_PO_FLADZE = 4;

/** Oceny, z których powstaje baza: pierwsze N ocen po ostatnim „ustal bazę od nowa” (albo od początku). */
export function ocenyBazy(plan, dane) {
  const ile = plan.reguly.ocenaPoranna.bazaZIluOcen;
  let od = '';
  for (const z of dane.dziennik || []) if (z.typ === 'baza-od-nowa' && z.dzien > od) od = z.dzien;
  return dane.oceny.filter((o) => o.ocena != null && o.dzien >= od).sort((a, b) => (a.dzien < b.dzien ? -1 : 1)).slice(0, ile);
}
/** Baza oceny porannej: średnia z pierwszych N ocen, zaokrąglona do całości (połówki w dół, czyli ostrożniej; decyzja B2).
 *  Dopóki ocen jest mniej niż N, bazy nie ma i plan idzie bez korekt. */
export function bazaOceny(plan, dane) {
  const potrzeba = plan.reguly.ocenaPoranna.bazaZIluOcen, o = ocenyBazy(plan, dane);
  if (o.length < potrzeba) return { wartosc: null, jest: o.length, potrzeba };
  const srednia = o.reduce((s, x) => s + x.ocena, 0) / o.length;
  return { wartosc: Math.ceil(srednia - 0.5), srednia, jest: o.length, potrzeba };
}
/** Czy w oknie po fladze (dzień flagi i kolejne dni, razem DNI_PO_FLADZE) wypada podany dzień. Dzień samej flagi obsługuje korekta 'skrot'. */
export function poFladze(dane, dzien) {
  const od = dodajDni(dzien, -(DNI_PO_FLADZE - 1));
  return dane.oceny.some((o) => o.flaga === true && o.dzien >= od && o.dzien < dzien);
}

/** Korekta dnia z oceny porannej.
 *  rodzaj: 'brak' (nie ma wpisu), 'bezbazy' (jest ocena, ale baza jeszcze nie powstała), 'plan' (w granicach bazy),
 *          'mniej' (baza + 2: o serię mniej, RIR + 1), 'skrot' (baza + 3 albo objawy: wersja skrócona).
 *  poFladze: w wariancie codziennym wizyty lekkie są skrócone przez kilka dni po fladze. */
export function korektaDnia(plan, dane, dzien) {
  const r = plan.reguly.ocenaPoranna, wpis = dane.oceny.find((o) => o.dzien === dzien) || null, baza = bazaOceny(plan, dane);
  const wynik = { rodzaj: 'brak', powod: null, ocena: wpis ? wpis.ocena : null, flaga: !!(wpis && wpis.flaga), baza: baza.wartosc, bazaZ: baza.jest, bazaPotrzeba: baza.potrzeba, roznica: null, poFladze: poFladze(dane, dzien) };
  if (wynik.flaga) return { ...wynik, rodzaj: 'skrot', powod: 'flaga' };
  if (wynik.ocena == null) return wynik;
  if (baza.wartosc == null) return { ...wynik, rodzaj: 'bezbazy' };
  const d = wynik.ocena - baza.wartosc;
  return { ...wynik, roznica: d, rodzaj: d >= r.progSkrocenia ? 'skrot' : d >= r.progRedukcji ? 'mniej' : 'plan', powod: d >= r.progRedukcji ? 'ocena' : null };
}
