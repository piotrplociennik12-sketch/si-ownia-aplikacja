// Wspólne pomocniki testów logiki: dane planu z repozytorium i małe fabryki rekordów.
import fs from 'node:fs';

export const plan = JSON.parse(fs.readFileSync(new URL('../../data/plan.json', import.meta.url), 'utf8'));

/** Ustawienia właściciela: wariant codzienny, tydzień 1 od poniedziałku 21.12.2026 (decyzja z 17.12.2026). */
export const codzienny = { wariant: 'codzienny', dataStartu: '2026-12-21', godzinaWyjscia: '21:50', czasDojscia: 20 };
export const podstawowy = { ...codzienny, wariant: 'podstawowy' };

export function puste() { return { wizyty: [], serie: [], oceny: [], dziennik: [] }; }

let licznik = 0;
/** Wizyta ciężka z kolejki (kolejka: 0 = A, 1 = B). Domyślnie zrobiona w całości. */
export function ciezka(dzien, kolejka, pola = {}) {
  return { id: 'w' + ++licznik, dzien, rodzaj: 'ciezka', sesja: kolejka === 0 ? 'CODZ_A' : 'CODZ_B', kolejka, stan: 'pelna', zr: 12, ws: 12, korekta: 'plan', ...pola };
}
export function lekka(dzien, sesja = 'CODZ_L1', pola = {}) {
  return { id: 'w' + ++licznik, dzien, rodzaj: 'lekka', sesja, kolejka: null, stan: 'pelna', zr: 4, ws: 4, korekta: 'plan', ...pola };
}
export function ocena(dzien, wartosc, flaga = false) { return { dzien, ocena: wartosc, flaga }; }
/** Serie jednego ćwiczenia w wizycie: tablica [obciążenie, powtórzenia, RIR]. */
export function serie(wizytaId, dzien, cwiczenie, wariant, lista, czas = 1, sesja = null) {
  return lista.map(([obciazenie, powtorzenia, rir], i) => ({ id: wizytaId + ':' + cwiczenie + ':' + i, wizytaId, dzien, sesja, cwiczenie, wariant, nr: i + 1, obciazenie, jednostka: 'kg', powtorzenia, sekundy: null, rir, czas: czas + i }));
}
/** Trzy ciężkie sesje tygodnia planu (poniedziałek, środa, piątek) zrobione w całości; `pierwsza` to pozycja w kolejce w poniedziałek. */
export function pelnyTydzienCodzienny(poniedzialek, pierwsza, dodajDni) {
  return [0, 2, 4].map((d, i) => ciezka(dodajDni(poniedzialek, d), (pierwsza + i) % 2));
}
