// Poprzedni wynik ćwiczenia i podpowiedź podwójnej progresji.
// Reguła z planu: gdy we wszystkich seriach osiągnięto górną granicę zakresu powtórzeń przy zadanym RIR,
// następna sesja to ciężar o jeden poziom wyżej, od dolnej granicy zakresu.
// Aplikacja nie zna skoku ciężaru na maszynie, więc mówi „o jeden poziom” i nie zmienia liczby sama.
// Warianty sprzętowe tego samego ćwiczenia mają osobną historię (założenie 6 z 15.12.2026).
// Punktem odniesienia jest ostatnia wizyta tej samej sesji (Sesja A z Sesją A, wizyta L1 z L1): to samo ćwiczenie w wizycie
// lekkiej ma mniej serii i większy zapas, więc porównanie między nimi wyciszałoby podpowiedź (ustalenie recenzji 2A).

import { zNazwami } from './nazwy.js';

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
 *  (wersje domowe: pauza, trudniejszy wariant). Wynik z innej sesji (np. wizyty lekkiej) się nie liczy.
 *  W domu zakres bez rozpiętości (Pallof press z gumą: 10 na stronę, spacer z kettlebellem: 30 s) nie ma górnej granicy
 *  do osiągnięcia: warunek byłby spełniony przy każdej sesji, więc go nie ma. */
export function warunekProgresji(c, ostatnie) {
  if (!ostatnie || !ostatnie.serie.length || (c.bezObc && !c.progresja) || ostatnie.taSamaSesja === false) return false;
  const gora = c.czas ? c.czas[1] : c.powt ? c.powt[1] : null, dol = c.czas ? c.czas[0] : c.powt ? c.powt[0] : null;
  if ((c.dom || c.miejsce === 'dom') && gora === dol) return false;
  const wPlanie = ostatnie.zaplanowane != null ? ostatnie.zaplanowane : c.serie, rir = ostatnie.rirPlan !== undefined && ostatnie.zaplanowane != null ? ostatnie.rirPlan : c.rir;
  if (gora == null || ostatnie.serie.length < wPlanie) return false;
  return ostatnie.serie.every((s) => (c.czas ? s.sekundy : s.powtorzenia) >= gora && (rir == null || s.rir == null || s.rir >= rir));
}

/** Kroki progresji z wiersza tabeli wersji domowych („powtórzenia → ciężar (do 18 kg) → pauza 2 s”), z nazwami ćwiczeń
 *  zamiast kodów. Pozycja bez własnych kroków: pusta lista. */
function krokiZPlanu(c) { return c.progresja ? c.progresja.split('→').map((x) => zNazwami(x.trim())).filter(Boolean) : []; }
/** Pozycja domowa planu 1–4 w wersji głównej z własnymi krokami progresji (zamiennik ich nie dziedziczy). */
const zWlasnymiKrokami = (c) => !!c.dom && !!c.progresja && c.glowna !== false;

/** Co plan mówi po osiągnięciu górnej granicy we wszystkich seriach i czy następna seria ma startować od dolnej granicy
 *  zakresu. Wynik: { tekst, odDolu }.
 *  Siłownia: ciężar o poziom wyżej, od dołu zakresu (podwójna progresja z planu).
 *  Dom, plan 1–4, wersja główna: kroki z wiersza tabeli autora planu. Gdy pierwszym krokiem są powtórzenia, następny jest
 *  drugi; inaczej aplikacja nie wie, na którym kroku jest właściciel, i podaje całą kolejność jako informację.
 *  Dom, zamiennik planu 1–4 i plan 5–16: kolejność ogólna z dokumentu wersji domowych (`ogolna`, czyli `plan.dom.progresja`).
 *  Licznik wraca na dół zakresu tylko wtedy, gdy kolejnym krokiem jest większy ciężar. */
export function krokProgresji(c, miejsce, ogolna) {
  const od = c.czas ? 'od ' + c.czas[0] + ' s' : c.powt ? 'od ' + c.powt[0] + ' powtórzeń' : 'od dolnej granicy zakresu';
  if (zWlasnymiKrokami(c)) {
    const kroki = krokiZPlanu(c);
    if (kroki.length < 2) return { tekst: 'Z planu: ' + kroki.join('') + '.', odDolu: false };
    if (!/^powtórzenia/.test(kroki[0])) return { tekst: 'Z planu, kolejne kroki: ' + kroki.join('; ') + '.', odDolu: false };
    return { tekst: 'Kolejny krok z planu: ' + kroki[1] + (kroki.length > 2 ? ' (potem: ' + kroki.slice(2).join(', ') + ')' : '') + '.', odDolu: /^ciężar/.test(kroki[1]) && !c.bezObc };
  }
  if ((c.dom || miejsce === 'dom') && ogolna && ogolna.length > 1) return { tekst: 'W domu plan podaje kolejność: ' + ogolna.slice(1, 4).join('; potem ') + '.', odDolu: !c.bezObc };
  return { tekst: 'Dziś ciężar o jeden poziom wyżej, ' + od + '.', odDolu: true };
}

/** Wartości wyjściowe serii o numerze `nr` (od 0): obciążenie i powtórzenia podpowiadane na start.
 *  Ciężar zostaje z ostatniego razu; liczba powtórzeń to ostatni wynik tej serii, a po spełnionym warunku progresji
 *  dolna granica zakresu, o ile kolejnym krokiem jest większy ciężar (`krokProgresji`). */
export function wartosciStartowe(c, ostatnie, nr) {
  const dol = c.czas ? c.czas[0] : c.powt ? c.powt[0] : 1, podnies = warunekProgresji(c, ostatnie);
  const poprzednia = ostatnie && ostatnie.serie[nr] ? ostatnie.serie[nr] : null, pierwsza = ostatnie ? ostatnie.serie[0] : null;
  const ile = poprzednia ? (c.czas ? poprzednia.sekundy : poprzednia.powtorzenia) : null;
  return {
    obciazenie: c.bezObc ? null : (pierwsza ? pierwsza.obciazenie : null),
    jednostka: c.bezObc ? 'brak' : (pierwsza ? pierwsza.jednostka : 'kg'),
    // Bez listy kroków ogólnych wynik `odDolu` jest ten sam: zależy od pozycji, nie od brzmienia zdania.
    ile: (podnies && krokProgresji(c, c.miejsce, ['', '']).odDolu) || ile == null ? dol : ile,
    podnies,
  };
}

/** Dowód postępu po wizycie: największy przyrost względem poprzedniej wizyty z tym samym ćwiczeniem w tym samym wariancie.
 *  Wyższy ciężar liczy się bardziej niż dodatkowe powtórzenia przy tym samym ciężarze. Ćwiczenie bez dokładanego ciężaru
 *  (pompki, podciąganie, deska) ma dowód w powtórzeniach albo w sekundach. Zamienniki nie biorą udziału, bo ich wynik
 *  nie mówi nic o ćwiczeniu z planu. Zwraca null, gdy nie ma z czym porównać albo nic nie urosło.
 *  Wynik: { rodzaj: 'kg' | 'powt' | 'sek', roznica, pozycja, dzis, ostatnio, powtDzis, powtOstatnio }; `dzis` i `ostatnio`
 *  to ciężar w kg albo null przy ćwiczeniu bez ciężaru. */
export function dowodPostepu(dane, wizyta) {
  let naj = null;
  for (const idx of wizyta.kolej) {
    const c = wizyta.pozycje[idx];
    if (c.plan && (c.plan.id !== c.id || c.plan.wariant !== c.wariant)) continue;
    const o = punktOdniesienia(dane, c.id, c.wariant, wizyta);
    if (!o || !o.taSamaSesja || o.dzien > wizyta.dzien) continue;
    const tu = (s) => s.cwiczenie === c.id && s.wariant === c.wariant;
    let k = null, pola = null;
    if (c.bezObc) {
      // Bez ciężaru: suma różnic w kolejnych seriach, w powtórzeniach albo w sekundach utrzymania.
      const ile = (s) => (c.czas ? s.sekundy : s.powtorzenia), wazne = (s) => tu(s) && s.obciazenie == null && ile(s) != null;
      const l = dane.serie.filter((s) => s.wizytaId === wizyta.id && s.pozycja === idx && wazne(s)).sort((x, y) => x.nr - y.nr), os = o.serie.filter(wazne);
      const n = Math.min(l.length, os.length);
      let dr = 0;
      for (let i = 0; i < n; i++) dr += ile(l[i]) - ile(os[i]);
      if (n && dr > 0) { k = { waga: c.czas ? 0.5 : 1, rodzaj: c.czas ? 'sek' : 'powt', roznica: dr }; pola = { dzis: null, ostatnio: null, powtDzis: l.slice(0, n).map(ile), powtOstatnio: os.slice(0, n).map(ile) }; }
    } else {
      const kg = (s) => tu(s) && s.jednostka === 'kg' && s.obciazenie != null && s.powtorzenia != null;
      const l = dane.serie.filter((s) => s.wizytaId === wizyta.id && s.pozycja === idx && kg(s)).sort((x, y) => x.nr - y.nr), os = o.serie.filter(kg);
      if (!l.length || !os.length) continue;
      const dzis = Math.max(...l.map((s) => s.obciazenie)), ostatnio = Math.max(...os.map((s) => s.obciazenie)), dw = dzis - ostatnio;
      const n = Math.min(l.length, os.length);
      let dr = 0;
      for (let i = 0; i < n; i++) dr += l[i].powtorzenia - os[i].powtorzenia;
      k = dw > 0 ? { waga: 2, rodzaj: 'kg', roznica: dw } : dw === 0 && dr > 0 ? { waga: 1, rodzaj: 'powt', roznica: dr } : null;
      pola = { dzis, ostatnio, powtDzis: l.slice(0, n).map((s) => s.powtorzenia), powtOstatnio: os.slice(0, n).map((s) => s.powtorzenia) };
    }
    if (k && (!naj || k.waga > naj.waga || (k.waga === naj.waga && k.roznica > naj.roznica))) naj = { ...k, pozycja: c, ...pola };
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

/** Serie ćwiczenia w podanym wariancie, po których idzie jego historia (wykres, dowód postępu, wynik w check-inie
 *  i w przeglądzie). Gdy wariant ma zapisy z ciężkich sesji planu (A, B, sesje rdzenia), liczą się tylko one: to samo
 *  ćwiczenie w wizycie lekkiej jest celowo lżejsze i mieszałoby wynik (w domu spięcia z obciążeniem są w sesji A
 *  i w wizycie L1, na siłowni wznosy bokiem). Ćwiczenie, którego w ciężkich sesjach nie ma, bierze wszystkie wizyty;
 *  starsza sesja „Dom D” i krótka sesja awaryjna do ciężkich sesji planu nie należą. */
export function serieHistorii(dane, id, wariant) {
  const wszystkie = (dane.serie || []).filter((s) => s.cwiczenie === id && s.wariant === wariant);
  const ciezkie = new Set((dane.wizyty || []).filter((w) => w.rodzaj === 'ciezka').map((w) => w.id));
  const zCiezkich = wszystkie.filter((s) => ciezkie.has(s.wizytaId));
  return zCiezkich.length ? zCiezkich : wszystkie;
}

/** Przyrost ciężaru od pierwszej wizyty z ćwiczeniem (karta Regularność, „dowody postępu”): najwyższy ciężar w kg
 *  z pierwszego i z ostatniego dnia, w wariancie głównym ćwiczenia (warianty mają osobną historię).
 *  Zwraca { wariant, od, do, roznica, wizyt } albo null, gdy nie ma dwóch dni do porównania albo nic nie urosło. */
export function przyrostOdStartu(dane, id) {
  const kg = dane.serie.filter((s) => s.cwiczenie === id && s.jednostka === 'kg' && s.obciazenie != null);
  if (!kg.length) return null;
  const wariant = wariantGlowny({ wizyty: dane.wizyty, serie: kg }, id), dni = new Map();
  for (const s of serieHistorii({ wizyty: dane.wizyty, serie: kg }, id, wariant)) dni.set(s.dzien, Math.max(dni.has(s.dzien) ? dni.get(s.dzien) : -Infinity, s.obciazenie));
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
  for (const s of serieHistorii({ wizyty: dane.wizyty, serie: bez }, id, wariant)) dni.set(s.dzien, Math.max(dni.has(s.dzien) ? dni.get(s.dzien) : -Infinity, s.powtorzenia));
  const klucze = [...dni.keys()].sort();
  if (klucze.length < 2) return null;
  const od = dni.get(klucze[0]), do_ = dni.get(klucze[klucze.length - 1]);
  return do_ > od ? { wariant, od, do: do_, roznica: do_ - od, wizyt: klucze.length } : null;
}
