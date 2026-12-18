// Testy reguł poprawionych po niezależnej recenzji punktu kontrolnego 2A (docs/etap-2/POSTEP.md, „Recenzja 2A”).
import test from 'node:test';
import assert from 'node:assert/strict';
import { plan, codzienny, podstawowy, puste, ocena } from './pomoc.mjs';
import { pozycjeSesji, sesjaPoId, planWizyty, czasWizyty } from '../../app/js/logika/sesja.js';
import { punktOdniesienia, warunekProgresji, wartosciStartowe } from '../../app/js/logika/progresja.js';
import { zamienniki } from '../../app/js/logika/zamienniki.js';
import { klucz } from '../../app/js/logika/nazwy.js';

let licznik = 0;
/** Wizyta danej sesji z pozycjami z planu i podanymi wynikami: { T06: [[20, 15, 3], …] } (ciężar, powtórzenia, RIR). */
function wizyta(dane, dzien, sesjaId, poziom, wyniki, pola = {}) {
  const id = 'r' + ++licznik, pozycje = pozycjeSesji(plan, sesjaPoId(plan, sesjaId), poziom, 'codzienny');
  const w = { id, dzien, sesja: sesjaId, stan: 'pelna', tryb: 'pelna', korekta: 'plan', kolejka: /_A$/.test(sesjaId) ? 0 : /_B$/.test(sesjaId) ? 1 : null, pozycje, kolej: pozycje.map((_, i) => i), zr: 0, ws: 0, ...pola };
  pozycje.forEach((c, i) => (wyniki[c.id] || []).forEach(([obciazenie, ile, rir], n) => dane.serie.push({
    id: id + ':' + c.id + ':' + n, wizytaId: id, dzien, sesja: sesjaId, pozycja: i, cwiczenie: c.id, wariant: c.wariant, nr: n + 1,
    obciazenie: c.bezObc ? null : obciazenie, jednostka: c.bezObc ? 'brak' : 'kg', powtorzenia: c.czas ? null : ile, sekundy: c.czas ? ile : null, rir, czas: n + 1,
  })));
  dane.wizyty.push(w);
  return w;
}
const pozycja = (w, id) => w.pozycje.find((c) => c.id === id);

test('podpowiedź progresji porównuje z ostatnią wizytą tej samej sesji, a wizyta lekka w środku jej nie wycisza', () => {
  const d = puste();
  wizyta(d, '2026-12-21', 'CODZ_A', 1, { T06: [[20, 15, 3], [20, 15, 3]] });       // poniedziałek: górna granica w obu seriach
  wizyta(d, '2026-12-22', 'CODZ_L1', 1, { T06: [[20, 12, 4], [20, 12, 4]] });      // wtorek: lekko
  const piatek = wizyta(d, '2026-12-25', 'CODZ_A', 1, {}), t06 = pozycja(piatek, 'T06');
  const o = punktOdniesienia(d, 'T06', 'maszyna', piatek);
  assert.deepEqual([o.dzien, o.sesja, o.taSamaSesja, o.zaplanowane], ['2026-12-21', 'CODZ_A', true, 2]);
  assert.equal(warunekProgresji(t06, o), true);
  assert.deepEqual(wartosciStartowe(t06, o, 0), { obciazenie: 20, jednostka: 'kg', ile: 12, podnies: true });
});

test('pierwsza wizyta danej sesji bierze ciężar z innej sesji, ale podpowiedzi podniesienia z niej nie wyprowadza', () => {
  const d = puste();
  wizyta(d, '2026-12-21', 'CODZ_A', 1, { T06: [[20, 15, 3], [20, 15, 3]] });
  const wtorek = wizyta(d, '2026-12-22', 'CODZ_L1', 1, {}), t06 = pozycja(wtorek, 'T06');
  const o = punktOdniesienia(d, 'T06', 'maszyna', wtorek);
  assert.deepEqual([o.sesja, o.taSamaSesja], ['CODZ_A', false]);
  assert.deepEqual(wartosciStartowe(t06, o, 0), { obciazenie: 20, jednostka: 'kg', ile: 15, podnies: false }, 'ciężar jest wpisany, podpowiedzi nie ma');
});

test('warunek liczy serie, które były wtedy w planie: po awansie z 2 na 3 serie podpowiedź się pojawia', () => {
  const d = puste();
  wizyta(d, '2026-12-28', 'CODZ_A', 2, { T01: [[40, 12, 4], [40, 12, 4]] });        // poziom 2: w planie 2 serie, obie na górnej granicy
  const poziom3 = wizyta(d, '2027-01-04', 'CODZ_A', 3, {}), t01 = pozycja(poziom3, 'T01');
  assert.equal(t01.serie, 3);
  const o = punktOdniesienia(d, 'T01', 'maszyna', poziom3);
  assert.equal(o.zaplanowane, 2);
  assert.equal(warunekProgresji(t01, o), true);
  // Gdy z trzech zaplanowanych serii zrobiono dwie, warunek „we wszystkich seriach” nie jest spełniony.
  const d2 = puste();
  wizyta(d2, '2027-01-04', 'CODZ_A', 3, { T01: [[40, 12, 4], [40, 12, 4]] });
  const nastepna = wizyta(d2, '2027-01-08', 'CODZ_A', 3, {});
  assert.equal(warunekProgresji(pozycja(nastepna, 'T01'), punktOdniesienia(d2, 'T01', 'maszyna', nastepna)), false);
});

test('ćwiczenie bez dokładanego ciężaru nie dostaje podpowiedzi „ciężar wyżej” i nie traci powtórzeń', () => {
  const d = puste();
  wizyta(d, '2026-12-23', 'CODZ_B', 1, { T10: [[null, 15, 3], [null, 15, 3]] });
  const nastepna = wizyta(d, '2026-12-28', 'CODZ_B', 1, {}), t10 = pozycja(nastepna, 'T10');
  assert.equal(t10.bezObc, true);
  const o = punktOdniesienia(d, 'T10', 'podpor', nastepna);
  assert.equal(warunekProgresji(t10, o), false);
  assert.deepEqual(wartosciStartowe(t10, o, 0), { obciazenie: null, jednostka: 'brak', ile: 15, podnies: false });
});

test('zamienniki nie proponują ćwiczenia, które już jest w wizycie, ani pary z samym sobą; w domu ich nie ma', () => {
  const b = pozycjeSesji(plan, sesjaPoId(plan, 'CODZ_B'), 1, 'codzienny'), obecneB = b.map(klucz);
  const t14 = b.find((c) => c.id === 'T14'), t13 = b.find((c) => c.id === 'T13');
  assert.ok(t14 && t13, 'Sesja B ma prostowanie i uginanie nóg');
  assert.deepEqual(zamienniki(plan, t14, { obecne: obecneB }), [], 'uginanie nóg nie zamienia się w parę ze sobą');
  assert.deepEqual(zamienniki(plan, t13, { obecne: obecneB }), []);
  for (const c of b) for (const o of zamienniki(plan, c, { obecne: obecneB })) for (const z of o) assert.ok(!obecneB.includes(z), klucz(c) + ' → ' + z + ' jest już w Sesji B');
  const a = pozycjeSesji(plan, sesjaPoId(plan, 'CODZ_A'), 1, 'codzienny'), t12 = a.find((c) => c.id === 'T12');
  assert.deepEqual(zamienniki(plan, t12, { obecne: a.map(klucz) }), [['T13:maszyna', 'T14:maszyna']], 'suwnicę w Sesji A zastępuje para');
  const l1 = pozycjeSesji(plan, sesjaPoId(plan, 'CODZ_L1'), 1, 'codzienny'), t09 = l1.find((c) => c.id === 'T09');
  assert.ok(!zamienniki(plan, t09, { obecne: l1.map(klucz) }).some((o) => o.includes('T19:mata')), 'deska bokiem jest już w wizycie L1');
  const dom = pozycjeSesji(plan, sesjaPoId(plan, 'DOM_D'), 1, 'codzienny');
  for (const c of dom) assert.deepEqual(zamienniki(plan, c, { obecne: dom.map(klucz), wDomu: true }), []);
});

test('czas wizyty: po trzech własnych pełnych wizytach liczy się ich średnia, także bez oceny porannej', () => {
  const d = puste(), sesja = sesjaPoId(plan, 'CODZ_A'), pw = { tryb: 'pelna' };
  assert.equal(czasWizyty(sesja, pw, d), 65);
  for (const [i, min] of [50, 54, 58].entries()) wizyta(d, '2026-12-2' + (1 + i), 'CODZ_A', 1, {}, { korekta: i ? 'bezbazy' : 'brak', start: 1000, koniec: 1000 + min * 60000 });
  assert.equal(czasWizyty(sesja, pw, d), 55, 'średnia 54 min zaokrąglona do 5');
  wizyta(d, '2026-12-25', 'CODZ_A', 1, {}, { tryb: 'mniej', start: 1000, koniec: 1000 + 20 * 60000 });
  assert.equal(czasWizyty(sesja, pw, d), 55, 'wizyta ze zdjętymi seriami nie wchodzi do średniej');
});

test('plan podstawowy przy bazie + 3 w ciężki dzień: walking pad z prędkością z planu (4–5,5 km/h), nie bieżni', () => {
  const d = puste();
  ['2026-12-14', '2026-12-15', '2026-12-16', '2026-12-17'].forEach((dz) => d.oceny.push(ocena(dz, 2)));
  d.oceny.push(ocena('2026-12-21', 5));
  const p = planWizyty(plan, podstawowy, d, '2026-12-21', {});
  assert.deepEqual([p.tryb, p.rozgrzewka.co, p.rozgrzewka.minuty, p.rozgrzewka.predkosc, p.odpoczynekDozwolony], ['bieznia', 'Walking pad', [15, 20], [4, 5.5], true]);
  const c = planWizyty(plan, codzienny, d, '2026-12-22', {});       // wtorek L1 dzień po: bez wpisu, plan bez zmian
  assert.equal(c.schlodzenie && c.schlodzenie.minuty.join('–'), '2–3', 'wizyta lekka ma w planie 2–3 min marszu po bieżni');
});
