// Wybór planu na dziś: gdzie (siłownia albo dom) i co (plan, wersja skrócona, sesja rdzenia przesunięta na dziś).
// Lista opcji powstaje wyłącznie z tego, co definiują plany; wybór nie może obejść reguły oceny porannej.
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
test('dzień lekki: do wyboru plan i wersja skrócona, na siłowni albo w domu', () => {
  const wt = '2026-12-22', o = opcjeDnia(plan, codzienny, puste(), wt);
  assert.deepEqual(o.miejsca, ['silownia', 'dom']);
  assert.deepEqual(idCo(o), ['plan', 'skrot']);
  assert.deepEqual(o.wybrane, { co: 'plan', gdzie: 'silownia' });
  const zPlanu = o.plan('plan', 'silownia');
  assert.deepEqual([zPlanu.nazwa, zPlanu.tryb, zPlanu.miejsce, zPlanu.generacja, zPlanu.pozycje.length, zPlanu.czasMin], ['Wizyta L1', 'pelna', 'silownia', '1-4', 3, 55]);
  const skrot = o.plan('skrot', 'silownia');
  assert.deepEqual([skrot.tryb, skrot.naZadanie, skrot.zReguly, klucze(skrot), skrot.pozycje[0].serie, skrot.rozgrzewka.minuty, skrot.czasMin], ['skrot', true, false, ['T09:wyciag-kleczac'], 1, [15, 20], 25]);
  // W domu: plan podaje zamiennik wizyty L, walking pad 20–40 min i dead bug 1–2 serie.
  const dom = o.plan('plan', 'dom');
  assert.deepEqual([dom.nazwa, dom.zamiast, dom.typ, dom.miejsce, dom.sesjaId, dom.kolejka, dom.tryb], ['Walking pad i dead bug', 'Wizyta L1', 'dom', 'dom', 'DOM_L', null, 'pelna']);
  assert.deepEqual([dom.rozgrzewka.co, dom.rozgrzewka.minuty, dom.rozgrzewka.predkosc], ['Walking pad', [20, 40], [4, 5.5]]);
  assert.deepEqual(dom.pozycje.map((c) => [c.id, c.wariant, c.serie, c.powt, c.naStrone, c.rir]), [['T18', 'mata', 1, [8, 10], true, null]]);
  const skrotDom = o.plan('skrot', 'dom');
  assert.deepEqual([skrotDom.tryb, skrotDom.rozgrzewka.co, skrotDom.rozgrzewka.minuty, klucze(skrotDom), skrotDom.pozycje[0].serie], ['skrot', 'Walking pad', [15, 20], ['T18:mata'], 1]);
});

test('bez wyboru plan dnia jest taki jak dotąd, a wybór zmienia tylko ten jeden dzień', () => {
  const wt = '2026-12-22';
  const bez = planWizyty(plan, codzienny, puste(), wt, {}), z = planWizyty(plan, codzienny, puste(), wt, { wybor: { co: 'plan', gdzie: 'dom' } });
  assert.deepEqual([bez.nazwa, bez.tryb, bez.miejsce, bez.typ], ['Wizyta L1', 'pelna', 'silownia', 'lekka']);
  assert.equal(z.sesjaId, 'DOM_L');
  // Stary zapis „wersja skrócona na żądanie” (opcja naZadanie) działa dalej.
  assert.equal(planWizyty(plan, codzienny, puste(), wt, { naZadanie: true }).tryb, 'skrot');
  // Środa następnego dnia nie widzi wtorkowego wyboru: plan jest funkcją dnia i przekazanego wyboru.
  assert.equal(planWizyty(plan, codzienny, puste(), '2026-12-23', {}).nazwa, 'Sesja A');
});

test('dzień ciężki w domu to Dom D: liczy się jak sesja z kolejki i ma brzuch na początku', () => {
  const pon = '2026-12-21', o = opcjeDnia(plan, codzienny, puste(), pon);
  assert.deepEqual(idCo(o), ['plan', 'skrot']);
  const dom = o.plan('plan', 'dom');
  assert.deepEqual([dom.nazwa, dom.zamiast, dom.sesjaId, dom.typ, dom.miejsce, dom.kolejka, dom.tryb], ['Dom D', 'Sesja A', 'DOM_D', 'dom', 'dom', 0, 'pelna']);
  assert.equal(dom.pozycje[0].id, 'T18');
  assert.deepEqual([dom.rozgrzewka.co, dom.rozgrzewka.minuty], ['Walking pad', [5, 5]]);
  // Wersja skrócona w domu: walking pad 15–20 min i jedna seria pierwszego ćwiczenia brzucha z Dom D.
  const skrot = o.plan('skrot', 'dom');
  assert.deepEqual([skrot.tryb, skrot.rozgrzewka.co, skrot.rozgrzewka.minuty, klucze(skrot)], ['skrot', 'Walking pad', [15, 20], ['T18:mata']]);
  // Po sesji A zrobionej w domu środa to sesja B: Dom D przesunął kolejkę (decyzja B4).
  const dane = { ...puste(), wizyty: [ciezka(pon, 0, { sesja: 'DOM_D', rodzaj: 'dom' })] };
  assert.equal(planWizyty(plan, codzienny, dane, '2026-12-23', {}).nazwa, 'Sesja B');
});

test('zamiennik wizyty lekkiej w domu ma 1 serię dead buga na poziomach 1–2 i 2 serie na poziomach 3–4', () => {
  // Dwa pełne tygodnie bez flagi dają poziom 3 w tygodniu 3 (wtorek 5.01.2027).
  const wizyty = [];
  for (const pon of ['2026-12-21', '2026-12-28']) [0, 2, 4].forEach((d, i) => wizyty.push(ciezka(dodajDni(pon, d), i % 2)));
  const p = planWizyty(plan, codzienny, { ...puste(), wizyty }, '2027-01-05', { wybor: { co: 'plan', gdzie: 'dom' } });
  assert.deepEqual([p.poziom, p.sesjaId, p.pozycje[0].serie], [3, 'DOM_L', 2]);
});

test('plan podstawowy: dzień z walking padem nie ma wyboru miejsca; wtorek od poziomu 3 to Dom D albo walking pad', () => {
  const wt1 = opcjeDnia(plan, podstawowy, puste(), '2026-12-22');
  assert.deepEqual([wt1.miejsca, idCo(wt1)], [['dom'], ['plan']]);
  assert.equal(wt1.plan('plan', 'dom').tryb, 'chod');
  const wizyty = [];
  for (const pon of ['2026-12-21', '2026-12-28']) [0, 3, 5].forEach((d, i) => wizyty.push(ciezka(dodajDni(pon, d), i % 2, { sesja: i % 2 ? 'PODST_B' : 'PODST_A' })));
  const wt3 = opcjeDnia(plan, podstawowy, { ...puste(), wizyty }, '2027-01-05');
  assert.deepEqual([wt3.miejsca, idCo(wt3)], [['dom'], ['plan', 'skrot', 'chod']]);
  assert.deepEqual([wt3.plan('plan', 'dom').nazwa, wt3.plan('plan', 'dom').typ], ['Dom D', 'dom']);
  const chod = wt3.plan('chod', 'dom');
  assert.deepEqual([chod.nazwa, chod.tryb, chod.rozgrzewka.minuty, chod.pozycje.length], ['Walking pad', 'chod', [20, 40], 0]);
  // Środa wolna: nie ma czego wybierać.
  const sr = opcjeDnia(plan, podstawowy, puste(), '2026-12-23');
  assert.deepEqual([sr.miejsca, idCo(sr), sr.wybrane], [[], [], { co: 'plan', gdzie: null }]);
  // Plan podstawowy, dzień ciężki, ocena o 3 wyższa: walking pad 15–20 min albo odpoczynek, więc miejsce jest jedno (dom).
  const czw = '2026-12-24', o = opcjeDnia(plan, podstawowy, zOcena(czw, 5), czw);
  assert.deepEqual([o.miejsca, idCo(o), o.plan('plan', 'silownia').tryb, o.plan('plan', 'silownia').miejsce], [['dom'], ['plan'], 'bieznia', 'dom']);
});

test('wersja skrócona na żądanie ma rezerwę 2 dni w tygodniu planu', () => {
  assert.equal(LIMIT_SKROTU, 2);
  const skrocona = (dzien) => ({ id: 's' + dzien, dzien, sesja: 'CODZ_L1', rodzaj: 'lekka', kolejka: null, stan: 'skrocona', tryb: 'skrot', naZadanie: true, zr: 1, ws: 1 });
  const jedna = { ...puste(), wizyty: [skrocona('2026-12-22')] }, dwie = { ...puste(), wizyty: [skrocona('2026-12-22'), skrocona('2026-12-24')] };
  assert.deepEqual(rezerwaSkrotu(jedna, '2026-12-26'), { limit: 2, uzyte: 1 });
  assert.deepEqual(idCo(opcjeDnia(plan, codzienny, jedna, '2026-12-26')), ['plan', 'skrot']);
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

test('reguła oceny porannej ma pierwszeństwo przed wyborem', () => {
  // Dzień lekki, ocena o 3 wyższa niż baza: sama bieżnia albo odpoczynek. Wersji pełnej ani skróconej nie ma na liście.
  const wt = '2026-12-22', d3 = zOcena(wt, 5), o = opcjeDnia(plan, codzienny, d3, wt, { wybor: { co: 'skrot', gdzie: 'silownia' } });
  assert.deepEqual([idCo(o), o.wybrane], [['plan'], { co: 'plan', gdzie: 'silownia' }]);
  assert.deepEqual([o.plan('plan', 'silownia').tryb, o.plan('plan', 'silownia').odpoczynekDozwolony, o.plan('plan', 'silownia').zReguly], ['bieznia', true, true]);
  const dom = o.plan('plan', 'dom');
  assert.deepEqual([dom.tryb, dom.rozgrzewka.co, dom.rozgrzewka.minuty, dom.pozycje.length, dom.odpoczynekDozwolony], ['bieznia', 'Walking pad', [15, 20], 0, true]);
  // Dzień lekki, ocena o 2 wyższa: wersja skrócona z reguły, także w domu; „skrót na żądanie” nie ma już sensu.
  const d2 = zOcena(wt, 4), o2 = opcjeDnia(plan, codzienny, d2, wt);
  assert.deepEqual([idCo(o2), o2.plan('plan', 'silownia').tryb, o2.plan('plan', 'dom').tryb, o2.plan('plan', 'dom').zReguly, o2.plan('plan', 'dom').naZadanie], [['plan'], 'skrot', 'skrot', true, false]);
  // Dzień ciężki, ocena o 2 wyższa: o serię mniej, także w Dom D; wersja skrócona na żądanie zostaje do wyboru.
  const sr = '2026-12-23', h2 = zOcena(sr, 4), o3 = opcjeDnia(plan, codzienny, h2, sr);
  assert.deepEqual(idCo(o3), ['plan', 'skrot']);
  const pelnyDom = planWizyty(plan, codzienny, puste(), sr, { wybor: { co: 'plan', gdzie: 'dom' } }), mniejDom = o3.plan('plan', 'dom');
  assert.deepEqual([o3.plan('plan', 'silownia').tryb, mniejDom.tryb, mniejDom.zReguly], ['mniej', 'mniej', true]);
  assert.deepEqual(mniejDom.pozycje.map((c) => c.serie), pelnyDom.pozycje.map((c) => Math.max(1, c.serie - 1)));
  // Dzień ciężki, ocena o 3 wyższa: wersja skrócona z reguły; w domu walking pad 15–20 min i 1 seria brzucha.
  const h3 = zOcena(sr, 5), o4 = opcjeDnia(plan, codzienny, h3, sr);
  assert.deepEqual([idCo(o4), o4.plan('plan', 'silownia').tryb, o4.plan('plan', 'dom').tryb, o4.plan('plan', 'dom').rozgrzewka.co], [['plan'], 'skrot', 'skrot', 'Walking pad']);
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
  assert.equal(planWizyty(plan, codzienny, puste(), wt, { wybor: { co: 'chod', gdzie: 'dom' } }).sesjaId, 'DOM_L', '„chod” dotyczy tylko wtorku planu podstawowego');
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
  assert.deepEqual(klucze(dom), ['T25:hantel', 'T15:podloga', 'T23:hantel', 'T06:hantel-jednoracz', 'T17:hantel', 'T20:hantel']);
  assert.deepEqual([dom.rozgrzewka.co, dom.rozgrzewka.minuty], ['Walking pad', [10, 15]]);
  const skrot = o.plan('skrot', 'silownia');
  assert.deepEqual([skrot.tryb, skrot.naZadanie, klucze(skrot), skrot.pozycje[0].serie, skrot.rozgrzewka.minuty], ['skrot', true, ['T09:maszyna'], 1, [15, 20]]);
  // Zapamiętane warianty slotów (klucz: sesja, slot, miejsce) wchodzą do planu dnia.
  const zPamiecia = planWizyty(plan, u516('3x'), puste(), START, { ...p5, pamiec: { 'A:PL_VERT:silownia': 'T03:talerze', 'C:PL_VERT:silownia': 'T03:wyciag' } });
  assert.equal(klucze(zPamiecia)[2], 'T03:talerze');
});

test('plan 5–16: sesję rdzenia można przesunąć na dzień bez rdzenia, jeśli wczoraj jej nie było', () => {
  // Tryb 3×, wtorek po opuszczonym poniedziałku: z planu dzień bez sesji (walking pad opcjonalnie), do wyboru sesja A.
  const wt = dodajDni(START, 1), o = opcjeDnia(plan, u516('3x'), puste(), wt, p5);
  assert.deepEqual([o.miejsca, idCo(o)], [['silownia', 'dom'], ['plan', 'rdzen']]);
  const zPlanu = o.plan('plan', 'silownia');
  assert.deepEqual([zPlanu.typ, zPlanu.tryb, zPlanu.opcjonalna, zPlanu.nazwa, zPlanu.miejsce, zPlanu.rozgrzewka.minuty], ['chod-lub-wolne', 'chod', true, 'Walking pad', 'dom', [20, 40]]);
  const rdzen = o.plan('rdzen', 'silownia');
  assert.deepEqual([rdzen.nazwa, rdzen.sesjaId, rdzen.kolejka, rdzen.typ, rdzen.przesuniety], ['Sesja A', '516_A', 0, 'ciezka', true]);
  assert.equal(o.plan('rdzen', 'dom').miejsce, 'dom');
  // Miejsce wybiera się tylko tam, gdzie coś zmienia: walking pad jest w domu, sesję rdzenia można zrobić tu i tu.
  assert.deepEqual([o.miejscaDla('plan'), o.miejscaDla('rdzen'), o.wybrane], [['dom'], ['silownia', 'dom'], { co: 'plan', gdzie: 'dom' }]);
  assert.deepEqual(opcjeDnia(plan, u516('3x'), puste(), wt, { ...p5, wybor: { co: 'rdzen', gdzie: 'dom' } }).wybrane, { co: 'rdzen', gdzie: 'dom' });
  // Po sesji rdzenia zrobionej wczoraj przesunięcia nie ma na liście.
  const poA = { ...puste(), wizyty: [wizyta516(START, 'A', 0)] };
  assert.deepEqual(idCo(opcjeDnia(plan, u516('3x'), poA, wt, p5)), ['plan']);
  assert.equal(planWizyty(plan, u516('3x'), poA, wt, { ...p5, wybor: { co: 'rdzen', gdzie: 'silownia' } }).typ, 'chod-lub-wolne');
  // Tryb codzienny, wtorek po opuszczonym poniedziałku: wizyta L1 z planu, wersja skrócona albo sesja A przesunięta na dziś.
  const c = opcjeDnia(plan, u516('codzienny'), puste(), wt, p5);
  assert.deepEqual(idCo(c), ['plan', 'skrot', 'rdzen']);
  assert.deepEqual([c.plan('plan', 'silownia').nazwa, c.plan('plan', 'silownia').typ, c.plan('plan', 'silownia').pozycje.length], ['Wizyta L1', 'lekka', 2]);
  assert.deepEqual(klucze(c.plan('plan', 'dom')), ['T25:hantel', 'T06:hantel-jednoracz']);
  // Tego samego dnia po zrobionej sesji rdzenia nie proponuje się drugiej.
  const dzisRdzen = { ...puste(), wizyty: [wizyta516(wt, 'A', 0)] };
  assert.deepEqual(idCo(opcjeDnia(plan, u516('codzienny'), dzisRdzen, wt, p5)).includes('rdzen'), false);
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
  assert.deepEqual([po.tydzien, po.poPlanie, po.blok, po.tb, po.nazwa], [17, true, 3, 3, 'Sesja A']);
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
    assert.deepEqual(idCo(opcjeDnia(plan, u516(tryb), zBaza516(START, 5), START, p5)), ['plan'], tryb);
  }
  const c = planWizyty(plan, u516('codzienny'), zBaza516(START, 5), START, p5);
  assert.deepEqual([c.tryb, c.zReguly, c.rozgrzewka.co, c.rozgrzewka.minuty, klucze(c), c.miejsce], ['skrot', true, 'Bieżnia', [15, 20], ['T09:maszyna'], 'silownia']);
  // Reguła skraca dzień: sesji rdzenia nie przesuwa się wtedy na dzień lekki.
  const wt = dodajDni(START, 1);
  assert.deepEqual(idCo(opcjeDnia(plan, u516('codzienny'), zBaza516(wt, 5), wt, p5)), ['plan']);
  assert.deepEqual(idCo(opcjeDnia(plan, u516('codzienny'), zBaza516(wt, 3), wt, p5)), ['plan', 'skrot', 'rdzen']);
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
