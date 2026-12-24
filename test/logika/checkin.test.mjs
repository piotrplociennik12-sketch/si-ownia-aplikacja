// Niedzielny check-in: do którego tygodnia należy, kiedy jest do zrobienia, które pomiary wypadają w tym tygodniu
// i jakie liczby aplikacja liczy sama. Wartości masy i obwodów są przykładowe.
import test from 'node:test';
import assert from 'node:assert/strict';
import { plan, plan516, codzienny, podstawowy, puste, ciezka, lekka, ocena, serie } from './pomoc.mjs';
import { dodajDni } from '../../app/js/logika/czas.js';
import { tydzienCheckinu, stanCheckinu, pomiaryTygodnia, liczbyTygodnia, czytajPomiar, tekstCheckinu, checkinTygodnia, listaCheckinow, opisPomiarow, ZAKRESY, UWAGI_MAKS } from '../../app/js/logika/checkin.js';
import { licznikTygodnia, tydzienSiatki } from '../../app/js/logika/regularnosc.js';
import { przegladTygodnia } from '../../app/js/logika/harmonogram.js';
import { idSesji516 } from '../../app/js/logika/plan516.js';

// Tydzień 1 planu: poniedziałek 21.12.2026 – niedziela 27.12.2026. Tydzień 2: 28.12–3.01.
const T1 = '2026-12-21', ND1 = '2026-12-27', T2 = '2026-12-28', ND2 = '2027-01-03', T3 = '2027-01-04', T5 = '2027-01-18';
const zCheckinami = (lista, reszta = {}) => ({ ...puste(), checkiny: lista, ...reszta });
const zMasa = (dzien, kg, o = 2, flaga = false) => ({ dzien, ocena: o, flaga, masa: kg });
const BAZA = ['2026-12-17', '2026-12-18', '2026-12-19', '2026-12-20'].map((d) => ocena(d, 2));

test('tydzień check-inu: w niedzielę bieżący, od poniedziałku do środy miniony, potem żaden', () => {
  assert.equal(tydzienCheckinu(ND1), T1);
  assert.equal(tydzienCheckinu('2026-12-28'), T1, 'poniedziałek: jeszcze miniony tydzień');
  assert.equal(tydzienCheckinu('2026-12-30'), T1, 'środa: ostatni dzień zapasu');
  assert.equal(tydzienCheckinu('2026-12-31'), null, 'czwartek');
  assert.equal(tydzienCheckinu('2026-12-26'), null, 'sobota');
  assert.equal(tydzienCheckinu(ND2), T2);
});

test('stan check-inu: do zrobienia w niedzielę i przez trzy dni zapasu, nie w rozruchu i nie za tydzień sprzed aplikacji', () => {
  assert.deepEqual(stanCheckinu(codzienny, puste(), ND1, T1), { tydzien: T1, numer: 1, doZrobienia: true, zalegly: false, zapisany: false });
  assert.deepEqual(stanCheckinu(codzienny, puste(), T2, T1), { tydzien: T1, numer: 1, doZrobienia: true, zalegly: true, zapisany: false });
  // Zapisany check-in zamyka sprawę, także w dniach zapasu.
  const jest = zCheckinami([{ tydzien: T1, talia: 80, ramie: null, klatka: null, uwagi: '', zdjecia: false, zapisano: 1 }]);
  assert.deepEqual(stanCheckinu(codzienny, jest, ND1, T1), { tydzien: T1, numer: 1, doZrobienia: false, zalegly: false, zapisany: true });
  assert.deepEqual(stanCheckinu(codzienny, jest, T2, T1), { tydzien: T1, numer: 1, doZrobienia: false, zalegly: false, zapisany: true });
  // Od czwartku do soboty żaden check-in nie czeka.
  assert.deepEqual(stanCheckinu(codzienny, puste(), '2026-12-31', T1), { tydzien: null, numer: null, doZrobienia: false, zalegly: false, zapisany: false });
  // Rozruch (tydzień 0) nie ma check-inu w planie: da się go zrobić, ale aplikacja o nim nie przypomina.
  assert.deepEqual(stanCheckinu(codzienny, puste(), '2026-12-20', '2026-12-16'), { tydzien: '2026-12-14', numer: 0, doZrobienia: false, zalegly: false, zapisany: false });
  // Aplikacja zainstalowana po tym tygodniu: nie ma czego wypominać.
  assert.equal(stanCheckinu(codzienny, puste(), T2, T2).doZrobienia, false);
  assert.equal(stanCheckinu(codzienny, puste(), ND1, ND1).doZrobienia, true, 'instalacja w niedzielę: check-in tego tygodnia jest do zrobienia');
  // Dane bez listy check-inów (starsza kopia) nie przeszkadzają.
  assert.equal(stanCheckinu(codzienny, { ...puste(), checkiny: undefined }, ND1, T1).doZrobienia, true);
});

test('pomiary: talia co tydzień albo co dwa, ramię i klatka co cztery tygodnie, pierwszy pomiar od razu', () => {
  // Plan codzienny: talia co tydzień, ramię i klatka przy pierwszym check-inie.
  assert.deepEqual(pomiaryTygodnia(codzienny, puste(), T1), { talia: { teraz: true, za: 0 }, ramie: { teraz: true, za: 0 }, klatka: { teraz: true, za: 0 } });
  const poPierwszym = zCheckinami([{ tydzien: T1, talia: 80, ramie: 31, klatka: 96 }]);
  assert.deepEqual(pomiaryTygodnia(codzienny, poPierwszym, T2), { talia: { teraz: true, za: 0 }, ramie: { teraz: false, za: 3 }, klatka: { teraz: false, za: 3 } });
  assert.deepEqual(pomiaryTygodnia(codzienny, poPierwszym, dodajDni(T1, 21)).ramie, { teraz: false, za: 1 });
  assert.deepEqual(pomiaryTygodnia(codzienny, poPierwszym, T5).ramie, { teraz: true, za: 0 }, 'cztery tygodnie po pomiarze');
  assert.deepEqual(pomiaryTygodnia(codzienny, poPierwszym, dodajDni(T1, 42)).klatka, { teraz: true, za: 0 }, 'zaległy pomiar jest do zrobienia od razu');
  // Plan podstawowy: talia co dwa tygodnie.
  assert.deepEqual(pomiaryTygodnia(podstawowy, poPierwszym, T2).talia, { teraz: false, za: 1 });
  assert.deepEqual(pomiaryTygodnia(podstawowy, poPierwszym, T3).talia, { teraz: true, za: 0 });
  // Pomiar wpisany w tym samym tygodniu (edycja check-inu) nie przesuwa swojego terminu; liczy się ostatni wcześniejszy.
  assert.deepEqual(pomiaryTygodnia(codzienny, poPierwszym, T1).ramie, { teraz: true, za: 0 });
  // Check-in bez danego pomiaru nie liczy się jako pomiar.
  const bezRamienia = zCheckinami([{ tydzien: T1, talia: 80, ramie: null, klatka: 96 }]);
  assert.deepEqual([pomiaryTygodnia(codzienny, bezRamienia, T2).ramie, pomiaryTygodnia(codzienny, bezRamienia, T2).klatka], [{ teraz: true, za: 0 }, { teraz: false, za: 3 }]);
});

test('liczby tygodnia: średnia masy, wizyty jak w karcie Regularność, ciężkie sesje, najwyższa ocena i ostatni wynik spięć brzucha', () => {
  const pon = ciezka(T1, 0), sr = ciezka('2026-12-23', 1);
  const dane = { ...puste(),
    wizyty: [pon, lekka('2026-12-22'), sr, lekka('2026-12-24', 'CODZ_L2'), lekka('2026-12-26')],
    serie: [...serie(pon.id, T1, 'T09', 'maszyna', [[30, 14, 3], [30, 13, 3]], 1), ...serie(pon.id, T1, 'T01', 'maszyna', [[40, 10, 4]], 10)],
    oceny: [...BAZA, zMasa(T1, 72.0, 3), zMasa('2026-12-23', 72.4, 4), { dzien: '2026-12-24', ocena: 2, flaga: false, masa: null }, zMasa('2026-12-25', 72.8, 2)] };
  const l = liczbyTygodnia(plan, codzienny, dane, T1, ND1, T1);
  assert.deepEqual([l.numer, l.od, l.do], [1, T1, ND1]);
  assert.deepEqual(l.masa, { srednia: 72.4, pomiary: 3 });
  // Te same liczby co licznik tygodnia w karcie Regularność: piątek opuszczony, niedziela jeszcze przed nami.
  assert.deepEqual(l.wizyty, licznikTygodnia(tydzienSiatki(plan, codzienny, dane, ND1, T1)));
  assert.deepEqual(l.wizyty, { zaliczone: 5, planowe: 7 });
  assert.deepEqual(l.ciezkie, { zrobione: 2, plan: 3 });
  assert.deepEqual(l.ocena, { najwyzsza: 4, baza: 2, flagi: 0 });
  assert.deepEqual(l.t09, { id: 'T09', wariant: 'maszyna', nazwa: 'Spięcia brzucha', sprzet: 'maszyna', obciazenie: 30, jednostka: 'kg', powtorzenia: [14, 13] });
  // Dzień z objawami liczy się osobno; średnia z jednego pomiaru jest tym pomiarem.
  const zObjawami = { ...dane, oceny: [...BAZA, zMasa('2026-12-22', 71.95, 6, true)] };
  const m = liczbyTygodnia(plan, codzienny, zObjawami, T1, ND1, T1);
  assert.deepEqual([m.masa, m.ocena], [{ srednia: 72, pomiary: 1 }, { najwyzsza: 6, baza: 2, flagi: 1 }]);
  // Tydzień bez danych: nic nie jest wymyślone.
  const pusty = liczbyTygodnia(plan, codzienny, puste(), T1, ND1, T1);
  assert.deepEqual([pusty.masa, pusty.ocena, pusty.t09, pusty.wizyty.zaliczone, pusty.ciezkie], [{ srednia: null, pomiary: 0 }, { najwyzsza: null, baza: null, flagi: 0 }, null, 0, { zrobione: 0, plan: 3 }]);
  // Miniony tydzień oglądany później: liczby nie zależą od dzisiejszego dnia poza tym, co już minęło.
  const pozniej = liczbyTygodnia(plan, codzienny, dane, T1, '2026-12-30', T1);
  assert.deepEqual(pozniej.wizyty, { zaliczone: 5, planowe: 7 });
  // Spięcia brzucha: gdy w tygodniu była tylko wersja na wyciągu (wizyta lekka), liczy się ona.
  const lek = lekka('2026-12-22');
  const wyciag = { ...puste(), wizyty: [lek], serie: serie(lek.id, '2026-12-22', 'T09', 'wyciag-kleczac', [[20, 12, 3]], 1) };
  assert.deepEqual(liczbyTygodnia(plan, codzienny, wyciag, T1, ND1, T1).t09, { id: 'T09', wariant: 'wyciag-kleczac', nazwa: 'Spięcia brzucha na wyciągu', sprzet: 'wyciąg, klęcząc', obciazenie: 20, jednostka: 'kg', powtorzenia: [12] });
  // Gdy były obie, ważniejsza jest maszyna z ciężkiej sesji (tak pyta wzór check-inu), nawet zrobiona wcześniej.
  const obie = { ...dane, wizyty: [...dane.wizyty], serie: [...dane.serie, ...serie('lek', '2026-12-26', 'T09', 'wyciag-kleczac', [[20, 12, 3]], 50)] };
  assert.equal(liczbyTygodnia(plan, codzienny, obie, T1, ND1, T1).t09.wariant, 'maszyna');
});

test('liczby tygodnia w planie 5–16: sesje rdzenia zamiast sesji A i B', () => {
  const u = { ...codzienny, plan516Start: T5, plan516Tryb: '3x' }, o = { p516: plan516 };
  const rdzen = (d, lit, k) => ({ id: 'r' + d, dzien: d, plan: '5-16', sesja: idSesji516(lit), kolejka: k, stan: 'pelna', zr: 10, ws: 10, rodzaj: 'ciezka' });
  const dane = { ...puste(), wizyty: [rdzen(T5, 'A', 0), rdzen(dodajDni(T5, 3), 'B', 1)] };
  const l = liczbyTygodnia(plan, u, dane, T5, dodajDni(T5, 6), T1, o);
  assert.deepEqual([l.numer, l.ciezkie, l.wizyty], [5, { zrobione: 2, plan: 3 }, { zaliczone: 2, planowe: 3 }]);
});

test('pomiar z pola tekstowego: przecinek albo kropka, jedno miejsce po przecinku, zakres, puste pole to brak pomiaru', () => {
  assert.deepEqual(ZAKRESY, { talia: [40, 200], ramie: [15, 70], klatka: [50, 200] });
  assert.equal(UWAGI_MAKS, 500);
  assert.deepEqual(czytajPomiar('80,5', 'talia'), { ok: true, wartosc: 80.5 });
  assert.deepEqual(czytajPomiar(' 80.54 ', 'talia'), { ok: true, wartosc: 80.5 });
  assert.deepEqual(czytajPomiar('80,56', 'talia'), { ok: true, wartosc: 80.6 });
  assert.deepEqual(czytajPomiar('31', 'ramie'), { ok: true, wartosc: 31 });
  assert.deepEqual(czytajPomiar('', 'talia'), { ok: true, wartosc: null });
  assert.deepEqual(czytajPomiar('   ', 'klatka'), { ok: true, wartosc: null });
  assert.deepEqual(czytajPomiar(null, 'klatka'), { ok: true, wartosc: null });
  for (const [tekst, pole] of [['abc', 'talia'], ['80 cm', 'talia'], ['8o', 'talia'], ['0', 'talia'], ['20', 'talia'], ['201', 'talia'], ['-80', 'talia'], ['14,9', 'ramie'], ['71', 'ramie'], ['49', 'klatka'], ['1e2', 'klatka']]) {
    const w = czytajPomiar(tekst, pole);
    assert.equal(w.ok, false, tekst + ' w polu ' + pole);
    assert.match(w.blad, /od \d+ do \d+ cm/, 'komunikat podaje zakres');
  }
  assert.match(czytajPomiar('20', 'talia').blad, /od 40 do 200 cm/);
});

test('tekst check-inu do skopiowania: wzór z planu, liczby z tygodnia, braki nazwane wprost', () => {
  const liczby = { numer: 1, od: T1, do: ND1, masa: { srednia: 72.4, pomiary: 3 }, wizyty: { zaliczone: 5, planowe: 7 }, ciezkie: { zrobione: 2, plan: 3 },
    ocena: { najwyzsza: 4, baza: 2, flagi: 0 }, t09: { id: 'T09', wariant: 'maszyna', nazwa: 'Spięcia brzucha', sprzet: 'maszyna', obciazenie: 30, jednostka: 'kg', powtorzenia: [15, 14] } };
  const pelny = tekstCheckinu(liczby, { tydzien: T1, talia: 80.5, ramie: 31, klatka: 96, uwagi: 'Dobrze poszły wizyty lekkie.', zdjecia: true });
  assert.equal(pelny, [
    'Check-in, tydzień 1 (21–27.12.2026)',
    '1. Średnia masa ciała: 72,4 kg (3 pomiary)',
    '2. Zaliczone dni: 5 z 7; ciężkie sesje: 2 z 3',
    '3. Najwyższa ocena poranna: 4 (baza 2); dni z objawami: 0',
    'Talia: 80,5 cm',
    'Ramię: 31 cm; klatka: 96 cm',
    'Spięcia brzucha (maszyna): 30 kg × 15, 14',
    'Zdjęcia: zrobione',
    'Uwagi: Dobrze poszły wizyty lekkie.',
  ].join('\n'));
  // Braki: bez pomiarów, bez bazy, bez spięć brzucha; tydzień na przełomie roku.
  const braki = { numer: 2, od: T2, do: ND2, masa: { srednia: null, pomiary: 0 }, wizyty: { zaliczone: 0, planowe: 7 }, ciezkie: { zrobione: 0, plan: 3 }, ocena: { najwyzsza: null, baza: null, flagi: 0 }, t09: null };
  assert.equal(tekstCheckinu(braki, null), [
    'Check-in, tydzień 2 (28.12.2026–3.01.2027)',
    '1. Średnia masa ciała: brak pomiarów',
    '2. Zaliczone dni: 0 z 7; ciężkie sesje: 0 z 3',
    '3. Najwyższa ocena poranna: brak ocen; dni z objawami: 0',
    'Talia: brak pomiaru',
    'Zdjęcia: niezrobione',
    'Uwagi: brak',
  ].join('\n'));
  // Jeden pomiar masy, ocena bez bazy, sama klatka, numer otworu zamiast kilogramów, objawy przez dwa dni.
  const inne = { ...liczby, masa: { srednia: 72, pomiary: 1 }, ocena: { najwyzsza: 6, baza: null, flagi: 2 }, t09: { ...liczby.t09, obciazenie: 5, jednostka: 'otwor', powtorzenia: [12] } };
  const t = tekstCheckinu(inne, { tydzien: T1, talia: null, ramie: null, klatka: 96, uwagi: '  ', zdjecia: false });
  assert.match(t, /1\. Średnia masa ciała: 72 kg \(1 pomiar\)/);
  assert.match(t, /3\. Najwyższa ocena poranna: 6 \(baza jeszcze nie powstała\); dni z objawami: 2/);
  assert.match(t, /\nKlatka: 96 cm\n/);
  assert.match(t, /Spięcia brzucha \(maszyna\): nr 5 × 12/);
  assert.match(t, /Uwagi: brak$/);
  // Tydzień w obrębie jednego miesiąca, ale innego roku niż start; rozruch ma własną nazwę.
  assert.match(tekstCheckinu({ ...braki, numer: 3, od: T3, do: '2027-01-10' }, null), /^Check-in, tydzień 3 \(4–10\.01\.2027\)/);
  assert.match(tekstCheckinu({ ...braki, numer: 0, od: '2026-12-14', do: '2026-12-20' }, null), /^Check-in, rozruch \(14–20\.12\.2026\)/);
});

test('tydzień sprzed zmiany wariantu planu czyta się planem, który wtedy obowiązywał', () => {
  // Do 27.12 plan podstawowy, od 28.12 codzienny.
  const wpis = (od, wariant) => ({ od, wariant, plan516Start: null, plan516Tryb: null, plan516Tryby: [] });
  const u = { ...codzienny, historiaPlanu: [wpis('0000-00-00', 'podstawowy'), wpis(T2, 'codzienny')] };
  // Talia w tygodniu 1 (plan podstawowy: co 2 tygodnie) po pomiarze tydzień wcześniej jeszcze nie wypada.
  assert.deepEqual(pomiaryTygodnia(u, zCheckinami([{ tydzien: '2026-12-14', talia: 80 }]), T1).talia, { teraz: false, za: 1 });
  // W tygodniu 2 obowiązuje już plan codzienny: talia co tydzień.
  assert.deepEqual(pomiaryTygodnia(u, zCheckinami([{ tydzien: T1, talia: 80 }]), T2).talia, { teraz: true, za: 0 });
  // Dni planowe tygodnia 1 liczą się planem podstawowym: trzy ciężkie sesje i dwa dni walking padu (środa wolna).
  const l = liczbyTygodnia(plan, u, puste(), T1, '2026-12-30', T1);
  assert.deepEqual([l.wizyty.planowe, l.ciezkie.plan], [5, 3]);
  assert.deepEqual(liczbyTygodnia(plan, u, puste(), T2, ND2, T1).wizyty.planowe, 7, 'tydzień 2 jest już codzienny');
});

test('zapis o złym kształcie (stara kopia, ręcznie zmieniony plik) nie psuje check-inu', () => {
  const zle = zCheckinami([{ tydzien: 1, uwagi: 'przykład' }, null, 'tekst', { tydzien: '2026-12-21', talia: '80', ramie: NaN, klatka: 96 }, { tydzien: '2026-13-45', talia: 80 }]);
  assert.deepEqual(listaCheckinow(zle).map((c) => c.tydzien), ['2026-12-21'], 'liczą się tylko wpisy z poprawną datą poniedziałku');
  assert.equal(checkinTygodnia(zle, 1), null);
  assert.equal(stanCheckinu(codzienny, zle, ND1, T1).zapisany, true);
  // Talia wpisana jako tekst i ramię „nie liczba” nie są pomiarami; klatka jest.
  assert.deepEqual(pomiaryTygodnia(codzienny, zle, T2), { talia: { teraz: true, za: 0 }, ramie: { teraz: true, za: 0 }, klatka: { teraz: false, za: 3 } });
  const liczby = liczbyTygodnia(plan, codzienny, puste(), T1, ND1, T1);
  assert.match(tekstCheckinu(liczby, checkinTygodnia(zle, T1)), /\nTalia: brak pomiaru\nKlatka: 96 cm\n/);
});

test('opis zapisanych pomiarów jednym zdaniem', () => {
  assert.equal(opisPomiarow({ talia: 80.5, ramie: 31, klatka: 96 }), 'talia 80,5 cm, ramię 31 cm, klatka 96 cm');
  assert.equal(opisPomiarow({ talia: 80, ramie: null, klatka: null }), 'talia 80 cm');
  assert.equal(opisPomiarow({ talia: null, ramie: null, klatka: null }), 'bez pomiarów');
  assert.equal(opisPomiarow(null), 'bez pomiarów');
});

test('niedziela przed wizytą i tydzień w toku: liczby mówią, że nie są jeszcze ostateczne', () => {
  const doCzwartku = { ...puste(), wizyty: [ciezka(T1, 0), lekka('2026-12-22'), ciezka('2026-12-23', 1), lekka('2026-12-24', 'CODZ_L2')] };
  const czw = liczbyTygodnia(plan, codzienny, doCzwartku, T1, '2026-12-24', T1);
  assert.deepEqual([czw.stan, czw.wizyty], ['trwa', { zaliczone: 4, planowe: 7 }]);
  const doSoboty = { ...doCzwartku, wizyty: [...doCzwartku.wizyty, lekka('2026-12-26')] };
  const rano = liczbyTygodnia(plan, codzienny, doSoboty, T1, ND1, T1);
  assert.deepEqual([rano.stan, rano.wizyty], ['dzis-otwarty', { zaliczone: 5, planowe: 7 }]);
  // Po niedzielnej wizycie, w poniedziałek i przy niedzieli zaplanowanej jako wolna liczby są ostateczne.
  assert.equal(liczbyTygodnia(plan, codzienny, { ...doSoboty, wizyty: [...doSoboty.wizyty, lekka(ND1, 'CODZ_L2')] }, T1, ND1, T1).stan, 'zamkniety');
  assert.equal(liczbyTygodnia(plan, codzienny, doSoboty, T1, T2, T1).stan, 'zamkniety');
  assert.equal(liczbyTygodnia(plan, { ...codzienny, dniWolne: [ND1] }, doSoboty, T1, ND1, T1).stan, 'zamkniety');
  // Tekst do skopiowania mówi to samo jednym dopiskiem.
  assert.match(tekstCheckinu(rano, null), /\n2\. Zaliczone dni: 5 z 7 \(przed dzisiejszą wizytą\); ciężkie sesje: 2 z 3\n/);
  assert.match(tekstCheckinu(czw, null), /\n2\. Zaliczone dni: 4 z 7 \(tydzień jeszcze trwa\); ciężkie sesje: 2 z 3\n/);
});

test('tydzień, w którym aplikacja zaczęła działać w środku: dni sprzed instalacji nie są „planowe i niezrobione”', () => {
  // Instalacja w czwartek 24.12: poniedziałek, wtorek i środa to dni sprzed aplikacji.
  const dane = { ...puste(), wizyty: [lekka('2026-12-24', 'CODZ_L2'), ciezka('2026-12-25', 0), lekka('2026-12-26'), lekka(ND1, 'CODZ_L2')] };
  const l = liczbyTygodnia(plan, codzienny, dane, T1, ND1, '2026-12-24');
  assert.deepEqual([l.wizyty, l.odDnia, l.stan], [{ zaliczone: 4, planowe: 4 }, '2026-12-24', 'zamkniety']);
  assert.match(tekstCheckinu(l, null), /\n2\. Zaliczone dni: 4 z 4; ciężkie sesje: 1 z 3 \(aplikacja liczy od 24\.12\)\n/);
  // Karta Regularność trzyma w swoim liczniku cały tydzień planu, bo dni sprzed aplikacji da się tam uzupełnić.
  assert.deepEqual(licznikTygodnia(tydzienSiatki(plan, codzienny, dane, ND1, '2026-12-24')), { zaliczone: 4, planowe: 7 });
  // Instalacja w niedzielę: jeden dzień, jeszcze otwarty.
  const nd = liczbyTygodnia(plan, codzienny, puste(), T1, ND1, ND1);
  assert.deepEqual([nd.wizyty, nd.odDnia, nd.stan], [{ zaliczone: 0, planowe: 1 }, ND1, 'dzis-otwarty']);
  assert.match(tekstCheckinu(nd, null), /\n2\. Zaliczone dni: 0 z 1 \(przed dzisiejszą wizytą\); ciężkie sesje: 0 z 3 \(aplikacja liczy od 27\.12\)\n/);
  // Tydzień w całości po instalacji i tydzień bez daty instalacji: bez dopisku.
  assert.equal(liczbyTygodnia(plan, codzienny, puste(), T1, T2, T1).odDnia, null);
  assert.equal(liczbyTygodnia(plan, codzienny, puste(), T2, T3, T1).odDnia, null);
  assert.equal(liczbyTygodnia(plan, codzienny, puste(), T1, T2, null).odDnia, null);
  // Dzień sprzed instalacji uzupełniony przez właściciela liczy się normalnie; gdy uzupełni wszystkie, dopisek znika
  // i liczby są takie same jak w karcie Regularność.
  const wst = (dzien, stan = 'pelna') => ({ id: 'wst-' + dzien, dzien, wsteczny: true, stan, rodzaj: 'wsteczny', kolejka: null, zr: 0, ws: 0 });
  const jeden = liczbyTygodnia(plan, codzienny, { ...dane, wizyty: [...dane.wizyty, wst('2026-12-23')] }, T1, ND1, '2026-12-24');
  assert.deepEqual([jeden.wizyty, jeden.odDnia], [{ zaliczone: 5, planowe: 5 }, '2026-12-24']);
  const komplet = { ...dane, wizyty: [...dane.wizyty, wst('2026-12-21'), wst('2026-12-22', 'opuszczona'), wst('2026-12-23')] };
  const wszystkie = liczbyTygodnia(plan, codzienny, komplet, T1, ND1, '2026-12-24');
  assert.deepEqual([wszystkie.wizyty, wszystkie.odDnia], [{ zaliczone: 6, planowe: 7 }, null]);
  assert.deepEqual(licznikTygodnia(tydzienSiatki(plan, codzienny, komplet, ND1, '2026-12-24')), wszystkie.wizyty);
  assert.doesNotMatch(tekstCheckinu(wszystkie, null), /aplikacja liczy od/);
});

test('ciężkie sesje w check-inie liczą się jak do tygodnia ukończonego: także dopisane wstecznie i zrobione co najmniej w połowie', () => {
  const wst = (dzien, stan) => ({ id: 'wst-' + dzien, dzien, wsteczny: true, stan, rodzaj: 'wsteczny', kolejka: null, zr: 0, ws: 0 });
  // Poniedziałek dopisany wstecznie jako pełna wizyta (dzień ciężki), środa przerwana po 7 z 12 serii, piątek po 3 z 12,
  // wtorek dopisany wstecznie (dzień lekki, więc ciężką sesją nie jest).
  const dane = { ...puste(), wizyty: [wst(T1, 'pelna'), ciezka('2026-12-23', 1, { stan: 'niepelna', zr: 7, ws: 12 }), ciezka('2026-12-25', 0, { stan: 'niepelna', zr: 3, ws: 12 }), wst('2026-12-22', 'pelna')] };
  assert.deepEqual(liczbyTygodnia(plan, codzienny, dane, T1, T2, T1).ciezkie, { zrobione: 2, plan: 3 });
  // Do awansu poziomu liczy się co innego (tylko sesje w całości, z aplikacji); arkusz „Poziom planu” mówi to u siebie.
  assert.equal(przegladTygodnia(plan, codzienny, dane, 1).ciezkieZrobione, 0);
  // Tygodnie dawno przed startem planu liczą się po datach, a nie po numerze tygodnia.
  const u = { ...codzienny, dataStartu: '2027-01-18' };
  const wczesne = { ...puste(), wizyty: [ciezka(T1, 0), ciezka('2026-12-23', 1), ciezka('2026-12-25', 0)] };
  assert.deepEqual(liczbyTygodnia(plan, u, wczesne, T1, T2, T1).ciezkie, { zrobione: 3, plan: 3 });
  assert.deepEqual(liczbyTygodnia(plan, u, wczesne, T2, T3, T1).ciezkie, { zrobione: 0, plan: 3 });
});

test('numer tygodnia w check-inie jest taki jak na ekranie Dziś, także gdy plan 5–16 ruszył tydzień później', () => {
  // Plan 1–4 od 21.12, plan 5–16 od 25.01 (tydzień po kalendarzowym tygodniu 5).
  const u = { ...codzienny, plan516Start: '2027-01-25', plan516Tryb: '3x' }, o = { p516: plan516 };
  const l = liczbyTygodnia(plan, u, puste(), '2027-01-25', '2027-01-31', T1, o);
  assert.deepEqual([l.numer, l.plan516], [5, true]);
  assert.equal(stanCheckinu(u, puste(), '2027-01-31', T1, o).numer, 5);
  assert.match(tekstCheckinu(l, null), /^Check-in, tydzień 5 \(25–31\.01\.2027\)\n/);
  assert.match(tekstCheckinu(l, null), /sesje rdzenia: 0 z 3/, 'w planie 5–16 sesje nazywają się sesjami rdzenia');
  // Tydzień przed nim należy jeszcze do planu 1–4 i też jest kalendarzowym tygodniem 5.
  const przed = liczbyTygodnia(plan, u, puste(), T5, '2027-01-24', T1, o);
  assert.deepEqual([przed.numer, przed.plan516], [5, false]);
  assert.equal(stanCheckinu(codzienny, puste(), ND1, T1).numer, 1, 'bez planu 5–16 nic się nie zmienia');
  // Plan 5–16 wyłączony dwa tygodnie później: tydzień, w którym działał, zostaje tygodniem planu 5–16.
  const wpis = (od, start) => ({ od, wariant: 'codzienny', plan516Start: start, plan516Tryb: start ? '3x' : null, plan516Tryby: [] });
  const wylaczony = { ...codzienny, historiaPlanu: [wpis('0000-00-00', '2027-01-25'), wpis('2027-02-08', null)] };
  const dawny = liczbyTygodnia(plan, wylaczony, puste(), '2027-01-25', '2027-02-10', T1, o);
  assert.deepEqual([dawny.numer, dawny.plan516, dawny.ciezkie.plan], [5, true, 3]);
});

test('spięcia brzucha w check-inie: wariant z ciężkiej sesji i ostatnia taka wizyta w tygodniu', () => {
  const a1 = ciezka(T1, 0), a2 = ciezka('2026-12-25', 0), l1 = lekka('2026-12-22'), l2 = lekka('2026-12-26');
  const dane = { ...puste(), wizyty: [a1, a2, l1, l2], serie: [
    ...serie(a1.id, T1, 'T09', 'maszyna', [[30, 14, 3], [30, 13, 3]], 1), ...serie(a2.id, '2026-12-25', 'T09', 'maszyna', [[30, 15, 3], [32.5, 12, 3]], 10),
    ...serie(l1.id, '2026-12-22', 'T09', 'wyciag-kleczac', [[20, 12, 3]], 20), ...serie(l2.id, '2026-12-26', 'T09', 'wyciag-kleczac', [[20, 13, 3]], 30)] };
  const t = liczbyTygodnia(plan, codzienny, dane, T1, ND1, T1).t09;
  assert.deepEqual([t.wariant, t.obciazenie, t.powtorzenia], ['maszyna', 32.5, [15, 12]], 'ostatnia wizyta na maszynie, choć wyciąg był później');
});
