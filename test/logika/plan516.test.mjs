// Plan na tygodnie 5–16: spójność danych i reguły silnika. Uruchom: node --test test/logika/
// Liczby pochodzą z dokumentu planu (data/plan-5-16.json generuje tools/plan-5-16-z-dokumentu.py); testy sprawdzają,
// czy dane są kompletne i czy aplikacja liczy z nich to, co dokument podaje w tabelach kontrolnych.
import test from 'node:test';
import assert from 'node:assert/strict';
import { plan, plan516, karty } from './pomoc.mjs';

const TYGODNIE = Array.from({ length: 12 }, (_, i) => 5 + i);

test('plan 5–16: każdy wariant slotu ma kartę ćwiczenia i wpis w rejestrze wariantów', () => {
  const wRejestrze = (id, klucz) => [...(plan.warianty[id] || []), ...(plan516.warianty[id] || [])].some((w) => w.klucz === klucz);
  assert.equal(Object.keys(plan516.slots).length, 14);
  for (const [sid, s] of Object.entries(plan516.slots)) {
    assert.ok(s.silownia.length >= 1 && s.dom.length >= 1, sid + ' ma wariant na siłownię i do domu');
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
  assert.equal(karty.length, 31);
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
  // Po tygodniu 16 plan milczy: zostają parametry ostatniego tygodnia roboczego (blok 3, tydzień 3).
  assert.deepEqual(tydzien516(dzien(17, 0), START), { tydzien: 17, blok: 3, tb: 3, deload: false, poPlanie: true });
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
  assert.deepEqual(klucze(dom), ['T25:hantel', 'T15:podloga', 'T23:hantel', 'T06:hantel-jednoracz', 'T17:hantel', 'T20:hantel']);
  assert.ok(dom.every((c) => c.miejsce === 'dom') && sil.every((c) => c.miejsce === 'silownia'));
  // Siłownia: zakres z kategorii. Dom: od dolnej granicy kategorii (nie mniej niż 8) do 30.
  assert.deepEqual(sil.find((c) => c.slot === 'KL_PRESS').powt, [8, 12]);
  assert.deepEqual(dom.find((c) => c.slot === 'KL_PRESS').powt, [8, 30]);
  assert.deepEqual(dom.find((c) => c.slot === 'BARK_BOK').powt, [10, 30]);
  assert.deepEqual(pozycje516(plan516, plan, 'A', kiedy(9), 'dom').find((c) => c.slot === 'KL_PRESS').powt, [8, 30], 'blok 2: 6–10 na siłowni, w domu od 8');
  // Ćwiczenia bez dokładanego ciężaru i jednostronne są oznaczone, żeby zapis serii pytał o właściwe rzeczy.
  assert.equal(dom.find((c) => c.id === 'T15').bezObc, true);
  assert.equal(dom.find((c) => c.id === 'T06').naStrone, true);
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
  assert.deepEqual(klucze(cDom), ['T25:hantel', 'T31:wyciskanie', 'T16:hantel', 'T30:krzeslo', 'T06:hantel-jednoracz', 'T08:hantel-jednoracz', 'T17:hantel']);
  const bi = c.findIndex((x) => x.slot === 'BICEPS'), tri = c.findIndex((x) => x.slot === 'TRICEPS');
  assert.deepEqual(c[bi].superseria, { z: tri, pierwsza: true, przerwa: 60 });
  assert.deepEqual(c[tri].superseria, { z: bi, pierwsza: false, przerwa: 90 });
  assert.equal(pozycje516(plan516, plan, 'A', kiedy(5), 'silownia').some((x) => x.superseria), false);
  // Uwaga z planu jest przy pozycji; wariant slotu z dopiskiem przenosi dopisek.
  assert.match(c.find((x) => x.slot === 'KL_PRESS').uwaga, /inny wariant niż w A/);
  assert.match(cDom.find((x) => x.slot === 'PL_VERT').uwaga, /łokieć do biodra/);
});

test('wariant wybrany wcześniej w slocie zostaje; nieznany albo z innego slotu jest pomijany', () => {
  const c = pozycje516(plan516, plan, 'C', kiedy(5), 'silownia', { PL_VERT: 'T03:wyciag', KL_PRESS: 'T99:nic', BICEPS: 'T07:wyciag' });
  assert.equal(klucze(c)[2], 'T03:wyciag');
  assert.equal(klucze(c)[1], 'T29:lawka-skos');
  assert.equal(c.find((x) => x.slot === 'BICEPS').id, 'T08');
  // Na siłowni wolno wziąć wariant domowy slotu (reguła równoważności 5); w domu wariantu siłownianego nie ma.
  assert.equal(klucze(pozycje516(plan516, plan, 'A', kiedy(5), 'silownia', { PL_VERT: 'T23:hantel' }))[2], 'T23:hantel');
  assert.equal(klucze(pozycje516(plan516, plan, 'A', kiedy(5), 'dom', { PL_VERT: 'T03:wyciag' }))[2], 'T23:hantel');
  assert.deepEqual(wariantySlotu(plan516, 'PL_VERT', 'silownia').map((w) => w.id + ':' + w.wariant), ['T03:wyciag', 'T03:talerze', 'T23:hantel', 'T16:hantel']);
  assert.deepEqual(wariantySlotu(plan516, 'PL_VERT', 'dom').map((w) => w.id + ':' + w.wariant), ['T23:hantel', 'T16:hantel']);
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
