// Testy logiki dopisanej przy ekranach: najbliższa ciężka sesja, dowód postępu, stan dnia w siatce.
import test from 'node:test';
import assert from 'node:assert/strict';
import { plan, codzienny, podstawowy, puste, ciezka, lekka, serie } from './pomoc.mjs';
import { dzienWPlanie, kolejkaRuszyla } from '../../app/js/logika/harmonogram.js';
import { pozycjeSesji, sesjaPoId } from '../../app/js/logika/sesja.js';
import { dowodPostepu, maHistorie } from '../../app/js/logika/progresja.js';
import { kodWizyty, kodDnia, tydzienSiatki, wizytaDniaDoSiatki } from '../../app/js/logika/regularnosc.js';
import { pozycjaZamiennika } from '../../app/js/logika/zamienniki.js';
import { maMaszyne } from '../../app/js/logika/nazwy.js';

test('najbliższa ciężka sesja: ustawienie działa do pierwszej zapisanej ciężkiej sesji, potem rządzi kolejka', () => {
  const d = puste(), odB = { ...codzienny, pierwszaCiezka: 1 };
  assert.equal(dzienWPlanie(plan, codzienny, d, '2026-12-18').sesjaId, 'CODZ_A');
  assert.equal(dzienWPlanie(plan, odB, d, '2026-12-18').sesjaId, 'CODZ_B', 'pierwsze wizyty odbyły się bez aplikacji');
  assert.equal(kolejkaRuszyla(d), false);
  d.wizyty.push(ciezka('2026-12-18', 1));
  assert.equal(kolejkaRuszyla(d), true);
  assert.equal(dzienWPlanie(plan, odB, d, '2026-12-21').sesjaId, 'CODZ_A', 'po zapisanej Sesji B następna jest A');
  assert.equal(dzienWPlanie(plan, codzienny, d, '2026-12-21').sesjaId, 'CODZ_A', 'ustawienie nie ma już znaczenia');
});

/** Wizyta z pozycjami Sesji A z poziomu 1 i podanymi seriami: { T01: [[35, 10, 4], …] }. */
function wizytaA(id, dzien, wyniki, czas = 1) {
  const pozycje = pozycjeSesji(plan, sesjaPoId(plan, 'CODZ_A'), 1, 'codzienny');
  const w = ciezka(dzien, 0, { id, pozycje, kolej: pozycje.map((_, i) => i) });
  const s = [];
  pozycje.forEach((c, i) => { if (wyniki[c.id]) s.push(...serie(id, dzien, c.id, c.wariant, wyniki[c.id], czas, 'CODZ_A').map((x) => ({ ...x, pozycja: i }))); });
  return { w, s };
}

test('dowód postępu: wyższy ciężar wygrywa z dodatkowymi powtórzeniami, a pierwsza wizyta nie ma dowodu', () => {
  const d = puste();
  const a = wizytaA('a1', '2026-12-18', { T01: [[35, 10, 4], [35, 9, 4]], T03: [[40, 10, 4], [40, 10, 4]] });
  d.wizyty.push(a.w); d.serie.push(...a.s);
  assert.equal(dowodPostepu(d, a.w), null, 'nie ma z czym porównać');
  assert.equal(maHistorie(d, a.w), false);

  const b = wizytaA('a2', '2026-12-23', { T01: [[35, 12, 4], [35, 10, 4]], T03: [[40, 10, 4], [40, 10, 4]] });
  d.wizyty.push(b.w); d.serie.push(...b.s);
  let dowod = dowodPostepu(d, b.w);
  assert.deepEqual([dowod.rodzaj, dowod.roznica, dowod.pozycja.id, dowod.dzis, dowod.powtDzis, dowod.powtOstatnio], ['powt', 3, 'T01', 35, [12, 10], [10, 9]]);
  assert.equal(maHistorie(d, b.w), true);

  const c = wizytaA('a3', '2026-12-28', { T01: [[35, 12, 4], [35, 12, 4]], T03: [[42.5, 8, 4], [42.5, 8, 4]] });
  d.wizyty.push(c.w); d.serie.push(...c.s);
  dowod = dowodPostepu(d, c.w);
  assert.deepEqual([dowod.rodzaj, dowod.roznica, dowod.pozycja.id, dowod.dzis, dowod.ostatnio], ['kg', 2.5, 'T03', 42.5, 40], 'ciężar w T03 liczy się bardziej niż powtórzenia w T01');

  const e = wizytaA('a4', '2026-12-30', { T01: [[35, 12, 4], [35, 12, 4]], T03: [[42.5, 8, 4], [42.5, 8, 4]] });
  d.wizyty.push(e.w); d.serie.push(...e.s);
  assert.equal(dowodPostepu(d, e.w), null, 'ten sam wynik to nie dowód');
  assert.equal(maHistorie(d, e.w), true);
});

test('dowód postępu pomija zamienniki i serie zapisane numerem otworu', () => {
  const d = puste();
  const a = wizytaA('z1', '2026-12-18', { T01: [[35, 10, 4], [35, 10, 4]] });
  const b = wizytaA('z2', '2026-12-23', { T01: [[40, 10, 4], [40, 10, 4]] });
  // W drugiej wizycie T01 zostało zamienione na rozpiętki: pozycja pamięta plan, a serie mają inne ćwiczenie.
  const idx = b.w.pozycje.findIndex((c) => c.id === 'T01');
  b.w.pozycje[idx] = pozycjaZamiennika(plan, b.w.pozycje[idx], 'T02:maszyna', false, 1, 'codzienny');
  b.s.forEach((s) => { s.cwiczenie = 'T02'; });
  d.wizyty.push(a.w, b.w); d.serie.push(...a.s, ...b.s);
  assert.equal(dowodPostepu(d, b.w), null);
  const c = wizytaA('z3', '2026-12-28', { T01: [[6, 10, 4], [6, 10, 4]] });
  c.s.forEach((s) => { s.jednostka = 'otwor'; });
  d.wizyty.push(c.w); d.serie.push(...c.s);
  assert.equal(dowodPostepu(d, c.w), null, 'numer otworu nie jest ciężarem w kilogramach');
});

test('stan dnia w siatce: kody wizyt, dzień opuszczony, wolny i sprzed pierwszego uruchomienia', () => {
  assert.equal(kodWizyty(ciezka('2026-12-21', 0)), 'F');
  assert.equal(kodWizyty(ciezka('2026-12-21', 0, { stan: 'niepelna', zr: 4 })), 'P');
  assert.equal(kodWizyty(ciezka('2026-12-21', 0, { stan: 'niepelna', zr: 0 })), null, 'wizyta, w której nic nie zrobiono, nie daje kratki');
  assert.equal(kodWizyty(ciezka('2026-12-21', 0, { stan: 'niepelna', zr: 0, rozgrzewka: { zrobioneMin: 12 } })), 'P', 'sama bieżnia to już coś');
  assert.equal(kodWizyty(lekka('2026-12-22', 'CODZ_L1', { stan: 'skrocona', zr: 1, ws: 1 })), 'S');
  assert.equal(kodWizyty({ stan: 'pelna', rodzaj: 'chod', zr: 0, ws: 0, rozgrzewka: { zrobioneMin: 30 } }), 'W');
  assert.equal(kodWizyty({ stan: 'pelna', rodzaj: 'dom', zr: 8, ws: 8 }), 'F', 'sesja z ćwiczeniami zrobiona w domu liczy się jak wizyta');
  assert.equal(kodWizyty({ stan: 'pelna', rodzaj: 'dom', sesja: 'DOM_L', zr: 1, ws: 1 }), 'W', 'lekki zamiennik „walking pad i dead bug” ma stan walking padu');
  assert.equal(kodWizyty({ stan: 'odpoczynek', zr: 0, ws: 0 }), 'Z');
  assert.equal(kodWizyty(ciezka('2026-12-21', 0, { stan: 'w-toku' })), null);

  const d = puste();
  d.wizyty.push(ciezka('2026-12-21', 0), lekka('2026-12-22', 'CODZ_L1', { stan: 'niepelna', zr: 1 }), lekka('2026-12-22', 'CODZ_L1'));
  assert.equal(wizytaDniaDoSiatki(d, '2026-12-22').kod, 'F', 'z dwóch zapisów tego samego dnia liczy się pełniejszy');
  const dzis = '2026-12-24';
  assert.equal(kodDnia(plan, codzienny, d, '2026-12-23', dzis, '2026-12-18'), 'M', 'środa bez wizyty to dzień opuszczony');
  assert.equal(kodDnia(plan, codzienny, d, '2026-12-24', dzis, '2026-12-18'), '', 'dzisiejszy dzień jest jeszcze przed nami');
  assert.equal(kodDnia(plan, codzienny, d, '2026-12-17', dzis, '2026-12-18'), 'pre', 'dni sprzed instalacji nie są opuszczone');
  assert.equal(kodDnia(plan, podstawowy, puste(), '2026-12-23', dzis, '2026-12-18'), 'R', 'środa w planie podstawowym jest wolna');
  assert.equal(kodDnia(plan, podstawowy, puste(), '2026-12-20', dzis, '2026-12-18'), 'R', 'niedziela „walking pad lub wolne” bez wpisu to dzień wolny');
  assert.equal(kodDnia(plan, podstawowy, puste(), '2026-12-22', dzis, '2026-12-18'), 'M', 'wtorkowy walking pad bez wpisu to dzień opuszczony');
  const t = tydzienSiatki(plan, codzienny, d, dzis, '2026-12-18');
  assert.deepEqual(t.map((x) => x.kod), ['F', 'F', 'M', '', '', '', '']);
  assert.equal(t[0].dzien, '2026-12-21');
});

test('ustawienie i zdjęcie maszyny dotyczą maszyn i stanowisk, nie maty ani hantli', () => {
  assert.equal(maMaszyne({ id: 'T01', wariant: 'maszyna' }), true);
  assert.equal(maMaszyne({ id: 'T10', wariant: 'podpor' }), true, 'stanowisko do unoszenia kolan warto sfotografować');
  assert.equal(maMaszyne({ id: 'T19', wariant: 'mata' }), false);
  assert.equal(maMaszyne({ id: 'T16', wariant: 'hantel' }), false);
});
