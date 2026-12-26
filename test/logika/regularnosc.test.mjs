// Regularność (krok B1): stos 12 tygodni, passa „nigdy dwa razy z rzędu”, przerwa i powrót, tygodnie ukończone,
// wpis wsteczny. Przykłady pochodzą z prototypu etapu 1 (etap-1/src/app.js, scenariusze „przyklad” i „powrot”).
import test from 'node:test';
import assert from 'node:assert/strict';
import { plan, plan516, codzienny, podstawowy, puste, ciezka, lekka, serie } from './pomoc.mjs';
import { dodajDni } from '../../app/js/logika/czas.js';
import { typDnia, pozycjaWKolejce, poziomTygodnia } from '../../app/js/logika/harmonogram.js';
import { idSesji516, kolejkaRdzenia } from '../../app/js/logika/plan516.js';
import { rezerwaSkrotu } from '../../app/js/logika/wybor.js';
import { planWizyty } from '../../app/js/logika/sesja.js';
import { ustawieniaDnia, historiaPoZmianie } from '../../app/js/logika/historia.js';
import { kodWizyty, kodDnia, wizytaDniaDoSiatki, ciagDni, passa, przerwaPrzed, dniPowrotu, siatka, tydzienUkonczony, ukonczoneTygodnie,
  dniDoUzupelnienia, dniOdOstatniejWizyty, pierwszyDzienZ, tydzienSiatki, licznikTygodnia } from '../../app/js/logika/regularnosc.js';
import { przyrostOdStartu } from '../../app/js/logika/progresja.js';

const PON0 = '2026-12-14';          // poniedziałek wiersza rozruchu; tydzień 1 zaczyna się 21.12.2026
const PIERWSZY = '2026-12-16';      // pierwsza wizyta i pierwszy dzień z aplikacją w przykładzie z prototypu
const pad = (d) => ({ id: 'pad' + d, dzien: d, rodzaj: 'chod', sesja: 'WALKING_PAD', kolejka: null, stan: 'pelna', zr: 0, ws: 0, rozgrzewka: { zrobioneMin: 30 } });
const odpoczynek = (d) => ({ id: 'odp' + d, dzien: d, rodzaj: 'lekka', kolejka: null, stan: 'odpoczynek', zr: 0, ws: 0 });

/** Wizyty z zapisu tygodni jak w prototypie: F pełna, P niepełna, S skrócona, W walking pad, Z odpoczynek z reguły,
 *  M opuszczona, kreska przed startem, kropka przed nami. Ciężkie sesje idą kolejką A, B, A… */
function zTygodni(tygodnie, u = codzienny, pon0 = PON0) {
  const wizyty = [];
  let k = 0;
  tygodnie.forEach((t, ti) => t.split('').forEach((s, di) => {
    const d = dodajDni(pon0, ti * 7 + di), typ = typDnia(plan, u.wariant, d), ciezki = typ === 'ciezka', l = /_L\d$/.test(typ) ? typ : 'CODZ_L1';
    if (s === 'F') { if (ciezki) { wizyty.push(ciezka(d, k)); k = (k + 1) % 2; } else wizyty.push(lekka(d, l)); }
    else if (s === 'P') { if (ciezki) { wizyty.push(ciezka(d, k, { stan: 'niepelna', zr: 6, ws: 12 })); k = (k + 1) % 2; } else wizyty.push(lekka(d, l, { stan: 'niepelna', zr: 2, ws: 4 })); }
    else if (s === 'S') wizyty.push(lekka(d, l, { stan: 'skrocona', tryb: 'skrot', zr: 1, ws: 1 }));
    else if (s === 'W') wizyty.push(pad(d));
    else if (s === 'Z') wizyty.push(odpoczynek(d));
  }));
  return { ...puste(), wizyty };
}
const PRZYKLAD = ['--FSFWF', 'FFPMWFZ', 'FWFFWFS'];
const kody = (c) => c.map((x) => x.kod).join('');

test('ciąg dni i passa z przykładu prototypu: jedno potknięcie nie przerywa, dzisiejszy dzień przed wizytą nie jest opuszczony', () => {
  const dane = zTygodni(PRZYKLAD), dzis = '2027-01-04';
  const c = ciagDni(plan, codzienny, dane, dzis, PIERWSZY);
  assert.equal(kody(c), 'FSFWF' + 'FFPMWFZ' + 'FWFFWFS', 'bez dni sprzed startu i bez dzisiejszego dnia przed wizytą');
  assert.equal(c[0].dzien, '2026-12-16');
  assert.equal(passa(c), 18);
  // Sam ciąg kodów: pojedynczy dzień opuszczony nie przerywa, dwa z rzędu przerywają, dzień wolny z planu jest pomijany.
  const p = (napis) => passa(napis.split('').map((kod, i) => ({ dzien: 'd' + i, kod })));
  assert.equal(p('FFMFF'), 4);
  assert.equal(p('FFMMFF'), 2);
  assert.equal(p('FFMRMFF'), 2, 'dzień wolny między dwoma opuszczonymi nie ratuje passy');
  assert.equal(p('FMFMF'), 3, 'dwa potknięcia, ale nie z rzędu');
  assert.equal(p('FFM'), 2, 'wczorajsze potknięcie nie zeruje licznika');
  assert.equal(p('FFMM'), 0);
  assert.equal(p('FRRF'), 2);
  assert.equal(p('SWZPF'), 5, 'każdy zaliczony dzień liczy się tak samo');
  assert.equal(p(''), 0);
  assert.equal(p('MFF'), 2);
});

test('przerwa przed dzisiejszym dniem: dwa opuszczone dni z rzędu, z nazwą tego, co wypadło', () => {
  const dane = zTygodni(PRZYKLAD), sr = '2027-01-06';
  const p = przerwaPrzed(plan, codzienny, dane, sr, sr, PIERWSZY);
  assert.deepEqual(p, [{ dzien: '2027-01-04', co: 'Sesja A' }, { dzien: '2027-01-05', co: 'wizyta L1' }]);
  assert.equal(passa(ciagDni(plan, codzienny, dane, sr, PIERWSZY)), 0);
  assert.equal(dniOdOstatniejWizyty(dane, sr), 3, 'ostatni zaliczony dzień to niedziela 3 stycznia');
  // Jeden opuszczony dzień to jeszcze nie przerwa do ekranu powrotu, ale jest w wyniku (dla znacznika po wizycie).
  assert.deepEqual(przerwaPrzed(plan, codzienny, dane, '2027-01-05', '2027-01-05', PIERWSZY), [{ dzien: '2027-01-04', co: 'Sesja A' }]);
  // W dniu po zaliczonym dniu przerwy nie ma.
  assert.deepEqual(przerwaPrzed(plan, codzienny, dane, '2027-01-04', '2027-01-04', PIERWSZY), []);
  // Przerwa sprzed dnia, w którym wizyta już się odbyła (dla ekranu po wizycie).
  const poPowrocie = { ...dane, wizyty: [...dane.wizyty, ciezka(sr, 0)] };
  assert.equal(przerwaPrzed(plan, codzienny, poPowrocie, sr, sr, PIERWSZY).length, 2);
  assert.equal(passa(ciagDni(plan, codzienny, poPowrocie, sr, PIERWSZY)), 1, 'po powrocie passa zaczyna się od nowa');
  assert.equal(dniOdOstatniejWizyty(puste(), sr), null);
});

test('dni wolne z planu są neutralne: plan podstawowy ze środą wolną i niedzielą do wyboru', () => {
  // Tydzień 1: poniedziałek sesja A, wtorek walking pad opuszczony, środa wolna, czwartek sesja opuszczona, piątek dziś.
  const dane = { ...puste(), wizyty: [ciezka('2026-12-21', 0)] }, pt = '2026-12-25';
  const c = ciagDni(plan, podstawowy, dane, pt, '2026-12-21');
  assert.equal(kody(c), 'FMRM');
  assert.equal(passa(c), 0);
  assert.deepEqual(przerwaPrzed(plan, podstawowy, dane, pt, pt, '2026-12-21'), [{ dzien: '2026-12-22', co: 'walking pad' }, { dzien: '2026-12-24', co: 'Sesja B' }]);
  // Niedziela „walking pad lub wolne” bez wpisu jest wolna, więc poniedziałek po sobotniej sesji nie ma przerwy.
  const z = { ...puste(), wizyty: [ciezka('2026-12-21', 0), pad('2026-12-22'), ciezka('2026-12-24', 1), pad('2026-12-25'), ciezka('2026-12-26', 0)] }, pon = '2026-12-28';
  assert.equal(kody(ciagDni(plan, podstawowy, z, pon, '2026-12-21')), 'FWRFWFR');
  assert.deepEqual(przerwaPrzed(plan, podstawowy, z, pon, pon, '2026-12-21'), []);
  assert.equal(passa(ciagDni(plan, podstawowy, z, pon, '2026-12-21')), 5);
});

test('plan 5–16 w trybie 3×: dni bez sesji są neutralne, opuszczone sesje rdzenia tworzą przerwę', () => {
  const START = '2027-01-18', u = { ...codzienny, plan516Start: START, plan516Tryb: '3x' }, o = { p516: plan516 };
  const a = { id: 'r1', dzien: START, plan: '5-16', sesja: idSesji516('A'), kolejka: 0, stan: 'pelna', zr: 17, ws: 17, rodzaj: 'ciezka' };
  const dane = { ...puste(), wizyty: [a] }, nd = dodajDni(START, 6);
  assert.equal(kody(ciagDni(plan, u, dane, nd, START, o)), 'FRRMRM');
  assert.deepEqual(przerwaPrzed(plan, u, dane, nd, nd, START, o), [{ dzien: dodajDni(START, 3), co: 'Sesja B' }, { dzien: dodajDni(START, 5), co: 'Sesja B' }]);
  assert.equal(passa(ciagDni(plan, u, dane, nd, START, o)), 0);
  // Dzień bez sesji wybrany przez właściciela po przesuniętej sesji też jest neutralny (tryb codzienny).
  const uc = { ...u, plan516Tryb: 'codzienny', dniBezSesji: [dodajDni(START, 2)] };
  const b = { id: 'r2', dzien: dodajDni(START, 1), plan: '5-16', sesja: idSesji516('B'), kolejka: 1, stan: 'pelna', zr: 17, ws: 17, rodzaj: 'ciezka' };
  const czw = dodajDni(START, 3), dc = { ...puste(), wizyty: [a, b] };
  assert.equal(kody(ciagDni(plan, uc, dc, czw, START, o)), 'FFR');
  assert.equal(passa(ciagDni(plan, uc, dc, czw, START, o)), 2);
});

test('znacznik powrotu dostaje pierwszy zaliczony dzień po opuszczonym', () => {
  const dane = zTygodni(PRZYKLAD);
  assert.deepEqual([...dniPowrotu(ciagDni(plan, codzienny, dane, '2027-01-04', PIERWSZY))], ['2026-12-25'], 'piątek po opuszczonym czwartku');
  const d = (napis) => [...dniPowrotu(napis.split('').map((kod, i) => ({ dzien: 'd' + i, kod })))];
  assert.deepEqual(d('FMMF'), ['d3']);
  assert.deepEqual(d('FMRS'), ['d3'], 'dzień wolny między opuszczonym a wizytą nie zdejmuje znacznika');
  assert.deepEqual(d('MF'), [], 'pierwsza kratka w siatce nie jest powrotem: nie było do czego wracać');
  assert.deepEqual(d('MMFMF'), ['d4']);
  assert.deepEqual(d('ZMF'), ['d2'], 'odpoczynek z reguły liczy się jako wcześniejsza obecność');
  assert.deepEqual(d('FRF'), []);
  assert.deepEqual(d('FMFMZ'), ['d2', 'd4']);
});

test('stos 12 tygodni: wiersz rozruchu i tygodnie 1–12, zawleczka przy bieżącym tygodniu, po tygodniu 12 następny stos', () => {
  const dane = zTygodni(PRZYKLAD), s = siatka(plan, codzienny, dane, '2027-01-04', PIERWSZY);
  assert.equal(s.stos, 0);
  assert.deepEqual(s.wiersze.map((w) => w.etykieta), ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12']);
  assert.deepEqual(s.wiersze.map((w) => w.biezacy).indexOf(true), 3);
  assert.equal(s.wiersze.filter((w) => w.biezacy).length, 1);
  assert.deepEqual(s.wiersze[0].dni.map((x) => x.kod), ['pre', 'pre', 'F', 'S', 'F', 'W', 'F']);
  assert.equal(s.wiersze[0].dni[0].dzien, PON0);
  assert.deepEqual(s.wiersze[1].dni.map((x) => x.kod), ['F', 'F', 'P', 'M', 'W', 'F', 'Z']);
  assert.deepEqual(s.wiersze[1].dni.map((x) => x.powrot), [false, false, false, false, true, false, false]);
  assert.deepEqual(s.wiersze[3].dni[0], { dzien: '2027-01-04', kod: '', dzis: true, powrot: false });
  assert.deepEqual(s.wiersze[3].dni.slice(1).map((x) => x.kod + x.dzis), ['false', 'false', 'false', 'false', 'false', 'false'], 'dni przed nami są puste');
  assert.equal(s.wiersze[12].dni[6].dzien, '2027-03-14');
  // Rozruch: bieżący jest wiersz 0.
  assert.equal(siatka(plan, codzienny, puste(), '2026-12-16', '2026-12-16').wiersze[0].biezacy, true);
  // Tydzień 13 zaczyna nowy stos: 12 wierszy, bez rozruchu.
  const n = siatka(plan, codzienny, dane, '2027-03-15', PIERWSZY);
  assert.equal(n.stos, 1);
  assert.deepEqual(n.wiersze.map((w) => w.etykieta), ['13', '14', '15', '16', '17', '18', '19', '20', '21', '22', '23', '24']);
  assert.equal(n.wiersze[0].biezacy, true);
  assert.equal(n.wiersze[0].dni[0].dzien, '2027-03-15');
  // W planie podstawowym dzień wolny z planu jest w stosie widoczny także w przyszłości, a w planie 5–16 siatka zna tryb.
  assert.equal(siatka(plan, podstawowy, puste(), '2026-12-21', '2026-12-21').wiersze[1].dni[2].kod, 'R');
});

test('tydzień ukończony: plan codzienny 5 dni i 2 ciężkie sesje, podstawowy 2 ciężkie, plan 5–16 dwie sesje rdzenia', () => {
  const dane = zTygodni(PRZYKLAD), dzis = '2027-01-04';
  const uk = (d, t, u = codzienny, o = {}) => tydzienUkonczony(plan, u, d, t, dzis, PIERWSZY, o);
  assert.equal(uk(dane, 1), true, 'sześć zaliczonych dni, w tym sesja pełna i sesja przerwana po połowie');
  assert.equal(uk(dane, 2), true);
  assert.equal(uk(dane, 0), false, 'rozruch nie liczy się do celu');
  assert.equal(uk(dane, 3), false, 'bieżący tydzień jeszcze bez wizyt');
  assert.deepEqual(ukonczoneTygodnie(plan, codzienny, dane, dzis, PIERWSZY), { ukonczone: 2, cel: 10, z: 12 });
  // Pięć zaliczonych dni, ale tylko jedna ciężka sesja: za mało. Trzy ciężkie i cztery dni: też za mało.
  assert.equal(uk(zTygodni(['.......', 'FFWFWMM']), 1), false);
  assert.equal(uk(zTygodni(['.......', 'FMFMFSM']), 1), false);
  assert.equal(uk(zTygodni(['.......', 'FFFMFSM']), 1), true);
  // Ciężka sesja przerwana przed połową nie liczy się jako ciężka.
  const slaba = zTygodni(['.......', 'FFWFWSS']);
  slaba.wizyty.push(ciezka('2026-12-23', 1, { stan: 'niepelna', zr: 3, ws: 12 }));
  slaba.wizyty = slaba.wizyty.filter((w) => !(w.dzien === '2026-12-23' && w.rodzaj === 'chod'));
  assert.equal(uk(slaba, 1), false, 'poniedziałek pełny, środa przerwana po 3 z 12 serii, piątek walking pad');
  // Plan podstawowy: liczą się tylko ciężkie sesje.
  const pod = { ...puste(), wizyty: [ciezka('2026-12-21', 0), ciezka('2026-12-24', 1)] };
  assert.equal(tydzienUkonczony(plan, podstawowy, pod, 1, dzis, '2026-12-21'), true);
  assert.equal(tydzienUkonczony(plan, podstawowy, { ...puste(), wizyty: [ciezka('2026-12-21', 0), pad('2026-12-22'), pad('2026-12-25')] }, 1, dzis, '2026-12-21'), false);
  // Plan 5–16 (tydzień 5 od 18.01.2027): dwie sesje rdzenia, w domu albo na siłowni; wizyty lekkie nie wystarczą.
  const START = '2027-01-18', u5 = { ...codzienny, plan516Start: START, plan516Tryb: 'codzienny' }, o = { p516: plan516 };
  const r = (d, lit, k, pola = {}) => ({ id: 'r' + d, dzien: d, plan: '5-16', sesja: idSesji516(lit), kolejka: k, stan: 'pelna', zr: 17, ws: 17, rodzaj: 'ciezka', ...pola });
  const l5 = (d) => ({ id: 'l' + d, dzien: d, plan: '5-16', sesja: idSesji516('L1'), kolejka: null, stan: 'pelna', zr: 4, ws: 4, rodzaj: 'lekka' });
  const pozniej = '2027-02-01';
  assert.equal(tydzienUkonczony(plan, u5, { ...puste(), wizyty: [r(START, 'A', 0), r(dodajDni(START, 2), 'B', 1, { miejsce: 'dom' })] }, 5, pozniej, START, o), true);
  assert.equal(tydzienUkonczony(plan, u5, { ...puste(), wizyty: [r(START, 'A', 0), l5(dodajDni(START, 1)), l5(dodajDni(START, 3)), l5(dodajDni(START, 5)), l5(dodajDni(START, 6))] }, 5, pozniej, START, o), false);
  // Bieżący tydzień liczy się od chwili spełnienia progu.
  const wTrakcie = zTygodni(['.......', 'FFFFF..']);
  assert.equal(tydzienUkonczony(plan, codzienny, wTrakcie, 1, '2026-12-26', '2026-12-21'), true);
  assert.deepEqual(ukonczoneTygodnie(plan, codzienny, wTrakcie, '2026-12-26', '2026-12-21'), { ukonczone: 1, cel: 10, z: 12 });
});

test('wpis wsteczny: cztery stany dnia, dzień sprzed aplikacji dostaje kratkę, zapis z aplikacji ma pierwszeństwo', () => {
  const wst = (dzien, stan) => ({ id: 'wst-' + dzien, dzien, wsteczny: true, stan, nazwa: 'Wpis wsteczny', rodzaj: 'wsteczny', kolejka: null, plan: null, zr: 0, ws: 0, start: null, koniec: null, pozycje: [], kolej: [] });
  assert.deepEqual(['pelna', 'skrocona', 'dom', 'opuszczona'].map((s) => kodWizyty(wst('2026-12-16', s))), ['F', 'S', 'W', 'M']);
  assert.equal(kodWizyty(wst('2026-12-16', 'cos-innego')), null);
  const dane = { ...puste(), wizyty: [wst('2026-12-16', 'pelna'), wst('2026-12-17', 'opuszczona'), wst('2026-12-18', 'dom')] }, dzis = '2026-12-23', pierwszy = '2026-12-19';
  assert.equal(kodDnia(plan, codzienny, dane, '2026-12-16', dzis, pierwszy), 'F');
  assert.equal(kodDnia(plan, codzienny, dane, '2026-12-17', dzis, pierwszy), 'M');
  assert.equal(kodDnia(plan, codzienny, dane, '2026-12-15', dzis, pierwszy), 'pre');
  // Ciąg zaczyna się od pierwszego dnia z kratką, także wpisanego wstecznie.
  assert.equal(kody(ciagDni(plan, codzienny, dane, dzis, pierwszy)), 'FMW' + 'MM' + 'MM');
  // Zapis z aplikacji wygrywa z wpisem „opuszczona” z tego samego dnia.
  const oba = { ...puste(), wizyty: [wst('2026-12-21', 'opuszczona'), ciezka('2026-12-21', 0)] };
  assert.equal(wizytaDniaDoSiatki(oba, '2026-12-21').kod, 'F');
  // Wpis wsteczny nie rusza kolejki ani awansu: nie ma pozycji w kolejce.
  assert.equal(dane.wizyty.every((w) => w.kolejka == null), true);
  // Do tygodnia ukończonego liczy się: pełna wizyta wpisana wstecznie w dniu ciężkiej sesji jest ciężką sesją.
  const tydz = (lista) => ({ ...puste(), wizyty: lista.map(([d, s]) => wst(d, s)) });
  const pelny = tydz([['2026-12-21', 'pelna'], ['2026-12-22', 'skrocona'], ['2026-12-23', 'pelna'], ['2026-12-24', 'dom'], ['2026-12-26', 'skrocona']]);
  assert.equal(tydzienUkonczony(plan, codzienny, pelny, 1, '2026-12-28', '2026-12-28'), true);
  const bezSrody = tydz([['2026-12-21', 'pelna'], ['2026-12-22', 'skrocona'], ['2026-12-23', 'skrocona'], ['2026-12-24', 'dom'], ['2026-12-26', 'skrocona']]);
  assert.equal(tydzienUkonczony(plan, codzienny, bezSrody, 1, '2026-12-28', '2026-12-28'), false, 'wersja skrócona w dniu ciężkiej sesji nie jest ciężką sesją');
});

test('dni do uzupełnienia: dni sprzed aplikacji i dni opuszczone, od najnowszego; bez dzisiejszego, wolnych i zapisanych w aplikacji', () => {
  const dzis = '2026-12-23', pierwszy = '2026-12-19';
  const dane = { ...puste(), wizyty: [ciezka('2026-12-21', 0)] };
  const lista = dniDoUzupelnienia(plan, codzienny, dane, dzis, pierwszy);
  assert.deepEqual(lista.map((x) => x.dzien + ':' + x.kod), ['2026-12-22:M', '2026-12-20:M', '2026-12-19:M', '2026-12-18:pre', '2026-12-17:pre', '2026-12-16:pre', '2026-12-15:pre', '2026-12-14:pre']);
  assert.equal(lista.every((x) => x.wsteczny === false), true);
  // Po wpisie dzień zostaje na liście (żeby dało się go poprawić albo usunąć) i pokazuje swój stan.
  const z = { ...dane, wizyty: [...dane.wizyty, { id: 'wst-2026-12-16', dzien: '2026-12-16', wsteczny: true, stan: 'pelna', kolejka: null, zr: 0, ws: 0 }] };
  assert.deepEqual(dniDoUzupelnienia(plan, codzienny, z, dzis, pierwszy).find((x) => x.dzien === '2026-12-16'), { dzien: '2026-12-16', kod: 'F', wsteczny: true, wolny: false });
  // Plan podstawowy: środa wolna nie jest na liście.
  assert.equal(dniDoUzupelnienia(plan, podstawowy, puste(), '2026-12-25', '2026-12-21').some((x) => x.dzien === '2026-12-23'), false);
  // Lista ma najwyżej 28 dni.
  assert.equal(dniDoUzupelnienia(plan, codzienny, puste(), '2027-03-01', '2026-12-21').length, 28);
});

test('pierwszy dzień liczenia: zapisany przy pierwszym uruchomieniu, a w starszych bazach dzień pierwszej wizyty albo dziś', () => {
  assert.equal(pierwszyDzienZ(puste(), '2026-12-19', '2026-12-23'), '2026-12-19');
  assert.equal(pierwszyDzienZ({ ...puste(), wizyty: [ciezka('2026-12-21', 0), ciezka('2026-12-18', 1)] }, null, '2026-12-23'), '2026-12-18');
  assert.equal(pierwszyDzienZ(puste(), null, '2026-12-23'), '2026-12-23');
  // Bez zapisanego pierwszego dnia dni sprzed pierwszej wizyty nie są opuszczone.
  const dane = { ...puste(), wizyty: [ciezka('2026-12-21', 0)] }, dzis = '2026-12-23';
  assert.equal(kody(ciagDni(plan, codzienny, dane, dzis, pierwszyDzienZ(dane, null, dzis))), 'FM');
});

test('przyrost ciężaru od pierwszej wizyty: najwyższy ciężar pierwszej i ostatniej wizyty z tym ćwiczeniem', () => {
  const d = puste();
  d.wizyty.push({ id: 'a', dzien: '2026-12-21' }, { id: 'b', dzien: '2026-12-25' }, { id: 'c', dzien: '2026-12-30' });
  d.serie.push(...serie('a', '2026-12-21', 'T01', 'maszyna', [[30, 12, 3], [30, 11, 3]]), ...serie('b', '2026-12-25', 'T01', 'maszyna', [[32.5, 10, 3], [30, 12, 3]]),
    ...serie('c', '2026-12-30', 'T01', 'maszyna', [[35, 9, 3], [35, 8, 3]]), ...serie('a', '2026-12-21', 'T09', 'maszyna', [[25, 12, 3]]));
  assert.deepEqual(przyrostOdStartu(d, 'T01'), { wariant: 'maszyna', od: 30, do: 35, roznica: 5, wizyt: 3 });
  assert.equal(przyrostOdStartu(d, 'T09'), null, 'jedna wizyta to jeszcze nie porównanie');
  assert.equal(przyrostOdStartu(d, 'T03'), null);
  // Bez przyrostu nie ma dowodu; numer otworu nie jest ciężarem w kilogramach.
  const r = puste();
  r.serie.push(...serie('a', '2026-12-21', 'T04', 'maszyna', [[40, 10, 3]]), ...serie('b', '2026-12-25', 'T04', 'maszyna', [[40, 12, 3]]));
  assert.equal(przyrostOdStartu(r, 'T04'), null);
  const o = puste();
  o.serie.push(...serie('a', '2026-12-21', 'T03', 'wyciag', [[5, 10, 3]]).map((s) => ({ ...s, jednostka: 'otwor' })), ...serie('b', '2026-12-25', 'T03', 'wyciag', [[6, 10, 3]]).map((s) => ({ ...s, jednostka: 'otwor' })));
  assert.equal(przyrostOdStartu(o, 'T03'), null);
});

// ---------- po przeglądzie kodu kroku B1 ----------
const wst = (dzien, stan) => ({ id: 'wst-' + dzien, dzien, wsteczny: true, stan, nazwa: 'Wpis wsteczny', rodzaj: 'wsteczny', kolejka: null, plan: null, zr: 0, ws: 0, start: null, koniec: null, pozycje: [], kolej: [] });
const migawka = (od, pola) => ({ od, wariant: 'codzienny', plan516Start: null, plan516Tryb: null, plan516Tryby: [], ...pola });

test('zmiana wariantu działa od dnia zmiany: wcześniejsze dni zostają przy planie, który wtedy obowiązywał', () => {
  // Trzy wzorowe tygodnie planu podstawowego (środa wolna, niedziela do wyboru), w poniedziałek 11.01 zmiana na codzienny.
  const PON = '2026-12-21', dzis = '2027-01-11';
  const dane = zTygodni(['FWRFWFR', 'FWRFWFR', 'FWRFWFR'], podstawowy, PON);
  const u = { ...codzienny, historiaPlanu: [migawka('0000-00-00', { wariant: 'podstawowy' }), migawka(dzis, { wariant: 'codzienny' })] };
  const c = ciagDni(plan, u, dane, dzis, PON);
  assert.equal(kody(c), 'FWRFWFR'.repeat(3), 'środy i niedziele planu podstawowego zostają wolne');
  assert.equal(passa(c), 15);
  assert.deepEqual([...dniPowrotu(c)], []);
  assert.deepEqual(przerwaPrzed(plan, u, dane, dzis, dzis, PON), []);
  assert.equal(ukonczoneTygodnie(plan, u, dane, dzis, PON).ukonczone, 3);
  // Próg tygodnia też idzie za planem z tamtego tygodnia: dwie ciężkie sesje wystarczały w podstawowym.
  const dwie = zTygodni(['F--F---'], podstawowy, PON);
  assert.equal(tydzienUkonczony(plan, u, dwie, 1, dzis, PON), true);
  assert.equal(tydzienUkonczony(plan, codzienny, dwie, 1, dzis, PON), false, 'bez historii obowiązuje bieżący wariant');
  // Przykład z przeglądu: poniedziałek zrobiony, wtorkowy walking pad opuszczony, środa wolna; w czwartek zmiana na codzienny.
  const czw = '2026-12-24', jeden = { ...puste(), wizyty: [ciezka(PON, 0)] };
  const uc = { ...codzienny, historiaPlanu: [migawka('0000-00-00', { wariant: 'podstawowy' }), migawka(czw, { wariant: 'codzienny' })] };
  assert.deepEqual(przerwaPrzed(plan, uc, jeden, czw, czw, PON), [{ dzien: '2026-12-22', co: 'walking pad' }], 'jeden opuszczony dzień, nie dwa');
  assert.equal(kody(ciagDni(plan, uc, jeden, czw, PON)), 'FMR');
  // Licznik tygodnia zmiany: do środy liczą się dni planu podstawowego (środa wolna), od czwartku dni planu codziennego.
  assert.deepEqual(licznikTygodnia(tydzienSiatki(plan, uc, jeden, czw, PON)), { zaliczone: 1, planowe: 6 });
  // Wpis wsteczny „pełna” w czwartek i sobotę tygodnia planu podstawowego to dwie ciężkie sesje tamtego planu.
  const wsteczne = { ...puste(), wizyty: [wst('2026-12-24', 'pelna'), wst('2026-12-26', 'pelna')] };
  assert.equal(tydzienUkonczony(plan, u, wsteczne, 1, dzis, PON), true);
  // W drugą stronę: opuszczona środa planu codziennego nie staje się po zmianie dniem wolnym.
  const pt = '2026-12-25', cod = { ...puste(), wizyty: [ciezka(PON, 0), lekka('2026-12-22'), lekka('2026-12-24', 'CODZ_L2')] };
  const up = { ...podstawowy, historiaPlanu: [migawka('0000-00-00', { wariant: 'codzienny' }), migawka(pt, { wariant: 'podstawowy' })] };
  assert.equal(kody(ciagDni(plan, up, cod, pt, PON)), 'FFMF');
  // Opuszczona środa zostaje dniem planowym tamtego tygodnia: 3 zaliczone, środa, piątkowy walking pad i sobotnia sesja.
  assert.deepEqual(licznikTygodnia(tydzienSiatki(plan, up, cod, pt, PON)), { zaliczone: 3, planowe: 6 });
});

test('wyłączenie planu 5–16 nie przepisuje wcześniejszych dni', () => {
  // Trzy wzorowe tygodnie trybu 3× (poniedziałek, czwartek, sobota), w poniedziałek 8.02 plan wyłączony.
  const START = '2027-01-18', dzis = '2027-02-08', o = { p516: plan516 };
  const wizyty = [];
  for (let t = 0; t < 3; t++) [0, 3, 5].forEach((n, i) => { const k = (t * 3 + i) % 3; wizyty.push({ id: 'r' + t + i, dzien: dodajDni(START, t * 7 + n), plan: '5-16', sesja: idSesji516('ABC'[k]), kolejka: k, stan: 'pelna', zr: 17, ws: 17, rodzaj: 'ciezka' }); });
  const dane = { ...puste(), wizyty };
  const wlaczony = { ...codzienny, plan516Start: START, plan516Tryb: '3x' };
  assert.equal(kody(ciagDni(plan, wlaczony, dane, dzis, START, o)), 'FRRFRFR'.repeat(3));
  const wylaczony = { ...codzienny, plan516Start: null, plan516Tryb: null, plan516Tryby: null,
    historiaPlanu: [migawka('0000-00-00', { plan516Start: START, plan516Tryb: '3x' }), migawka(dzis, {})] };
  const c = ciagDni(plan, wylaczony, dane, dzis, START, o);
  assert.equal(kody(c), 'FRRFRFR'.repeat(3), 'dni bez sesji trybu 3× zostają wolne');
  assert.equal(passa(c), 9);
  assert.equal(ukonczoneTygodnie(plan, wylaczony, dane, dzis, START, o).ukonczone, 3);
  // Od dnia wyłączenia obowiązuje plan 1–4: wtorek po wyłączeniu bez wizyty jest już dniem planu codziennego.
  assert.equal(kody(ciagDni(plan, wylaczony, dane, '2027-02-10', START, o)).slice(-2), 'MM');
});

test('historia ustawień planu: pierwszy wpis pamięta stan sprzed zmiany, zmiana tego samego dnia zastępuje poprzednią', () => {
  const przed = { ...podstawowy }, po = { ...codzienny };
  const h1 = historiaPoZmianie(undefined, przed, po, '2027-01-11');
  // Od wersji z miejscem treningu wpis pamięta też miejsce (pomocnik `migawka` udaje starszy zapis, bez tego pola).
  assert.deepEqual(h1, [{ ...migawka('0000-00-00', { wariant: 'podstawowy' }), miejsce: 'silownia' }, { ...migawka('2027-01-11', { wariant: 'codzienny' }), miejsce: 'silownia' }]);
  const h2 = historiaPoZmianie(h1, po, { ...po, plan516Start: '2027-01-18', plan516Tryb: '3x' }, '2027-01-11');
  assert.deepEqual(h2.map((z) => [z.od, z.wariant, z.plan516Start]), [['0000-00-00', 'podstawowy', null], ['2027-01-11', 'codzienny', '2027-01-18']]);
  const h3 = historiaPoZmianie(h2, { ...po, plan516Start: '2027-01-18', plan516Tryb: '3x' }, po, '2027-02-08');
  assert.deepEqual(h3.map((z) => z.od), ['0000-00-00', '2027-01-11', '2027-02-08']);
  // Ustawienia dnia: przed zmianą stan sprzed zmiany, od ostatniej zmiany bieżące ustawienia (ten sam obiekt).
  const u = { ...codzienny, dniBezSesji: ['x'], historiaPlanu: h3 };
  assert.equal(ustawieniaDnia(u, '2027-01-05').wariant, 'podstawowy');
  assert.equal(ustawieniaDnia(u, '2027-01-20').plan516Start, '2027-01-18');
  assert.deepEqual(ustawieniaDnia(u, '2027-01-20').dniBezSesji, ['x'], 'pozostałe ustawienia są bieżące');
  assert.equal(ustawieniaDnia(u, '2027-02-08'), u);
  assert.equal(ustawieniaDnia(codzienny, '2026-12-01'), codzienny, 'bez historii obowiązują bieżące ustawienia');
  // Uszkodzony wpis historii jest pomijany i niczego nie wywraca.
  const zly = { ...codzienny, historiaPlanu: [{ od: '0000-00-00', wariant: 'zly' }, null, { od: 5, wariant: 'codzienny' }, 'napis'] };
  assert.equal(ustawieniaDnia(zly, '2026-12-22'), zly);
  assert.equal(kody(ciagDni(plan, zly, { ...puste(), wizyty: [ciezka('2026-12-21', 0)] }, '2026-12-23', '2026-12-21')), 'FM');
});

test('wpis wsteczny nie zmienia kolejki sesji, poziomu planu, rezerwy ani planu dnia', () => {
  // Tydzień 1 planu codziennego: poniedziałek A, środa opuszczona, piątek B; w tygodniu 2 poniedziałek opuszczony. Dziś środa tygodnia 2.
  const sr = '2026-12-30', pierwszy = '2026-12-21';
  const zApp = [ciezka('2026-12-21', 0), lekka('2026-12-22'), ciezka('2026-12-25', 1), lekka('2026-12-26'), lekka('2026-12-29')];
  const bez = { ...puste(), wizyty: zApp };
  // Wpisy wsteczne trafiają dokładnie w dni, w których zmiana byłaby widoczna: ciężka środa tygodnia 1 i poniedziałek tygodnia 2
  // jako pełne wizyty, a do tego wersja skrócona w bieżącym tygodniu i dzień sprzed aplikacji.
  const z = { ...puste(), wizyty: [...zApp, wst('2026-12-23', 'pelna'), wst('2026-12-28', 'pelna'), wst('2026-12-27', 'skrocona'), wst('2026-12-24', 'dom'), wst('2026-12-18', 'pelna')] };
  assert.equal(kodDnia(plan, codzienny, z, '2026-12-28', sr, pierwszy), 'F', 'wpis zmienia kratkę');
  assert.equal(pozycjaWKolejce(plan, 'codzienny', z, sr), pozycjaWKolejce(plan, 'codzienny', bez, sr));
  assert.equal(pozycjaWKolejce(plan, 'codzienny', bez, sr), 0, 'po sesjach A i B kolejna jest A; wpis „pełna” z poniedziałku jej nie przesuwa');
  assert.deepEqual(poziomTygodnia(plan, codzienny, z, 2), poziomTygodnia(plan, codzienny, bez, 2));
  assert.equal(poziomTygodnia(plan, codzienny, bez, 2), 1, 'dwie z trzech ciężkich sesji tygodnia 1 to brak awansu, także z wpisem „pełna” w środę');
  assert.deepEqual(rezerwaSkrotu(z, sr), rezerwaSkrotu(bez, sr));
  const a = planWizyty(plan, codzienny, z, sr), b = planWizyty(plan, codzienny, bez, sr);
  assert.deepEqual([a.nazwa, a.sesjaId, a.poziom, a.tryb, a.czasMin, a.kolejka], [b.nazwa, b.sesjaId, b.poziom, b.tryb, b.czasMin, b.kolejka]);
  // Plan 5–16: wpis „pełna” w dniu sesji rdzenia nie przesuwa kolejki A, B, C.
  const START = '2027-01-18', r = { id: 'r1', dzien: START, plan: '5-16', sesja: idSesji516('A'), kolejka: 0, stan: 'pelna', zr: 17, ws: 17, rodzaj: 'ciezka' };
  assert.equal(kolejkaRdzenia({ ...puste(), wizyty: [r, wst('2027-01-21', 'pelna')] }, '2027-01-23', START), kolejkaRdzenia({ ...puste(), wizyty: [r] }, '2027-01-23', START));
  assert.equal(kolejkaRdzenia({ ...puste(), wizyty: [r] }, '2027-01-23', START), 1);
});

test('tygodnie ukończone w drugim stosie liczą się od tygodnia 13', () => {
  // Tydzień 1 i tygodnie 13–14 ukończone; dziś poniedziałek tygodnia 15.
  const PON13 = dodajDni('2026-12-21', 12 * 7), dzis = dodajDni(PON13, 14);
  const dane = { ...puste(), wizyty: [...zTygodni(['FFFFF--'], codzienny, '2026-12-21').wizyty, ...zTygodni(['FFFFF--', 'FFFFF--'], codzienny, PON13).wizyty] };
  assert.deepEqual(ukonczoneTygodnie(plan, codzienny, dane, dzis, '2026-12-21'), { ukonczone: 2, cel: 10, z: 12 });
  assert.equal(ukonczoneTygodnie(plan, codzienny, dane, '2026-12-28', '2026-12-21').ukonczone, 1, 'w pierwszym stosie liczy się tydzień 1');
});

test('ostatnia wizyta to dzień z wizytą: odpoczynek z reguły i wpis „nie było” nią nie są', () => {
  const dane = { ...puste(), wizyty: [ciezka('2027-01-01', 0), odpoczynek('2027-01-02'), wst('2027-01-03', 'opuszczona')] };
  assert.equal(dniOdOstatniejWizyty(dane, '2027-01-05'), 4);
  assert.equal(dniOdOstatniejWizyty({ ...puste(), wizyty: [...dane.wizyty, wst('2027-01-04', 'dom')] }, '2027-01-05'), 1, 'dzień uzupełniony jako wizyta w domu jest wizytą');
  assert.equal(dniOdOstatniejWizyty({ ...puste(), wizyty: [odpoczynek('2027-01-02'), wst('2027-01-03', 'opuszczona')] }, '2027-01-05'), null);
});

test('spadek ciężaru nie jest dowodem postępu', () => {
  const d = puste();
  d.serie.push(...serie('a', '2026-12-21', 'T01', 'maszyna', [[40, 10, 3]]), ...serie('b', '2026-12-25', 'T01', 'maszyna', [[35, 12, 3]]));
  assert.equal(przyrostOdStartu(d, 'T01'), null);
});
