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
