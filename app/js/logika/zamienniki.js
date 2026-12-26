// Zamienniki: gdy maszyna jest zajęta, ćwiczenie można zamienić na odpowiednik z tego samego modułu planu.
// Decyzja właściciela (17.12.2026, pytanie 4): zamiennik ma tę samą funkcję mięśnia; liczbę serii i RIR bierze z pozycji planu,
// którą zastępuje, a zakres powtórzeń i przerwę z własnego wiersza w planie. Suwnicę zastępuje para prostowanie i uginanie
// nóg po 1 serii, tak jak w Sesji B.

import { FUNKCJA, bezObciazenia, wykluczone } from './nazwy.js';

/** Zamienniki dopisane decyzją właściciela, których plan nie podaje na siłownię. Klucz to ćwiczenie z planu.
 *  23.12.2026: po wyłączeniu dipów z asystą prostowanie ramion na wyciągu zastępuje prostowanie ramienia nad głową
 *  z hantlem (to samo ćwiczenie plan podaje w module „Ramiona” jako wersję domową). Dane planu zostają bez zmian. */
export const ZAMIENNIKI_WLASCICIELA = { T07: ['T17:hantel'] };

/** Pierwszy wiersz ćwiczenia w planie: najpierw w sesjach bieżącego wariantu, potem w pozostałych. */
export function wierszPlanu(plan, id, wariantPlanu) {
  const kolejnosc = [...plan.sesje.filter((s) => s.wariant === wariantPlanu), ...plan.sesje.filter((s) => s.wariant !== wariantPlanu)];
  for (const s of kolejnosc) { const p = (s.pozycje || []).find((x) => x.cwiczenie === id); if (p) return p; }
  return null;
}

/** Lista odpowiedników dla pozycji. Każdy element to tablica kluczy „ćwiczenie:wariant”: jeden klucz albo para robiona razem.
 *  `kontekst.obecne` to klucze ćwiczeń, które już są w tej wizycie (zamiennik nie może dublować żadnego z nich),
 *  `kontekst.wDomu` wyłącza zamienniki, bo plan podaje je tylko dla siłowni. */
export function zamienniki(plan, c, kontekst = {}) {
  const wzor = c.plan || c, m = plan.moduly.find((x) => x.id === c.modul), tu = c.id + ':' + c.wariant;
  if (!m || c.dodane || kontekst.wDomu) return [];      // drugie ćwiczenie z pary nie ma własnych zamienników
  const obecne = new Set(kontekst.obecne || []);
  obecne.delete(tu);
  // Powrót do ćwiczenia z planu ma własny przycisk („Wróć do planu”), więc planowa pozycja nie jest na liście zamienników.
  if (c.plan) obecne.add(c.plan.id + ':' + c.plan.wariant);
  let opcje;
  if (m.zamiennikRazem) opcje = [m.zamiennikSilownia.slice()];
  else opcje = m.zamiennikSilownia.filter((z) => { const id = z.split(':')[0]; return !FUNKCJA[wzor.id] || FUNKCJA[id] === FUNKCJA[wzor.id]; }).map((z) => [z]);
  // Zamienniki dopisane przez właściciela idą po tych z planu.
  for (const z of ZAMIENNIKI_WLASCICIELA[wzor.id] || []) if (!opcje.some((o) => o.includes(z))) opcje.push([z]);
  // Ćwiczeń wykluczonych przez właściciela (np. z asystą) aplikacja nie podaje, także w parze.
  return opcje.filter((o) => !o.includes(tu) && !o.some((z) => obecne.has(z)) && !o.some((z) => wykluczone(z.split(':')[0])));
}

/** Pozycja po zamianie. `razem` oznacza ćwiczenie z pary: bierze wtedy własną liczbę serii i RIR z planu.
 *  Pole `plan` pamięta pozycję pierwotną, żeby dało się wrócić do planu i opisać zamianę w zapisie. */
export function pozycjaZamiennika(plan, c, kluczZamiennika, razem, poziom, wariantPlanu) {
  const [id, wariant] = kluczZamiennika.split(':'), b = c.plan || c, w = wierszPlanu(plan, id, wariantPlanu), t = poziom - 1;
  const pierwotna = c.plan || { id: c.id, wariant: c.wariant, modul: c.modul, serie: c.serie, rir: c.rir, rirTxt: c.rirTxt, powt: c.powt, czas: c.czas, przerwa: c.przerwa, naStrone: c.naStrone, bezObc: c.bezObc, opcja: c.opcja, rozgrzewkowa: c.rozgrzewkowa, plan: null };
  const n = { id, wariant, modul: c.modul, serie: b.serie, rir: b.rir, rirTxt: b.rirTxt, powt: b.powt, czas: null, przerwa: b.przerwa, naStrone: false, bezObc: bezObciazenia(id, wariant), opcja: false, rozgrzewkowa: false, plan: pierwotna };
  if (w) {
    if (w.powt) n.powt = w.powt;
    n.czas = w.czasSek || null; n.naStrone = !!w.naStrone; n.przerwa = w.przerwaSek[1];
    if (razem) { n.serie = w.serie ? w.serie[t] : n.serie; if (w.rir) { n.rir = w.rir[t]; n.rirTxt = String(n.rir); } }
  }
  if (n.czas) { n.rir = null; n.rirTxt = null; n.powt = null; }
  return n;
}
/** Czy pozycja jest tą z planu (nie zamiennikiem). */
export function planowa(c) { return !c.plan || (c.plan.id === c.id && c.plan.wariant === c.wariant); }
