// Planowany dzień wolny (decyzja właściciela z 23.12.2026): kratka „wolne zaplanowane”, neutralność dla passy, przerwy
// i licznika tygodnia, limit trzech dni w tygodniu, tylko dziś i dni przyszłe.
import test from 'node:test';
import assert from 'node:assert/strict';
import { plan, plan516, codzienny, podstawowy, puste, ciezka, lekka } from './pomoc.mjs';
import { dodajDni } from '../../app/js/logika/czas.js';
import { idSesji516 } from '../../app/js/logika/plan516.js';
import { kodDnia, ciagDni, passa, przerwaPrzed, dniPowrotu, tydzienSiatki, licznikTygodnia, tydzienUkonczony, dniDoUzupelnienia, dzienWolny, NEUTRALNE } from '../../app/js/logika/regularnosc.js';
import { LIMIT_WOLNYCH, DNI_NAPRZOD, dniWolneTygodnia, dniDoZaplanowania, poPrzelaczeniu } from '../../app/js/logika/wolne.js';
import * as REG from '../../app/js/logika/regularnosc.js';
import * as WOL from '../../app/js/logika/wolne.js';

const PIERWSZY = '2026-12-21';                                   // poniedziałek tygodnia 1 planu codziennego
const SWIETA = ['2026-12-24', '2026-12-25', '2026-12-26'];       // czwartek (L2), piątek (ciężka), sobota (L1)
const zeSwietami = { ...codzienny, dniWolne: SWIETA };
const kody = (c) => c.map((x) => x.kod).join('');
const wst = (dzien, stan) => ({ id: 'wst-' + dzien, dzien, wsteczny: true, stan, nazwa: 'Wpis wsteczny', rodzaj: 'wsteczny', kolejka: null, plan: null, zr: 0, ws: 0, start: null, koniec: null, pozycje: [], kolej: [] });
const trzyDni = () => ({ ...puste(), wizyty: [ciezka('2026-12-21', 0), lekka('2026-12-22'), ciezka('2026-12-23', 1)] });

test('kratka dnia wolnego: widać ją z wyprzedzeniem, w samym dniu i po nim; wizyta ma pierwszeństwo', () => {
  const dane = trzyDni();
  assert.equal(dzienWolny(zeSwietami, '2026-12-24'), true);
  assert.equal(dzienWolny(codzienny, '2026-12-24'), false, 'baza bez ustawienia dniWolne');
  assert.equal(kodDnia(plan, zeSwietami, dane, '2026-12-24', '2026-12-23', PIERWSZY), 'U', 'dzień przyszły');
  assert.equal(kodDnia(plan, zeSwietami, dane, '2026-12-24', '2026-12-24', PIERWSZY), 'U', 'dzień dzisiejszy');
  assert.deepEqual(SWIETA.map((d) => kodDnia(plan, zeSwietami, dane, d, '2026-12-28', PIERWSZY)), ['U', 'U', 'U'], 'dni przeszłe');
  assert.equal(kodDnia(plan, zeSwietami, dane, '2026-12-27', '2026-12-28', PIERWSZY), 'M', 'niedziela bez zaznaczenia i bez wizyty jest opuszczona');
  assert.equal(kodDnia(plan, codzienny, dane, '2026-12-24', '2026-12-23', PIERWSZY), '', 'bez zaznaczenia dzień przyszły jest pusty');
  // Wizyta zrobiona w dniu wolnym liczy się normalnie.
  const zWizyta = { ...puste(), wizyty: [...dane.wizyty, ciezka('2026-12-25', 0)] };
  assert.equal(kodDnia(plan, zeSwietami, zWizyta, '2026-12-25', '2026-12-28', PIERWSZY), 'F');
  // Zaznaczenie nie zmienia dnia wolnego z planu ani dnia sprzed aplikacji.
  const srodaPodst = { ...podstawowy, dniWolne: ['2026-12-23', '2026-12-27'] };
  assert.equal(kodDnia(plan, srodaPodst, puste(), '2026-12-23', '2026-12-28', PIERWSZY), 'R');
  assert.equal(kodDnia(plan, srodaPodst, puste(), '2026-12-27', '2026-12-28', PIERWSZY), 'R', 'niedziela „walking pad albo wolne”');
  assert.equal(kodDnia(plan, srodaPodst, puste(), '2026-12-27', '2026-12-23', PIERWSZY), '', 'także z wyprzedzeniem dzień do wyboru nie staje się dniem wolnym');
  assert.equal(kodDnia(plan, { ...codzienny, dniWolne: ['2026-12-18'] }, puste(), '2026-12-18', '2026-12-28', PIERWSZY), 'pre');
  assert.deepEqual([...NEUTRALNE].sort(), ['R', 'U']);
});

test('święta jako trzy dni wolne: passa trwa, przerwy nie ma, znacznik powrotu dostaje dopiero wizyta po dniu opuszczonym', () => {
  const dane = trzyDni();
  const nd = '2026-12-27', c = ciagDni(plan, zeSwietami, dane, nd, PIERWSZY);
  assert.equal(kody(c), 'FFFUUU');
  assert.equal(passa(c), 3);
  assert.deepEqual(przerwaPrzed(plan, zeSwietami, dane, nd, nd, PIERWSZY), []);
  // Bez zaznaczenia te same trzy dni są przerwą.
  assert.equal(passa(ciagDni(plan, codzienny, dane, nd, PIERWSZY)), 0);
  assert.equal(przerwaPrzed(plan, codzienny, dane, nd, nd, PIERWSZY).length, 3);
  // Niedziela po świętach opuszczona: jedno potknięcie nie przerywa passy; dwa z rzędu przerywają.
  assert.equal(passa(ciagDni(plan, zeSwietami, dane, '2026-12-28', PIERWSZY)), 3);
  assert.equal(przerwaPrzed(plan, zeSwietami, dane, '2026-12-28', '2026-12-28', PIERWSZY).length, 1);
  assert.equal(passa(ciagDni(plan, zeSwietami, dane, '2026-12-29', PIERWSZY)), 0);
  assert.equal(przerwaPrzed(plan, zeSwietami, dane, '2026-12-29', '2026-12-29', PIERWSZY).length, 2);
  // Dzień wolny między dniem opuszczonym a wizytą nie zdejmuje znacznika powrotu i sam go nie dostaje.
  const d = (napis) => [...dniPowrotu(napis.split('').map((kod, i) => ({ dzien: 'd' + i, kod })))];
  assert.deepEqual(d('FMUUF'), ['d4']);
  assert.deepEqual(d('FUUUF'), []);
});

test('dni opuszczone przed dniami wolnymi zostają przerwą: dzień wolny niczego nie zakrywa', () => {
  // Poniedziałek zrobiony, wtorek i środa opuszczone, czwartek–sobota wolne, dziś niedziela.
  const dane = { ...puste(), wizyty: [ciezka('2026-12-21', 0)] }, nd = '2026-12-27';
  assert.equal(kody(ciagDni(plan, zeSwietami, dane, nd, PIERWSZY)), 'FMMUUU');
  assert.deepEqual(przerwaPrzed(plan, zeSwietami, dane, nd, nd, PIERWSZY).map((x) => x.dzien), ['2026-12-22', '2026-12-23']);
  assert.equal(passa(ciagDni(plan, zeSwietami, dane, nd, PIERWSZY)), 0);
});

test('licznik tygodnia nie liczy dni wolnych do dni planowych, a próg tygodnia ukończonego zostaje', () => {
  // Środa 23.12 przed wizytą: poniedziałek i wtorek zaliczone, czwartek–sobota wolne, zostają środa i niedziela.
  const dane = { ...puste(), wizyty: [ciezka('2026-12-21', 0), lekka('2026-12-22')] };
  assert.deepEqual(licznikTygodnia(tydzienSiatki(plan, zeSwietami, dane, '2026-12-23', PIERWSZY)), { zaliczone: 2, planowe: 4 });
  assert.deepEqual(licznikTygodnia(tydzienSiatki(plan, codzienny, dane, '2026-12-23', PIERWSZY)), { zaliczone: 2, planowe: 7 });
  // Cztery zaliczone dni (w tym dwie ciężkie sesje) i trzy dni wolne: próg „5 z 7” nie jest spełniony.
  const cztery = { ...puste(), wizyty: [ciezka('2026-12-21', 0), lekka('2026-12-22'), ciezka('2026-12-23', 1), lekka('2026-12-27', 'CODZ_L2')] };
  assert.equal(tydzienUkonczony(plan, zeSwietami, cztery, 1, '2026-12-28', PIERWSZY), false);
});

test('zaznaczanie: tylko dziś i dni przyszłe, tylko dzień z wizytą w planie, najwyżej trzy w tygodniu', () => {
  const sr = '2026-12-23', dane = { ...puste(), wizyty: [ciezka('2026-12-21', 0), lekka('2026-12-22')] };
  assert.equal(LIMIT_WOLNYCH, 3); assert.equal(DNI_NAPRZOD, 14);
  const lista = dniDoZaplanowania(plan, codzienny, dane, sr);
  assert.equal(lista.length, 14);
  assert.deepEqual([lista[0].dzien, lista[13].dzien], ['2026-12-23', '2027-01-05']);
  assert.equal(lista.every((x) => x.mozna && !x.wolny && x.powod === null), true, 'plan codzienny: każdy z 14 dni da się zaznaczyć');
  // Trzy dni świąt po kolei; lista zostaje posortowana.
  let u = codzienny;
  for (const d of ['2026-12-25', '2026-12-24', '2026-12-26']) u = { ...u, dniWolne: poPrzelaczeniu(plan, u, dane, sr, d) };
  assert.deepEqual(u.dniWolne, SWIETA);
  assert.equal(dniWolneTygodnia(u, dane, '2026-12-23'), 3);
  // Czwarty dzień w tym samym tygodniu: limit. Następny tydzień ma własny limit.
  assert.equal(poPrzelaczeniu(plan, u, dane, sr, '2026-12-27'), null);
  const po = dniDoZaplanowania(plan, u, dane, sr);
  assert.deepEqual(po.slice(0, 6).map((x) => [x.dzien.slice(8), x.wolny, x.mozna, x.powod]), [['23', false, false, 'limit'], ['24', true, true, null], ['25', true, true, null], ['26', true, true, null], ['27', false, false, 'limit'], ['28', false, true, null]]);
  assert.deepEqual(poPrzelaczeniu(plan, u, dane, sr, '2026-12-28'), [...SWIETA, '2026-12-28']);
  // Zdjęcie zaznaczenia zwalnia miejsce w limicie.
  const bezPiatku = { ...u, dniWolne: poPrzelaczeniu(plan, u, dane, sr, '2026-12-25') };
  assert.deepEqual(bezPiatku.dniWolne, ['2026-12-24', '2026-12-26']);
  assert.deepEqual(poPrzelaczeniu(plan, bezPiatku, dane, sr, '2026-12-27'), ['2026-12-24', '2026-12-26', '2026-12-27']);
  // Dzisiejszy dzień też da się zaznaczyć, dopóki nie ma w nim zapisu.
  assert.deepEqual(poPrzelaczeniu(plan, codzienny, dane, sr, sr), [sr]);
  // Tydzień limitu to poniedziałek–niedziela włącznie.
  const brzegi = { ...codzienny, dniWolne: ['2026-12-28', '2027-01-03'] };
  assert.equal(dniWolneTygodnia(brzegi, dane, '2026-12-30'), 2);
  assert.equal(dniWolneTygodnia(brzegi, dane, '2026-12-27'), 0);
  assert.equal(dniWolneTygodnia(brzegi, dane, '2027-01-04'), 0);
  // Dnia przeszłego nie da się ani zaznaczyć, ani zdjąć; dnia za horyzontem nie da się zaznaczyć.
  assert.equal(poPrzelaczeniu(plan, codzienny, dane, sr, '2026-12-22'), null);
  assert.equal(poPrzelaczeniu(plan, u, dane, '2026-12-27', '2026-12-24'), null, 'zaznaczenie z czwartku zostaje, gdy czwartek minął');
  assert.equal(poPrzelaczeniu(plan, codzienny, dane, sr, dodajDni(sr, 14)), null);
});

test('dzień z zapisem nie da się zaznaczyć i nie zużywa limitu', () => {
  const sr = '2026-12-23';
  // Dzisiejsza wizyta zrobiona, w toku albo odpoczynek z reguły: dzień ma już zapis.
  const zrobiona = { ...puste(), wizyty: [ciezka(sr, 1)] };
  assert.deepEqual([dniDoZaplanowania(plan, codzienny, zrobiona, sr)[0].mozna, dniDoZaplanowania(plan, codzienny, zrobiona, sr)[0].powod], [false, 'jest-wizyta']);
  assert.equal(poPrzelaczeniu(plan, codzienny, zrobiona, sr, sr), null);
  assert.equal(dniDoZaplanowania(plan, { ...codzienny, dniWolne: [sr] }, zrobiona, sr)[0].wolny, false, 'dzień z wizytą nie jest pokazany jako wolny');
  const wToku = { ...puste(), wizyty: [ciezka(sr, 1, { stan: 'w-toku', zr: 0 })] };
  assert.equal(dniDoZaplanowania(plan, codzienny, wToku, sr)[0].powod, 'jest-wizyta');
  // Wizyta zrobiona w zaznaczonym dniu zwalnia jego miejsce w limicie.
  const piatek = { ...puste(), wizyty: [ciezka('2026-12-25', 0)] };
  assert.equal(dniWolneTygodnia(zeSwietami, piatek, '2026-12-24'), 2);
  // Nowe zaznaczenie zabiera z listy piątek, który miejsce zwolnił: lista ma w tygodniu najwyżej trzy dni.
  assert.deepEqual(poPrzelaczeniu(plan, zeSwietami, piatek, '2026-12-26', '2026-12-27'), ['2026-12-24', '2026-12-26', '2026-12-27']);
});

test('dzień wolny z planu nie potrzebuje zaznaczenia: plan podstawowy i plan 5–16', () => {
  const pon = '2026-12-21', l = dniDoZaplanowania(plan, podstawowy, puste(), pon);
  assert.deepEqual(l.slice(0, 7).map((x) => x.powod), [null, null, 'wolne-z-planu', null, null, null, 'wolne-z-planu'], 'środa wolna, niedziela do wyboru');
  assert.equal(poPrzelaczeniu(plan, podstawowy, puste(), pon, '2026-12-23'), null);
  // Plan 5–16 w trybie 3×: sesje w poniedziałek, czwartek i sobotę; pozostałe dni są bez sesji.
  const START = '2027-01-18', u = { ...codzienny, plan516Start: START, plan516Tryb: '3x' }, o = { p516: plan516 };
  assert.deepEqual(dniDoZaplanowania(plan, u, puste(), START, o).slice(0, 7).map((x) => x.mozna), [true, false, false, true, false, true, false]);
  const zCzwartkiem = { ...u, dniWolne: [dodajDni(START, 3)] };
  const a = { id: 'r1', dzien: START, plan: '5-16', sesja: idSesji516('A'), kolejka: 0, stan: 'pelna', zr: 17, ws: 17, rodzaj: 'ciezka' };
  const dane = { ...puste(), wizyty: [a] };
  assert.equal(kody(ciagDni(plan, zCzwartkiem, dane, dodajDni(START, 5), START, o)), 'FRRUR', 'czwartek wolny zamiast opuszczonego');
  assert.equal(kodDnia(plan, { ...u, dniWolne: [dodajDni(START, 1)] }, dane, dodajDni(START, 1), START, START, o), '', 'dzień bez sesji zostaje dniem bez sesji');
});

test('dzień wolny, który minął, da się uzupełnić wpisem wstecznym', () => {
  const dane = trzyDni(), dni = dniDoUzupelnienia(plan, zeSwietami, dane, '2026-12-28', PIERWSZY);
  assert.deepEqual(dni.map((x) => [x.dzien.slice(8), x.kod]), [['27', 'M'], ['26', 'U'], ['25', 'U'], ['24', 'U'], ['20', 'pre'], ['19', 'pre'], ['18', 'pre'], ['17', 'pre'], ['16', 'pre'], ['15', 'pre'], ['14', 'pre']]);
});

// ---------- po przeglądzie kodu ----------
test('wpis „nie było” w zaplanowanym dniu wolnym nie robi z niego dnia opuszczonego', () => {
  const nd = '2026-12-27', dane = { ...puste(), wizyty: [...trzyDni().wizyty, ...SWIETA.map((d) => wst(d, 'opuszczona'))] };
  const c = ciagDni(plan, zeSwietami, dane, nd, PIERWSZY);
  assert.equal(kody(c), 'FFFUUU', 'uczciwe „nie było” mówi to samo co zaznaczenie');
  assert.equal(passa(c), 3);
  assert.deepEqual(przerwaPrzed(plan, zeSwietami, dane, nd, nd, PIERWSZY), []);
  // Bez zaznaczenia ten sam wpis znaczy to co zawsze.
  assert.equal(kody(ciagDni(plan, codzienny, dane, nd, PIERWSZY)), 'FFFMMM');
  // Wizyta wpisana wstecznie w dniu wolnym daje kratkę wizyty.
  const zPelna = { ...puste(), wizyty: [...trzyDni().wizyty, wst('2026-12-25', 'pelna')] };
  assert.equal(kody(ciagDni(plan, zeSwietami, zPelna, nd, PIERWSZY)), 'FFFUFU');
  // Arkusz uzupełniania wie, które dni są zaplanowane jako wolne (nie proponuje w nich „nie było”).
  assert.deepEqual(dniDoUzupelnienia(plan, zeSwietami, trzyDni(), '2026-12-28', PIERWSZY).filter((x) => x.wolny).map((x) => x.dzien.slice(8)), ['26', '25', '24']);
});

test('miejsce w limicie zwalnia tylko zaliczona wizyta, a lista nie ma nigdy więcej niż trzech dni w tygodniu', () => {
  // Wizyta w toku i wizyta zaczęta, w której nic nie zrobiono, miejsca nie zwalniają.
  const wToku = { ...puste(), wizyty: [lekka('2026-12-24', 'CODZ_L2', { stan: 'w-toku', zr: 0 })] };
  assert.equal(dniWolneTygodnia(zeSwietami, wToku, '2026-12-24'), 3);
  assert.equal(poPrzelaczeniu(plan, zeSwietami, wToku, '2026-12-24', '2026-12-27'), null);
  // Zaznaczony dzień z wizytą w toku jest pokazany jako zaznaczony i da się go zdjąć.
  const dzisWToku = dniDoZaplanowania(plan, zeSwietami, wToku, '2026-12-24')[0];
  assert.deepEqual([dzisWToku.wolny, dzisWToku.mozna, dzisWToku.powod], [true, true, 'jest-wizyta']);
  assert.deepEqual(poPrzelaczeniu(plan, zeSwietami, wToku, '2026-12-24', '2026-12-24'), ['2026-12-25', '2026-12-26']);
  const porzucona = { ...puste(), wizyty: [lekka('2026-12-24', 'CODZ_L2', { stan: 'niepelna', zr: 0 })] };
  assert.equal(dniWolneTygodnia(zeSwietami, porzucona, '2026-12-24'), 3);
  // Wpis wsteczny „nie było” też nie zwalnia: dzień zostaje dniem wolnym.
  assert.equal(dniWolneTygodnia(zeSwietami, { ...puste(), wizyty: [wst('2026-12-24', 'opuszczona')] }, '2026-12-26'), 3);
  // Zaliczona wizyta zwalnia miejsce. Nowe zaznaczenie zabiera wtedy z listy to, które je zwolniło.
  const zrobiona = { ...puste(), wizyty: [lekka('2026-12-24', 'CODZ_L2')] };
  assert.equal(dniWolneTygodnia(zeSwietami, zrobiona, '2026-12-24'), 2);
  const poNowym = poPrzelaczeniu(plan, zeSwietami, zrobiona, '2026-12-24', '2026-12-27');
  assert.deepEqual(poNowym, ['2026-12-25', '2026-12-26', '2026-12-27']);
  // Usunięcie zapisu tamtej wizyty nie robi czwartego dnia wolnego: czwartek jest wtedy zwykłym dniem bez wizyty.
  assert.equal(kody(ciagDni(plan, { ...codzienny, dniWolne: poNowym }, puste(), '2026-12-28', PIERWSZY)), 'MMMMUUU');
  // To samo po wizycie wpisanej wstecznie.
  const wsteczna = { ...puste(), wizyty: [wst('2026-12-24', 'pelna')] };
  assert.equal(dniWolneTygodnia(zeSwietami, wsteczna, '2026-12-26'), 2);
  assert.deepEqual(poPrzelaczeniu(plan, zeSwietami, wsteczna, '2026-12-26', '2026-12-27'), ['2026-12-25', '2026-12-26', '2026-12-27']);
  // Zaznaczenia innych tygodni zostają na liście.
  const dwaTygodnie = { ...codzienny, dniWolne: ['2026-12-24', '2026-12-30'] };
  assert.deepEqual(poPrzelaczeniu(plan, dwaTygodnie, zrobiona, '2026-12-24', '2026-12-27'), ['2026-12-27', '2026-12-30']);
  // Zwolnione zaznaczenie z innego tygodnia też zostaje: nowe zaznaczenie porządkuje tylko swój tydzień.
  assert.deepEqual(poPrzelaczeniu(plan, { ...codzienny, dniWolne: ['2026-12-24'] }, zrobiona, '2026-12-24', '2026-12-30'), ['2026-12-24', '2026-12-30']);
});

test('zaznaczenie na dniu, który przestał być dniem planu, zostaje widoczne i da się je zdjąć', () => {
  // Zaznaczona środa 30.12 i niedziela 3.01 w planie codziennym; potem zmiana na podstawowy (środa wolna, niedziela do wyboru).
  const pon = '2026-12-28', u = { ...podstawowy, dniWolne: ['2026-12-30', '2027-01-03'] };
  const l = dniDoZaplanowania(plan, u, puste(), pon);
  assert.deepEqual(l.filter((x) => x.wolny).map((x) => [x.dzien, x.mozna, x.powod]), [['2026-12-30', true, 'wolne-z-planu'], ['2027-01-03', true, 'wolne-z-planu']]);
  assert.deepEqual(poPrzelaczeniu(plan, u, puste(), pon, '2026-12-30'), ['2027-01-03']);
  assert.equal(dniWolneTygodnia(u, puste(), pon), 2, 'dopóki zaznaczenie zostaje, liczy się do limitu');
  // Niezaznaczonego dnia wolnego z planu nadal nie da się zaznaczyć.
  assert.equal(dniDoZaplanowania(plan, podstawowy, puste(), pon)[2].mozna, false);
});

test('próg tygodnia a dni wolne: wiadomo, kiedy tydzień nie może już zostać ukończony', () => {
  // Plan codzienny, środa 23.12: poniedziałek i wtorek zaliczone. Trzy dni wolne zostawiają najwyżej cztery zaliczone dni.
  const sr = '2026-12-23', dane = { ...puste(), wizyty: [ciezka('2026-12-21', 0), lekka('2026-12-22')] };
  assert.equal(REG.tydzienOsiagalny(plan, zeSwietami, dane, 1, sr, PIERWSZY), false);
  assert.equal(REG.tydzienOsiagalny(plan, zeSwietami, dane, 1, sr, PIERWSZY, { gdybyBezWolnych: true }), true);
  assert.equal(REG.tydzienOsiagalny(plan, { ...codzienny, dniWolne: ['2026-12-24', '2026-12-26'] }, dane, 1, sr, PIERWSZY), true, 'dwa dni wolne: pięć dni i dwie ciężkie sesje są jeszcze możliwe');
  assert.equal(REG.tydzienOsiagalny(plan, codzienny, dane, 1, sr, PIERWSZY), true);
  // Dzień opuszczony też zabiera miejsce: wtorek opuszczony i dwa dni wolne to najwyżej cztery.
  const bezWtorku = { ...puste(), wizyty: [ciezka('2026-12-21', 0)] };
  assert.equal(REG.tydzienOsiagalny(plan, { ...codzienny, dniWolne: ['2026-12-24', '2026-12-26'] }, bezWtorku, 1, sr, PIERWSZY), false);
  // Plan podstawowy liczy same ciężkie sesje: potrzebne są dwie. Ciężką sesję można wybrać każdego dnia (decyzja
  // właściciela z 24.12.2026), więc wolny czwartek i sobota tygodnia nie zamykają, dopóki zostają dwa otwarte dni.
  const pon = '2026-12-21';
  assert.equal(REG.tydzienOsiagalny(plan, { ...podstawowy, dniWolne: ['2026-12-24'] }, puste(), 1, pon, pon), true);
  assert.equal(REG.tydzienOsiagalny(plan, { ...podstawowy, dniWolne: ['2026-12-24', '2026-12-26'] }, puste(), 1, pon, pon), true);
  // W sobotę bez żadnej sesji zostają sobota i niedziela; wolna sobota zostawia jeden dzień, a to za mało.
  // (Niedzieli planu podstawowego nie da się zaznaczyć jako wolnej: jest dniem do wyboru z samego planu.)
  const sob = '2026-12-26';
  assert.equal(REG.tydzienOsiagalny(plan, podstawowy, puste(), 1, sob, pon), true);
  assert.equal(REG.tydzienOsiagalny(plan, { ...podstawowy, dniWolne: [sob] }, puste(), 1, sob, pon), false);
  assert.equal(REG.tydzienOsiagalny(plan, { ...podstawowy, dniWolne: [sob] }, puste(), 1, sob, pon, { gdybyBezWolnych: true }), true);
  // Rozruch nie wchodzi do celu, więc nie ma czego stracić.
  assert.equal(REG.tydzienOsiagalny(plan, { ...codzienny, dniWolne: ['2026-12-16', '2026-12-17', '2026-12-18'] }, puste(), 0, '2026-12-14', '2026-12-14'), true);
  // Plan 5–16: sesję rdzenia można zrobić w innym dniu, więc wolne w dniach rdzenia tygodnia nie zamyka.
  const START = '2027-01-18', u5 = { ...codzienny, plan516Start: START, plan516Tryb: 'codzienny' }, o = { p516: plan516 };
  assert.equal(REG.tydzienOsiagalny(plan, { ...u5, dniWolne: [dodajDni(START, 2), dodajDni(START, 4)] }, puste(), 5, START, START, o), true);
  // W piątek bez żadnej sesji rdzenia zostają trzy dni. Z wolną niedzielą zostają piątek i sobota: dwie sesje dzień po
  // dniu są możliwe z wyboru. W sobotę z wolną niedzielą zostaje jeden dzień i tydzień jest już nieosiągalny.
  const pt = dodajDni(START, 4), sob5 = dodajDni(START, 5), nd = dodajDni(START, 6);
  assert.equal(REG.tydzienOsiagalny(plan, u5, puste(), 5, pt, START, o), true);
  assert.equal(REG.tydzienOsiagalny(plan, { ...u5, dniWolne: [nd] }, puste(), 5, pt, START, o), true);
  assert.equal(REG.tydzienOsiagalny(plan, { ...u5, dniWolne: [nd] }, puste(), 5, sob5, START, o), false);
  assert.equal(REG.tydzienOsiagalny(plan, { ...u5, dniWolne: [nd] }, puste(), 5, sob5, START, { ...o, gdybyBezWolnych: true }), true);
  // Tydzień już ukończony pozostaje osiągalny, cokolwiek zaznaczysz na jego koniec.
  const piec = { ...puste(), wizyty: [ciezka('2026-12-21', 0), lekka('2026-12-22'), ciezka('2026-12-23', 1), lekka('2026-12-24', 'CODZ_L2'), ciezka('2026-12-25', 0)] };
  assert.equal(tydzienUkonczony(plan, { ...codzienny, dniWolne: ['2026-12-26', '2026-12-27'] }, piec, 1, '2026-12-26', PIERWSZY), true);
  assert.equal(REG.tydzienOsiagalny(plan, { ...codzienny, dniWolne: ['2026-12-26', '2026-12-27'] }, piec, 1, '2026-12-26', PIERWSZY), true);
});

test('arkusz dni wolnych mówi, kiedy to dni wolne zamykają tydzień, i milczy, gdy tydzień i tak jest stracony', () => {
  const sr = '2026-12-23', dane = { ...puste(), wizyty: [ciezka('2026-12-21', 0), lekka('2026-12-22')] };
  assert.equal(WOL.wolneZamykajaTydzien(plan, zeSwietami, dane, sr, sr, PIERWSZY), true);
  assert.equal(WOL.wolneZamykajaTydzien(plan, { ...codzienny, dniWolne: ['2026-12-24', '2026-12-26'] }, dane, sr, sr, PIERWSZY), false);
  assert.equal(WOL.wolneZamykajaTydzien(plan, codzienny, dane, sr, sr, PIERWSZY), false);
  // Następny tydzień, jeszcze cały przed nami, z jednym dniem wolnym: nic go nie zamyka.
  assert.equal(WOL.wolneZamykajaTydzien(plan, { ...codzienny, dniWolne: ['2026-12-30'] }, dane, '2026-12-28', sr, PIERWSZY), false);
  // W niedzielę po świętach dni wolne już minęły, ale to nadal one zamknęły tydzień.
  assert.equal(WOL.wolneZamykajaTydzien(plan, zeSwietami, trzyDni(), '2026-12-27', '2026-12-27', PIERWSZY), true);
  // Tydzień stracony przez dni opuszczone: zaznaczenie niczego nie zmienia, więc arkusz o nim nie mówi.
  const czw = '2026-12-24';
  assert.equal(WOL.wolneZamykajaTydzien(plan, { ...codzienny, dniWolne: ['2026-12-26'] }, puste(), czw, czw, PIERWSZY), false);
  // Rozruch nie ma progu.
  assert.equal(WOL.wolneZamykajaTydzien(plan, { ...codzienny, dniWolne: ['2026-12-16', '2026-12-17', '2026-12-18'] }, puste(), '2026-12-14', '2026-12-14', '2026-12-14'), false);
});
