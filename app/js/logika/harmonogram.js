// Harmonogram: jaki jest typ dnia, która ciężka sesja jest następna w kolejce i jaki poziom planu ma dany tydzień.
// Czyste funkcje: dostają dane planu (plan.json), ustawienia i migawkę danych z telefonu, niczego nie zapisują.
//
// Migawka danych: { wizyty, serie, oceny, dziennik }. Pola wizyty, z których korzysta ten plik:
//   dzien, stan ('w-toku' | 'pelna' | 'niepelna' | 'skrocona' | 'odpoczynek'), kolejka (0 albo 1, gdy wizyta była
//   ciężką sesją z kolejki albo jej zamiennikiem w domu; inaczej null), zr i ws (serie zrobione i zaplanowane).

import { DNI_KLUCZ, dzienTygodnia, tydzienPlanu, poczatekTygodnia, dodajDni } from './czas.js';

/** Typ dnia z harmonogramu wariantu: 'ciezka', identyfikator wizyty lekkiej (np. 'CODZ_L1'), 'chod', 'wolne', 'chod-lub-wolne'. */
export function typDnia(plan, wariant, dzien) {
  return plan.harmonogramy[wariant].dni[DNI_KLUCZ[dzienTygodnia(dzien)]];
}
/** Typ dnia po uwzględnieniu ciężkiej sesji zrobionej dzień wcześniej (decyzja właściciela z 24.12.2026: ciężką sesję
 *  można wybrać każdego dnia). Gdy sesję zrobiono dzień przed terminem, dzień terminu bierze z harmonogramu to, co wypadało
 *  wczoraj (wizytę lekką, walking pad albo dzień wolny): sesja została przesunięta, nie dołożona. Drugi ciężki dzień pod
 *  rząd jest tylko z wyboru. Wynik: { typ, poCiezkiej }. */
export function typDniaPoSesji(plan, wariant, dane, dzien) {
  const typ = typDnia(plan, wariant, dzien);
  if (typ !== 'ciezka') return { typ, poCiezkiej: false };
  const wczoraj = dodajDni(dzien, -1), zWczoraj = typDnia(plan, wariant, wczoraj);
  // Dwa dni ciężkie obok siebie w samym harmonogramie (dziś takich nie ma) zostają ciężkie: tam wczorajsza sesja była w terminie.
  if (zWczoraj === 'ciezka' || !ciezkaWDniu(dane, wczoraj)) return { typ, poCiezkiej: false };
  return { typ: zWczoraj, poCiezkiej: true };
}
/** Ile ciężkich sesji tydzień ma w harmonogramie wariantu (w obu wariantach planu: 3). */
export function ciezkieWTygodniu(plan, wariant) {
  return Object.values(plan.harmonogramy[wariant].dni).filter((t) => t === 'ciezka').length;
}
/** Identyfikatory ciężkich sesji w kolejności kolejki, np. ['CODZ_A', 'CODZ_B']. */
export function kolejka(plan, wariant) { return plan.harmonogramy[wariant].kolejkaStart; }

/** Wizyta zrobiona w całości jako ciężka sesja albo jej zamiennik w domu. Tylko takie liczą się do awansu. */
export function ciezkaZrobiona(w) { return w.kolejka != null && w.stan === 'pelna'; }
/** Czy wizyta przesuwa kolejkę A, B, A…: sesja zrobiona w całości albo przerwana po co najmniej połowie serii.
 *  Sesja przerwana wcześniej wraca do kolejki, tak jak opuszczona (plan: „następna ciężka sesja to kolejna w kolejności”).
 *  Próg połowy serii to decyzja właściciela z 18.12.2026 (B1 w docs/DECYZJE.md). */
export function przesuwaKolejke(w) {
  if (w.kolejka == null) return false;
  if (w.stan === 'pelna') return true;
  return w.stan === 'niepelna' && w.ws > 0 && w.zr * 2 >= w.ws;
}

/** Pozycja w kolejce (0 albo 1) ciężkiej sesji, która przypada na dany dzień, licząc wizyty planu 1–4 sprzed tego dnia.
 *  `pierwsza` to pozycja, od której kolejka rusza, zanim aplikacja zapisze pierwszą ciężką sesję (ustawienie
 *  „najbliższa ciężka sesja”: przydaje się, gdy pierwsze wizyty odbyły się jeszcze bez aplikacji). */
export function pozycjaWKolejce(plan, wariant, dane, dzien, pierwsza = 0) {
  const n = kolejka(plan, wariant).length;
  let ost = null;
  for (const w of dane.wizyty) if (w.plan !== '5-16' && w.dzien < dzien && przesuwaKolejke(w) && (!ost || w.dzien > ost.dzien)) ost = w;
  return ost ? (ost.kolejka + 1) % n : ((pierwsza || 0) % n);
}
/** Czy danego dnia zrobiono ciężką sesję z kolejki planu 1–4 (w całości albo co najmniej w połowie serii). */
export function ciezkaWDniu(dane, dzien) { return dane.wizyty.some((w) => w.plan !== '5-16' && w.dzien === dzien && przesuwaKolejke(w)); }
/** Czy jakakolwiek zapisana wizyta przesunęła już kolejkę (wtedy ustawienie „najbliższa ciężka sesja” przestaje działać).
 *  Wizyty planu 5–16 mają własną kolejkę (A, B, C) i tej nie dotyczą. */
export function kolejkaRuszyla(dane) { return dane.wizyty.some((w) => w.plan !== '5-16' && przesuwaKolejke(w)); }

/** Fakty o tygodniu planu potrzebne do awansu: ile ciężkich sesji zrobiono, czy była flaga pogorszenia po wysiłku. */
export function przegladTygodnia(plan, ustawienia, dane, tydzien) {
  const od = poczatekTygodnia(tydzien, ustawienia.dataStartu), do_ = dodajDni(od, 6);
  const wTygodniu = (d) => d >= od && d <= do_;
  const ciezkiePlan = ciezkieWTygodniu(plan, ustawienia.wariant);
  const ciezkieZrobione = dane.wizyty.filter((w) => wTygodniu(w.dzien) && ciezkaZrobiona(w)).length;
  const flaga = dane.oceny.some((o) => wTygodniu(o.dzien) && o.flaga === true);
  return { tydzien, od, do: do_, ciezkiePlan, ciezkieZrobione, flaga, awans: !flaga && ciezkieZrobione >= ciezkiePlan };
}

/** Poziom planu (1–4) dla tygodnia. Rozruch i tydzień 1 mają poziom 1. Kolejny tydzień wchodzi poziom wyżej tylko wtedy,
 *  gdy w poprzednim zrobiono wszystkie ciężkie sesje i nie było flagi; inaczej powtarza poziom. Po poziomie 4 zostaje 4. */
export function poziomTygodnia(plan, ustawienia, dane, tydzien) {
  let poziom = 1;
  for (let n = 1; n < tydzien; n++) if (poziom < 4 && przegladTygodnia(plan, ustawienia, dane, n).awans) poziom++;
  return poziom;
}

/** Plan podstawowy: wtorek od poziomu 3 to domyślnie Dom D (założenie 9 z 15.12.2026); do poziomu 3 dochodzi się bez flagi. */
export function wtorekDomD(wariant, dzien, poziom) { return wariant === 'podstawowy' && dzienTygodnia(dzien) === 1 && poziom >= 3; }

/** Opis dnia: tydzień, poziom, typ dnia i sesja, która na niego przypada (bez korekt z oceny porannej i bez wyboru
 *  właściciela). `poCiezkiej` znaczy: to dzień ciężkiej sesji, którą zrobiono dzień wcześniej, więc wypada w nim to,
 *  co harmonogram miał wczoraj. */
export function dzienWPlanie(plan, ustawienia, dane, dzien) {
  const wariant = ustawienia.wariant;
  const tydzien = tydzienPlanu(dzien, ustawienia.dataStartu);
  const poziom = poziomTygodnia(plan, ustawienia, dane, tydzien);
  const zHarmonogramu = typDniaPoSesji(plan, wariant, dane, dzien), poCiezkiej = zHarmonogramu.poCiezkiej;
  let typ = zHarmonogramu.typ, sesjaId = null, poz = null;
  if (typ === 'ciezka') { poz = pozycjaWKolejce(plan, wariant, dane, dzien, ustawienia.pierwszaCiezka); sesjaId = kolejka(plan, wariant)[poz]; }
  else if (typ === 'chod' || typ === 'chod-lub-wolne') {
    if (wtorekDomD(wariant, dzien, poziom)) { typ = 'dom'; sesjaId = 'DOM_D'; }
    else sesjaId = 'WALKING_PAD';
  } else if (typ !== 'wolne') sesjaId = typ;          // wizyta lekka: typ jest identyfikatorem sesji
  return { dzien, tydzien, poziom, typ: sesjaId && /_L\d$/.test(sesjaId) ? 'lekka' : typ, sesjaId, kolejka: poz, poCiezkiej };
}

/** Najbliższy dzień po podanym, na który przypada ciężka sesja (do tekstu „wraca do kolejki na środę”). */
export function nastepnyDzienCiezki(plan, wariant, dzien) {
  for (let k = 1; k <= 7; k++) { const d = dodajDni(dzien, k); if (typDnia(plan, wariant, d) === 'ciezka') return d; }
  return null;
}
