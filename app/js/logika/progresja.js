// Poprzedni wynik ćwiczenia i podpowiedź podwójnej progresji.
// Reguła z planu: gdy we wszystkich seriach osiągnięto górną granicę zakresu powtórzeń przy zadanym RIR,
// następna sesja to ciężar o jeden poziom wyżej, od dolnej granicy zakresu.
// Aplikacja nie zna skoku ciężaru na maszynie, więc mówi „o jeden poziom” i nie zmienia liczby sama.
// Warianty sprzętowe tego samego ćwiczenia mają osobną historię (założenie 6 z 15.12.2026).
// Punktem odniesienia jest ostatnia wizyta tej samej sesji (Sesja A z Sesją A, wizyta L1 z L1): to samo ćwiczenie w wizycie
// lekkiej ma mniej serii i większy zapas, więc porównanie między nimi wyciszałoby podpowiedź (ustalenie recenzji 2A).

/** Serie ćwiczenia w wariancie z ostatniej wizyty przed podaną (albo z ostatniej w ogóle), w kolejności wykonania.
 *  `opcje.sesja` zawęża szukanie do wizyt tej samej sesji (np. tylko Sesja A): wizyta lekka z tym samym ćwiczeniem ma mniej
 *  serii i inny zapas, więc nie jest dobrym punktem odniesienia dla ciężkiej sesji.
 *  Wynik: { dzien, wizytaId, sesja, serie, zaplanowane, rirPlan }; dwa ostatnie pola mówią, ile serii i z jakim RIR było
 *  wtedy w planie (null, gdy rekordu tamtej wizyty nie ma). */
export function ostatnieSerie(dane, id, wariant, pomijajWizyte, opcje = {}) {
  let naj = null;
  for (const s of dane.serie) {
    if (s.cwiczenie !== id || s.wariant !== wariant || s.wizytaId === pomijajWizyte) continue;
    if (opcje.sesja && s.sesja !== opcje.sesja) continue;
    if (!naj || s.dzien > naj.dzien || (s.dzien === naj.dzien && (s.czas || 0) > (naj.czas || 0))) naj = s;
  }
  if (!naj) return null;
  const serie = dane.serie.filter((s) => s.wizytaId === naj.wizytaId && s.cwiczenie === id && s.wariant === wariant).sort((a, b) => a.nr - b.nr);
  const wizyta = (dane.wizyty || []).find((w) => w.id === naj.wizytaId), pozycja = wizyta && wizyta.pozycje ? wizyta.pozycje[naj.pozycja] : null;
  const taSama = pozycja && pozycja.id === id && pozycja.wariant === wariant;
  return { dzien: naj.dzien, wizytaId: naj.wizytaId, sesja: naj.sesja || null, serie, zaplanowane: taSama ? pozycja.serie : null, rirPlan: taSama ? pozycja.rir : null };
}
/** Punkt odniesienia dla bieżącej wizyty: ostatnia wizyta tej samej sesji, a gdy takiej nie było, ostatnia z tym ćwiczeniem
 *  w ogóle (żeby ciężar był wpisany także przy pierwszej wizycie danego rodzaju). Pole `taSamaSesja` mówi, który to przypadek. */
export function punktOdniesienia(dane, id, wariant, wizyta) {
  const wSesji = wizyta.sesja ? ostatnieSerie(dane, id, wariant, wizyta.id, { sesja: wizyta.sesja }) : null;
  if (wSesji) return { ...wSesji, taSamaSesja: true };
  const inne = ostatnieSerie(dane, id, wariant, wizyta.id);
  return inne ? { ...inne, taSamaSesja: !wizyta.sesja } : null;
}

/** Czy ostatnim razem spełniony był warunek podniesienia ciężaru z planu: we wszystkich seriach, które były wtedy w planie,
 *  górna granica powtórzeń (albo sekund) i zapas nie mniejszy niż zadany RIR. Brak wpisanego RIR nie blokuje podpowiedzi.
 *  Ćwiczenia bez dokładanego ciężaru nie mają czego podnosić, chyba że plan podaje dla pozycji własne kroki progresji
 *  (wersje domowe: pauza, trudniejszy wariant). Wynik z innej sesji (np. wizyty lekkiej) się nie liczy. */
export function warunekProgresji(c, ostatnie) {
  if (!ostatnie || !ostatnie.serie.length || (c.bezObc && !c.progresja) || ostatnie.taSamaSesja === false) return false;
  const gora = c.czas ? c.czas[1] : c.powt ? c.powt[1] : null;
  const wPlanie = ostatnie.zaplanowane != null ? ostatnie.zaplanowane : c.serie, rir = ostatnie.rirPlan !== undefined && ostatnie.zaplanowane != null ? ostatnie.rirPlan : c.rir;
  if (gora == null || ostatnie.serie.length < wPlanie) return false;
  return ostatnie.serie.every((s) => (c.czas ? s.sekundy : s.powtorzenia) >= gora && (rir == null || s.rir == null || s.rir >= rir));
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
    const o = punktOdniesienia(dane, c.id, c.wariant, wizyta), os = o && o.taSamaSesja ? o.serie.filter(kg) : [];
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
  return wizyta.kolej.some((idx) => { const c = wizyta.pozycje[idx], o = punktOdniesienia(dane, c.id, c.wariant, wizyta); return !!o && o.taSamaSesja && o.dzien <= wizyta.dzien; });
}

/** Wariant sprzętu, po którym idzie historia ćwiczenia (wykres, dowód postępu, wynik w check-inie i w przeglądzie).
 *  Jest to wariant z ciężkich sesji, czyli wizyt z kolejki (A, B, Dom D, sesje rdzenia): to on niesie progresję, a w planie
 *  codziennym wizyt lekkich z innym wariantem jest więcej. Wśród takich wariantów wygrywa ten z największą liczbą
 *  ciężkich wizyt, przy remisie ostatnio używany. Ćwiczenie, którego w ciężkich sesjach nie ma, bierze wariant
 *  z największą liczbą wizyt. Bez zapisanych serii: null. */
export function wariantGlowny(dane, id) {
  const ciezkie = new Set((dane.wizyty || []).filter((w) => w.kolejka != null).map((w) => w.id)), warianty = new Map();
  for (const s of dane.serie || []) {
    if (s.cwiczenie !== id) continue;
    const w = warianty.get(s.wariant) || { wizyty: new Set(), ciezkie: new Set(), ostatni: '' };
    w.wizyty.add(s.wizytaId);
    if (ciezkie.has(s.wizytaId)) w.ciezkie.add(s.wizytaId);
    if (s.dzien > w.ostatni) w.ostatni = s.dzien;
    warianty.set(s.wariant, w);
  }
  if (!warianty.size) return null;
  // Gdy ćwiczenie jest w ciężkich sesjach, liczą się tylko one (wariant bez nich ma zero i przegrywa); inaczej wszystkie wizyty.
  const wszystkie = [...warianty.entries()], saCiezkie = wszystkie.some(([, w]) => w.ciezkie.size > 0);
  const ile = (w) => (saCiezkie ? w.ciezkie.size : w.wizyty.size);
  return wszystkie.sort((a, b) => ile(b[1]) - ile(a[1]) || (a[1].ostatni < b[1].ostatni ? 1 : -1))[0][0];
}

/** Przyrost ciężaru od pierwszej wizyty z ćwiczeniem (karta Regularność, „dowody postępu”): najwyższy ciężar w kg
 *  z pierwszego i z ostatniego dnia, w wariancie głównym ćwiczenia (warianty mają osobną historię).
 *  Zwraca { wariant, od, do, roznica, wizyt } albo null, gdy nie ma dwóch dni do porównania albo nic nie urosło. */
export function przyrostOdStartu(dane, id) {
  const kg = dane.serie.filter((s) => s.cwiczenie === id && s.jednostka === 'kg' && s.obciazenie != null);
  if (!kg.length) return null;
  const wariant = wariantGlowny({ wizyty: dane.wizyty, serie: kg }, id), dni = new Map();
  for (const s of kg) if (s.wariant === wariant) dni.set(s.dzien, Math.max(dni.has(s.dzien) ? dni.get(s.dzien) : -Infinity, s.obciazenie));
  const klucze = [...dni.keys()].sort();
  if (klucze.length < 2) return null;
  const od = dni.get(klucze[0]), do_ = dni.get(klucze[klucze.length - 1]);
  return do_ > od ? { wariant, od, do: do_, roznica: do_ - od, wizyt: klucze.length } : null;
}

/** To samo dla ćwiczenia bez dokładanego ciężaru (pompki, podciąganie): najlepsza seria w powtórzeniach z pierwszego
 *  i z ostatniego dnia, w wariancie głównym. Zwraca { wariant, od, do, roznica, wizyt } albo null, gdy ćwiczenie ma
 *  ciężar, nie ma dwóch dni do porównania albo nic nie urosło. */
export function przyrostPowtorzenOdStartu(dane, id) {
  const bez = dane.serie.filter((s) => s.cwiczenie === id && s.obciazenie == null && s.powtorzenia != null);
  if (!bez.length || dane.serie.some((s) => s.cwiczenie === id && s.obciazenie != null)) return null;
  const wariant = wariantGlowny({ wizyty: dane.wizyty, serie: bez }, id), dni = new Map();
  for (const s of bez) if (s.wariant === wariant) dni.set(s.dzien, Math.max(dni.has(s.dzien) ? dni.get(s.dzien) : -Infinity, s.powtorzenia));
  const klucze = [...dni.keys()].sort();
  if (klucze.length < 2) return null;
  const od = dni.get(klucze[0]), do_ = dni.get(klucze[klucze.length - 1]);
  return do_ > od ? { wariant, od, do: do_, roznica: do_ - od, wizyt: klucze.length } : null;
}
