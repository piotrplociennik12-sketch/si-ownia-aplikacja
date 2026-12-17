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

/** Dowód postępu po wizycie: największy przyrost względem poprzedniej wizyty z tym samym ćwiczeniem w tym samym wariancie.
 *  Wyższy ciężar liczy się bardziej niż dodatkowe powtórzenia przy tym samym ciężarze. Zamienniki nie biorą udziału,
 *  bo ich wynik nie mówi nic o ćwiczeniu z planu. Zwraca null, gdy nie ma z czym porównać albo nic nie urosło.
 *  Wynik: { rodzaj: 'kg' | 'powt', roznica, pozycja, dzis, ostatnio, powtDzis, powtOstatnio }. */
export function dowodPostepu(dane, wizyta) {
  let naj = null;
  for (const idx of wizyta.kolej) {
    const c = wizyta.pozycje[idx];
    if (c.bezObc || (c.plan && (c.plan.id !== c.id || c.plan.wariant !== c.wariant))) continue;
    const kg = (s) => s.cwiczenie === c.id && s.wariant === c.wariant && s.jednostka === 'kg' && s.obciazenie != null && s.powtorzenia != null;
    const l = dane.serie.filter((s) => s.wizytaId === wizyta.id && s.pozycja === idx && kg(s)).sort((a, b) => a.nr - b.nr);
    const o = ostatnieSerie(dane, c.id, c.wariant, wizyta.id), os = o ? o.serie.filter(kg) : [];
    if (!l.length || !os.length || o.dzien > wizyta.dzien) continue;
    const dzis = Math.max(...l.map((s) => s.obciazenie)), ostatnio = Math.max(...os.map((s) => s.obciazenie)), dw = dzis - ostatnio;
    const n = Math.min(l.length, os.length);
    let dr = 0;
    for (let i = 0; i < n; i++) dr += l[i].powtorzenia - os[i].powtorzenia;
    const k = dw > 0 ? { waga: 2, rodzaj: 'kg', roznica: dw } : dw === 0 && dr > 0 ? { waga: 1, rodzaj: 'powt', roznica: dr } : null;
    if (k && (!naj || k.waga > naj.waga || (k.waga === naj.waga && k.roznica > naj.roznica))) {
      naj = { ...k, pozycja: c, dzis, ostatnio, powtDzis: l.slice(0, n).map((s) => s.powtorzenia), powtOstatnio: os.slice(0, n).map((s) => s.powtorzenia) };
    }
  }
  if (naj) delete naj.waga;
  return naj;
}
/** Czy którekolwiek ćwiczenie tej wizyty ma wcześniejszy zapis (do tekstu „tyle samo co ostatnio”). */
export function maHistorie(dane, wizyta) {
  return wizyta.kolej.some((idx) => { const c = wizyta.pozycje[idx], o = ostatnieSerie(dane, c.id, c.wariant, wizyta.id); return !!o && o.dzien <= wizyta.dzien; });
}
