// Trening w domu jako miejsce domyślne (decyzja właściciela z 26.12.2026): ustawienie „Gdzie trenujesz”, wybór na jeden
// dzień, historia miejsca, kratka sesji zrobionej w domu i plan serii tygodnia.
// Uruchomienie: node --test "test/logika/*.test.mjs"
import test from 'node:test';
import assert from 'node:assert/strict';
import { plan, plan516, codzienny, podstawowy, puste, ciezka, lekka } from './pomoc.mjs';
import { dodajDni } from '../../app/js/logika/czas.js';
import { planWizyty, pozycjeSesji, sesjaPoId } from '../../app/js/logika/sesja.js';
import { opcjeDnia } from '../../app/js/logika/wybor.js';
import { migawkaPlanu, historiaPoZmianie, ustawieniaDnia } from '../../app/js/logika/historia.js';
import { kodWizyty, tydzienSiatki, licznikTygodnia, tydzienUkonczony, ciezkaDoProgu, STAN_WSTECZNY } from '../../app/js/logika/regularnosc.js';
import { serieNaPartie } from '../../app/js/logika/wykresy.js';

// Tydzień 1 planu: poniedziałek 21.12.2026 (ciężki), wtorek 22.12 (lekki), środa 23.12 (ciężki), czwartek 24.12 (lekki).
const PON = '2026-12-21', WT = '2026-12-22', SR = '2026-12-23', CZW = '2026-12-24';
const wDomu = { ...codzienny, miejsce: 'dom' };
const idCo = (o) => o.co.map((x) => x.id);

test('dom jako miejsce domyślne w planie 1–4: dzień ciężki to Dom D z miejscem w kolejce, dzień lekki to walking pad i dead bug', () => {
  const pon = planWizyty(plan, wDomu, puste(), PON, {});
  assert.deepEqual([pon.nazwa, pon.zamiast, pon.sesjaId, pon.typ, pon.miejsce, pon.kolejka, pon.tryb], ['Dom D', 'Sesja A', 'DOM_D', 'dom', 'dom', 0, 'pelna']);
  const wt = planWizyty(plan, wDomu, puste(), WT, {});
  assert.deepEqual([wt.sesjaId, wt.zamiast, wt.miejsce, wt.kolejka], ['DOM_L', 'Wizyta L1', 'dom', null]);
  // Bez ustawienia i z ustawieniem „siłownia” nic się nie zmienia.
  assert.equal(planWizyty(plan, codzienny, puste(), PON, {}).nazwa, 'Sesja A');
  assert.equal(planWizyty(plan, { ...codzienny, miejsce: 'silownia' }, puste(), PON, {}).nazwa, 'Sesja A');
  // Wybór bez miejsca (np. wersja skrócona zapisana z arkusza) też idzie do domu.
  const skrot = planWizyty(plan, wDomu, puste(), PON, { wybor: { co: 'skrot', gdzie: null } });
  assert.deepEqual([skrot.tryb, skrot.miejsce, skrot.rozgrzewka.co], ['skrot', 'dom', 'Walking pad']);
  // Plan podstawowy: dzień walking padu zostaje walking padem, ciężki idzie do domu.
  assert.equal(planWizyty(plan, { ...podstawowy, miejsce: 'dom' }, puste(), PON, {}).sesjaId, 'DOM_D');
  assert.equal(planWizyty(plan, { ...podstawowy, miejsce: 'dom' }, puste(), WT, {}).tryb, 'chod');
});

test('wybór na jeden dzień wygrywa z ustawieniem: siłownia przy domyślnym domu i dom przy domyślnej siłowni', () => {
  const silownia = planWizyty(plan, wDomu, puste(), PON, { wybor: { co: 'plan', gdzie: 'silownia' } });
  assert.deepEqual([silownia.nazwa, silownia.miejsce, silownia.zamiast], ['Sesja A', 'silownia', null]);
  assert.equal(planWizyty(plan, codzienny, puste(), PON, { wybor: { co: 'plan', gdzie: 'dom' } }).sesjaId, 'DOM_D');
  // Następnego dnia wybór z poniedziałku nie działa: wraca miejsce z ustawień.
  assert.equal(planWizyty(plan, wDomu, puste(), WT, {}).miejsce, 'dom');
});

test('lista „Plan na dziś” przy domyślnym domu: dom jest zaznaczony, plan nie jest „zmieniony”, a dzień ciężki nie dostaje pozycji „walking pad”', () => {
  const o = opcjeDnia(plan, wDomu, puste(), PON);
  assert.deepEqual(idCo(o), ['plan', 'skrot'], 'w dniu ciężkim nie ma pozycji „walking pad zamiast Dom D”');
  assert.deepEqual([o.wybrane, o.zmieniony, o.domyslne], [{ co: 'plan', gdzie: 'dom' }, false, 'dom']);
  assert.deepEqual(o.miejsca, ['silownia', 'dom']);
  assert.equal(o.plan(o.wybrane.co, o.wybrane.gdzie).sesjaId, 'DOM_D');
  // Jednodniowy wybór siłowni: to jest zmiana względem planu domyślnego.
  const zSilownia = opcjeDnia(plan, wDomu, puste(), PON, { wybor: { co: 'plan', gdzie: 'silownia' } });
  assert.deepEqual([zSilownia.wybrane, zSilownia.zmieniony, zSilownia.domyslne], [{ co: 'plan', gdzie: 'silownia' }, true, 'dom']);
  // Domyślna siłownia: jak dotąd.
  const stare = opcjeDnia(plan, codzienny, puste(), PON);
  assert.deepEqual([stare.wybrane, stare.zmieniony, stare.domyslne], [{ co: 'plan', gdzie: 'silownia' }, false, 'silownia']);
  assert.equal(opcjeDnia(plan, codzienny, puste(), PON, { wybor: { co: 'plan', gdzie: 'dom' } }).zmieniony, true);
  // Wtorek planu podstawowego od poziomu 3 (Dom D z harmonogramu) nadal ma pozycję „walking pad”, także przy domyślnym domu.
  const t3 = '2027-01-05', poTygodniach = { ...puste(), wizyty: [...[0, 2, 4].map((d, i) => ciezka(dodajDni(PON, d), i % 2, { sesja: i % 2 ? 'PODST_B' : 'PODST_A' })), ...[7, 9, 11].map((d, i) => ciezka(dodajDni(PON, d), (i + 1) % 2, { sesja: (i + 1) % 2 ? 'PODST_B' : 'PODST_A' }))] };
  const wtorek = opcjeDnia(plan, { ...podstawowy, miejsce: 'dom' }, poTygodniach, t3);
  assert.equal(wtorek.plan('plan', 'dom').sesjaId, 'DOM_D');
  assert.ok(idCo(wtorek).includes('chod'));
  // Dzień wolny z planu nie ma miejsca.
  const wolne = opcjeDnia(plan, { ...podstawowy, miejsce: 'dom' }, puste(), SR);
  assert.deepEqual([wolne.wybrane, wolne.domyslne, wolne.zmieniony], [{ co: 'plan', gdzie: null }, null, false]);
});

test('dom jako miejsce domyślne w planie 5–16: ta sama sesja z wariantami domowymi', () => {
  const u = { ...wDomu, plan516Start: '2027-01-18', plan516Tryb: '3x' }, o = { p516: plan516 };
  const p = planWizyty(plan, u, puste(), '2027-01-18', o), naSilowni = planWizyty(plan, { ...u, miejsce: 'silownia' }, puste(), '2027-01-18', o);
  assert.deepEqual([p.generacja, p.miejsce, p.sesja516, p.kolejka], ['5-16', 'dom', 'A', 0]);
  assert.deepEqual(p.pozycje.map((c) => c.serie), naSilowni.pozycje.map((c) => c.serie), 'te same serie co na siłowni');
  assert.notDeepEqual(p.pozycje.map((c) => c.id + ':' + c.wariant), naSilowni.pozycje.map((c) => c.id + ':' + c.wariant));
  const lista = opcjeDnia(plan, u, puste(), '2027-01-18', o);
  assert.deepEqual([lista.wybrane.gdzie, lista.zmieniony, lista.domyslne], ['dom', false, 'dom']);
});

test('historia miejsca: zmiana działa od dnia zmiany, a zapis bez miejsca czyta się jako siłownia', () => {
  assert.equal(migawkaPlanu(codzienny).miejsce, 'silownia');
  assert.equal(migawkaPlanu(wDomu).miejsce, 'dom');
  assert.equal(migawkaPlanu({ ...codzienny, miejsce: 'cokolwiek' }).miejsce, 'silownia');
  // Właściciel przełącza na dom w czwartek 24.12.
  const u = { ...wDomu, historiaPlanu: historiaPoZmianie([], codzienny, wDomu, CZW) };
  assert.equal(ustawieniaDnia(u, SR).miejsce, 'silownia');
  assert.equal(ustawieniaDnia(u, CZW).miejsce, 'dom');
  // Starsza historia (sama zmiana wariantu, bez pola miejsca) nie robi z wcześniejszych dni domu.
  const stara = { ...wDomu, historiaPlanu: [{ od: '0000-00-00', wariant: 'podstawowy', plan516Start: null, plan516Tryb: null, plan516Tryby: [] }, { od: CZW, wariant: 'codzienny', plan516Start: null, plan516Tryb: null, plan516Tryby: [] }] };
  assert.equal(ustawieniaDnia(stara, SR).miejsce, 'silownia');
});

test('kratka: sesja z ćwiczeniami zrobiona w domu liczy się jak wizyta, własny stan ma walking pad i lekki zamiennik', () => {
  const pelna = { stan: 'pelna', zr: 16, ws: 16 };
  // Dom D zamiast sesji A (z kolejki) i Dom D z harmonogramu (wtorek planu podstawowego).
  assert.equal(kodWizyty({ ...pelna, sesja: 'DOM_D', rodzaj: 'dom', miejsce: 'dom', kolejka: 0 }), 'F');
  assert.equal(kodWizyty({ ...pelna, sesja: 'DOM_D', rodzaj: 'dom', miejsce: 'dom', kolejka: null }), 'F');
  assert.equal(kodWizyty({ stan: 'niepelna', zr: 5, ws: 16, sesja: 'DOM_D', rodzaj: 'dom', miejsce: 'dom', kolejka: 0 }), 'P');
  assert.equal(kodWizyty({ stan: 'skrocona', zr: 1, ws: 1, sesja: 'DOM_D', rodzaj: 'dom', miejsce: 'dom', kolejka: null }), 'S');
  // Plan 5–16 w domu: sesja rdzenia, wizyta lekka i dodatek.
  assert.equal(kodWizyty({ ...pelna, plan: '5-16', sesja: '516_A', rodzaj: 'ciezka', miejsce: 'dom', kolejka: 0 }), 'F');
  assert.equal(kodWizyty({ ...pelna, plan: '5-16', sesja: '516_L1', rodzaj: 'lekka', miejsce: 'dom', kolejka: null }), 'F');
  // Walking pad i lekki zamiennik domowy („walking pad i dead bug”) zostają osobnym stanem.
  assert.equal(kodWizyty({ stan: 'pelna', zr: 0, ws: 0, sesja: 'WALKING_PAD', rodzaj: 'chod', miejsce: 'dom', rozgrzewka: { zrobioneMin: 30 } }), 'W');
  assert.equal(kodWizyty({ stan: 'pelna', zr: 1, ws: 1, sesja: 'DOM_L', rodzaj: 'dom', miejsce: 'dom', kolejka: null }), 'W');
  assert.equal(kodWizyty({ wsteczny: true, stan: 'chod' }), 'W');
  assert.equal(kodWizyty({ wsteczny: true, stan: 'dom' }), 'W', 'starszy wpis „W domu” zostaje w siatce bez zmian');
  assert.deepEqual([STAN_WSTECZNY.chod, STAN_WSTECZNY.dom], ['W', 'W']);
  // Starszy zapis sesji domowej bez identyfikatora sesji (sam rodzaj „dom”) też jest wizytą.
  assert.equal(kodWizyty({ ...pelna, rodzaj: 'dom' }), 'F');
});

test('zmiana kratki nie zmienia liczb: licznik tygodnia i tydzień ukończony są takie same dla sesji w domu i na siłowni', () => {
  const tydzien = (miejsce) => ({ ...puste(), wizyty: [
    ciezka(PON, 0, miejsce === 'dom' ? { sesja: 'DOM_D', rodzaj: 'dom', miejsce: 'dom' } : {}), lekka(WT), ciezka(SR, 1, miejsce === 'dom' ? { sesja: 'DOM_D', rodzaj: 'dom', miejsce: 'dom' } : {}), lekka(CZW, 'CODZ_L2'), lekka('2026-12-26'),
  ] });
  const nd = '2026-12-27';
  const [dom, sil] = ['dom', 'silownia'].map((m) => licznikTygodnia(tydzienSiatki(plan, codzienny, tydzien(m), nd, PON)));
  assert.deepEqual(dom, sil);
  assert.deepEqual(tydzienSiatki(plan, codzienny, tydzien('dom'), nd, PON).map((x) => x.kod).slice(0, 3), ['F', 'F', 'F']);
  assert.equal(tydzienUkonczony(plan, codzienny, tydzien('dom'), 1, '2026-12-28', PON), tydzienUkonczony(plan, codzienny, tydzien('silownia'), 1, '2026-12-28', PON));
});

test('serie na partię: plan tygodnia bierze miejsce, które obowiązywało danego dnia', () => {
  // Dom od czwartku 24.12: poniedziałek–środa według siłowni (A, L1, B), czwartek–niedziela w domu (walking pad i dead bug,
  // Dom D zamiast sesji A, lekki zamiennik, lekki zamiennik).
  const u = { ...wDomu, historiaPlanu: historiaPoZmianie([], codzienny, wDomu, CZW) };
  const oczekiwane = {};
  const dodaj = (sesjaId) => { for (const c of pozycjeSesji(plan, sesjaPoId(plan, sesjaId), 1, 'codzienny')) if (!c.opcja) oczekiwane[c.modul] = (oczekiwane[c.modul] || 0) + c.serie; };
  ['CODZ_A', 'CODZ_L1', 'CODZ_B', 'DOM_L', 'DOM_D', 'DOM_L', 'DOM_L'].forEach(dodaj);
  const p = Object.fromEntries(serieNaPartie(plan, u, puste(), PON).map((x) => [x.id, x.plan]));
  assert.deepEqual(p, oczekiwane);
  // Cały tydzień na siłowni i cały tydzień w domu dają różne plany, a tydzień sprzed zmiany zostaje siłowniany.
  const caly = Object.fromEntries(serieNaPartie(plan, codzienny, puste(), PON).map((x) => [x.id, x.plan]));
  assert.notDeepEqual(p, caly);
  const pozniej = { ...wDomu, historiaPlanu: historiaPoZmianie([], codzienny, wDomu, '2026-12-28') };
  assert.deepEqual(Object.fromEntries(serieNaPartie(plan, pozniej, puste(), PON).map((x) => [x.id, x.plan])), caly);
});

test('wpis wsteczny w dniu ciężkim: „Pełna” liczy się do ciężkich sesji tygodnia, „Walking pad” nie, a starszy wpis „W domu” liczy się jak dotąd', () => {
  const wpis = (stan) => ({ id: 'wst-' + PON, dzien: PON, wsteczny: true, stan, rodzaj: 'wsteczny', kolejka: null, zr: 0, ws: 0 });
  assert.equal(ciezkaDoProgu(plan, codzienny, wpis('pelna')), true);
  assert.equal(ciezkaDoProgu(plan, codzienny, wpis('chod')), false, 'walking pad nie jest ciężką sesją');
  assert.equal(ciezkaDoProgu(plan, codzienny, wpis('dom')), true, 'wpis sprzed zmiany nie traci tego, co już dawał');
  assert.equal(ciezkaDoProgu(plan, codzienny, wpis('skrocona')), false);
  // Tydzień z samym walking padem nie jest ukończony: zaliczone dni są, ciężkich sesji nie ma.
  const dni = [0, 1, 2, 3, 4, 5, 6].map((i) => dodajDni(PON, i));
  const sam = (stan) => ({ ...puste(), wizyty: dni.map((d) => ({ ...wpis(stan), id: 'wst-' + d, dzien: d })) });
  assert.equal(tydzienUkonczony(plan, codzienny, sam('chod'), 1, '2026-12-28', PON), false);
  assert.equal(tydzienUkonczony(plan, codzienny, sam('pelna'), 1, '2026-12-28', PON), true);
  assert.equal(licznikTygodnia(tydzienSiatki(plan, codzienny, sam('chod'), '2026-12-27', PON)).zaliczone, 7, 'walking pad jest dniem zaliczonym');
});

test('serie na partię w planie podstawowym od poziomu 3 w domu: wtorkowy Dom D zostaje Dom D, a ciężkie dni to Dom D', () => {
  // Dwa pełne tygodnie ciężkich sesji dają poziom 3 w tygodniu 3 (od 4.01.2027).
  const wizyty = [...[0, 2, 4].map((d, i) => ciezka(dodajDni(PON, d), i % 2, { sesja: i % 2 ? 'PODST_B' : 'PODST_A' })), ...[7, 9, 11].map((d, i) => ciezka(dodajDni(PON, d), (i + 1) % 2, { sesja: (i + 1) % 2 ? 'PODST_B' : 'PODST_A' }))];
  const dane = { ...puste(), wizyty }, u = { ...podstawowy, miejsce: 'dom' };
  const oczekiwane = {};
  // Poniedziałek, środa, piątek: Dom D zamiast ciężkiej sesji; wtorek: Dom D z harmonogramu. Razem cztery razy Dom D.
  for (let i = 0; i < 4; i++) for (const c of pozycjeSesji(plan, sesjaPoId(plan, 'DOM_D'), 3, 'podstawowy')) if (!c.opcja) oczekiwane[c.modul] = (oczekiwane[c.modul] || 0) + c.serie;
  assert.deepEqual(Object.fromEntries(serieNaPartie(plan, u, dane, '2027-01-04').map((x) => [x.id, x.plan])), oczekiwane);
});
