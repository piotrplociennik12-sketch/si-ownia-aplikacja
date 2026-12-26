// Spójność danych planu: każde ćwiczenie z sesji i każdy zamiennik ma kartę, wariant sprzętowy, nazwę i film.
// Te pliki zmienia się bez programowania, więc literówka w identyfikatorze ma wyjść tutaj, a nie na siłowni.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { NAZWY, nazwa } from '../../app/js/logika/nazwy.js';

const wczytaj = (p) => JSON.parse(fs.readFileSync(new URL('../../data/' + p, import.meta.url), 'utf8'));
const plan = wczytaj('plan.json'), karty = wczytaj('cwiczenia.json'), filmy = wczytaj('filmy.json');
// T01–T22 to karty planów 1–4, T23–T31 doszły z planem 5–16, T32–T42 z dokumentem wersji domowych.
const ID = Array.from({ length: 42 }, (_, i) => 'T' + String(i + 1).padStart(2, '0'));
const kartaPo = Object.fromEntries(karty.map((k) => [k.id, k]));

test('42 karty ćwiczeń: komplet pól, z których korzysta aplikacja', () => {
  assert.deepEqual(karty.map((k) => k.id).sort(), ID);
  for (const k of karty) {
    assert.ok(k.muscles.length && k.steps.length && k.setup && k.goodIf && k.errors.length, k.id + ': mięśnie, kroki, ustawienie, „dobrze, jeśli”, błędy');
    for (const e of k.errors) assert.ok(e.error && e.fix, k.id + ': błąd ma korektę');
    assert.ok(NAZWY[k.id], k.id + ': krótka nazwa');
  }
});

test('każde ćwiczenie z sesji i każdy zamiennik ma wariant sprzętowy w planie i film', () => {
  const uzyte = new Set();
  for (const s of plan.sesje) for (const p of s.pozycje || []) uzyte.add(p.cwiczenie + ':' + p.wariant);
  for (const m of plan.moduly) for (const z of m.zamiennikSilownia || []) if (/^T\d\d:/.test(z)) uzyte.add(z);
  assert.ok(uzyte.size >= 30);
  for (const klucz of uzyte) {
    const [id, wariant] = klucz.split(':');
    assert.ok(kartaPo[id], klucz + ': karta');
    assert.ok((plan.warianty[id] || []).some((w) => w.klucz === wariant), klucz + ': wariant sprzętowy w plan.warianty');
    const f = filmy[klucz] || filmy[id];
    assert.ok(f && /^[\w-]{11}$/.test(f.videoId), klucz + ': film');
    assert.ok(nazwa({ id, wariant }).length > 3, klucz + ': nazwa');
  }
});

test('każdy wariant sprzętowy z planu 1–4 ma film (własny albo wspólny dla ćwiczenia)', () => {
  // Nowe karty T23–T31 i ich warianty sprawdza test/logika/plan516.test.mjs: pięć z nich czeka na ustalenie filmu.
  for (const id of ID.slice(0, 22)) {
    assert.ok((plan.warianty[id] || []).length >= 1, id + ': co najmniej jeden wariant');
    for (const w of plan.warianty[id]) { const f = filmy[id + ':' + w.klucz] || filmy[id]; assert.ok(f && f.videoId, id + ':' + w.klucz); }
  }
});

test('harmonogramy wskazują istniejące sesje, a komunikaty bezpieczeństwa istniejące ćwiczenia', () => {
  const sesje = new Set(plan.sesje.map((s) => s.id));
  for (const [wariant, h] of Object.entries(plan.harmonogramy)) {
    assert.deepEqual(Object.keys(h.dni), ['pon', 'wt', 'sr', 'czw', 'pt', 'sob', 'nd'], wariant);
    for (const typ of Object.values(h.dni)) assert.ok(['ciezka', 'chod', 'wolne', 'chod-lub-wolne'].includes(typ) || sesje.has(typ), wariant + ': ' + typ);
    for (const id of h.kolejkaStart) assert.ok(sesje.has(id), wariant + ': kolejka ' + id);
  }
  for (const k of plan.bezpieczenstwo.wolneWstawanie.po) assert.ok(kartaPo[k.split(':')[0]], 'wolne wstawanie: ' + k);
  for (const pole of ['poBiezni', 'woda', 'bieznia', 'przerwijNatychmiast']) assert.ok(plan.bezpieczenstwo[pole].length > 10, pole);
});

test('dane planu nie zawierają pól na rozpoznania ani leki', () => {
  const tekst = JSON.stringify([plan, karty]).toLowerCase();
  for (const slowo of ['rozpoznan', 'diagnoz', 'lek:', '"leki"', 'dawka']) assert.ok(!tekst.includes(slowo), slowo);
});
