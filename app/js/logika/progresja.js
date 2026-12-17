// Poprzedni wynik ćwiczenia i podpowiedź podwójnej progresji.
// Reguła z planu: gdy we wszystkich seriach osiągnięto górną granicę zakresu powtórzeń przy zadanym RIR,
// następna sesja to ciężar o jeden poziom wyżej, od dolnej granicy zakresu.
// Aplikacja nie zna skoku ciężaru na maszynie, więc mówi „o jeden poziom” i nie zmienia liczby sama.
// Warianty sprzętowe tego samego ćwiczenia mają osobną historię (założenie 6 z 15.12.2026).

/** Serie ćwiczenia w wariancie z ostatniej wizyty przed podaną (albo z ostatniej w ogóle), w kolejności wykonania. */
export function ostatnieSerie(dane, id, wariant, pomijajWizyte) {
  let naj = null;
  for (const s of dane.serie) {
    if (s.cwiczenie !== id || s.wariant !== wariant || s.wizytaId === pomijajWizyte) continue;
    if (!naj || s.dzien > naj.dzien || (s.dzien === naj.dzien && (s.czas || 0) > (naj.czas || 0))) naj = s;
  }
  if (!naj) return null;
  const serie = dane.serie.filter((s) => s.wizytaId === naj.wizytaId && s.cwiczenie === id && s.wariant === wariant).sort((a, b) => a.nr - b.nr);
  return { dzien: naj.dzien, wizytaId: naj.wizytaId, serie };
}

/** Czy ostatnim razem spełniony był warunek podniesienia ciężaru: tyle serii, ile jest w planie na dziś, każda z górną
 *  granicą powtórzeń (albo sekund) i z zapasem nie mniejszym niż zadany RIR. Brak wpisanego RIR nie blokuje podpowiedzi. */
export function warunekProgresji(c, ostatnie) {
  if (!ostatnie || !ostatnie.serie.length) return false;
  const gora = c.czas ? c.czas[1] : c.powt ? c.powt[1] : null;
  if (gora == null || ostatnie.serie.length < c.serie) return false;
  return ostatnie.serie.every((s) => (c.czas ? s.sekundy : s.powtorzenia) >= gora && (c.rir == null || s.rir == null || s.rir >= c.rir));
}

/** Wartości wyjściowe serii o numerze `nr` (od 0): obciążenie i powtórzenia podpowiadane na start.
 *  Ciężar zostaje z ostatniego razu; liczba powtórzeń to ostatni wynik tej serii, a po spełnionym warunku progresji
 *  dolna granica zakresu (bo ciężar ma pójść w górę). */
export function wartosciStartowe(c, ostatnie, nr) {
  const dol = c.czas ? c.czas[0] : c.powt ? c.powt[0] : 1, podnies = warunekProgresji(c, ostatnie);
  const poprzednia = ostatnie && ostatnie.serie[nr] ? ostatnie.serie[nr] : null, pierwsza = ostatnie ? ostatnie.serie[0] : null;
  const ile = poprzednia ? (c.czas ? poprzednia.sekundy : poprzednia.powtorzenia) : null;
  return {
    obciazenie: c.bezObc ? null : (pierwsza ? pierwsza.obciazenie : null),
    jednostka: c.bezObc ? 'brak' : (pierwsza ? pierwsza.jednostka : 'kg'),
    ile: podnies || ile == null ? dol : ile,
    podnies,
  };
}
