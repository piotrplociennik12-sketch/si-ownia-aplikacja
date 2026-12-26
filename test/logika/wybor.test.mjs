// Wybór planu na dziś: gdzie (siłownia albo dom) i co (plan, ciężka sesja z kolejki, wersja skrócona, dzień bez sesji).
// Lista opcji powstaje wyłącznie z tego, co definiują plany. Plan z harmonogramu i wersja skrócona nie obchodzą reguły
// oceny porannej; ciężka sesja wybrana ręcznie jest zawsze w całości (decyzja właściciela z 24.12.2026, testy
// w ciezka.test.mjs).
import test from 'node:test';
import assert from 'node:assert/strict';
import { plan, plan516, karty, codzienny, podstawowy, puste, ciezka, ocena } from './pomoc.mjs';
import { dodajDni } from '../../app/js/logika/czas.js';
import { planWizyty } from '../../app/js/logika/sesja.js';
import { opcjeDnia, rezerwaSkrotu, LIMIT_SKROTU } from '../../app/js/logika/wybor.js';
import { kodDnia } from '../../app/js/logika/regularnosc.js';
import { idSesji516 } from '../../app/js/logika/plan516.js';

const klucze = (p) => p.pozycje.map((c) => c.id + ':' + c.wariant);
const idCo = (o) => o.co.filter((x) => x.dostepna).map((x) => x.id);
/** Cztery oceny dające bazę 2 i dzisiejsza ocena: korekty z oceny porannej. */
const zOcena = (dzien, dzis) => ({ ...puste(), oceny: [ocena('2026-12-17', 2), ocena('2026-12-18', 2), ocena('2026-12-19', 2), ocena('2026-12-20', 2), ocena(dzien, dzis)] });

// ---------- plan 1–4 ----------
test('dzień lekki: do wyboru plan, ciężka sesja i wersja skrócona, na siłowni albo w domu', () => {
  const wt = '2026-12-22', o = opcjeDnia(plan, codzienny, puste(), wt);
  assert.deepEqual(o.miejsca, ['silownia', 'dom']);
  assert.deepEqual(idCo(o), ['plan', 'ciezka', 'skrot']);
  assert.deepEqual(o.wybrane, { co: 'plan', gdzie: 'silownia' });
  const zPlanu = o.plan('plan', 'silownia');
  assert.deepEqual([zPlanu.nazwa, zPlanu.tryb, zPlanu.miejsce, zPlanu.generacja, zPlanu.pozycje.length, zPlanu.czasMin], ['Wizyta L1', 'pelna', 'silownia', '1-4', 3, 55]);
  const skrot = o.plan('skrot', 'silownia');
  assert.deepEqual([skrot.tryb, skrot.naZadanie, skrot.zReguly, klucze(skrot), skrot.pozycje[0].serie, skrot.rozgrzewka.minuty, skrot.czasMin], ['skrot', true, false, ['T09:wyciag-kleczac'], 1, [15, 20], 25]);
  // W domu: ta sama wizyta L1 w wersji domowej (dokument autora planu z 26.12.2026), z walking padem zamiast bieżni.
  const dom = o.plan('plan', 'dom');
  assert.deepEqual([dom.nazwa, dom.zamiast, dom.typ, dom.miejsce, dom.sesjaId, dom.kolejka, dom.tryb], ['Wizyta L1', null, 'lekka', 'dom', 'CODZ_L1', null, 'pelna']);
  assert.deepEqual([dom.rozgrzewka.co, dom.rozgrzewka.minuty, dom.rozgrzewka.predkosc], ['Walking pad', [20, 25], [4, 5.5]]);
  assert.deepEqual(dom.pozycje.map((c) => [c.id, c.wariant, c.serie]), [['T25', 'hantel', 1], ['T19', 'mata', 1], ['T06', 'hantle', 2]]);
  const skrotDom = o.plan('skrot', 'dom');
  assert.deepEqual([skrotDom.tryb, skrotDom.rozgrzewka.co, skrotDom.rozgrzewka.minuty, klucze(skrotDom), skrotDom.pozycje[0].serie], ['skrot', 'Walking pad', [15, 20], ['T25:hantel'], 1]);
});

test('bez wyboru plan dnia jest taki jak dotąd, a wybór zmienia tylko ten jeden dzień', () => {
  const wt = '2026-12-22';
  const bez = planWizyty(plan, codzienny, puste(), wt, {}), z = planWizyty(plan, codzienny, puste(), wt, { wybor: { co: 'plan', gdzie: 'dom' } });
  assert.deepEqual([bez.nazwa, bez.tryb, bez.miejsce, bez.typ], ['Wizyta L1', 'pelna', 'silownia', 'lekka']);
  assert.deepEqual([z.sesjaId, z.miejsce], ['CODZ_L1', 'dom']);
  // Stary zapis „wersja skrócona na żądanie” (opcja naZadanie) działa dalej.
  assert.equal(planWizyty(plan, codzienny, puste(), wt, { naZadanie: true }).tryb, 'skrot');
  // Środa następnego dnia nie widzi wtorkowego wyboru: plan jest funkcją dnia i przekazanego wyboru.
  assert.equal(planWizyty(plan, codzienny, puste(), '2026-12-23', {}).nazwa, 'Sesja A');
});

test('dzień ciężki w domu to ta sama sesja z kolejki; „Dom D” jest osobną krótką pozycją i ma brzuch na początku', () => {
  const pon = '2026-12-21', o = opcjeDnia(plan, codzienny, puste(), pon);
  assert.deepEqual(idCo(o), ['plan', 'domd', 'skrot']);
  const dom = o.plan('plan', 'dom');
  assert.deepEqual([dom.nazwa, dom.zamiast, dom.sesjaId, dom.typ, dom.miejsce, dom.kolejka, dom.tryb], ['Sesja A', null, 'CODZ_A', 'ciezka', 'dom', 0, 'pelna']);
  assert.deepEqual([dom.rozgrzewka.co, dom.rozgrzewka.minuty], ['Walking pad', [10, 15]]);
  const domD = o.plan('domd', 'dom');
  assert.deepEqual([domD.nazwa, domD.zamiast, domD.sesjaId, domD.typ, domD.miejsce, domD.kolejka, domD.tryb], ['Dom D', 'Sesja A', 'DOM_D', 'dom', 'dom', null, 'pelna']);
  assert.equal(domD.pozycje[0].id, 'T18');
  assert.deepEqual([domD.rozgrzewka.co, domD.rozgrzewka.minuty], ['Walking pad', [5, 5]]);
  // Wersja skrócona w domu: walking pad 15–20 min i jedna seria pierwszego ćwiczenia brzucha w wersji domowej.
  const skrot = o.plan('skrot', 'dom');
  assert.deepEqual([skrot.tryb, skrot.rozgrzewka.co, skrot.rozgrzewka.minuty, klucze(skrot)], ['skrot', 'Walking pad', [15, 20], ['T25:hantel']]);
  // Po sesji A zrobionej w domu środa to sesja B: tak samo przesuwa kolejkę sesja w wersji domowej i starszy zapis,
  // w którym Dom D miał miejsce w kolejce (decyzja B4).
  for (const zapis of [{ miejsce: 'dom' }, { sesja: 'DOM_D', rodzaj: 'dom' }]) {
    const dane = { ...puste(), wizyty: [ciezka(pon, 0, zapis)] };
    assert.equal(planWizyty(plan, codzienny, dane, '2026-12-23', {}).nazwa, 'Sesja B');
  }
});

test('wizyta lekka w domu od poziomu 3 ma po 2 serie brzucha, tak jak na siłowni', () => {
  // Dwa pełne tygodnie bez flagi dają poziom 3 w tygodniu 3 (wtorek 5.01.2027).
  const wizyty = [];
  for (const pon of ['2026-12-21', '2026-12-28']) [0, 2, 4].forEach((d, i) => wizyty.push(ciezka(dodajDni(pon, d), i % 2)));
  const p = planWizyty(plan, codzienny, { ...puste(), wizyty }, '2027-01-05', { wybor: { co: 'plan', gdzie: 'dom' } });
  assert.deepEqual([p.poziom, p.sesjaId, p.pozycje[0].id, p.pozycje[0].serie], [3, 'CODZ_L1', 'T25', 2]);
});

test('plan podstawowy: walking pad nie ma wyboru miejsca (ma je ciężka sesja z wyboru); wtorek od poziomu 3 to Dom D albo walking pad', () => {
  const wt1 = opcjeDnia(plan, podstawowy, puste(), '2026-12-22');
  assert.deepEqual([wt1.miejscaDla('plan'), idCo(wt1), wt1.wybrane], [['dom'], ['plan', 'ciezka'], { co: 'plan', gdzie: 'dom' }]);
  assert.equal(wt1.plan('plan', 'dom').tryb, 'chod');
  const wizyty = [];
  for (const pon of ['2026-12-21', '2026-12-28']) [0, 3, 5].forEach((d, i) => wizyty.push(ciezka(dodajDni(pon, d), i % 2, { sesja: i % 2 ? 'PODST_B' : 'PODST_A' })));
  const wt3 = opcjeDnia(plan, podstawowy, { ...puste(), wizyty }, '2027-01-05');
  assert.deepEqual([wt3.miejscaDla('plan'), idCo(wt3)], [['dom'], ['plan', 'ciezka', 'skrot', 'chod']]);
  assert.deepEqual([wt3.plan('plan', 'dom').nazwa, wt3.plan('plan', 'dom').typ], ['Dom D', 'dom']);
  const chod = wt3.plan('chod', 'dom');
  assert.deepEqual([chod.nazwa, chod.tryb, chod.rozgrzewka.minuty, chod.pozycje.length], ['Walking pad', 'chod', [20, 40], 0]);
  // Środa wolna: z harmonogramu nie ma miejsca ani wizyty; do wyboru jest tylko ciężka sesja.
  const sr = opcjeDnia(plan, podstawowy, puste(), '2026-12-23');
  assert.deepEqual([sr.miejscaDla('plan'), idCo(sr), sr.wybrane], [[], ['plan', 'ciezka'], { co: 'plan', gdzie: null }]);
  // Plan podstawowy, dzień ciężki, ocena o 3 wyższa: z harmonogramu walking pad 15–20 min albo odpoczynek (miejsce: dom).
  const czw = '2026-12-24', o = opcjeDnia(plan, podstawowy, zOcena(czw, 5), czw);
  assert.deepEqual([o.miejscaDla('plan'), idCo(o), o.plan('plan', 'silownia').tryb, o.plan('plan', 'silownia').miejsce], [['dom'], ['plan', 'ciezka'], 'bieznia', 'dom']);
});

test('wersja skrócona na żądanie ma rezerwę 2 dni w tygodniu planu', () => {
  assert.equal(LIMIT_SKROTU, 2);
  const skrocona = (dzien) => ({ id: 's' + dzien, dzien, sesja: 'CODZ_L1', rodzaj: 'lekka', kolejka: null, stan: 'skrocona', tryb: 'skrot', naZadanie: true, zr: 1, ws: 1 });
  const jedna = { ...puste(), wizyty: [skrocona('2026-12-22')] }, dwie = { ...puste(), wizyty: [skrocona('2026-12-22'), skrocona('2026-12-24')] };
  assert.deepEqual(rezerwaSkrotu(jedna, '2026-12-26'), { limit: 2, uzyte: 1 });
  assert.deepEqual(idCo(opcjeDnia(plan, codzienny, jedna, '2026-12-26')), ['plan', 'ciezka', 'skrot']);
  const o = opcjeDnia(plan, codzienny, dwie, '2026-12-26'), skrot = o.co.find((x) => x.id === 'skrot');
  assert.deepEqual([skrot.dostepna, /rezerw/i.test(skrot.powod)], [false, true]);
  // Wersja skrócona z reguły oceny porannej nie zużywa rezerwy, a nowy tydzień zaczyna od zera.
  const zReguly = { ...puste(), wizyty: [{ ...skrocona('2026-12-22'), naZadanie: false, zReguly: true }, skrocona('2026-12-24')] };
  assert.equal(rezerwaSkrotu(zReguly, '2026-12-26').uzyte, 1);
  assert.equal(rezerwaSkrotu(dwie, '2026-12-28').uzyte, 0);
  // Dzisiejsza wizyta nie blokuje sama siebie (wybór da się zmienić do startu, a po starcie rezerwa liczy dni wcześniejsze).
  assert.equal(rezerwaSkrotu(dwie, '2026-12-24').uzyte, 1);
  // Wizyta skrócona na żądanie, w której nic nie zrobiono, nie zużywa rezerwy; dwie wizyty jednego dnia to jeden dzień rezerwy.
  const pusta = { ...puste(), wizyty: [{ ...skrocona('2026-12-22'), zr: 0 }, skrocona('2026-12-23'), { ...skrocona('2026-12-23'), id: 'drugi' }] };
  assert.equal(rezerwaSkrotu(pusta, '2026-12-26').uzyte, 1);
  // Wybór zapisany wcześniej, a już niedostępny, wraca do planu.
  assert.deepEqual(o.wybrane, { co: 'plan', gdzie: 'silownia' });
  assert.deepEqual(o.rezerwa, { limit: 2, uzyte: 2 });
  assert.deepEqual(opcjeDnia(plan, codzienny, dwie, '2026-12-26', { wybor: { co: 'skrot', gdzie: 'dom' } }).wybrane, { co: 'plan', gdzie: 'dom' });
});

test('reguła oceny porannej ma pierwszeństwo przed planem z harmonogramu i wersją skróconą', () => {
  // Dzień lekki, ocena o 3 wyższa niż baza: sama bieżnia albo odpoczynek. Wizyty lekkiej w całości ani wersji skróconej
  // nie ma na liście; zostaje plan z reguły i ciężka sesja z wyboru (osobna decyzja właściciela, testy w ciezka.test.mjs).
  const wt = '2026-12-22', d3 = zOcena(wt, 5), o = opcjeDnia(plan, codzienny, d3, wt, { wybor: { co: 'skrot', gdzie: 'silownia' } });
  assert.deepEqual([idCo(o), o.wybrane], [['plan', 'ciezka'], { co: 'plan', gdzie: 'silownia' }]);
  assert.deepEqual([o.plan('plan', 'silownia').tryb, o.plan('plan', 'silownia').odpoczynekDozwolony, o.plan('plan', 'silownia').zReguly], ['bieznia', true, true]);
  const dom = o.plan('plan', 'dom');
  assert.deepEqual([dom.tryb, dom.rozgrzewka.co, dom.rozgrzewka.minuty, dom.pozycje.length, dom.odpoczynekDozwolony], ['bieznia', 'Walking pad', [15, 20], 0, true]);
  // Dzień lekki, ocena o 2 wyższa: wersja skrócona z reguły, także w domu; „skrót na żądanie” nie ma już sensu.
  const d2 = zOcena(wt, 4), o2 = opcjeDnia(plan, codzienny, d2, wt);
  assert.deepEqual([idCo(o2), o2.plan('plan', 'silownia').tryb, o2.plan('plan', 'dom').tryb, o2.plan('plan', 'dom').zReguly, o2.plan('plan', 'dom').naZadanie], [['plan', 'ciezka'], 'skrot', 'skrot', true, false]);
  // Dzień ciężki, ocena o 2 wyższa: o serię mniej, także w wersji domowej; krótka sesja „Dom D” i wersja skrócona na
  // żądanie zostają do wyboru.
  const sr = '2026-12-23', h2 = zOcena(sr, 4), o3 = opcjeDnia(plan, codzienny, h2, sr);
  assert.deepEqual(idCo(o3), ['plan', 'ciezka', 'domd', 'skrot']);
  const pelnyDom = planWizyty(plan, codzienny, puste(), sr, { wybor: { co: 'plan', gdzie: 'dom' } }), mniejDom = o3.plan('plan', 'dom');
  assert.deepEqual([o3.plan('plan', 'silownia').tryb, mniejDom.tryb, mniejDom.zReguly], ['mniej', 'mniej', true]);
  assert.deepEqual(mniejDom.pozycje.map((c) => c.serie), pelnyDom.pozycje.map((c) => Math.max(1, c.serie - 1)));
  // Dzień ciężki, ocena o 3 wyższa: wersja skrócona z reguły; w domu walking pad 15–20 min i 1 seria brzucha.
  const h3 = zOcena(sr, 5), o4 = opcjeDnia(plan, codzienny, h3, sr);
  assert.deepEqual([idCo(o4), o4.plan('plan', 'silownia').tryb, o4.plan('plan', 'dom').tryb, o4.plan('plan', 'dom').rozgrzewka.co], [['plan', 'ciezka'], 'skrot', 'skrot', 'Walking pad']);
});

test('znacznik „plan zmieniony”: prawda tylko wtedy, gdy wybór różni się od planu z harmonogramu', () => {
  const wt = '2026-12-22', o = (wybor) => opcjeDnia(plan, codzienny, puste(), wt, { wybor });
  assert.equal(o(null).zmieniony, false);
  assert.equal(o({ co: 'plan', gdzie: 'silownia' }).zmieniony, false);
  assert.equal(o({ co: 'plan', gdzie: null }).zmieniony, false);
  assert.equal(o({ co: 'plan', gdzie: 'dom' }).zmieniony, true);
  assert.equal(o({ co: 'skrot', gdzie: 'silownia' }).zmieniony, true);
  assert.equal(o({ co: 'rdzen', gdzie: 'ogrod' }).zmieniony, false, 'zapis bez zastosowania to dalej plan');
  // Dzień wolny i dzień z jednym miejscem (walking pad w domu) nie mają czego zmieniać.
  assert.equal(opcjeDnia(plan, podstawowy, puste(), '2026-12-23', { wybor: { co: 'skrot', gdzie: 'dom' } }).zmieniony, false);
  assert.equal(opcjeDnia(plan, podstawowy, puste(), wt, { wybor: { co: 'plan', gdzie: 'dom' } }).zmieniony, false);
});

test('nieznany albo niepasujący wybór wraca do planu z harmonogramu', () => {
  const wt = '2026-12-22';
  assert.deepEqual(opcjeDnia(plan, codzienny, puste(), wt, { wybor: { co: 'rdzen', gdzie: 'ogrod' } }).wybrane, { co: 'plan', gdzie: 'silownia' });
  assert.equal(planWizyty(plan, codzienny, puste(), wt, { wybor: { co: 'rdzen', gdzie: 'ogrod' } }).nazwa, 'Wizyta L1');
  assert.equal(planWizyty(plan, codzienny, puste(), wt, { wybor: { co: 'chod', gdzie: 'dom' } }).sesjaId, 'CODZ_L1', '„chod” dotyczy tylko wtorku planu podstawowego');
});

// ---------- plan 5–16 ----------
const START = '2027-01-18';
const u516 = (tryb) => ({ ...codzienny, plan516Start: START, plan516Tryb: tryb });
const p5 = { p516: plan516 };
let nr = 0;
const wizyta516 = (d, sesja, kolejka, pola = {}) => ({ id: 'q' + ++nr, dzien: d, plan: '5-16', sesja: idSesji516(sesja), kolejka, stan: 'pelna', zr: 10, ws: 10, rodzaj: kolejka == null ? 'lekka' : 'ciezka', ...pola });

test('przed startem tygodnia 5 działa plan 1–4, od startu plan 5–16', () => {
  const przed = planWizyty(plan, u516('3x'), puste(), '2027-01-17', p5), od = planWizyty(plan, u516('3x'), puste(), START, p5);
  assert.deepEqual([przed.generacja, przed.nazwa], ['1-4', 'Wizyta L2']);
  assert.deepEqual([od.generacja, od.nazwa, od.sesjaId, od.sesja516, od.typ, od.kolejka, od.miejsce, od.tryb], ['5-16', 'Sesja A', '516_A', 'A', 'ciezka', 0, 'silownia', 'pelna']);
  assert.deepEqual([od.tydzien, od.blok, od.tb, od.deload, od.poPlanie, od.trybTygodnia], [5, 1, 1, false, false, '3x']);
  assert.deepEqual([od.rozgrzewka.co, od.rozgrzewka.minuty, od.rozgrzewka.predkosc, od.czasMin], ['Bieżnia', [10, 15], [5, 6], 68]);
  assert.equal(od.pozycje.length, 6);
  // Bez danych planu 5–16 (stara wersja aplikacji albo test) zostaje plan 1–4.
  assert.equal(planWizyty(plan, u516('3x'), puste(), START, {}).generacja, '1-4');
});

test('plan 5–16: sesja rdzenia w domu to ta sama sesja z wariantami domowymi i tym samym miejscem w kolejce', () => {
  const o = opcjeDnia(plan, u516('3x'), puste(), START, p5);
  assert.deepEqual([o.miejsca, idCo(o)], [['silownia', 'dom'], ['plan', 'skrot']]);
  const dom = o.plan('plan', 'dom');
  assert.deepEqual([dom.nazwa, dom.sesjaId, dom.typ, dom.kolejka, dom.miejsce, dom.czasMin], ['Sesja A', '516_A', 'ciezka', 0, 'dom', 53]);
  assert.deepEqual(klucze(dom), ['T25:hantel', 'T15:podloga', 'T32:podchwyt', 'T06:hantle', 'T35:hantle', 'T20:kettlebell']);
  assert.deepEqual([dom.rozgrzewka.co, dom.rozgrzewka.minuty], ['Walking pad', [10, 15]]);
  const skrot = o.plan('skrot', 'silownia');
  assert.deepEqual([skrot.tryb, skrot.naZadanie, klucze(skrot), skrot.pozycje[0].serie, skrot.rozgrzewka.minuty], ['skrot', true, ['T09:maszyna'], 1, [15, 20]]);
  // Zapamiętane warianty slotów (klucz: sesja, slot, miejsce) wchodzą do planu dnia.
  const zPamiecia = planWizyty(plan, u516('3x'), puste(), START, { ...p5, pamiec: { 'A:PL_VERT:silownia': 'T03:talerze', 'C:PL_VERT:silownia': 'T03:wyciag' } });
  assert.equal(klucze(zPamiecia)[2], 'T03:talerze');
});

test('plan 5–16: sesję rdzenia można zrobić w dniu, na który z trybu nie wypada', () => {
  // Tryb 3×, wtorek po opuszczonym poniedziałku: z planu dzień bez sesji (walking pad opcjonalnie), do wyboru sesja A.
  const wt = dodajDni(START, 1), o = opcjeDnia(plan, u516('3x'), puste(), wt, p5);
  assert.deepEqual([o.miejsca, idCo(o)], [['silownia', 'dom'], ['plan', 'ciezka']]);
  const zPlanu = o.plan('plan', 'silownia');
  assert.deepEqual([zPlanu.typ, zPlanu.tryb, zPlanu.opcjonalna, zPlanu.nazwa, zPlanu.miejsce, zPlanu.rozgrzewka.minuty], ['chod-lub-wolne', 'chod', true, 'Walking pad', 'dom', [20, 40]]);
  const rdzen = o.plan('ciezka', 'silownia');
  assert.deepEqual([rdzen.nazwa, rdzen.sesjaId, rdzen.kolejka, rdzen.typ, rdzen.przesuniety], ['Sesja A', '516_A', 0, 'ciezka', true]);
  assert.equal(o.plan('ciezka', 'dom').miejsce, 'dom');
  // Miejsce wybiera się tylko tam, gdzie coś zmienia: walking pad jest w domu, sesję rdzenia można zrobić tu i tu.
  assert.deepEqual([o.miejscaDla('plan'), o.miejscaDla('ciezka'), o.wybrane], [['dom'], ['silownia', 'dom'], { co: 'plan', gdzie: 'dom' }]);
  assert.deepEqual(opcjeDnia(plan, u516('3x'), puste(), wt, { ...p5, wybor: { co: 'ciezka', gdzie: 'dom' } }).wybrane, { co: 'ciezka', gdzie: 'dom' });
  // Po sesji rdzenia zrobionej wczoraj następna z kolejki też jest na liście (decyzja właściciela z 24.12.2026;
  // wcześniej plan wymagał dnia przerwy albo wizyty lekkiej między sesjami rdzenia).
  const poA = { ...puste(), wizyty: [wizyta516(START, 'A', 0)] };
  assert.deepEqual(idCo(opcjeDnia(plan, u516('3x'), poA, wt, p5)), ['plan', 'ciezka']);
  assert.equal(planWizyty(plan, u516('3x'), poA, wt, { ...p5, wybor: { co: 'ciezka', gdzie: 'silownia' } }).nazwa, 'Sesja B');
  // Tryb codzienny, wtorek po opuszczonym poniedziałku: wizyta L1 z planu, sesja A z wyboru albo wersja skrócona.
  const c = opcjeDnia(plan, u516('codzienny'), puste(), wt, p5);
  assert.deepEqual(idCo(c), ['plan', 'ciezka', 'skrot']);
  assert.deepEqual([c.plan('plan', 'silownia').nazwa, c.plan('plan', 'silownia').typ, c.plan('plan', 'silownia').pozycje.length], ['Wizyta L1', 'lekka', 2]);
  assert.deepEqual(klucze(c.plan('plan', 'dom')), ['T25:hantel', 'T06:hantle']);
});

test('plan 5–16: ocena poranna działa jak w planie 1–4 (rdzeń i D jak sesja ciężka, wizyty L jak lekka)', () => {
  const pon = START, wt = dodajDni(START, 1);
  const baza = (dzien, dzis) => ({ ...puste(), oceny: [ocena('2027-01-01', 2), ocena('2027-01-02', 2), ocena('2027-01-03', 2), ocena('2027-01-04', 2), ocena(dzien, dzis)] });
  const pelna = planWizyty(plan, u516('codzienny'), puste(), pon, p5), mniej = planWizyty(plan, u516('codzienny'), baza(pon, 4), pon, p5);
  assert.deepEqual([mniej.tryb, mniej.zReguly], ['mniej', true]);
  assert.deepEqual(mniej.pozycje.map((c) => [c.serie, c.rir]), pelna.pozycje.map((c) => [Math.max(1, c.serie - 1), c.rir == null ? null : c.rir + 1]));
  assert.deepEqual([planWizyty(plan, u516('codzienny'), baza(pon, 5), pon, p5).tryb, planWizyty(plan, u516('codzienny'), baza(pon, 5), pon, p5).pozycje.length], ['skrot', 1]);
  // Sesja D (tryb 4×, wtorek) idzie regułą sesji ciężkiej, wizyta L1 regułą wizyty lekkiej.
  assert.equal(planWizyty(plan, u516('4x'), baza(wt, 4), wt, p5).tryb, 'mniej');
  assert.equal(planWizyty(plan, u516('codzienny'), baza(wt, 4), wt, p5).tryb, 'skrot');
  const l3 = planWizyty(plan, u516('codzienny'), baza(wt, 5), wt, p5);
  assert.deepEqual([l3.tryb, l3.odpoczynekDozwolony, l3.pozycje.length, l3.rozgrzewka.minuty], ['bieznia', true, 0, [15, 20]]);
});

test('plan 5–16: deload i koniec planu są w planie dnia, a siatka zna dni bez sesji', () => {
  const deload = planWizyty(plan, u516('3x'), puste(), dodajDni(START, 21), p5);
  assert.deepEqual([deload.tydzien, deload.deload, deload.pozycje.find((c) => c.slot === 'KL_PRESS').serie], [8, true, 2]);
  const po = planWizyty(plan, u516('3x'), puste(), dodajDni(START, 12 * 7), p5);
  assert.deepEqual([po.tydzien, po.poPlanie, po.blok, po.tb, po.nazwa], [17, true, 3, 1, 'Sesja A']);
  // Siatka: w trybie 3× wtorek jest wolny z planu, a opuszczony poniedziałek to dzień opuszczony.
  const dzis = dodajDni(START, 3), u = u516('3x');
  assert.equal(kodDnia(plan, u, puste(), dodajDni(START, 1), dzis, null, p5), 'R');
  assert.equal(kodDnia(plan, u, puste(), START, dzis, null, p5), 'M');
  assert.equal(kodDnia(plan, u, puste(), dodajDni(START, 5), dzis, null, p5), '', 'sobota jest jeszcze przed nami');
  // Przed startem tygodnia 5 siatka liczy po staremu, z planu 1–4.
  assert.equal(kodDnia(plan, u, puste(), '2027-01-15', dzis, null, p5), 'M');
});

const zBaza516 = (dzien, dzis) => ({ ...puste(), oceny: [ocena('2027-01-01', 2), ocena('2027-01-02', 2), ocena('2027-01-03', 2), ocena('2027-01-04', 2), ocena(dzien, dzis)] });

test('plan 5–16: baza + 3 w dniu sesji rdzenia daje wersję skróconą w trybie codziennym, a walking pad albo odpoczynek w trybach 3× i 4×', () => {
  // Tak jak w planach 1–4: plan codzienny zamienia sesję na wersję skróconą, plan z dniami wolnymi na walking pad albo odpoczynek.
  for (const tryb of ['3x', '4x']) {
    const p = planWizyty(plan, u516(tryb), zBaza516(START, 5), START, p5);
    assert.deepEqual([p.tryb, p.zReguly, p.odpoczynekDozwolony, p.rozgrzewka.co, p.rozgrzewka.minuty, p.pozycje.length, p.miejsce], ['bieznia', true, true, 'Walking pad', [15, 20], 0, 'dom'], tryb);
    assert.deepEqual(idCo(opcjeDnia(plan, u516(tryb), zBaza516(START, 5), START, p5)), ['plan', 'ciezka'], tryb);
  }
  const c = planWizyty(plan, u516('codzienny'), zBaza516(START, 5), START, p5);
  assert.deepEqual([c.tryb, c.zReguly, c.rozgrzewka.co, c.rozgrzewka.minuty, klucze(c), c.miejsce], ['skrot', true, 'Bieżnia', [15, 20], ['T09:maszyna'], 'silownia']);
  // Reguła skraca dzień lekki: wersji skróconej na żądanie nie ma, sesja rdzenia z wyboru zostaje na liście.
  const wt = dodajDni(START, 1);
  assert.deepEqual(idCo(opcjeDnia(plan, u516('codzienny'), zBaza516(wt, 5), wt, p5)), ['plan', 'ciezka']);
  assert.deepEqual(idCo(opcjeDnia(plan, u516('codzienny'), zBaza516(wt, 3), wt, p5)), ['plan', 'ciezka', 'skrot']);
});

test('plan 5–16: sesja rdzenia zrobiona dzień później w dniu bez sesji nie zostawia dnia opuszczonego', () => {
  const dzis = dodajDni(START, 3), wt = dodajDni(START, 1);
  const dane = { ...puste(), wizyty: [wizyta516(wt, 'A', 0)] };            // sesja A we wtorek zamiast w poniedziałek
  assert.equal(kodDnia(plan, u516('3x'), dane, START, dzis, null, p5), 'R');
  assert.equal(kodDnia(plan, u516('3x'), dane, wt, dzis, null, p5), 'F');
  // Tryb codzienny i 4×: wtorek ma własną wizytę, która przepadła, więc poniedziałek bez wizyty zostaje dniem opuszczonym.
  assert.equal(kodDnia(plan, u516('codzienny'), dane, START, dzis, null, p5), 'M');
  assert.equal(kodDnia(plan, u516('4x'), dane, START, dzis, null, p5), 'M');
  // Dzień bez sesji przed nami jest pusty, a nie „wolny”: walking pad jest wtedy opcjonalny (jak niedziela planu podstawowego).
  assert.equal(kodDnia(plan, u516('3x'), puste(), dodajDni(START, 4), dzis, null, p5), '');
  // Dzień rdzenia po sesji rdzenia zrobionej dzień wcześniej jest dniem przerwy, nie opuszczonym.
  const sr = { ...puste(), wizyty: [wizyta516(dodajDni(START, 2), 'A', 0)] };
  assert.equal(kodDnia(plan, u516('3x'), sr, dodajDni(START, 3), dodajDni(START, 4), null, p5), 'R');
});

test('kolejka A, B planu 1–4 nie czyta wizyt planu 5–16', () => {
  // Start tygodnia 5 przesunięty na później: dni sprzed nowego startu wracają do planu 1–4 i do jego kolejki.
  const u = { ...codzienny, plan516Start: '2027-02-01', plan516Tryb: '3x' };
  const dane = { ...puste(), wizyty: [ciezka('2027-01-15', 0), wizyta516('2027-01-18', 'A', 0), wizyta516('2027-01-21', 'B', 1)] };
  const p = planWizyty(plan, u, dane, '2027-01-25', p5);
  assert.deepEqual([p.generacja, p.nazwa], ['1-4', 'Sesja B']);
});

test('plan 5–16: każda sesja daje plan dnia na siłowni i w domu, w każdym tygodniu', () => {
  // Przejście po wszystkich dniach tygodni 5–17 w trzech trybach: plan dnia zawsze ma nazwę, miejsce i czas, a pozycje mają komplet pól.
  for (const tryb of ['3x', '4x', 'codzienny']) for (let n = 0; n < 13 * 7; n++) for (const gdzie of ['silownia', 'dom']) {
    const d = dodajDni(START, n), p = planWizyty(plan, u516(tryb), puste(), d, { ...p5, wybor: { co: 'plan', gdzie } }), opis = `${tryb} ${d} ${gdzie}`;
    assert.ok(p.nazwa && p.miejsce && p.czasMin > 0 && p.rozgrzewka && p.rozgrzewka.minuty.length === 2, opis);
    assert.equal(p.generacja, '5-16', opis);
    for (const c of p.pozycje) {
      assert.ok(c.serie >= 1 && c.przerwa > 0 && (c.powt || c.czas) && c.slot && c.modul, opis + ' ' + c.id);
      assert.ok(karty.some((k) => k.id === c.id), opis + ' ' + c.id + ': karta');
    }
  }
});

// ---------------------------------------------------------------------------------------------------------------------
// Poprawki po niezależnym przeglądzie 2B.1
// ---------------------------------------------------------------------------------------------------------------------
import { skutekPlanu } from '../../app/js/logika/wybor.js';
import { tydzienSiatki } from '../../app/js/logika/regularnosc.js';
import { wersjaSkrocona } from '../../app/js/logika/sesja.js';

const R0 = { limit: 2, uzyte: 0 };

test('skutek wyboru mówi prawdę także wtedy, gdy reguła oceny porannej już skróciła dzień', () => {
  const sr = '2026-12-23';
  // Sesja A w wersji domowej: zdanie mówi, że to ta sama sesja; „Dom D” mówi, że sesja A zostaje w kolejce.
  const domowa = planWizyty(plan, codzienny, puste(), sr, { wybor: { co: 'plan', gdzie: 'dom' } });
  assert.match(skutekPlanu(domowa, R0), /^To ta sama sesja w wersji domowej/);
  assert.equal(skutekPlanu(planWizyty(plan, codzienny, puste(), sr, { wybor: { co: 'domd', gdzie: 'dom' } }), R0),
    'Krótka sesja na dzień bez czasu: dzień zaliczony. Sesja A zostaje następna w kolejce, a Dom D nie liczy się do poziomu planu ani do ciężkich sesji tygodnia.');
  // Baza + 3 i dom: reguła daje wersję skróconą, więc sesja A wraca do kolejki; opis nie obiecuje sesji z kolejki ani nie liczy rezerwy.
  const zReguly = planWizyty(plan, codzienny, zOcena(sr, 5), sr, { wybor: { co: 'plan', gdzie: 'dom' } });
  assert.deepEqual([zReguly.tryb, zReguly.zReguly], ['skrot', true]);
  assert.equal(skutekPlanu(zReguly, R0), 'Sesja A wraca do kolejki, dzień zaliczony.');
  // Wersja skrócona na żądanie: to samo i stan rezerwy razem z dzisiejszym dniem.
  const naZadanie = planWizyty(plan, codzienny, puste(), sr, { wybor: { co: 'skrot', gdzie: 'silownia' } });
  assert.equal(skutekPlanu(naZadanie, R0), 'Sesja A wraca do kolejki, dzień zaliczony. Rezerwa: wykorzystane 0 z 2 w tym tygodniu, dzisiejszy dzień będzie kolejnym.');
  // Wizyta lekka skrócona na żądanie niczego nie zwraca do kolejki; wizyta L w wersji domowej nie wymaga dopowiedzenia.
  const wt = '2026-12-22';
  assert.match(skutekPlanu(planWizyty(plan, codzienny, puste(), wt, { wybor: { co: 'skrot', gdzie: 'silownia' } }), R0), /^Dzień zaliczony\. Rezerwa/);
  assert.equal(skutekPlanu(planWizyty(plan, codzienny, puste(), wt, { wybor: { co: 'plan', gdzie: 'dom' } }), R0), '');
  // Plan podstawowy przy bazie + 3: walking pad albo odpoczynek, sesja wraca do kolejki.
  const czw = '2026-12-24', pad = planWizyty(plan, podstawowy, zOcena(czw, 5), czw, {});
  assert.equal(skutekPlanu(pad, R0), 'Sesja A wraca do kolejki.');
  // Plan z harmonogramu na siłowni, dzień wolny, walking pad: nie ma nic do dodania.
  assert.equal(skutekPlanu(planWizyty(plan, codzienny, puste(), sr, {}), R0), '');
  assert.equal(skutekPlanu(planWizyty(plan, podstawowy, puste(), sr, {}), R0), '');
  // Plan 5–16 w domu: pełna sesja to „ta sama sesja z wariantami domowymi”; skrócona z reguły już nie.
  const pelna516 = planWizyty(plan, u516('codzienny'), puste(), START, { ...p5, wybor: { co: 'plan', gdzie: 'dom' } });
  assert.match(skutekPlanu(pelna516, R0), /ta sama sesja z wariantami domowymi/);
  const skr516 = planWizyty(plan, u516('codzienny'), zBaza516(START, 5), START, { ...p5, wybor: { co: 'plan', gdzie: 'dom' } });
  assert.equal(skutekPlanu(skr516, R0), 'Sesja A wraca do kolejki, dzień zaliczony.');
  // Sesja rdzenia z wyboru we wtorek trybu 3×: środa i tak nie ma sesji, więc o jutrze nie ma nic do powiedzenia.
  // Zdanie o jutrze pojawia się tylko wtedy, gdy jutro z harmonogramu wypadała ciężka sesja (testy w ciezka.test.mjs).
  const rdzen = planWizyty(plan, u516('3x'), puste(), dodajDni(START, 1), { ...p5, wybor: { co: 'ciezka', gdzie: 'silownia' } });
  assert.equal(skutekPlanu(rdzen, R0), '');
  assert.equal(opcjeDnia(plan, u516('3x'), puste(), dodajDni(START, 1), p5).skutek('ciezka', 'silownia'), '');
});

test('bez zapisanego wyboru arkusz daje dokładnie plan z harmonogramu: oba plany, każdy wariant i każda korekta', () => {
  // Niezmiennik wydania: kto nie dotknie „Inny plan na dziś”, dostaje to samo, co przed tą funkcją.
  const skrot = (p) => [p.sesjaId, p.nazwa, p.typ, p.tryb, p.kolejka, p.miejsce, p.zamiast || null, p.zReguly, p.pozycje.map((c) => c.id + ':' + c.wariant + ':' + c.serie).join(' '), p.rozgrzewka ? p.rozgrzewka.co + p.rozgrzewka.minuty.join('-') : ''];
  const przypadki = [[codzienny, '2026-12-21', {}], [podstawowy, '2026-12-21', {}], [u516('3x'), START, p5], [u516('4x'), START, p5], [u516('codzienny'), START, p5]];
  for (const [u, pierwszy, opcje] of przypadki) for (let n = 0; n < 14; n++) for (const dzisiaj of [null, 2, 4, 5, 'flaga']) {
    const d = dodajDni(pierwszy, n), baza = ['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04'].map((x) => ocena(x, 2));
    const dane = { ...puste(), oceny: dzisiaj == null ? baza : [...baza, dzisiaj === 'flaga' ? ocena(d, 2, true) : ocena(d, dzisiaj)] };
    const bez = planWizyty(plan, u, dane, d, opcje), o = opcjeDnia(plan, u, dane, d, opcje), zArkusza = o.plan(o.wybrane.co, o.wybrane.gdzie);
    assert.deepEqual(skrot(zArkusza), skrot(bez), `${u.wariant}/${u.plan516Tryb || '1-4'} ${d} ocena ${dzisiaj}`);
    assert.equal(o.zmieniony, false);
  }
});

test('plan dnia pamięta sesję z harmonogramu (pole zaplanowana), także gdy właściciel wybrał coś innego', () => {
  const pon = '2026-12-21', wt = '2026-12-22';
  assert.equal(planWizyty(plan, codzienny, puste(), pon, {}).zaplanowana, 'CODZ_A');
  assert.equal(planWizyty(plan, codzienny, puste(), pon, { wybor: { co: 'plan', gdzie: 'dom' } }).zaplanowana, 'CODZ_A');
  assert.equal(planWizyty(plan, codzienny, puste(), wt, { wybor: { co: 'plan', gdzie: 'dom' } }).zaplanowana, 'CODZ_L1');
  assert.equal(planWizyty(plan, podstawowy, puste(), wt, {}).zaplanowana, 'WALKING_PAD');
  assert.equal(planWizyty(plan, podstawowy, puste(), '2026-12-23', {}).zaplanowana, null);
  // Plan 5–16: sesja rdzenia przesunięta na wtorek trybu 3× nie była tam zaplanowana; w trybie codziennym zastąpiła wizytę L1.
  assert.equal(planWizyty(plan, u516('3x'), puste(), START, p5).zaplanowana, '516_A');
  assert.equal(planWizyty(plan, u516('3x'), puste(), dodajDni(START, 1), { ...p5, wybor: { co: 'ciezka', gdzie: 'silownia' } }).zaplanowana, 'WALKING_PAD');
  assert.equal(planWizyty(plan, u516('codzienny'), puste(), dodajDni(START, 1), { ...p5, wybor: { co: 'ciezka', gdzie: 'silownia' } }).zaplanowana, '516_L1');
});

test('zmiana trybu działa od dnia zmiany: wcześniejsze dni zostają przy trybie, który wtedy obowiązywał', () => {
  // Start 18.01 w trybie 3×, sesja A w poniedziałek. W czwartek 21.01 zmiana na tryb codzienny.
  const przed = { ...u516('3x'), plan516Tryby: [{ od: '2027-01-10', tryb: '3x' }] };
  const po = { ...u516('codzienny'), plan516Tryby: [{ od: '2027-01-10', tryb: '3x' }, { od: '2027-01-21', tryb: 'codzienny' }] };
  const dane = { ...puste(), wizyty: [wizyta516(START, 'A', 0)] }, czw = dodajDni(START, 3);
  for (const u of [przed, po]) {
    assert.equal(kodDnia(plan, u, dane, dodajDni(START, 1), czw, null, p5), 'R', 'wtorek był dniem bez sesji');
    assert.equal(kodDnia(plan, u, dane, dodajDni(START, 2), czw, null, p5), 'R', 'środa była dniem bez sesji');
  }
  // Od czwartku obowiązuje tryb codzienny: czwartek to wizyta L2, piątek sesja rdzenia z kolejki, a plan dnia zna tryb dnia.
  assert.deepEqual([planWizyty(plan, po, dane, czw, p5).nazwa, planWizyty(plan, po, dane, czw, p5).trybTygodnia], ['Wizyta L2', 'codzienny']);
  assert.equal(planWizyty(plan, po, dane, dodajDni(START, 4), p5).nazwa, 'Sesja B');
  assert.equal(planWizyty(plan, po, dane, dodajDni(START, 1), p5).trybTygodnia, '3x');
  // Bez historii (starszy zapis ustawień) obowiązuje bieżący tryb, jak dotąd.
  assert.equal(planWizyty(plan, u516('codzienny'), dane, dodajDni(START, 1), p5).nazwa, 'Wizyta L1');
});

test('ponowne włączenie planu 5–16 z nową datą zaczyna kolejkę od sesji A', () => {
  // Próba planu w styczniu (sesje A i B), potem właściwy start 1 lutego: liczą się wizyty od daty startu.
  const u = { ...codzienny, plan516Start: '2027-02-01', plan516Tryb: '3x' };
  const dane = { ...puste(), wizyty: [wizyta516('2027-01-18', 'A', 0), wizyta516('2027-01-21', 'B', 1)] };
  const p = planWizyty(plan, u, dane, '2027-02-01', p5);
  assert.deepEqual([p.nazwa, p.kolejka, p.tydzien], ['Sesja A', 0, 5]);
  // Wizyta z dnia startu i późniejsze liczą się normalnie.
  const dalej = { ...dane, wizyty: [...dane.wizyty, wizyta516('2027-02-01', 'A', 0)] };
  assert.equal(planWizyty(plan, u, dalej, '2027-02-04', p5).nazwa, 'Sesja B');
});

test('licznik tygodnia: w trybie 3× planowe są trzy dni, a dzień bez sesji liczy się dopiero, gdy coś w nim zrobiono', () => {
  const dzis = dodajDni(START, 2), planowe = (u, dane) => tydzienSiatki(plan, u, dane, dzis, null, p5).map((x) => x.planowy);
  assert.deepEqual(planowe(u516('3x'), puste()), [true, false, false, true, false, true, false]);
  assert.deepEqual(planowe(u516('4x'), puste()), [true, true, false, true, false, true, false]);
  assert.deepEqual(planowe(u516('codzienny'), puste()), [true, true, true, true, true, true, true]);
  // Plany 1–4: codzienny ma siedem dni planowych, podstawowy pięć (środa wolna, niedziela do wyboru).
  const t14 = (u) => tydzienSiatki(plan, u, puste(), '2026-12-23', null, {}).map((x) => x.planowy);
  assert.deepEqual(t14(codzienny), [true, true, true, true, true, true, true]);
  assert.deepEqual(t14(podstawowy), [true, true, false, true, true, true, false]);
});

test('wersja skrócona nie przenosi dopisku o ostatniej serii bliżej upadku', () => {
  // Tydzień 15 (blok 3, tydzień 3): brzuch ma „RIR 1, w ostatniej serii 0–1”. W dniu chronionym regułą zostaje samo RIR 1.
  const pon15 = dodajDni(START, 70), pelna = planWizyty(plan, u516('codzienny'), puste(), pon15, p5);
  assert.deepEqual([pelna.pozycje[0].rirTxt, pelna.pozycje[0].ostatniaSeria], ['1, w ostatniej serii 0–1', '0–1']);
  const skrocona = planWizyty(plan, u516('codzienny'), { ...puste(), oceny: [ocena(pon15, 2, true)] }, pon15, p5);
  assert.deepEqual([skrocona.tryb, skrocona.pozycje.length, skrocona.pozycje[0].rirTxt, skrocona.pozycje[0].ostatniaSeria], ['skrot', 1, '1', null]);
  assert.deepEqual(wersjaSkrocona(pelna.pozycje).map((c) => [c.serie, c.rirTxt, c.ostatniaSeria]), [[1, '1', null]]);
  // Wizyta lekka planu 1–4 ma RIR podany zakresem („3–4”): skrócenie go nie zmienia.
  const l1 = planWizyty(plan, codzienny, puste(), '2026-12-22', {}), barki = l1.pozycje.find((c) => c.id === 'T06');
  assert.equal(wersjaSkrocona([barki])[0].rirTxt, '3–4');
});

// ---------------------------------------------------------------------------------------------------------------------
// Poprawki właściciela z 23.12.2026: ręczna zmiana w dniu po sesji zrobionej dzień wcześniej
// ---------------------------------------------------------------------------------------------------------------------
import { licznikTygodnia } from '../../app/js/logika/regularnosc.js';

/** Tryb codzienny, tydzień 5: sesja A w poniedziałek, sesja B zrobiona we wtorek (dzień wcześniej, niż wypada). */
const poWczesniejszejSesji = () => ({ ...puste(), wizyty: [wizyta516(START, 'A', 0), wizyta516(dodajDni(START, 1), 'B', 1)] });

test('dzień po ciężkiej sesji zrobionej dzień wcześniej: domyślnie lekka wizyta z wczoraj, a na życzenie dzień bez sesji', () => {
  const sr = dodajDni(START, 2), u = u516('codzienny'), dane = poWczesniejszejSesji();
  const o = opcjeDnia(plan, u, dane, sr, p5);
  assert.deepEqual(idCo(o), ['plan', 'ciezka', 'skrot', 'wolne']);
  assert.deepEqual(o.wybrane, { co: 'plan', gdzie: 'silownia' });
  const zPlanu = o.plan('plan', 'silownia');
  assert.deepEqual([zPlanu.nazwa, zPlanu.zamiastRdzenia, zPlanu.sesja516, zPlanu.pominieta || null], ['Wizyta L1', true, 'L1', null]);
  // Ręczna zmiana: dzień bez sesji, walking pad do wyboru.
  assert.deepEqual(o.miejscaDla('wolne'), ['dom']);
  const wolne = o.plan('wolne', 'dom');
  assert.deepEqual([wolne.nazwa, wolne.tryb, wolne.typ, wolne.opcjonalna, wolne.miejsce, wolne.pozycje.length, wolne.sesja516, wolne.kolejka, wolne.pominieta, wolne.zaplanowana],
    ['Walking pad', 'chod', 'chod-lub-wolne', true, 'dom', 0, null, null, 'Wizyta L1', '516_L1']);
  assert.deepEqual(wolne.rozgrzewka.minuty, [20, 40]);
  assert.equal(skutekPlanu(wolne, R0), 'Wizyta L1 przepada: plan nie każe jej nadrabiać. Dzień nie będzie oznaczony jako opuszczony.');
  // Zapisany wybór działa tak samo przez listę opcji i przez plan dnia; miejsce sprowadza się do domu.
  const zapis = opcjeDnia(plan, u, dane, sr, { ...p5, wybor: { co: 'wolne', gdzie: 'silownia' } });
  assert.deepEqual([zapis.wybrane, zapis.zmieniony], [{ co: 'wolne', gdzie: 'dom' }, true]);
  assert.equal(planWizyty(plan, u, dane, sr, { ...p5, wybor: { co: 'wolne', gdzie: 'dom' } }).nazwa, 'Walking pad');
});

test('dzień bez sesji na życzenie jest tylko tam, gdzie lekka wizyta przeszła z poprzedniego dnia', () => {
  const u = u516('codzienny'), poA = { ...puste(), wizyty: [wizyta516(START, 'A', 0)] };
  // Zwykły wtorek (wizyta L1), zwykła środa (sesja rdzenia) i plan 1–4: bez tej pozycji.
  assert.equal(idCo(opcjeDnia(plan, u, poA, dodajDni(START, 1), p5)).includes('wolne'), false);
  assert.equal(idCo(opcjeDnia(plan, u, poA, dodajDni(START, 2), p5)).includes('wolne'), false);
  assert.equal(idCo(opcjeDnia(plan, codzienny, puste(), '2026-12-22')).includes('wolne'), false);
  // Tryb 3×: środa nie ma własnej sesji, więc czwartek po sesji zrobionej w środę jest już dniem bez sesji.
  const dane3 = { ...puste(), wizyty: [wizyta516(START, 'A', 0), wizyta516(dodajDni(START, 2), 'B', 1)] };
  const czw = opcjeDnia(plan, u516('3x'), dane3, dodajDni(START, 3), p5);
  assert.equal(czw.plan('plan', 'silownia').typ, 'chod-lub-wolne');
  assert.equal(idCo(czw).includes('wolne'), false);
  // Zapis „dzień bez sesji” w dniu, do którego nie pasuje, niczego nie zmienia: wtorek zostaje wizytą L1.
  assert.equal(planWizyty(plan, u, poA, dodajDni(START, 1), { ...p5, wybor: { co: 'wolne', gdzie: 'dom' } }).nazwa, 'Wizyta L1');
  assert.equal(planWizyty(plan, codzienny, puste(), '2026-12-22', { wybor: { co: 'wolne', gdzie: 'silownia' } }).nazwa, 'Wizyta L1');
  // Ocena poranna ma pierwszeństwo: gdy już skróciła dzień, pozycji „dzień bez sesji” nie ma, a zapisany wybór nie daje więcej niż reguła.
  const sr = dodajDni(START, 2), slabo = { ...poWczesniejszejSesji(), oceny: zBaza516(sr, 5).oceny };
  assert.deepEqual(idCo(opcjeDnia(plan, u, slabo, sr, p5)), ['plan', 'ciezka']);
  const zReguly = planWizyty(plan, u, slabo, sr, { ...p5, wybor: { co: 'wolne', gdzie: 'dom' } });
  assert.deepEqual([zReguly.tryb, zReguly.zReguly, zReguly.odpoczynekDozwolony, zReguly.rozgrzewka.minuty], ['bieznia', true, true, [15, 20]]);
});

test('siatka: dzień bez sesji wybrany po przesuniętej sesji jest wolny, a nie opuszczony', () => {
  const sr = dodajDni(START, 2), czw = dodajDni(START, 3), dane = poWczesniejszejSesji();
  const bez = u516('codzienny'), z = { ...u516('codzienny'), dniBezSesji: [sr] };
  assert.equal(kodDnia(plan, bez, dane, sr, czw, null, p5), 'M', 'bez wyboru niezrobiona wizyta lekka jest opuszczona');
  assert.equal(kodDnia(plan, z, dane, sr, czw, null, p5), 'R');
  // Wpis dotyczący dnia, do którego lekka wizyta nie przeszła z poprzedniego dnia, niczego nie zmienia.
  const wt = dodajDni(START, 1), zwykly = { ...u516('codzienny'), dniBezSesji: [wt] };
  assert.equal(kodDnia(plan, zwykly, { ...puste(), wizyty: [wizyta516(START, 'A', 0)] }, wt, czw, null, p5), 'M');
  // Zrobiony walking pad daje kratkę walking padu.
  const pad = { id: 'pad', dzien: sr, plan: '5-16', sesja: 'WALKING_PAD', rodzaj: 'chod', stan: 'pelna', zr: 0, ws: 0, rozgrzewka: { zrobioneMin: 25 } };
  assert.equal(kodDnia(plan, z, { ...dane, wizyty: [...dane.wizyty, pad] }, sr, czw, null, p5), 'W');
});

test('licznik tygodnia nie liczy dnia, który po przesunięciu sesji stał się wolny', () => {
  // Tryb 3×: A w poniedziałek, B w środę zamiast w czwartek. Czwartek jest wolny, sobota przed nami.
  const u3 = u516('3x'), dane3 = { ...puste(), wizyty: [wizyta516(START, 'A', 0), wizyta516(dodajDni(START, 2), 'B', 1)] };
  const licz = (dzis, u, dane) => licznikTygodnia(tydzienSiatki(plan, u, dane, dzis, null, p5));
  assert.deepEqual(licz(dodajDni(START, 3), u3, dane3), { zaliczone: 2, planowe: 3 }, 'w czwartek: dwie zrobione, sobota przed nami');
  assert.deepEqual(licz(dodajDni(START, 4), u3, dane3), { zaliczone: 2, planowe: 3 }, 'w piątek czwartek jest dniem wolnym');
  // Tryb 3×, sesja zrobiona dzień później: B w piątek zamiast w czwartek. Czwartek jest potem dniem wolnym, a sobota
  // dniem przerwy po piątkowej sesji, więc tydzień ma dwa dni planowe i oba zaliczone.
  const pozniej = { ...puste(), wizyty: [wizyta516(START, 'A', 0), wizyta516(dodajDni(START, 4), 'B', 1)] };
  assert.equal(kodDnia(plan, u3, pozniej, dodajDni(START, 3), dodajDni(START, 5), null, p5), 'R');
  assert.deepEqual(licz(dodajDni(START, 5), u3, pozniej), { zaliczone: 2, planowe: 2 });
  // Tryb codzienny: środa wybrana jako dzień bez sesji nie wchodzi do mianownika, bez wyboru wchodzi.
  const dc = poWczesniejszejSesji(), sr = dodajDni(START, 2), czw = dodajDni(START, 3);
  assert.deepEqual(licz(czw, u516('codzienny'), dc), { zaliczone: 2, planowe: 7 });
  assert.deepEqual(licz(czw, { ...u516('codzienny'), dniBezSesji: [sr] }, dc), { zaliczone: 2, planowe: 6 });
  assert.deepEqual(licz(sr, { ...u516('codzienny'), dniBezSesji: [sr] }, dc), { zaliczone: 2, planowe: 6 }, 'także w dniu wyboru');
  // Plan 1–4 bez zmian: codzienny 7 dni, podstawowy 5.
  assert.deepEqual(licznikTygodnia(tydzienSiatki(plan, codzienny, puste(), '2026-12-23', null, {})), { zaliczone: 0, planowe: 7 });
  assert.deepEqual(licznikTygodnia(tydzienSiatki(plan, podstawowy, puste(), '2026-12-23', null, {})), { zaliczone: 0, planowe: 5 });
});
