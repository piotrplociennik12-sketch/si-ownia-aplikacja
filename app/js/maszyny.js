// Ustawienie maszyny i jej zdjęcie (zadanie zero): zapis dla ćwiczenia w wariancie.
// Rekord w magazynie `maszyny`: { klucz: 'T01:maszyna', ustawienie: '4' | null, uwagi: '', zdjecie: true | false, czas }.
// Samo zdjęcie leży osobno, w magazynie `zdjecia`, żeby lista maszyn była lekka.

import { znajdz, zapisz, zapiszZdjecie, usunZdjecie } from './baza/magazyn.js';
import { teraz, zmiana, toast } from './stan.js';
import { zmniejszZdjecie } from './platforma/zdjecie.js';
import { odswiezZdjecie } from './komponenty/wspolne.js';

export const kluczMaszyny = (id, wariant) => id + ':' + wariant;

function rekord(klucz) { return znajdz('maszyny', klucz) || { klucz, ustawienie: null, uwagi: '', zdjecie: false, czas: null }; }

/** Zapisuje numer otworu albo pozycji. Dotknięcie tego samego numeru drugi raz czyści wpis. */
export function ustawOtwor(klucz, numer) {
  const r = rekord(klucz), nowy = String(numer);
  zapisz('maszyny', { ...r, ustawienie: r.ustawienie === nowy ? null : nowy, czas: teraz() });
  zmiana();
}
export function ustawUwagi(klucz, tekst) {
  const r = rekord(klucz);
  zapisz('maszyny', { ...r, uwagi: String(tekst || '').trim().slice(0, 200), czas: teraz() });
  zmiana();
}
/** Przyjmuje plik z aparatu albo z galerii, zmniejsza go i zapisuje. */
export async function dodajZdjecie(klucz, plik) {
  if (!plik) return;
  const blob = await zmniejszZdjecie(plik);
  await zapiszZdjecie(klucz, blob);
  odswiezZdjecie(klucz, blob);
  zapisz('maszyny', { ...rekord(klucz), zdjecie: true, czas: teraz() });
  toast('Zdjęcie maszyny zapisane');
}
export async function usunZdjecieMaszyny(klucz) {
  await usunZdjecie(klucz);
  odswiezZdjecie(klucz, null);
  zapisz('maszyny', { ...rekord(klucz), zdjecie: false, czas: teraz() });
  toast('Zdjęcie usunięte');
}
