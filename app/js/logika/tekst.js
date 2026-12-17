// Pomocnicze funkcje tekstu: odmiana przy liczebniku, formaty liczb i czasu. Bez stanu, bez ekranu.

export const SERIA = ['seria', 'serie', 'serii'];
export const MINUTA = ['minuta', 'minuty', 'minut'];
export const DZIEN = ['dzień', 'dni', 'dni'];
export const CWICZENIE = ['ćwiczenie', 'ćwiczenia', 'ćwiczeń'];
export const TYDZIEN = ['tydzień', 'tygodnie', 'tygodni'];
export const WIZYTA = ['wizyta', 'wizyty', 'wizyt'];

export const DNI_KROTKIE = ['Pn', 'Wt', 'Śr', 'Cz', 'Pt', 'So', 'Nd'];
export const DNI_PELNE = ['Poniedziałek', 'Wtorek', 'Środa', 'Czwartek', 'Piątek', 'Sobota', 'Niedziela'];
/** Biernik: „wraca do kolejki na środę”. */
export const DNI_NA = ['poniedziałek', 'wtorek', 'środę', 'czwartek', 'piątek', 'sobotę', 'niedzielę'];
/** Dopełniacz: „wraca z poniedziałku”. */
export const DNI_Z = ['poniedziałku', 'wtorku', 'środy', 'czwartku', 'piątku', 'soboty', 'niedzieli'];
export const MIESIACE_D = ['stycznia', 'lutego', 'marca', 'kwietnia', 'maja', 'czerwca', 'lipca', 'sierpnia', 'września', 'października', 'listopada', 'grudnia'];

/** Odmiana przy liczebniku: formy = [1, 2–4, 5 i więcej], np. seria / serie / serii. */
export function odm(n, formy) {
  n = Math.abs(n);
  const d = n % 10, s = n % 100;
  return n === 1 ? formy[0] : (d >= 2 && d <= 4 && !(s >= 12 && s <= 14) ? formy[1] : formy[2]);
}
/** „3 serie”, „1 seria”, „5 serii”. */
export function ile(n, formy) { return n + ' ' + odm(n, formy); }

export function wielka(t) { t = String(t ?? ''); return t.charAt(0).toUpperCase() + t.slice(1); }
export function mala(t) { t = String(t ?? ''); return t.charAt(0).toLowerCase() + t.slice(1); }

/** Liczba z przecinkiem dziesiętnym: 37.5 → „37,5”. Brak wartości → „?”. */
export function liczba(w) { return w == null ? '?' : String(w).replace('.', ','); }
/** Sekundy jako „m:ss”. */
export function mmss(sek) { sek = Math.max(0, Math.ceil(sek)); return Math.floor(sek / 60) + ':' + String(sek % 60).padStart(2, '0'); }
/** Przerwa słownie: 120 → „2 min”, 90 → „90 s”. */
export function przerwaTxt(sek) { return sek >= 120 && sek % 60 === 0 ? sek / 60 + ' min' : sek + ' s'; }
/** Minuty od północy jako „21:50” (zawija po 24 h). */
export function godzina(min) { min = ((Math.round(min) % 1440) + 1440) % 1440; return Math.floor(min / 60) + ':' + String(min % 60).padStart(2, '0'); }
/** „21:50” → minuty od północy. Zły zapis → null. */
export function minutyZ(tekst) { const m = /^(\d{1,2}):(\d{2})$/.exec(String(tekst ?? '').trim()); return m && +m[1] < 24 && +m[2] < 60 ? +m[1] * 60 + +m[2] : null; }
/** Zakres jako „8–12” albo „10”, gdy oba końce są równe. */
export function zakres(z) { return z[0] === z[1] ? String(z[0]) : z[0] + '–' + z[1]; }
