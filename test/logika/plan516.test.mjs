// Plan na tygodnie 5–16: spójność danych i reguły silnika. Uruchom: node --test test/logika/
// Liczby pochodzą z dokumentu planu (data/plan-5-16.json generuje tools/plan-5-16-z-dokumentu.py); testy sprawdzają,
// czy dane są kompletne i czy aplikacja liczy z nich to, co dokument podaje w tabelach kontrolnych.
import test from 'node:test';
import assert from 'node:assert/strict';
import { plan, plan516, karty } from './pomoc.mjs';

const TYGODNIE = Array.from({ length: 12 }, (_, i) => 5 + i);

test('plan 5–16: każdy wariant slotu ma kartę ćwiczenia i wpis w rejestrze wariantów', () => {
  // Rejestr wariantów: plan 1–4, plan 5–16 i nazwy z dokumentu wersji domowych.
  const wRejestrze = (id, klucz) => [...(plan.warianty[id] || []), ...(plan516.warianty[id] || []), ...(plan.dom.warianty[id] || [])].some((w) => w.klucz === klucz);
  assert.equal(Object.keys(plan516.slots).length, 14);
  for (const [sid, s] of Object.entries(plan516.slots)) {
    assert.ok(s.silownia.length >= 1 && s.dom.length >= 2, sid + ' ma wariant na siłownię i co najmniej dwa do domu');
    for (const w of [...s.silownia, ...s.dom]) {
      assert.ok(karty.some((k) => k.id === w.id), sid + ': brak karty ' + w.id);
      assert.ok(wRejestrze(w.id, w.wariant), sid + ': brak wariantu ' + w.id + ':' + w.wariant + ' w rejestrze');
    }
  }
});

test('plan 5–16: sesje wskazują istniejące sloty i kategorie, a tryby istniejące sesje', () => {
  assert.deepEqual(Object.keys(plan516.sessions).sort(), ['A', 'B', 'C', 'D', 'L1', 'L2', 'L3', 'L4']);
  for (const [id, s] of Object.entries(plan516.sessions)) {
    assert.ok(s.pozycje.length >= 2, id);
    for (const p of s.pozycje) {
      assert.ok(plan516.slots[p.slot], id + ': slot ' + p.slot);
      for (const blok of ['1', '2', '3']) assert.ok(plan516.categories[blok][p.kategoria], id + ': kategoria ' + p.kategoria + ' w bloku ' + blok);
    }
  }
  assert.deepEqual(Object.keys(plan516.modes).sort(), ['3x', '4x', 'codzienny']);
  for (const m of Object.values(plan516.modes)) {
    assert.deepEqual(Object.keys(m.dni), ['pon', 'wt', 'sr', 'czw', 'pt', 'sob', 'nd']);
    for (const sid of Object.values(m.dni)) if (sid) assert.ok(plan516.sessions[sid], 'sesja ' + sid);
  }
  // Rdzeń A, B, C jest w każdym trybie; dodatek różni tryby.
  for (const m of Object.values(plan516.modes)) assert.deepEqual(Object.values(m.dni).filter((x) => ['A', 'B', 'C'].includes(x)), ['A', 'B', 'C']);
  assert.deepEqual(Object.values(plan516.modes.codzienny.dni), ['A', 'L1', 'B', 'L2', 'C', 'L3', 'L4']);
  assert.deepEqual(Object.values(plan516.modes['4x'].dni), ['A', 'D', null, 'B', null, 'C', null]);
  assert.deepEqual(Object.values(plan516.modes['3x'].dni), ['A', null, null, 'B', null, 'C', null]);
});

test('plan 5–16: suma serii na partię w każdym trybie i tygodniu zgadza się z tabelą objętości z dokumentu', () => {
  let porownan = 0;
  for (const [tryb, m] of Object.entries(plan516.modes)) {
    for (const t of TYGODNIE) {
      const blok = Math.floor((t - 5) / 4) + 1, tb = (t - 5) % 4, suma = {};
      for (const sid of Object.values(m.dni)) {
        if (!sid) continue;
        for (const p of plan516.sessions[sid].pozycje) {
          const partia = plan516.slots[p.slot].partia;
          suma[partia] = (suma[partia] || 0) + plan516.categories[blok][p.kategoria].serie[tb];
        }
      }
      for (const [partia, wiersz] of Object.entries(plan516.weeklyVolume[tryb])) {
        assert.equal(wiersz.length, 12, tryb + ': ' + partia);
        assert.equal(suma[partia] || 0, wiersz[t - 5], `${tryb}, tydzień ${t}, ${partia}`);
        porownan++;
      }
      assert.deepEqual(Object.keys(suma).sort(), Object.keys(plan516.weeklyVolume[tryb]).sort(), tryb + ': te same partie');
    }
  }
  assert.equal(porownan, 3 * 12 * 11);
});

test('plan 5–16: trzy bloki po cztery tygodnie, deload w tygodniach 8, 12 i 16', () => {
  assert.deepEqual(plan516.blocks.map((b) => [b.nr, b.tygodnie, b.deload]), [[1, [5, 8], 8], [2, [9, 12], 12], [3, [13, 16], 16]]);
  // Wartości z tabel kategorii: blok 1 COMP 3/3/4/2 serie, 8–12 powt., RIR 2/2/2/4; blok 2 COMP 6–10 powt.; blok 3 COMP 4/4/5/2.
  assert.deepEqual(plan516.categories['1'].COMP.serie, [3, 3, 4, 2]);
  assert.deepEqual(plan516.categories['1'].COMP.powt, [8, 12]);
  assert.deepEqual(plan516.categories['1'].COMP.rir, [2, 2, 2, 4]);
  assert.deepEqual(plan516.categories['1'].COMP.przerwaSek, [120, 120]);
  assert.deepEqual(plan516.categories['2'].COMP.powt, [6, 10]);
  assert.deepEqual(plan516.categories['3'].COMP.serie, [4, 4, 5, 2]);
  assert.deepEqual(plan516.categories['1'].ADD.serie, [2, 3, 3, 1]);
  assert.deepEqual(plan516.categories['1'].ABS.przerwaSek, [60, 90]);
  // Stabilizacja ma zakres zależny od ćwiczenia i nie ma RIR.
  assert.deepEqual(plan516.categories['1'].STAB.wg.T11, { powt: [10, 10], naStrone: true });
  assert.deepEqual(plan516.categories['1'].STAB.wg.T19, { czasSek: [20, 45] });
  assert.deepEqual(plan516.categories['3'].STAB.wg.T19, { czasSek: [30, 60] });
  assert.equal(plan516.categories['1'].STAB.rir, null);
  // Blok 3, tydzień 3: w izolacjach i brzuchu ostatnia seria może dojść do RIR 0–1.
  assert.deepEqual(plan516.categories['3'].ISO.rir, [1, 1, 1, 4]);
  assert.equal(plan516.categories['3'].ISO.ostatniaSeria[2], '0–1');
  assert.equal(plan516.categories['3'].ABS.ostatniaSeria[2], '0–1');
  assert.equal(plan516.categories['1'].ISO.ostatniaSeria, undefined);
});

test('karty T23–T31: komplet opisów; film mają T27–T30, a T23–T26 i T31 czekają na ustalenie', () => {
  for (let n = 23; n <= 31; n++) {
    const k = karty.find((x) => x.id === 'T' + n);
    assert.ok(k, 'karta T' + n);
    assert.ok(k.name && k.setup && k.steps.length >= 1 && k.goodIf && k.errors.length >= 2, 'T' + n + ': ustawienie, wykonanie, „dobrze, jeśli” i błędy');
    const film = k.media.filter((m) => m.kind === 'youtube');
    assert.equal(film.length, n >= 27 && n <= 30 ? 1 : 0, 'T' + n + ': film');
    assert.doesNotMatch(JSON.stringify(k), /DO USTALENIA/, 'T' + n + ': znacznik otwartej sprawy nie trafia na kartę');
  }
  // Karty T32–T42 doszły z dokumentu wersji domowych.
  assert.equal(karty.length, 42);
  for (let n = 32; n <= 42; n++) {
    const k = karty.find((x) => x.id === 'T' + n);
    assert.ok(k && k.name && k.setup && k.steps.length >= 1 && k.goodIf && k.errors.length >= 2, 'T' + n + ': ustawienie, wykonanie, „dobrze, jeśli” i błędy');
    assert.doesNotMatch(JSON.stringify(k), /DO USTALENIA|Piotr/, 'T' + n);
  }
});

// ---------------------------------------------------------------------------------------------------------------------
// Silnik planu 5–16 (app/js/logika/plan516.js)
// ---------------------------------------------------------------------------------------------------------------------
import { codzienny, puste } from './pomoc.mjs';
import { dodajDni } from '../../app/js/logika/czas.js';
import { aktywny516, tydzien516, sesjaDnia516, pozycje516, objetoscTygodnia, wariantySlotu, idSesji516 } from '../../app/js/logika/plan516.js';

/** Start tygodnia 5 w poniedziałek 18.01.2027 (cztery tygodnie po starcie planu 1–4 z 21.12.2026). */
const START = '2027-01-18';
const u516 = (tryb) => ({ ...codzienny, plan516Start: START, plan516Tryb: tryb });
const dzien = (tydzien, dzienTygodnia) => dodajDni(START, (tydzien - 5) * 7 + dzienTygodnia);     // 0 = poniedziałek
let nr = 0;
/** Zrobiona wizyta planu 5–16: sesja rdzenia z kolejki (0 = A, 1 = B, 2 = C) albo dodatek (kolejka null). */
const wizyta516 = (d, sesja, kolejka, pola = {}) => ({ id: 'p' + ++nr, dzien: d, plan: '5-16', sesja: idSesji516(sesja), kolejka, stan: 'pelna', zr: 10, ws: 10, rodzaj: kolejka == null ? 'lekka' : 'ciezka', ...pola });
const kiedy = (tydzien) => tydzien516(dzien(tydzien, 0), START);
const klucze = (lista) => lista.map((c) => c.id + ':' + c.wariant);

test('plan 5–16 działa od ustawionego poniedziałku i tylko z wybranym trybem', () => {
  assert.equal(aktywny516(u516('3x'), '2027-01-17'), false, 'dzień przed startem to jeszcze plan 1–4');
  assert.equal(aktywny516(u516('3x'), START), true);
  assert.equal(aktywny516(u516(null), START), false, 'start bez trybu nie włącza planu');
  assert.equal(aktywny516(u516('5x'), START), false, 'nieznany tryb nie włącza planu');
  assert.equal(aktywny516({ ...codzienny }, START), false, 'bez daty startu plan 5–16 nie działa');
});

test('tydzień planu wyznacza blok i tydzień bloku; tygodnie 8, 12 i 16 to deload', () => {
  assert.deepEqual(tydzien516(START, START), { tydzien: 5, blok: 1, tb: 1, deload: false, poPlanie: false });
  assert.deepEqual(tydzien516(dzien(5, 6), START), { tydzien: 5, blok: 1, tb: 1, deload: false, poPlanie: false });
  assert.deepEqual(tydzien516(dzien(8, 0), START), { tydzien: 8, blok: 1, tb: 4, deload: true, poPlanie: false });
  assert.deepEqual(tydzien516(dzien(9, 0), START), { tydzien: 9, blok: 2, tb: 1, deload: false, poPlanie: false });
  assert.deepEqual(tydzien516(dzien(12, 3), START), { tydzien: 12, blok: 2, tb: 4, deload: true, poPlanie: false });
  assert.deepEqual(tydzien516(dzien(16, 6), START), { tydzien: 16, blok: 3, tb: 4, deload: true, poPlanie: false });
  // Po tygodniu 16 plan milczy: aplikacja powtarza blok 3 w tym samym rytmie, więc deload wraca co czwarty tydzień.
  assert.deepEqual(tydzien516(dzien(17, 0), START), { tydzien: 17, blok: 3, tb: 1, deload: false, poPlanie: true });
  assert.deepEqual(tydzien516(dzien(19, 0), START), { tydzien: 19, blok: 3, tb: 3, deload: false, poPlanie: true });
  assert.deepEqual(tydzien516(dzien(20, 6), START), { tydzien: 20, blok: 3, tb: 4, deload: true, poPlanie: true });
  assert.deepEqual(tydzien516(dzien(21, 0), START), { tydzien: 21, blok: 3, tb: 1, deload: false, poPlanie: true });
  assert.deepEqual(objetoscTygodnia(plan516, '3x', 20), objetoscTygodnia(plan516, '3x', 16), 'objętość po planie liczy się jak w bloku 3');
});

test('deload: w tygodniach 8, 12 i 16 sesja A ma serie i RIR deloadu (kryterium 3 z dokumentu)', () => {
  for (const [t, serieComp] of [[8, 2], [12, 2], [16, 2]]) {
    const a = pozycje516(plan516, plan, 'A', kiedy(t), 'silownia');
    const klatka = a.find((c) => c.slot === 'KL_PRESS');
    assert.equal(klatka.serie, serieComp, 'tydzień ' + t);
    assert.equal(klatka.rir, 4, 'tydzień ' + t);
  }
  // Tydzień 7 (trzeci tydzień bloku 1): COMP 4 serie, RIR 2, 8–12 powtórzeń, przerwa 2 min.
  const k7 = pozycje516(plan516, plan, 'A', kiedy(7), 'silownia').find((c) => c.slot === 'KL_PRESS');
  assert.deepEqual([k7.serie, k7.rir, k7.powt, k7.przerwa], [4, 2, [8, 12], 120]);
  // Blok 2: wielostawowe schodzą na 6–10 powtórzeń.
  assert.deepEqual(pozycje516(plan516, plan, 'A', kiedy(9), 'silownia').find((c) => c.slot === 'KL_PRESS').powt, [6, 10]);
});

test('zmiana trybu w tygodniu 6 nie zmienia numeru tygodnia ani parametrów sesji rdzenia (kryterium 1)', () => {
  const pon = dzien(6, 0), dane = puste();
  const wyniki = ['3x', '4x', 'codzienny'].map((tryb) => sesjaDnia516(plan516, u516(tryb), dane, pon));
  for (const s of wyniki) assert.deepEqual([s.typ, s.sesjaId, s.kolejka], ['rdzen', 'A', 0]);
  assert.equal(tydzien516(pon, START).tydzien, 6);
  // Parametry sesji zależą od bloku i tygodnia, nie od trybu.
  assert.deepEqual(pozycje516(plan516, plan, 'A', kiedy(6), 'silownia').map((c) => [c.slot, c.serie, c.rir]),
    [['BRZ_ZGIECIE', 3, 2], ['KL_PRESS', 3, 2], ['PL_VERT', 3, 2], ['BARK_BOK', 3, 2], ['TRICEPS', 3, 2], ['NOGI_PRZOD', 2, 3]]);
});

test('sesja w domu: te same sloty, serie i RIR, warianty domowe i zakres powtórzeń do 30 (kryterium 2)', () => {
  const sil = pozycje516(plan516, plan, 'A', kiedy(5), 'silownia'), dom = pozycje516(plan516, plan, 'A', kiedy(5), 'dom');
  assert.deepEqual(dom.map((c) => [c.slot, c.serie, c.rir]), sil.map((c) => [c.slot, c.serie, c.rir]));
  assert.deepEqual(klucze(sil), ['T09:maszyna', 'T01:maszyna', 'T03:wyciag', 'T06:maszyna', 'T07:wyciag', 'T12:suwnica']);
  assert.deepEqual(klucze(dom), ['T25:hantel', 'T15:podloga', 'T32:podchwyt', 'T06:hantle', 'T35:hantle', 'T20:kettlebell']);
  assert.ok(dom.every((c) => c.miejsce === 'dom') && sil.every((c) => c.miejsce === 'silownia'));
  // Podciąganie ma zakres z dokumentu wersji domowych (3–10), a nie ogólny zakres domowy; negatywy mają 3–5 opuszczeń
  // i warunek końca serii zamiast RIR.
  assert.deepEqual(dom.find((c) => c.slot === 'PL_VERT').powt, [3, 10]);
  const neg = pozycje516(plan516, plan, 'A', kiedy(5), 'dom', { PL_VERT: 'T33:drazek' }).find((c) => c.slot === 'PL_VERT');
  assert.deepEqual([neg.id, neg.powt, neg.rir, neg.rirTxt, neg.tempo, neg.koniec, neg.serie], ['T33', [3, 5], null, null, '5 s opuszczania', 'koniec, gdy opuszczanie < 3 s', dom.find((c) => c.slot === 'PL_VERT').serie]);
  // Siłownia: zakres z kategorii. Dom: od dolnej granicy kategorii (nie mniej niż 8) do 30.
  assert.deepEqual(sil.find((c) => c.slot === 'KL_PRESS').powt, [8, 12]);
  assert.deepEqual(dom.find((c) => c.slot === 'KL_PRESS').powt, [8, 30]);
  assert.deepEqual(dom.find((c) => c.slot === 'BARK_BOK').powt, [10, 30]);
  assert.deepEqual(pozycje516(plan516, plan, 'A', kiedy(9), 'dom').find((c) => c.slot === 'KL_PRESS').powt, [8, 30], 'blok 2: 6–10 na siłowni, w domu od 8');
  // Ćwiczenia bez dokładanego ciężaru i jednostronne są oznaczone, żeby zapis serii pytał o właściwe rzeczy.
  assert.equal(dom.find((c) => c.id === 'T15').bezObc, true);
  assert.equal(dom.find((c) => c.id === 'T06').naStrone, false, 'wznosy z dwoma hantlami idą oburącz');
  assert.equal(pozycje516(plan516, plan, 'A', kiedy(5), 'dom', { BARK_BOK: 'T06:lezac' }).find((c) => c.slot === 'BARK_BOK').naStrone, true);
  assert.equal(sil.find((c) => c.id === 'T06').naStrone, false);
});

test('objętość tygodnia liczona przez silnik zgadza się z tabelą dokumentu w każdym trybie (kryterium 4)', () => {
  for (const tryb of ['3x', '4x', 'codzienny']) {
    for (let t = 5; t <= 16; t++) {
      const o = objetoscTygodnia(plan516, tryb, t);
      for (const [partia, wiersz] of Object.entries(plan516.weeklyVolume[tryb])) assert.equal(o[partia] || 0, wiersz[t - 5], `${tryb}, tydzień ${t}, ${partia}`);
    }
  }
});

test('sesje rdzenia idą kolejką A, B, C; opuszczona wraca jako następna, a dodatek nie jest nadrabiany', () => {
  const u = u516('3x');
  // Nic nie zrobiono: poniedziałek A, czwartek nadal A (poniedziałkowa przepadła, kolejka stoi).
  assert.deepEqual(sesjaDnia516(plan516, u, puste(), dzien(5, 3)).sesjaId, 'A');
  // Poniedziałek A zrobiona: czwartek B, sobota (po czwartkowej B) C, następny poniedziałek znów A.
  const d1 = { ...puste(), wizyty: [wizyta516(dzien(5, 0), 'A', 0)] };
  assert.deepEqual([sesjaDnia516(plan516, u, d1, dzien(5, 3)).sesjaId, sesjaDnia516(plan516, u, d1, dzien(5, 3)).kolejka], ['B', 1]);
  const d2 = { ...puste(), wizyty: [wizyta516(dzien(5, 0), 'A', 0), wizyta516(dzien(5, 3), 'B', 1)] };
  assert.equal(sesjaDnia516(plan516, u, d2, dzien(5, 5)).sesjaId, 'C');
  const d3 = { ...puste(), wizyty: [...d2.wizyty, wizyta516(dzien(5, 5), 'C', 2)] };
  assert.equal(sesjaDnia516(plan516, u, d3, dzien(6, 0)).sesjaId, 'A');
  // Sesja przerwana przed połową serii nie przesuwa kolejki (ta sama zasada co w planie 1–4).
  const d4 = { ...puste(), wizyty: [wizyta516(dzien(5, 0), 'A', 0, { stan: 'niepelna', zr: 3, ws: 10 })] };
  assert.equal(sesjaDnia516(plan516, u, d4, dzien(5, 3)).sesjaId, 'A');
  // Dni bez sesji w trybie 3× i dodatek D we wtorek w trybie 4×.
  assert.deepEqual([sesjaDnia516(plan516, u, puste(), dzien(5, 1)).typ, sesjaDnia516(plan516, u, puste(), dzien(5, 1)).sesjaId], ['brak', null]);
  assert.deepEqual([sesjaDnia516(plan516, u516('4x'), puste(), dzien(5, 1)).typ, sesjaDnia516(plan516, u516('4x'), puste(), dzien(5, 1)).sesjaId], ['dodatek', 'D']);
  // Tryb codzienny: opuszczona wtorkowa L1 nie wraca w środę; środa to sesja rdzenia.
  const c = u516('codzienny');
  assert.deepEqual([sesjaDnia516(plan516, c, d1, dzien(5, 1)).typ, sesjaDnia516(plan516, c, d1, dzien(5, 1)).sesjaId], ['lekka', 'L1']);
  assert.deepEqual([sesjaDnia516(plan516, c, d1, dzien(5, 2)).typ, sesjaDnia516(plan516, c, d1, dzien(5, 2)).sesjaId], ['rdzen', 'B']);
  // Wizyty planu 1–4 (bez pola plan) nie biorą udziału w kolejce planu 5–16.
  const stare = { ...puste(), wizyty: [{ id: 's1', dzien: '2027-01-15', sesja: 'CODZ_B', kolejka: 1, stan: 'pelna', zr: 12, ws: 12 }] };
  assert.equal(sesjaDnia516(plan516, u, stare, START).sesjaId, 'A');
});

test('dwie sesje rdzenia nie wypadają dzień po dniu: po rdzeniu wczoraj dziś jest wczorajszy dodatek albo dzień bez sesji', () => {
  // Tryb codzienny: sesja B zrobiona we wtorek (przesunięta z środy). Środa to dzień rdzenia z trybu, ale wypada na nią L1.
  const c = u516('codzienny');
  const d = { ...puste(), wizyty: [wizyta516(dzien(5, 0), 'A', 0), wizyta516(dzien(5, 1), 'B', 1)] };
  const sroda = sesjaDnia516(plan516, c, d, dzien(5, 2));
  assert.deepEqual([sroda.typ, sroda.sesjaId, sroda.zamiastRdzenia, sroda.kolejka], ['lekka', 'L1', true, null]);
  // Gdy wtorkowa L1 też była zrobiona (rano L1, wieczorem rdzeń się nie zdarza, ale zapis może istnieć), środa jest bez sesji.
  const d2 = { ...d, wizyty: [...d.wizyty, wizyta516(dzien(5, 1), 'L1', null)] };
  assert.deepEqual([sesjaDnia516(plan516, c, d2, dzien(5, 2)).typ, sesjaDnia516(plan516, c, d2, dzien(5, 2)).zamiastRdzenia], ['brak', true]);
  // Tryb 3×: rdzeń zrobiony w środę (dzień bez sesji), więc czwartek, dzień rdzenia, jest dniem przerwy; sobota wraca do kolejki.
  const t = u516('3x'), d3 = { ...puste(), wizyty: [wizyta516(dzien(5, 2), 'A', 0)] };
  assert.deepEqual([sesjaDnia516(plan516, t, d3, dzien(5, 3)).typ, sesjaDnia516(plan516, t, d3, dzien(5, 3)).zamiastRdzenia], ['brak', true]);
  assert.deepEqual([sesjaDnia516(plan516, t, d3, dzien(5, 5)).typ, sesjaDnia516(plan516, t, d3, dzien(5, 5)).sesjaId], ['rdzen', 'B']);
  // Sesja rdzenia przerwana wczoraj przed połową nie blokuje dzisiejszej.
  const d4 = { ...puste(), wizyty: [wizyta516(dzien(5, 2), 'A', 0, { stan: 'niepelna', zr: 2, ws: 10 })] };
  assert.deepEqual([sesjaDnia516(plan516, t, d4, dzien(5, 3)).typ, sesjaDnia516(plan516, t, d4, dzien(5, 3)).sesjaId], ['rdzen', 'A']);
});

test('sesja C bierze inne warianty niż A, a biceps i triceps tworzą w niej superserię', () => {
  const c = pozycje516(plan516, plan, 'C', kiedy(5), 'silownia'), cDom = pozycje516(plan516, plan, 'C', kiedy(5), 'dom');
  assert.deepEqual(klucze(c), ['T09:wyciag-kleczac', 'T29:lawka-skos', 'T03:talerze', 'T30:lawka-pion', 'T06:maszyna', 'T08:maszyna', 'T07:wyciag']);
  // W domu klatka ma w C inny wariant niż w A (wyciskanie hantli zamiast pompek); podciąganie zostaje, a uwaga sesji
  // każe wziąć inny chwyt.
  assert.deepEqual(klucze(cDom), ['T25:hantel', 'T31:wyciskanie', 'T32:podchwyt', 'T30:krzeslo', 'T06:hantle', 'T08:hantle', 'T35:hantle']);
  const bi = c.findIndex((x) => x.slot === 'BICEPS'), tri = c.findIndex((x) => x.slot === 'TRICEPS');
  assert.deepEqual(c[bi].superseria, { z: tri, pierwsza: true, przerwa: 60 });
  assert.deepEqual(c[tri].superseria, { z: bi, pierwsza: false, przerwa: 90 });
  assert.equal(pozycje516(plan516, plan, 'A', kiedy(5), 'silownia').some((x) => x.superseria), false);
  // Uwaga z planu jest przy pozycji; wariant slotu z dopiskiem przenosi dopisek.
  assert.match(c.find((x) => x.slot === 'KL_PRESS').uwaga, /inny wariant niż w A/);
  assert.match(cDom.find((x) => x.slot === 'PL_VERT').uwaga, /inny chwyt lub maszyna niż w A; podchwyt, potem nachwyt/);
});

test('wariant wybrany wcześniej w slocie zostaje; nieznany albo z innego slotu jest pomijany', () => {
  const c = pozycje516(plan516, plan, 'C', kiedy(5), 'silownia', { PL_VERT: 'T03:wyciag', KL_PRESS: 'T99:nic', BICEPS: 'T07:wyciag' });
  assert.equal(klucze(c)[2], 'T03:wyciag');
  assert.equal(klucze(c)[1], 'T29:lawka-skos');
  assert.equal(c.find((x) => x.slot === 'BICEPS').id, 'T08');
  // Na siłowni wolno wziąć wariant domowy slotu (reguła równoważności 5); w domu wariantu siłownianego nie ma.
  assert.equal(klucze(pozycje516(plan516, plan, 'A', kiedy(5), 'silownia', { PL_VERT: 'T23:hantel' }))[2], 'T23:hantel');
  assert.equal(klucze(pozycje516(plan516, plan, 'A', kiedy(5), 'dom', { PL_VERT: 'T03:wyciag' }))[2], 'T32:podchwyt');
  assert.deepEqual(wariantySlotu(plan516, 'PL_VERT', 'silownia').map((w) => w.id + ':' + w.wariant), ['T03:wyciag', 'T03:talerze', 'T32:podchwyt', 'T33:drazek', 'T23:hantel']);
  assert.deepEqual(wariantySlotu(plan516, 'PL_VERT', 'dom').map((w) => w.id + ':' + w.wariant), ['T32:podchwyt', 'T33:drazek', 'T23:hantel']);
  // Ten sam wariant bywa na liście siłownianej i domowej slotu (deska bokiem): na siłowni pokazuje się raz.
  assert.deepEqual(wariantySlotu(plan516, 'BRZ_STAB', 'silownia').map((w) => w.id + ':' + w.wariant), ['T11:wyciag', 'T19:mata', 'T11:guma', 'T37:kettlebell', 'T18:mata']);
  for (const slot of Object.keys(plan516.slots)) { const k = wariantySlotu(plan516, slot, 'silownia').map((w) => w.id + ':' + w.wariant); assert.equal(new Set(k).size, k.length, slot); }
});

test('stabilizacja: zakres zależy od ćwiczenia i nie ma RIR; blok 3 dopuszcza RIR 0–1 w ostatniej serii izolacji', () => {
  const b = pozycje516(plan516, plan, 'B', kiedy(5), 'silownia'), stab = b.find((c) => c.slot === 'BRZ_STAB');
  assert.deepEqual([stab.id, stab.serie, stab.powt, stab.naStrone, stab.rir, stab.rirTxt, stab.przerwa], ['T11', 2, [10, 10], true, null, null, 60]);
  const stabDom = pozycje516(plan516, plan, 'B', kiedy(5), 'dom').find((c) => c.slot === 'BRZ_STAB');
  assert.deepEqual([stabDom.id, stabDom.czas, stabDom.powt, stabDom.naStrone], ['T19', [20, 45], null, true]);
  // Dead bug nie ma zakresu w tabeli kategorii: 8–10 na stronę z planu 1–4.
  const deadBug = pozycje516(plan516, plan, 'B', kiedy(5), 'dom', { BRZ_STAB: 'T18:mata' }).find((c) => c.slot === 'BRZ_STAB');
  assert.deepEqual([deadBug.id, deadBug.powt, deadBug.naStrone, deadBug.czas], ['T18', [8, 10], true, null]);
  const iso = pozycje516(plan516, plan, 'A', kiedy(15), 'silownia').find((c) => c.slot === 'BARK_BOK');
  assert.deepEqual([iso.serie, iso.rir, iso.rirTxt], [4, 1, '1, w ostatniej serii 0–1']);
  assert.equal(pozycje516(plan516, plan, 'A', kiedy(14), 'silownia').find((c) => c.slot === 'BARK_BOK').rirTxt, '1');
});

test('seria rozgrzewkowa: przed pierwszym ćwiczeniem sesji oraz pierwszym klatki, pleców i nóg, nigdy przy ćwiczeniu bez ciężaru', () => {
  const a = pozycje516(plan516, plan, 'A', kiedy(5), 'silownia');
  assert.deepEqual(a.map((c) => c.rozgrzewkowa), [true, true, true, false, false, true]);
  const b = pozycje516(plan516, plan, 'B', kiedy(5), 'silownia');
  // B: unoszenie kolan (bez ciężaru), Pallof, rozpiętki (klatka), wiosłowanie (plecy), tył barków, biceps, uginanie nóg.
  assert.deepEqual(b.map((c) => c.rozgrzewkowa), [false, false, true, true, false, false, true]);
  const aDom = pozycje516(plan516, plan, 'A', kiedy(5), 'dom');
  assert.equal(aDom.find((c) => c.id === 'T15').rozgrzewkowa, false, 'pompki nie mają ciężaru do połowienia');
});

// ---------------------------------------------------------------------------------------------------------------------
// Pomocnicze funkcje dla sterowania wizytą
// ---------------------------------------------------------------------------------------------------------------------
import { pozycjaWariantu, superseriaPoSerii, nazwaSesji, nastepnyDzienRdzenia } from '../../app/js/logika/plan516.js';
import { mniejSerii } from '../../app/js/logika/sesja.js';

test('zamiana wariantu w slocie: nowe ćwiczenie bierze własny zakres, a liczbę serii i RIR zostawia z wizyty', () => {
  const a = pozycje516(plan516, plan, 'A', kiedy(5), 'silownia'), klatka = a.find((c) => c.slot === 'KL_PRESS');
  const skos = pozycjaWariantu(plan516, plan, 'A', kiedy(5), 'silownia', klatka, 'T29:lawka-skos');
  assert.deepEqual([skos.id, skos.wariant, skos.slot, skos.serie, skos.rir, skos.powt, skos.przerwa, skos.rozgrzewkowa, skos.miejsce], ['T29', 'lawka-skos', 'KL_PRESS', 3, 2, [8, 12], 120, true, 'silownia']);
  // Wizyta po korekcie „o serię mniej”: zamiennik zostaje przy zmniejszonej liczbie serii i RIR + 1.
  const mniej = mniejSerii(a).find((c) => c.slot === 'KL_PRESS'), poKorekcie = pozycjaWariantu(plan516, plan, 'A', kiedy(5), 'silownia', mniej, 'T29:lawka-skos', { tryb: 'mniej' });
  assert.deepEqual([poKorekcie.serie, poKorekcie.rir, poKorekcie.rirTxt], [2, 3, '3']);
  // Na siłowni wolno wziąć wariant domowy slotu. Ćwiczenie bez ciężaru (pompki) nie ma czym dobrać obciążenia, więc dostaje
  // zakres domowy do 30 i nie ma serii rozgrzewkowej; wariant domowy z hantlem zostaje przy zakresie siłownianym.
  const pompki = pozycjaWariantu(plan516, plan, 'A', kiedy(5), 'silownia', klatka, 'T15:podloga');
  assert.deepEqual([pompki.id, pompki.powt, pompki.bezObc, pompki.rozgrzewkowa, pompki.uwaga], ['T15', [8, 30], true, false, 'domyślnie T01; nogi na krześle, gdy wychodzi ponad 20 powtórzeń']);
  assert.deepEqual(pozycjaWariantu(plan516, plan, 'A', kiedy(5), 'silownia', klatka, 'T31:wyciskanie').powt, [8, 12]);
  assert.deepEqual(pozycje516(plan516, plan, 'B', kiedy(5), 'silownia').find((c) => c.id === 'T10').powt, plan516.categories['1'].ABS.powt, 'unoszenie kolan to wariant siłowniany: zakres kategorii');
  // W domu: pompki → wyciskanie hantli na podłodze; dochodzi seria rozgrzewkowa, bo pojawia się ciężar.
  const dom = pozycje516(plan516, plan, 'A', kiedy(5), 'dom').find((c) => c.slot === 'KL_PRESS');
  const hantle = pozycjaWariantu(plan516, plan, 'A', kiedy(5), 'dom', dom, 'T31:wyciskanie');
  assert.deepEqual([hantle.id, hantle.powt, hantle.bezObc, hantle.rozgrzewkowa, hantle.miejsce], ['T31', [8, 30], false, true, 'dom']);
  // Stabilizacja: Pallof (powtórzenia na stronę) → deska bokiem (sekundy), dalej bez RIR.
  const stab = pozycje516(plan516, plan, 'B', kiedy(5), 'silownia').find((c) => c.slot === 'BRZ_STAB');
  const deska = pozycjaWariantu(plan516, plan, 'B', kiedy(5), 'silownia', stab, 'T19:mata');
  assert.deepEqual([deska.id, deska.czas, deska.powt, deska.rir, deska.rirTxt, deska.serie], ['T19', [20, 45], null, null, null, 2]);
  // Wariant spoza slotu, wariant siłowniany w domu i ten sam wariant: brak zamiany.
  assert.equal(pozycjaWariantu(plan516, plan, 'A', kiedy(5), 'silownia', klatka, 'T08:maszyna'), null);
  assert.equal(pozycjaWariantu(plan516, plan, 'A', kiedy(5), 'dom', dom, 'T01:maszyna'), null);
  assert.equal(pozycjaWariantu(plan516, plan, 'A', kiedy(5), 'silownia', klatka, 'T01:maszyna'), null);
  // Superseria przechodzi na nowy wariant (para zostaje ta sama).
  const c = pozycje516(plan516, plan, 'C', kiedy(5), 'silownia'), bi = c.find((x) => x.slot === 'BICEPS');
  assert.deepEqual(pozycjaWariantu(plan516, plan, 'C', kiedy(5), 'silownia', bi, 'T08:hantle').superseria, bi.superseria);
});

test('superseria: po serii jednego ćwiczenia idzie seria drugiego, dopóki drugie ma serie do zrobienia', () => {
  const c = pozycje516(plan516, plan, 'C', kiedy(5), 'silownia'), bi = c.findIndex((x) => x.slot === 'BICEPS'), tri = c.findIndex((x) => x.slot === 'TRICEPS');
  const zr = (stan) => (i) => stan[i] || 0;
  // Biceps 1/3 → triceps po 60 s; triceps 1/3 → biceps po 90 s.
  assert.deepEqual(superseriaPoSerii(c, bi, zr({ [bi]: 1 })), { idx: tri, przerwa: 60 });
  assert.deepEqual(superseriaPoSerii(c, tri, zr({ [bi]: 1, [tri]: 1 })), { idx: bi, przerwa: 90 });
  // Ostatnia seria bicepsa: jeszcze jedna zmiana, bo triceps ma serię do zrobienia; po ostatniej serii tricepsa para jest skończona.
  assert.deepEqual(superseriaPoSerii(c, bi, zr({ [bi]: 3, [tri]: 2 })), { idx: tri, przerwa: 60 });
  assert.equal(superseriaPoSerii(c, tri, zr({ [bi]: 3, [tri]: 3 })), null);
  // Drugie ćwiczenie zrobione wcześniej w całości (np. po „Zrób później”): zostają zwykłe serie pierwszego.
  assert.equal(superseriaPoSerii(c, bi, zr({ [bi]: 1, [tri]: 3 })), null);
  // Pozycja bez pary, superseria wyłączona na tę wizytę, indeks spoza listy.
  assert.equal(superseriaPoSerii(c, 0, zr({ 0: 1 })), null);
  assert.equal(superseriaPoSerii(c, bi, zr({ [bi]: 1 }), true), null);
  assert.equal(superseriaPoSerii(c, 99, zr({})), null);
});

test('nazwa sesji z identyfikatora w zapisie działa dla obu generacji planu', () => {
  assert.equal(nazwaSesji(plan, plan516, 'CODZ_A'), 'Sesja A');
  assert.equal(nazwaSesji(plan, plan516, '516_C'), 'Sesja C');
  assert.equal(nazwaSesji(plan, plan516, '516_L3'), 'Wizyta L3');
  assert.equal(nazwaSesji(plan, plan516, 'DOM_L'), 'Walking pad i dead bug');
  assert.equal(nazwaSesji(plan, plan516, '516_X'), null);
  assert.equal(nazwaSesji(plan, null, '516_A'), null, 'bez danych planu 5–16 nazwy nie ma');
  assert.equal(nazwaSesji(plan, plan516, null), null);
});

test('najbliższy dzień sesji rdzenia po podanym dniu wynika z trybu tygodnia', () => {
  assert.equal(nastepnyDzienRdzenia(plan516, u516('3x'), START), dzien(5, 3));                  // po poniedziałku czwartek
  assert.equal(nastepnyDzienRdzenia(plan516, u516('3x'), dzien(5, 5)), dzien(6, 0));            // po sobocie poniedziałek
  assert.equal(nastepnyDzienRdzenia(plan516, u516('codzienny'), START), dzien(5, 2));           // tryb codzienny: środa
});

import { wariantyRazem, nazwaWariantu } from '../../app/js/logika/nazwy.js';
import { kodWizyty } from '../../app/js/logika/regularnosc.js';

test('ekrany mają jeden spis wariantów sprzętowych: plan 1–4 i warianty dopisane przez plan 5–16', () => {
  const razem = wariantyRazem(plan.warianty, plan516.warianty);
  assert.deepEqual(razem.T15.map((w) => w.klucz), [...plan.warianty.T15.map((w) => w.klucz), 'pauza-2s']);
  assert.deepEqual(razem.T29.map((w) => w.klucz), ['lawka-skos']);
  assert.deepEqual(razem.T01, plan.warianty.T01, 'ćwiczenie bez nowych wariantów zostaje bez zmian');
  assert.equal(nazwaWariantu({ warianty: razem }, 'T29', 'lawka-skos'), 'ławka skośna ok. 30°');
  assert.equal(nazwaWariantu({ warianty: razem }, 'T01', 'maszyna'), nazwaWariantu(plan, 'T01', 'maszyna'));
  // Dane wejściowe nie są zmieniane, a ten sam klucz nie pojawia się dwa razy.
  assert.equal(plan.warianty.T29, undefined);
  assert.deepEqual(wariantyRazem(razem, plan516.warianty).T15.map((w) => w.klucz), razem.T15.map((w) => w.klucz));
  assert.deepEqual(wariantyRazem(plan.warianty, null), plan.warianty);
  // Trzecie źródło to nazwy z dokumentu wersji domowych: dopisują nowe warianty i nadpisują opis tam, gdzie doszedł
  // kettlebell. Bez nadpisywania opis zostaje stary.
  const zDomem = wariantyRazem(razem, plan.dom.warianty, true);
  assert.equal(nazwaWariantu({ warianty: razem }, 'T23', 'hantel'), 'hantel ciężki, na podłodze');
  assert.equal(nazwaWariantu({ warianty: zDomem }, 'T23', 'hantel'), 'kettlebell lub hantel, na podłodze');
  assert.equal(nazwaWariantu({ warianty: wariantyRazem(razem, plan.dom.warianty) }, 'T23', 'hantel'), 'hantel ciężki, na podłodze');
  assert.equal(nazwaWariantu({ warianty: zDomem }, 'T32', 'podchwyt'), 'drążek wieży, podchwyt');
  assert.equal(zDomem.T16.filter((w) => w.klucz === 'hantel').length, 1, 'nadpisany wariant nie pojawia się dwa razy');
  assert.equal(nazwaWariantu(plan, 'T23', 'hantel'), '', 'dane wejściowe zostają bez zmian');
  // Każdy wariant używany przez sloty ma w spisie opis do pokazania na ekranie.
  for (const [slot, s] of Object.entries(plan516.slots)) for (const w of [...s.silownia, ...s.dom]) assert.ok(nazwaWariantu({ warianty: zDomem }, w.id, w.wariant), slot + ' ' + w.id + ':' + w.wariant);
});

test('kratka siatki: sesja planu 5–16 zrobiona w domu liczy się jak wizyta (decyzja właściciela z 26.12.2026)', () => {
  const pelna = { stan: 'pelna', zr: 17, ws: 17, rodzaj: 'ciezka', plan: '5-16' };
  assert.equal(kodWizyty({ ...pelna, miejsce: 'silownia' }), 'F');
  assert.equal(kodWizyty({ ...pelna, miejsce: 'dom' }), 'F');
  assert.equal(kodWizyty({ ...pelna, rodzaj: 'lekka', miejsce: 'dom' }), 'F');
  // Starsze rekordy bez pola miejsca liczą się tak samo, a stan niepełny i skrócony zostają sobą także w domu.
  assert.equal(kodWizyty({ stan: 'pelna', zr: 12, ws: 12, rodzaj: 'ciezka' }), 'F');
  assert.equal(kodWizyty({ stan: 'pelna', zr: 12, ws: 12, rodzaj: 'dom' }), 'F');
  assert.equal(kodWizyty({ ...pelna, stan: 'niepelna', zr: 3, miejsce: 'dom' }), 'P');
  assert.equal(kodWizyty({ ...pelna, stan: 'skrocona', zr: 1, ws: 1, miejsce: 'dom' }), 'S');
});

import { krokiWariantu } from '../../app/js/logika/nazwy.js';
import { trybDnia } from '../../app/js/logika/plan516.js';

test('punkty kluczowe idą za wariantem: rozpiętki na podłodze mają własny opis wykonania, nie opis wyciskania', () => {
  const t31 = karty.find((k) => k.id === 'T31');
  assert.deepEqual(krokiWariantu(t31, 'wyciskanie'), t31.steps);
  const rozpietki = krokiWariantu(t31, 'rozpietki');
  assert.equal(rozpietki.length, 1);
  assert.match(rozpietki[0], /łukiem w bok/);
  assert.doesNotMatch(rozpietki.join(' '), /Wypchnij do wyprostu/);
  // Karty bez osobnego opisu wariantu zostają przy swoich krokach, także dla nieznanego wariantu.
  const t01 = karty.find((k) => k.id === 'T01');
  assert.deepEqual(krokiWariantu(t01, 'talerze-skos'), t01.steps);
  assert.deepEqual(krokiWariantu(t31, null), t31.steps);
});

test('tryb dnia: historia zmian trybu, a bez niej bieżące ustawienie', () => {
  const u = { plan516Tryb: 'codzienny', plan516Tryby: [{ od: '2027-01-21', tryb: 'codzienny' }, { od: '2027-01-10', tryb: '3x' }] };
  assert.equal(trybDnia(u, '2027-01-20'), '3x');
  assert.equal(trybDnia(u, '2027-01-21'), 'codzienny');
  assert.equal(trybDnia(u, '2027-06-01'), 'codzienny');
  // Dzień sprzed pierwszego wpisu: tryb, od którego historia się zaczyna. Wpis z nieznanym trybem jest pomijany.
  assert.equal(trybDnia(u, '2027-01-01'), '3x');
  assert.equal(trybDnia({ plan516Tryb: '4x', plan516Tryby: [{ od: '2027-01-05', tryb: 'co-drugi-dzien' }] }, '2027-01-06'), '4x');
  assert.equal(trybDnia({ plan516Tryb: '4x' }, '2027-01-06'), '4x');
});

test('dane planu 5–16 mają reguły równoważności dom ↔ siłownia i regułę o upadku mięśniowym', () => {
  assert.equal(plan516.equivalence.length, 6);
  assert.match(plan516.equivalence[3].opis, /^trudniejszy wariant zamiast większej liczby powtórzeń: tempo 3 s w dół/);
  assert.match(plan516.equivalence[5].opis, /powtórzenia → tempo i pauzy → trudniejszy wariant → większy ciężar hantla/);
  const upadek = plan516.rules.find((r) => r.regula === 'Upadek mięśniowy');
  assert.match(upadek.opis, /tylko na maszynie lub z bezpiecznym odłożeniem ciężaru/);
  assert.doesNotMatch(JSON.stringify([plan516.equivalence, plan516.rules.filter((r) => r.regula !== 'Bieg w M0')]), /DO USTALENIA/);
});

import { notatkiWariantu } from '../../app/js/logika/nazwy.js';

test('opis wykonania, który stał się punktami kluczowymi wariantu, nie powtarza się w uwagach karty', () => {
  const t31 = karty.find((k) => k.id === 'T31');
  assert.equal(t31.notes.some((n) => n.label === 'Wykonanie (rozpiętki)'), true);
  assert.equal(notatkiWariantu(t31, 'rozpietki').some((n) => n.label === 'Wykonanie (rozpiętki)'), false);
  assert.equal(notatkiWariantu(t31, 'rozpietki').length, t31.notes.length - 1);
  // W wariancie wyciskania notatka zostaje: mówi, jak wygląda drugi ruch z tej samej karty.
  assert.deepEqual(notatkiWariantu(t31, 'wyciskanie'), t31.notes);
  const t01 = karty.find((k) => k.id === 'T01');
  assert.deepEqual(notatkiWariantu(t01, 'maszyna'), t01.notes);
});

// ---------------------------------------------------------------------------------------------------------------------
// Poprawki właściciela z 23.12.2026: żadnych ćwiczeń z asystą
// ---------------------------------------------------------------------------------------------------------------------
import { WYKLUCZONE, wykluczone } from '../../app/js/logika/nazwy.js';

test('ćwiczenia z asystą są wykluczone decyzją właściciela: nie ma ich wśród wariantów slotu', () => {
  assert.deepEqual([...WYKLUCZONE], ['T22']);
  assert.deepEqual([wykluczone('T22'), wykluczone('T07')], [true, false]);
  // Dipy na poręczach bez asysty (T34) to inne ćwiczenie niż dipy z asystą (T22) i zostają na liście.
  assert.deepEqual(wariantySlotu(plan516, 'TRICEPS', 'silownia').map((w) => w.id + ':' + w.wariant), ['T07:wyciag', 'T35:hantle', 'T17:hantel', 'T34:porecze', 'T26:podloga']);
  for (const slot of Object.keys(plan516.slots)) for (const miejsce of ['silownia', 'dom']) {
    assert.equal(wariantySlotu(plan516, slot, miejsce).some((w) => wykluczone(w.id)), false, slot + ' ' + miejsce);
  }
  // Dane planu zostają takie jak w dokumencie: wykluczenie jest po stronie aplikacji.
  assert.equal(plan516.slots.TRICEPS.silownia.some((w) => w.id === 'T22'), true);
  // Zapamiętany wcześniej wariant z asystą jest pomijany: sesja wraca do wariantu domyślnego.
  const zPamiecia = pozycje516(plan516, plan, 'A', kiedy(5), 'silownia', { TRICEPS: 'T22:asysta' });
  assert.equal(zPamiecia.find((c) => c.slot === 'TRICEPS').id, 'T07');
});

test('sesja C na siłowni: bok barków i triceps jak w sesji A, wznosy na wyciągu zostają jako alternatywa (decyzja właściciela)', () => {
  const c = pozycje516(plan516, plan, 'C', kiedy(5), 'silownia');
  assert.deepEqual(['BARK_BOK', 'TRICEPS'].map((slot) => { const x = c.find((p) => p.slot === slot); return x.id + ':' + x.wariant; }), ['T06:maszyna', 'T07:wyciag']);
  assert.equal(wariantySlotu(plan516, 'BARK_BOK', 'silownia').some((w) => w.id + ':' + w.wariant === 'T06:wyciag'), true);
});

test('karta prostowania ramion nie odsyła do dipów z asystą jako zamiennika', () => {
  const t07 = karty.find((k) => k.id === 'T07');
  assert.equal(t07.notes.some((n) => /T22/.test(n.text)), true, 'karta z dokumentu ma tę uwagę');
  assert.equal(notatkiWariantu(t07, 'wyciag').some((n) => /T22|[Dd]ip/.test(n.text)), false);
  // Uwaga „Zamiennik”, która wskazuje ćwiczenie niewykluczone, zostaje.
  const probna = { steps: [], notes: [{ label: 'Zamiennik', text: 'T02 Rozpiętki.' }, { label: 'Zamiennik', text: 'T22 Dipy z asystą.' }, { label: 'Uwaga', text: 'T22 bywa zajęte.' }] };
  assert.deepEqual(notatkiWariantu(probna, null).map((n) => n.text), ['T02 Rozpiętki.', 'T22 bywa zajęte.']);
});
