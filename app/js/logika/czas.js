// Kalendarz planu: dzień z granicą doby o 4:00, dni tygodnia, tygodnie. Dni są napisami „RRRR-MM-DD”.
// Arytmetyka na dniach idzie przez UTC, żeby zmiana czasu letni/zimowy nie przesuwała dat.

/** Doba planu kończy się o 4:00: wizyta po północy należy do poprzedniego dnia (decyzja właściciela). */
export const GRANICA_DOBY_H = 4;
export const DNI_KLUCZ = ['pon', 'wt', 'sr', 'czw', 'pt', 'sob', 'nd'];

const DOBA = 864e5;
const dwa = (n) => String(n).padStart(2, '0');

/** Dzień planu dla chwili (Date albo milisekundy), w czasie lokalnym telefonu. */
export function dzienPlanu(chwila) {
  const d = new Date(+chwila - GRANICA_DOBY_H * 36e5);
  return d.getFullYear() + '-' + dwa(d.getMonth() + 1) + '-' + dwa(d.getDate());
}
/** Milisekundy UTC północy danego dnia (do rachunków, nie do pokazywania godzin). */
export function utc(dzien) { const p = dzien.split('-'); return Date.UTC(+p[0], +p[1] - 1, +p[2]); }
export function zUtc(ms) { const d = new Date(ms); return d.getUTCFullYear() + '-' + dwa(d.getUTCMonth() + 1) + '-' + dwa(d.getUTCDate()); }
export function dodajDni(dzien, n) { return zUtc(utc(dzien) + n * DOBA); }
/** Ile dni od a do b (b później → liczba dodatnia). */
export function roznicaDni(a, b) { return Math.round((utc(b) - utc(a)) / DOBA); }
/** 0 = poniedziałek … 6 = niedziela. */
export function dzienTygodnia(dzien) { return (new Date(utc(dzien)).getUTCDay() + 6) % 7; }
export function poniedzialek(dzien) { return dodajDni(dzien, -dzienTygodnia(dzien)); }
/** Rozbiór dnia na liczby: { rok, miesiac (1–12), dzien }. */
export function czesci(dzien) { const p = dzien.split('-'); return { rok: +p[0], miesiac: +p[1], dzien: +p[2] }; }
/** Czy napis jest poprawnym dniem „RRRR-MM-DD”. */
export function czyDzien(t) { return typeof t === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(t) && zUtc(utc(t)) === t; }

/** Numer tygodnia planu: 1 to tydzień zaczynający się w dniu startu (poniedziałek), 0 to rozruch, czyli wszystko przed startem. */
export function tydzienPlanu(dzien, dataStartu) {
  const n = roznicaDni(dataStartu, dzien);
  return n < 0 ? 0 : Math.floor(n / 7) + 1;
}
/** Poniedziałek tygodnia planu o danym numerze (tydzień 0 to tydzień bezpośrednio przed startem). */
export function poczatekTygodnia(tydzien, dataStartu) { return dodajDni(dataStartu, (tydzien - 1) * 7); }
/** Minuty od północy w czasie lokalnym. */
export function minutyDnia(chwila) { const d = new Date(+chwila); return d.getHours() * 60 + d.getMinutes(); }
/** Minuty zegara przeliczone na dobę planu: między północą a 4:00 trwa jeszcze poprzedni dzień planu, więc 0:30 to 1470, a nie 30.
 *  Dzięki temu godzinę z planu dnia (np. wyjście 21:50) da się porównać z bieżącą chwilą także po północy. */
export function minutyDniaPlanu(minuty) { return minuty < GRANICA_DOBY_H * 60 ? minuty + 24 * 60 : minuty; }
