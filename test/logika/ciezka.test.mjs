// Ciężka sesja z wyboru właściciela (decyzja z 24.12.2026): następną sesję z kolejki da się wybrać każdego dnia, także
// niezgodnie z kalendarzem. Wybrana ręcznie jest zwykłą, pełną ciężką sesją: reguła oceny porannej jej nie zmienia.
// Plan z harmonogramu (bez dotknięcia „Inny plan na dziś”) idzie regułą oceny porannej jak dotąd.
import test from 'node:test';
import assert from 'node:assert/strict';
import { plan, plan516, codzienny, podstawowy, puste, ciezka, lekka, ocena } from './pomoc.mjs';
import { dodajDni } from '../../app/js/logika/czas.js';
import { planWizyty, sumaSerii } from '../../app/js/logika/sesja.js';
import { opcjeDnia, skutekPlanu } from '../../app/js/logika/wybor.js';
import { dzienWPlanie, typDniaPoSesji, ciezkaWDniu, przegladTygodnia } from '../../app/js/logika/harmonogram.js';
import { kodDnia, dzienPlanowy, tydzienOsiagalny, tydzienUkonczony, licznikTygodnia, tydzienSiatki } from '../../app/js/logika/regularnosc.js';
import { wolneZamykajaTydzien } from '../../app/js/logika/wolne.js';
import { opisPoziomu } from '../../app/js/logika/poziom.js';
import { idSesji516 } from '../../app/js/logika/plan516.js';

const idCo = (o) => o.co.filter((x) => x.dostepna).map((x) => x.id);
const poz = (c) => [c.id, c.wariant, c.serie, c.rir, c.rirTxt, c.przerwa].join('|');
const BAZA = ['2026-12-17', '2026-12-18', '2026-12-19', '2026-12-20'].map((d) => ocena(d, 2));
/** Baza 2 i dzisiejsza ocena albo flaga objawów. */
const zOcena = (dzien, dzis) => ({ ...puste(), oceny: [...BAZA, dzis === 'flaga' ? ocena(dzien, 2, true) : ocena(dzien, dzis)] });
const R0 = { limit: 2, uzyte: 0 };
// Tydzień 1 planu codziennego: pon. 21.12 (ciężka), wt. L1, śr. ciężka, czw. 24.12 L2, pt. ciężka, sob. L1, niedz. L2.
const PON = '2026-12-21', WT = '2026-12-22', SR = '2026-12-23', CZW = '2026-12-24', PT = '2026-12-25', SOB = '2026-12-26', ND = '2026-12-27';
const poDwoch = () => ({ ...puste(), wizyty: [ciezka(PON, 0), ciezka(SR, 1)] });

// ---------- plan 1–4 ----------
test('dzień lekki: ciężką sesję z kolejki da się wybrać i jest to zwykła, pełna sesja', () => {
  const dane = poDwoch(), o = opcjeDnia(plan, codzienny, dane, CZW);
  assert.deepEqual(idCo(o), ['plan', 'ciezka', 'skrot']);
  assert.deepEqual([o.wybrane, o.zmieniony], [{ co: 'plan', gdzie: 'silownia' }, false], 'bez dotknięcia zostaje plan z harmonogramu');
  assert.equal(o.plan('plan', 'silownia').nazwa, 'Wizyta L2');
  // Ta sama sesja, którą harmonogram podałby w piątek: te same ćwiczenia, serie, RIR, przerwy i czas.
  const c = o.plan('ciezka', 'silownia'), piatkowa = planWizyty(plan, codzienny, dane, PT, {});
  assert.deepEqual([c.nazwa, c.sesjaId, c.typ, c.tryb, c.kolejka, c.miejsce, c.generacja, c.reczna, c.bezKorekty, c.zReguly, c.naZadanie, c.zaplanowana],
    ['Sesja A', 'CODZ_A', 'ciezka', 'pelna', 0, 'silownia', '1-4', true, false, false, false, 'CODZ_L2']);
  assert.deepEqual(c.pozycje.map(poz), piatkowa.pozycje.map(poz));
  assert.deepEqual([c.czasMin, c.rozgrzewka.minuty, c.odpoczynekDozwolony], [piatkowa.czasMin, piatkowa.rozgrzewka.minuty, false]);
  // W domu: ta sama sesja w wersji domowej, z jej miejscem w kolejce.
  assert.deepEqual(o.miejscaDla('ciezka'), ['silownia', 'dom']);
  const dom = o.plan('ciezka', 'dom');
  assert.deepEqual([dom.nazwa, dom.zamiast, dom.sesjaId, dom.typ, dom.kolejka, dom.miejsce, dom.reczna, dom.tryb], ['Sesja A', null, 'CODZ_A', 'ciezka', 0, 'dom', true, 'pelna']);
  assert.deepEqual(dom.pozycje.map((x) => x.serie), c.pozycje.map((x) => x.serie));
  // Zapisany wybór: przez listę i przez plan dnia to samo.
  const zapis = opcjeDnia(plan, codzienny, dane, CZW, { wybor: { co: 'ciezka', gdzie: 'silownia' } });
  assert.deepEqual([zapis.wybrane, zapis.zmieniony], [{ co: 'ciezka', gdzie: 'silownia' }, true]);
  assert.equal(planWizyty(plan, codzienny, dane, CZW, { wybor: { co: 'ciezka', gdzie: 'silownia' } }).nazwa, 'Sesja A');
  // Ustawienie „najbliższa ciężka sesja” (zanim aplikacja zapisze pierwszą) działa też dla sesji z wyboru.
  const odB = planWizyty(plan, { ...codzienny, pierwszaCiezka: 1 }, puste(), WT, { wybor: { co: 'ciezka', gdzie: 'silownia' } });
  assert.deepEqual([odB.nazwa, odB.sesjaId, odB.kolejka], ['Sesja B', 'CODZ_B', 1]);
});

test('ciężka sesja jest do wyboru w każdym dniu tygodnia obu wariantów planu 1–4', () => {
  for (const [u, sesje] of [[codzienny, ['CODZ_A', 'CODZ_B']], [podstawowy, ['PODST_A', 'PODST_B']]]) {
    for (let n = 0; n < 7; n++) {
      const d = dodajDni(PON, n), o = opcjeDnia(plan, u, puste(), d), zPlanu = o.plan('plan', 'silownia');
      const pelnaZPlanu = zPlanu.typ === 'ciezka' && zPlanu.tryb === 'pelna';
      assert.equal(idCo(o).includes('ciezka'), !pelnaZPlanu, `${u.wariant} ${d}: pozycja jest wszędzie tam, gdzie plan sam nie jest pełną ciężką sesją`);
      const c = planWizyty(plan, u, puste(), d, { wybor: { co: 'ciezka', gdzie: 'silownia' } });
      assert.deepEqual([c.sesjaId, c.typ, c.tryb, c.kolejka], [sesje[0], 'ciezka', 'pelna', 0], `${u.wariant} ${d}`);
      assert.ok(c.pozycje.length >= 5 && sumaSerii(c.pozycje) >= 10, `${u.wariant} ${d}: pełna lista ćwiczeń`);
    }
  }
});

test('dzień wolny z planu i dzień z walking padem (plan podstawowy): na liście jest też ciężka sesja', () => {
  // Środa planu podstawowego jest wolna.
  const o = opcjeDnia(plan, podstawowy, puste(), SR);
  assert.deepEqual(idCo(o), ['plan', 'ciezka']);
  assert.deepEqual([o.plan('plan', o.wybrane.gdzie).tryb, o.wybrane, o.zmieniony, o.miejscaDla('plan')], ['wolne', { co: 'plan', gdzie: null }, false, []]);
  assert.deepEqual([o.miejsca, o.miejscaDla('ciezka')], [['silownia', 'dom'], ['silownia', 'dom']]);
  const c = o.plan('ciezka', 'silownia');
  assert.deepEqual([c.nazwa, c.sesjaId, c.tryb, c.kolejka, c.reczna, c.miejsce], ['Sesja A', 'PODST_A', 'pelna', 0, true, 'silownia']);
  const zapis = opcjeDnia(plan, podstawowy, puste(), SR, { wybor: { co: 'ciezka', gdzie: null } });
  assert.deepEqual([zapis.wybrane, zapis.zmieniony], [{ co: 'ciezka', gdzie: 'silownia' }, true]);
  // Wtorek planu podstawowego: walking pad z planu albo ciężka sesja; miejsce wybiera się tylko dla sesji.
  const wt = opcjeDnia(plan, podstawowy, puste(), WT);
  assert.deepEqual([idCo(wt), wt.miejscaDla('plan'), wt.miejscaDla('ciezka')], [['plan', 'ciezka'], ['dom'], ['silownia', 'dom']]);
  // Niedziela („walking pad albo wolne”).
  assert.deepEqual(idCo(opcjeDnia(plan, podstawowy, puste(), ND)), ['plan', 'ciezka']);
});

test('ocena poranna nie zmienia ciężkiej sesji wybranej ręcznie, także przy objawach', () => {
  const pelna = planWizyty(plan, codzienny, puste(), CZW, { wybor: { co: 'ciezka', gdzie: 'silownia' } });
  const pelnaDom = planWizyty(plan, codzienny, puste(), CZW, { wybor: { co: 'ciezka', gdzie: 'dom' } });
  assert.equal(pelna.bezKorekty, false, 'bez oceny nie ma czego pomijać');
  for (const dzis of [4, 5, 'flaga']) {
    const dane = zOcena(CZW, dzis), o = opcjeDnia(plan, codzienny, dane, CZW), c = o.plan('ciezka', 'silownia');
    assert.ok(idCo(o).includes('ciezka'), 'pozycja jest na liście: ' + dzis);
    assert.equal(o.plan('plan', 'silownia').zReguly, true, 'plan z harmonogramu idzie regułą: ' + dzis);
    assert.deepEqual([c.tryb, c.zReguly, c.reczna, c.bezKorekty, c.odpoczynekDozwolony, c.kolejka], ['pelna', false, true, true, false, 0], 'ocena ' + dzis);
    assert.deepEqual(c.pozycje.map(poz), pelna.pozycje.map(poz), 'ocena ' + dzis);
    assert.deepEqual(c.rozgrzewka, pelna.rozgrzewka, 'ocena ' + dzis);
    const dom = o.plan('ciezka', 'dom');
    assert.deepEqual([dom.sesjaId, dom.tryb, dom.zReguly, dom.bezKorekty, dom.pozycje.map(poz)], ['CODZ_A', 'pelna', false, true, pelnaDom.pozycje.map(poz)], 'dom, ocena ' + dzis);
    // Korekta, której nie zastosowano, zostaje w planie dnia: trafia do zapisu wizyty.
    assert.equal(c.korekta.rodzaj, dzis === 4 ? 'mniej' : 'skrot');
  }
  // Plan podstawowy przy bazie + 3: z harmonogramu walking pad albo odpoczynek, z wyboru pełna sesja na siłowni.
  const pod = opcjeDnia(plan, podstawowy, zOcena(CZW, 5), CZW);
  assert.deepEqual([pod.plan('plan', 'silownia').tryb, pod.plan('ciezka', 'silownia').tryb, pod.plan('ciezka', 'silownia').miejsce, pod.plan('ciezka', 'silownia').sesjaId], ['bieznia', 'pelna', 'silownia', 'PODST_A']);
  const podDom = pod.plan('ciezka', 'dom');
  assert.deepEqual([podDom.sesjaId, podDom.zamiast, podDom.tryb, podDom.miejsce, podDom.kolejka, podDom.zReguly], ['PODST_A', null, 'pelna', 'dom', 0, false]);
});

test('dzień ciężki: bez korekty nie ma drugiej pozycji, z korektą jest ta sama sesja w całości', () => {
  // Zwykła środa: plan z harmonogramu jest pełną ciężką sesją, więc wybór „ciężka” niczego nie zmienia i nie jest zmianą.
  assert.deepEqual(idCo(opcjeDnia(plan, codzienny, puste(), SR)), ['plan', 'domd', 'skrot']);
  const zapis = opcjeDnia(plan, codzienny, puste(), SR, { wybor: { co: 'ciezka', gdzie: 'silownia' } });
  assert.deepEqual([zapis.wybrane, zapis.zmieniony], [{ co: 'plan', gdzie: 'silownia' }, false]);
  const tak = planWizyty(plan, codzienny, puste(), SR, { wybor: { co: 'ciezka', gdzie: 'silownia' } }), bez = planWizyty(plan, codzienny, puste(), SR, {});
  assert.deepEqual([tak.reczna, tak.bezKorekty, tak.pozycje.map(poz)], [false, false, bez.pozycje.map(poz)]);
  // Baza + 2: z harmonogramu o serię mniej, z wyboru ta sama sesja w całości.
  const o2 = opcjeDnia(plan, codzienny, zOcena(SR, 4), SR), m = o2.plan('plan', 'silownia'), c = o2.plan('ciezka', 'silownia');
  assert.deepEqual(idCo(o2), ['plan', 'ciezka', 'domd', 'skrot']);
  assert.deepEqual([m.tryb, m.reczna, c.tryb, c.reczna, c.bezKorekty, c.nazwa, c.kolejka, c.zaplanowana], ['mniej', false, 'pelna', true, true, 'Sesja A', 0, 'CODZ_A']);
  assert.deepEqual(c.pozycje.map(poz), bez.pozycje.map(poz));
  assert.ok(sumaSerii(c.pozycje) > sumaSerii(m.pozycje));
  // Baza + 3 i objawy: z harmonogramu wersja skrócona, z wyboru sesja w całości (na siłowni i w domu).
  for (const dzis of [5, 'flaga']) {
    const o3 = opcjeDnia(plan, codzienny, zOcena(SR, dzis), SR);
    assert.deepEqual(idCo(o3), ['plan', 'ciezka'], 'ocena ' + dzis);
    assert.deepEqual([o3.plan('plan', 'silownia').tryb, o3.plan('ciezka', 'silownia').tryb, o3.plan('ciezka', 'dom').sesjaId, o3.plan('ciezka', 'dom').tryb], ['skrot', 'pelna', 'CODZ_A', 'pelna'], 'ocena ' + dzis);
  }
  // Zapis „ciężka” zrobiony przy gorszej ocenie przestaje być zmianą, gdy ocena wróci do zwykłej.
  const poprawiona = opcjeDnia(plan, codzienny, zOcena(SR, 2), SR, { wybor: { co: 'ciezka', gdzie: 'silownia' } });
  assert.deepEqual([poprawiona.wybrane, poprawiona.zmieniony], [{ co: 'plan', gdzie: 'silownia' }, false]);
});

test('kolejka: sesja z wyboru przesuwa ją jak każda inna i liczy się do kompletu tygodnia', () => {
  // Czwartek: sesja z wyboru. Zapis wizyty bierze sesję i miejsce w kolejce z planu dnia, tak jak robi to aplikacja.
  const p = planWizyty(plan, codzienny, poDwoch(), CZW, { wybor: { co: 'ciezka', gdzie: 'silownia' } });
  assert.deepEqual([p.sesjaId, p.kolejka], ['CODZ_A', 0]);
  const dane = { ...puste(), wizyty: [ciezka(PON, 0), ciezka(SR, 1), ciezka(CZW, p.kolejka, { sesja: p.sesjaId, reczna: p.reczna })] };
  assert.equal(planWizyty(plan, codzienny, dane, '2026-12-28', {}).nazwa, 'Sesja B');
  assert.deepEqual([przegladTygodnia(plan, codzienny, dane, 1).ciezkieZrobione, przegladTygodnia(plan, codzienny, dane, 1).awans], [3, true]);
  assert.equal(tydzienUkonczony(plan, codzienny, { ...dane, wizyty: [...dane.wizyty, lekka(WT), lekka(PT, 'CODZ_L2')] }, 1, SOB, null), true);
});

test('dzień po ciężkiej sesji zrobionej dzień przed terminem: z harmonogramu wypada wczorajsza wizyta, ciężką można wybrać', () => {
  const dane = { ...puste(), wizyty: [ciezka(PON, 0), ciezka(SR, 1), ciezka(CZW, 0, { reczna: true })] };
  assert.deepEqual([ciezkaWDniu(dane, CZW), ciezkaWDniu(dane, WT)], [true, false]);
  assert.deepEqual(typDniaPoSesji(plan, 'codzienny', dane, PT), { typ: 'CODZ_L2', poCiezkiej: true });
  assert.deepEqual(typDniaPoSesji(plan, 'codzienny', dane, SOB), { typ: 'CODZ_L1', poCiezkiej: false });
  const d = dzienWPlanie(plan, codzienny, dane, PT);
  assert.deepEqual([d.typ, d.sesjaId, d.kolejka, d.poCiezkiej], ['lekka', 'CODZ_L2', null, true]);
  const p = planWizyty(plan, codzienny, dane, PT, {});
  assert.deepEqual([p.nazwa, p.typ, p.tryb, p.kolejka, p.poCiezkiej, p.zaplanowana], ['Wizyta L2', 'lekka', 'pelna', null, true, 'CODZ_L2']);
  // Ciężka nadal jest do wyboru: następna z kolejki.
  const o = opcjeDnia(plan, codzienny, dane, PT), c = o.plan('ciezka', 'silownia');
  assert.deepEqual(idCo(o), ['plan', 'ciezka', 'skrot']);
  assert.deepEqual([c.nazwa, c.kolejka, c.reczna, c.tryb, c.poCiezkiej], ['Sesja B', 1, true, 'pelna', false]);
  // Sobota i kolejny poniedziałek wracają do harmonogramu.
  assert.deepEqual([planWizyty(plan, codzienny, dane, SOB, {}).nazwa, planWizyty(plan, codzienny, dane, '2026-12-28', {}).nazwa], ['Wizyta L1', 'Sesja B']);
  // Zwykły dzień (bez ciężkiej sesji wczoraj) nie ma tego znacznika.
  assert.equal(planWizyty(plan, codzienny, poDwoch(), PT, {}).poCiezkiej, false);
  // Sesja przerwana przed połową serii nie przesuwa kolejki, więc następnego dnia zostaje ciężka sesja z harmonogramu.
  const przerwana = { ...puste(), wizyty: [ciezka(PON, 0), ciezka(SR, 1), ciezka(CZW, 0, { stan: 'niepelna', zr: 2, ws: 12 })] };
  assert.deepEqual([planWizyty(plan, codzienny, przerwana, PT, {}).nazwa, planWizyty(plan, codzienny, przerwana, PT, {}).poCiezkiej], ['Sesja A', false]);
  // Przerwana po co najmniej połowie serii przesuwa kolejkę i dzień po niej jest dniem lekkim.
  const wPolowie = { ...puste(), wizyty: [ciezka(PON, 0), ciezka(SR, 1), ciezka(CZW, 0, { stan: 'niepelna', zr: 6, ws: 12 })] };
  assert.equal(planWizyty(plan, codzienny, wPolowie, PT, {}).nazwa, 'Wizyta L2');
  // Niedziela przed poniedziałkiem nowego tygodnia: poniedziałek bierze niedzielną wizytę L2.
  const niedziela = { ...puste(), wizyty: [ciezka(ND, 0)] };
  assert.deepEqual([planWizyty(plan, codzienny, niedziela, '2026-12-28', {}).nazwa, planWizyty(plan, codzienny, niedziela, '2026-12-28', {}).poCiezkiej], ['Wizyta L2', true]);
  // Wizyta planu 5–16 z poprzedniego dnia nie zmienia dnia planu 1–4.
  const obca = { ...puste(), wizyty: [{ ...ciezka(CZW, 0), plan: '5-16', sesja: idSesji516('A') }] };
  assert.equal(planWizyty(plan, codzienny, obca, PT, {}).nazwa, 'Sesja A');
});

test('plan podstawowy: dzień po ciężkiej sesji z wyboru bierze z harmonogramu walking pad albo dzień wolny', () => {
  const a = (d) => ciezka(d, 0, { sesja: 'PODST_A' });
  // Środa (wolna) z ciężką sesją z wyboru: czwartek bierze środowy dzień wolny, ciężką można wybrać.
  const poSrodzie = { ...puste(), wizyty: [a(SR)] }, czw = planWizyty(plan, podstawowy, poSrodzie, CZW, {});
  assert.deepEqual([czw.tryb, czw.poCiezkiej, czw.miejsce], ['wolne', true, null]);
  const o = opcjeDnia(plan, podstawowy, poSrodzie, CZW);
  assert.deepEqual([idCo(o), o.plan('ciezka', 'silownia').nazwa, o.plan('ciezka', 'silownia').kolejka], [['plan', 'ciezka'], 'Sesja B', 1]);
  // Piątek (walking pad) z ciężką sesją: sobota bierze piątkowy walking pad.
  const sob = planWizyty(plan, podstawowy, { ...puste(), wizyty: [a(PT)] }, SOB, {});
  assert.deepEqual([sob.tryb, sob.nazwa, sob.poCiezkiej, sob.opcjonalna], ['chod', 'Walking pad', true, false]);
  // Niedziela („walking pad albo wolne”) z ciężką sesją: poniedziałek jest dniem do wyboru.
  const pon = planWizyty(plan, podstawowy, { ...puste(), wizyty: [a(ND)] }, '2026-12-28', {});
  assert.deepEqual([pon.tryb, pon.opcjonalna, pon.poCiezkiej], ['chod', true, true]);
});

test('siatka: dzień, który po przesunięciu sesji stał się wolny, nie jest opuszczony; dzień lekki po sesji dalej jest planowy', () => {
  const a = (d) => ciezka(d, 0, { sesja: 'PODST_A' });
  // Plan podstawowy: ciężka w środę (dzień wolny), czwartek bez wizyty. Bez środowej sesji czwartek byłby opuszczony.
  const poSrodzie = { ...puste(), wizyty: [a(SR)] };
  assert.equal(kodDnia(plan, podstawowy, poSrodzie, SR, PT, null), 'F');
  assert.equal(kodDnia(plan, podstawowy, poSrodzie, CZW, PT, null), 'R');
  assert.equal(kodDnia(plan, podstawowy, puste(), CZW, PT, null), 'M');
  assert.deepEqual([dzienPlanowy(plan, podstawowy, poSrodzie, CZW), dzienPlanowy(plan, podstawowy, puste(), CZW)], [false, true]);
  // Plan codzienny: ciężka w czwartek, piątek bez wizyty lekkiej jest zwykłym dniem opuszczonym.
  const poCzw = { ...puste(), wizyty: [ciezka(CZW, 0)] };
  assert.equal(kodDnia(plan, codzienny, poCzw, PT, SOB, null), 'M');
  assert.equal(dzienPlanowy(plan, codzienny, poCzw, PT), true);
  // Licznik tygodnia planu podstawowego: czwartek po środowej sesji wypada z dni planowych.
  const licz = (dane) => licznikTygodnia(tydzienSiatki(plan, podstawowy, dane, PT, null, {}));
  assert.deepEqual([licz(puste()).planowe, licz(poSrodzie)], [5, { zaliczone: 1, planowe: 5 }]);
});

test('tydzień osiągalny: ciężką sesję można zrobić w każdym otwartym dniu, w obu planach', () => {
  // Plan codzienny, sobota: zrobiona jedna ciężka sesja i dwie wizyty lekkie. Do progu brakuje ciężkiej sesji i dwóch dni:
  // sobota i niedziela wystarczą, bo ciężką można wybrać także w dniu lekkim.
  const dane = { ...puste(), wizyty: [ciezka(PON, 0), lekka(WT), lekka(CZW, 'CODZ_L2')] };
  assert.equal(tydzienOsiagalny(plan, codzienny, dane, 1, SOB, null), true);
  // W niedzielę zostaje jeden dzień: jednej ciężkiej sesji i czterech zaliczonych dni nie wystarczy do pięciu.
  assert.equal(tydzienOsiagalny(plan, codzienny, dane, 1, ND, null), false);
  // Plan podstawowy (próg: dwie ciężkie sesje), niedziela bez żadnej sesji: jednego dnia nie wystarczy; w sobotę wystarczy.
  assert.equal(tydzienOsiagalny(plan, podstawowy, puste(), 1, ND, null), false);
  assert.equal(tydzienOsiagalny(plan, podstawowy, puste(), 1, SOB, null), true);
  // Dzień wolny z planu też jest dniem, w który da się wybrać ciężką sesję. Plan podstawowy, środa (wolna z planu), bez
  // żadnej sesji, czwartek, piątek i sobota zaplanowane jako wolne: zostają środa i niedziela, czyli dwie sesje.
  const swieta = { ...podstawowy, dniWolne: [CZW, PT, SOB] };
  assert.equal(tydzienOsiagalny(plan, swieta, puste(), 1, SR, null), true);
  assert.equal(wolneZamykajaTydzien(plan, swieta, puste(), SR, SR, null), false, 'arkusz dni wolnych nie mówi, że tydzień jest stracony');
  // W czwartek środa już minęła: zostaje sama niedziela i wtedy to dni wolne zamykają tydzień.
  assert.equal(tydzienOsiagalny(plan, swieta, puste(), 1, CZW, null), false);
  assert.equal(wolneZamykajaTydzien(plan, swieta, puste(), CZW, CZW, null), true);
});

test('przełom tygodni i rozruch: po sesji z wyboru w niedzielę poniedziałek jest lekki, a poziom, kolejka i siatka są spójne', () => {
  // Rozruch: niedziela 20.12 (tydzień 0), sesja A z wyboru. Poniedziałek tygodnia 1 bierze niedzielną wizytę L2.
  const NIEDZ0 = '2026-12-20', rozruch = { ...puste(), wizyty: [ciezka(NIEDZ0, 0, { reczna: true })] };
  const w0 = planWizyty(plan, codzienny, puste(), NIEDZ0, { wybor: { co: 'ciezka', gdzie: 'silownia' } });
  assert.deepEqual([w0.tydzien, w0.poziom, w0.nazwa, w0.kolejka, w0.reczna], [0, 1, 'Sesja A', 0, true]);
  const pon1 = planWizyty(plan, codzienny, rozruch, PON, {});
  assert.deepEqual([pon1.tydzien, pon1.poziom, pon1.nazwa, pon1.poCiezkiej], [1, 1, 'Wizyta L2', true]);
  assert.equal(planWizyty(plan, codzienny, rozruch, SR, {}).nazwa, 'Sesja B', 'kolejka poszła dalej');
  const o1 = opisPoziomu(plan, codzienny, rozruch, PON).biezacy;
  assert.deepEqual([o1.ciezkieZrobione, o1.brakuje, o1.pozostale, o1.stan], [0, 3, [SR, PT], 'z-wyboru'], 'sesja z rozruchu nie liczy się do tygodnia 1');
  assert.equal(kodDnia(plan, codzienny, rozruch, NIEDZ0, WT, null), 'F');
  assert.equal(kodDnia(plan, codzienny, rozruch, PON, WT, null), 'M', 'niezrobiona wizyta lekka to zwykły dzień opuszczony');
  // Niedziela tygodnia 1 po komplecie: czwarta sesja nie zmienia awansu, a poniedziałek tygodnia 2 jest lekki na poziomie 2.
  const tydz1 = { ...puste(), wizyty: [ciezka(PON, 0), ciezka(SR, 1), ciezka(PT, 0), ciezka(ND, 1, { reczna: true })] };
  const pon2 = planWizyty(plan, codzienny, tydz1, '2026-12-28', {});
  assert.deepEqual([pon2.tydzien, pon2.poziom, pon2.nazwa, pon2.poCiezkiej], [2, 2, 'Wizyta L2', true]);
  const o2 = opisPoziomu(plan, codzienny, tydz1, '2026-12-28');
  assert.deepEqual([o2.poziom, o2.historia[0].ciezkieZrobione, o2.historia[0].awans, o2.biezacy.pozostale, o2.biezacy.stan], [2, 4, true, ['2026-12-30', '2027-01-01'], 'z-wyboru']);
  assert.equal(opcjeDnia(plan, codzienny, tydz1, '2026-12-28').plan('ciezka', 'silownia').nazwa, 'Sesja A');
});

// ---------- plan 5–16 ----------
const START = '2027-01-18';
const u516 = (tryb) => ({ ...codzienny, plan516Start: START, plan516Tryb: tryb });
const p5 = { p516: plan516 };
let nr = 0;
const wizyta516 = (d, sesja, kolejka, pola = {}) => ({ id: 'c' + ++nr, dzien: d, plan: '5-16', sesja: idSesji516(sesja), kolejka, stan: 'pelna', zr: 10, ws: 10, rodzaj: kolejka == null ? 'lekka' : 'ciezka', ...pola });
const baza516 = (dzien, dzis) => ({ ...puste(), oceny: [ocena('2027-01-01', 2), ocena('2027-01-02', 2), ocena('2027-01-03', 2), ocena('2027-01-04', 2), dzis === 'flaga' ? ocena(dzien, 2, true) : ocena(dzien, dzis)] });

test('plan 5–16: sesję rdzenia da się wybrać każdego dnia, także dzień po sesji rdzenia', () => {
  const wt = dodajDni(START, 1), poA = { ...puste(), wizyty: [wizyta516(START, 'A', 0)] };
  // Tryb 3×, wtorek po poniedziałkowej sesji A: dzień bez sesji z planu, a z wyboru sesja B (dotąd pozycji nie było).
  const o = opcjeDnia(plan, u516('3x'), poA, wt, p5), c = o.plan('ciezka', 'silownia');
  assert.deepEqual(idCo(o), ['plan', 'ciezka']);
  assert.deepEqual([c.nazwa, c.sesjaId, c.kolejka, c.typ, c.tryb, c.reczna, c.przesuniety, c.generacja], ['Sesja B', '516_B', 1, 'ciezka', 'pelna', true, true, '5-16']);
  assert.equal(o.plan('ciezka', 'dom').miejsce, 'dom');
  // Każdy dzień tygodnia w każdym trybie: pozycja jest tam, gdzie plan sam nie jest pełną sesją rdzenia.
  for (const tryb of ['3x', '4x', 'codzienny']) for (let n = 0; n < 7; n++) {
    const d = dodajDni(START, n), x = opcjeDnia(plan, u516(tryb), puste(), d, p5), zPlanu = x.plan('plan', 'silownia');
    const rdzenZPlanu = ['516_A', '516_B', '516_C'].includes(zPlanu.sesjaId) && zPlanu.tryb === 'pelna';
    assert.equal(idCo(x).includes('ciezka'), !rdzenZPlanu, `${tryb} ${d}`);
    assert.deepEqual([x.plan('ciezka', 'silownia').sesjaId, x.plan('ciezka', 'silownia').tryb], ['516_A', 'pelna'], `${tryb} ${d}`);
  }
  // Tryb codzienny, środa po sesji A zrobionej we wtorek: z harmonogramu wtorkowa wizyta L1, z wyboru sesja B, wersja skrócona albo dzień bez sesji.
  const sr = dodajDni(START, 2), poWtorku = { ...puste(), wizyty: [wizyta516(wt, 'A', 0, { przesuniety: true })] };
  const s = opcjeDnia(plan, u516('codzienny'), poWtorku, sr, p5);
  assert.deepEqual(idCo(s), ['plan', 'ciezka', 'skrot', 'wolne']);
  assert.deepEqual([s.plan('plan', 'silownia').nazwa, s.plan('plan', 'silownia').poCiezkiej, s.plan('ciezka', 'silownia').nazwa, s.plan('ciezka', 'silownia').poCiezkiej], ['Wizyta L1', true, 'Sesja B', false]);
  // Stary zapis wyboru „rdzen” nie jest już pozycją logiki (zamienia go wizyta.js przy odczycie).
  assert.equal(planWizyty(plan, u516('3x'), puste(), wt, { ...p5, wybor: { co: 'rdzen', gdzie: 'silownia' } }).typ, 'chod-lub-wolne');
});

test('plan 5–16: ocena poranna nie zmienia sesji rdzenia wybranej ręcznie', () => {
  const pon = START, wt = dodajDni(START, 1), u = u516('codzienny');
  const pelna = planWizyty(plan, u, puste(), pon, p5);
  // Dzień sesji rdzenia przy bazie + 2, + 3 i objawach: z harmonogramu mniej albo wersja skrócona, z wyboru sesja w całości.
  for (const dzis of [4, 5, 'flaga']) {
    const dane = baza516(pon, dzis), o = opcjeDnia(plan, u, dane, pon, p5), c = o.plan('ciezka', 'silownia');
    assert.ok(idCo(o).includes('ciezka'), 'ocena ' + dzis);
    assert.deepEqual([o.plan('plan', 'silownia').zReguly, c.tryb, c.zReguly, c.reczna, c.bezKorekty, c.przesuniety, c.kolejka], [true, 'pelna', false, true, true, false, 0], 'ocena ' + dzis);
    assert.deepEqual(c.pozycje.map(poz), pelna.pozycje.map(poz), 'ocena ' + dzis);
  }
  // Dzień wizyty lekkiej przy bazie + 3: z harmonogramu sama bieżnia, z wyboru sesja rdzenia w całości.
  const o = opcjeDnia(plan, u, baza516(wt, 5), wt, p5);
  assert.deepEqual([o.plan('plan', 'silownia').tryb, o.plan('ciezka', 'silownia').tryb, o.plan('ciezka', 'silownia').sesjaId, o.plan('ciezka', 'silownia').bezKorekty], ['bieznia', 'pelna', '516_A', true]);
  // Zwykły dzień sesji rdzenia: osobnej pozycji nie ma, a zapis „ciężka” nie jest zmianą.
  const zwykly = opcjeDnia(plan, u, puste(), pon, { ...p5, wybor: { co: 'ciezka', gdzie: 'silownia' } });
  assert.deepEqual([idCo(zwykly), zwykly.wybrane, zwykly.zmieniony], [['plan', 'skrot'], { co: 'plan', gdzie: 'silownia' }, false]);
});

test('plan 5–16: tydzień osiągalny liczy każdy otwarty dzień jako możliwy dzień sesji rdzenia', () => {
  // Tryb 3×, sobota tygodnia 5 bez żadnej sesji: sobota i niedziela to dwa możliwe dni (dotąd liczył się jeden z dwóch sąsiednich).
  assert.equal(tydzienOsiagalny(plan, u516('3x'), puste(), 5, dodajDni(START, 5), null, p5), true);
  assert.equal(tydzienOsiagalny(plan, u516('3x'), puste(), 5, dodajDni(START, 6), null, p5), false);
});

// ---------- skutek wyboru ----------
test('skutek wyboru: co ciężka sesja z wyboru zmienia jutro i co z oceną poranną', () => {
  // Czwartek przed piątkową ciężką sesją: jutro z harmonogramu wypadnie czwartkowa wizyta lekka.
  const o = opcjeDnia(plan, codzienny, poDwoch(), CZW);
  assert.equal(o.skutek('ciezka', 'silownia'), 'Jutro będzie Wizyta L2 zamiast ciężkiej sesji; ciężką możesz wtedy znów wybrać sam.');
  assert.match(o.skutek('ciezka', 'dom'), /^To ta sama sesja w wersji domowej: [^.]+\. Jutro będzie Wizyta L2 zamiast ciężkiej sesji/);
  // Sobota: niedziela nie jest dniem ciężkim, więc jutro nic się nie zmienia.
  assert.equal(opcjeDnia(plan, codzienny, poDwoch(), SOB).skutek('ciezka', 'silownia'), '');
  // Ocena poranna, która zmieniłaby sesję: jedno rzeczowe zdanie.
  const slabo = opcjeDnia(plan, codzienny, { ...poDwoch(), oceny: zOcena(SOB, 5).oceny }, SOB);
  assert.equal(slabo.skutek('ciezka', 'silownia'), 'Sesja jest w całości: ocena poranna jej nie zmienia.');
  // Objawy zaznaczone dziś: jutrzejsza wizyta lekka wypada w oknie po objawach, więc będzie wersją skróconą.
  // Zdanie o jutrze ma nazwać to, co aplikacja jutro naprawdę pokaże.
  const zFlaga = opcjeDnia(plan, codzienny, { ...poDwoch(), oceny: zOcena(CZW, 'flaga').oceny }, CZW);
  assert.equal(zFlaga.skutek('ciezka', 'silownia'), 'Sesja jest w całości: ocena poranna jej nie zmienia. Jutro będzie wersja skrócona zamiast ciężkiej sesji; ciężką możesz wtedy znów wybrać sam.');
  const jutroPoFladze = planWizyty(plan, codzienny, { ...poDwoch(), wizyty: [...poDwoch().wizyty, ciezka(CZW, 0)], oceny: zOcena(CZW, 'flaga').oceny }, PT, {});
  assert.deepEqual([jutroPoFladze.tryb, jutroPoFladze.zReguly], ['skrot', true], 'to samo mówi silnik planu następnego dnia');
  // Plan podstawowy: piątek przed sobotnią sesją (jutro walking pad), środa przed czwartkową (jutro dzień wolny).
  assert.match(opcjeDnia(plan, podstawowy, puste(), PT).skutek('ciezka', 'silownia'), /^Jutro będzie walking pad zamiast ciężkiej sesji/);
  assert.match(opcjeDnia(plan, podstawowy, puste(), SR).skutek('ciezka', 'silownia'), /^Jutro będzie dzień wolny zamiast ciężkiej sesji/);
  // Pozostałe pozycje listy mają skutek taki jak dotąd.
  assert.equal(o.skutek('plan', 'silownia'), '');
  assert.match(o.skutek('skrot', 'silownia'), /^Dzień zaliczony\. Rezerwa/);
  assert.equal(skutekPlanu(o.plan('ciezka', 'silownia'), R0), '', 'bez wiedzy o jutrze funkcja niczego o nim nie mówi');
  // Plan 5–16, tryb 3×, środa przed czwartkową sesją rdzenia: jutro dzień bez sesji.
  const sr = dodajDni(START, 2), o516 = opcjeDnia(plan, u516('3x'), { ...puste(), wizyty: [wizyta516(START, 'A', 0)] }, sr, p5);
  assert.equal(o516.skutek('ciezka', 'silownia'), 'Jutro będzie dzień bez sesji zamiast ciężkiej sesji; ciężką możesz wtedy znów wybrać sam.');
  // Tryb codzienny, wtorek przed środową sesją: jutro wtorkowa wizyta L1.
  const wt = dodajDni(START, 1), oc = opcjeDnia(plan, u516('codzienny'), { ...puste(), wizyty: [wizyta516(START, 'A', 0)] }, wt, p5);
  assert.match(oc.skutek('ciezka', 'silownia'), /^Jutro będzie Wizyta L1 zamiast ciężkiej sesji/);
  assert.match(oc.skutek('ciezka', 'dom'), /Jutro będzie Wizyta L1 zamiast ciężkiej sesji.*To ta sama sesja z wariantami domowymi|To ta sama sesja z wariantami domowymi.*Jutro będzie Wizyta L1/);
});
