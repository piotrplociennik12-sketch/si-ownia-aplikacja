// Dane do wykresów w karcie Postęp: serie punktów, linie odniesienia i skale. Rysowanie jest w komponencie; tu są
// same liczby, żeby dało się je sprawdzić bez przeglądarki. Wartości masy i obwodów są przykładowe.
import test from 'node:test';
import assert from 'node:assert/strict';
import { plan, plan516, codzienny, podstawowy, puste, ciezka, lekka, ocena, serie } from './pomoc.mjs';
import { dodajDni } from '../../app/js/logika/czas.js';
import { zakresDni, seriaOcen, masaTygodniowo, pomiary, historiaCwiczenia, serieNaPartie, skala, osCzasu, pozycjaX, KLUCZOWE } from '../../app/js/logika/wykresy.js';
import { wariantGlowny, przyrostOdStartu } from '../../app/js/logika/progresja.js';
import { planWizyty } from '../../app/js/logika/sesja.js';
import { idSesji516, objetoscTygodnia } from '../../app/js/logika/plan516.js';

const T1 = '2026-12-21', ND1 = '2026-12-27', T2 = '2026-12-28', T5 = '2027-01-18';
const zMasa = (dzien, kg, o = 2, flaga = false) => ({ dzien, ocena: o, flaga, masa: kg });
/** Wizyta z pozycjami planu dnia (tak zapisuje ją aplikacja), żeby seria znała partię i zakres powtórzeń. */
function wizytaZPlanu(dzien, dane = puste(), ustawienia = codzienny, opcje = {}) {
  const p = planWizyty(plan, ustawienia, dane, dzien, opcje);
  return { id: 'w-' + dzien, dzien, sesja: p.sesjaId, rodzaj: p.typ, kolejka: p.kolejka, stan: 'pelna', plan: p.generacja, pozycje: p.pozycje, zr: 1, ws: 1, start: 1, koniec: 2 };
}
/** Serie jednej pozycji wizyty: [obciążenie, powtórzenia]. */
function seriePozycji(w, idCwiczenia, lista, jednostka = 'kg') {
  const i = w.pozycje.findIndex((c) => c.id === idCwiczenia), c = w.pozycje[i];
  return lista.map(([obciazenie, ileRazy], n) => ({ id: w.id + ':' + idCwiczenia + ':' + n, wizytaId: w.id, dzien: w.dzien, sesja: w.sesja, pozycja: i, cwiczenie: c.id, wariant: c.wariant, nr: n + 1,
    obciazenie, jednostka, powtorzenia: c.czas ? null : ileRazy, sekundy: c.czas ? ileRazy : null, rir: c.rir, czas: n + 1, plan: w.plan }));
}

test('zakres wykresów: 4 tygodnie, 12 tygodni albo od pierwszego zapisu', () => {
  const dane = { ...puste(), oceny: [ocena('2026-12-17', 2)], wizyty: [ciezka('2026-12-19', 0)], checkiny: [{ tydzien: '2026-12-14', talia: 80 }] };
  assert.deepEqual(zakresDni(dane, '2027-01-10', '4'), { od: '2026-12-14', do: '2027-01-10' });
  assert.deepEqual(zakresDni(dane, '2027-01-10', '12'), { od: '2026-10-19', do: '2027-01-10' });
  assert.deepEqual(zakresDni(dane, '2027-01-10', 'all'), { od: '2026-12-14', do: '2027-01-10' }, 'najwcześniejszy zapis: check-in tygodnia od 14.12');
  assert.deepEqual(zakresDni(puste(), '2027-01-10', 'all'), { od: '2027-01-10', do: '2027-01-10' }, 'bez danych zakres to dzisiejszy dzień');
  assert.deepEqual(zakresDni(dane, '2027-01-10', 'cokolwiek'), zakresDni(dane, '2027-01-10', '12'), 'nieznany zakres to 12 tygodni');
});

test('ocena poranna: punkty z zakresu, baza i progi z planu, dzień z objawami bez liczby też jest na wykresie', () => {
  const oceny = [ocena('2026-12-17', 2), ocena('2026-12-18', 3), ocena('2026-12-19', 2), ocena('2026-12-20', 2), ocena(T1, 4), { dzien: '2026-12-22', ocena: null, flaga: true }, ocena('2026-12-23', 6, true)];
  const s = seriaOcen(plan, { ...puste(), oceny }, '2026-12-19', '2026-12-23');
  assert.deepEqual(s.punkty, [{ dzien: '2026-12-19', ocena: 2, flaga: false }, { dzien: '2026-12-20', ocena: 2, flaga: false }, { dzien: T1, ocena: 4, flaga: false },
    { dzien: '2026-12-22', ocena: null, flaga: true }, { dzien: '2026-12-23', ocena: 6, flaga: true }]);
  // Baza: średnia z pierwszych czterech ocen (2, 3, 2, 2 → 2). Progi: baza + 2 i baza + 3.
  assert.equal(s.baza, 2);
  assert.deepEqual(s.progi, [{ y: 4, nazwa: 'baza + 2' }, { y: 5, nazwa: 'baza + 3' }]);
  // Zanim powstanie baza, progów nie ma.
  const bez = seriaOcen(plan, { ...puste(), oceny: oceny.slice(0, 2) }, '2026-12-01', '2026-12-31');
  assert.deepEqual([bez.punkty.length, bez.baza, bez.progi], [2, null, []]);
  // Wpis bez oceny i bez objawów (sama masa) nie jest punktem.
  const samaMasa = seriaOcen(plan, { ...puste(), oceny: [{ dzien: T1, ocena: null, flaga: false, masa: 72 }] }, T1, T1);
  assert.deepEqual(samaMasa.punkty, []);
});

test('masa: średnia tygodniowa z porannych pomiarów; talia, ramię i klatka z check-inów', () => {
  const oceny = [zMasa(T1, 72.0), zMasa('2026-12-23', 72.4), zMasa('2026-12-25', 72.8), ocena('2026-12-26', 2), zMasa(T2, 71.9), zMasa('2027-01-04', 71.4)];
  const dane = { ...puste(), oceny, checkiny: [{ tydzien: T1, talia: 80.5, ramie: 31, klatka: null }, { tydzien: T2, talia: 80, ramie: null, klatka: null }, { tydzien: '2027-01-04', talia: null, ramie: null, klatka: 96 }] };
  assert.deepEqual(masaTygodniowo(dane, T1, '2027-01-10'), [{ tydzien: T1, srednia: 72.4, pomiary: 3 }, { tydzien: T2, srednia: 71.9, pomiary: 1 }, { tydzien: '2027-01-04', srednia: 71.4, pomiary: 1 }]);
  // Zakres zaczynający się w środku tygodnia bierze cały ten tydzień: średnia tygodnia nie zależy od tego, skąd patrzymy.
  assert.deepEqual(masaTygodniowo(dane, '2026-12-24', '2026-12-30').map((x) => [x.tydzien, x.srednia]), [[T1, 72.4], [T2, 71.9]]);
  assert.deepEqual(masaTygodniowo(puste(), T1, T2), []);
  assert.deepEqual(pomiary(dane, 'talia', T1, '2027-01-10'), [{ tydzien: T1, wartosc: 80.5 }, { tydzien: T2, wartosc: 80 }]);
  assert.deepEqual(pomiary(dane, 'ramie', T1, '2027-01-10'), [{ tydzien: T1, wartosc: 31 }]);
  assert.deepEqual(pomiary(dane, 'klatka', T2, '2027-01-10'), [{ tydzien: '2027-01-04', wartosc: 96 }]);
  assert.deepEqual(pomiary({ ...puste(), checkiny: undefined }, 'talia', T1, T2), []);
});

test('historia ćwiczenia: sesja po sesji ciężar, powtórzenia i zakres z planu; wariant sprzętu z największą liczbą wizyt', () => {
  assert.deepEqual(KLUCZOWE, ['T01', 'T03', 'T04', 'T09']);
  const w1 = wizytaZPlanu(T1), w2 = wizytaZPlanu('2026-12-25', { ...puste(), wizyty: [ciezka(T1, 0), ciezka('2026-12-23', 1)] }), l1 = wizytaZPlanu('2026-12-22');
  assert.deepEqual([w1.sesja, w2.sesja, l1.sesja], ['CODZ_A', 'CODZ_A', 'CODZ_L1']);
  const dane = { ...puste(), wizyty: [w1, w2, l1], serie: [
    ...seriePozycji(w1, 'T01', [[37.5, 10], [37.5, 9]]), ...seriePozycji(w2, 'T01', [[40, 12], [40, 11]]),
    ...seriePozycji(w1, 'T09', [[30, 14], [30, 13]]), ...seriePozycji(w2, 'T09', [[30, 15], [30, 15]]), ...seriePozycji(l1, 'T09', [[20, 12]]),
  ] };
  const t01 = historiaCwiczenia(plan, dane, 'T01', T1, ND1);
  assert.deepEqual([t01.id, t01.wariant, t01.nazwa, t01.sprzet, t01.jednostka, t01.pominiete], ['T01', 'maszyna', 'Wyciskanie na maszynie', 'maszyna na stos', 'kg', 0]);
  assert.deepEqual(t01.sesje, [
    { dzien: T1, obciazenie: 37.5, powtorzenia: [10, 9], srednio: 9.5, sekundy: false, zakres: [8, 12], rir: [4, 4] },
    { dzien: '2026-12-25', obciazenie: 40, powtorzenia: [12, 11], srednio: 11.5, sekundy: false, zakres: [8, 12], rir: [4, 4] },
  ]);
  // T09: maszyna ma dwie wizyty, wyciąg jedną. Wykres idzie po maszynie.
  const t09 = historiaCwiczenia(plan, dane, 'T09', T1, ND1);
  assert.deepEqual([t09.wariant, t09.sesje.length, t09.sesje[1].srednio, t09.sesje[0].zakres], ['maszyna', 2, 15, [10, 15]]);
  // Zakres dat zawęża sesje, ale wybór wariantu patrzy na całą historię.
  assert.deepEqual(historiaCwiczenia(plan, dane, 'T09', '2026-12-24', ND1).sesje.map((s) => s.dzien), ['2026-12-25']);
  // Bez zapisanych serii nie ma czego rysować.
  assert.equal(historiaCwiczenia(plan, dane, 'T04', T1, ND1), null);
  assert.equal(historiaCwiczenia(plan, puste(), 'T01', T1, ND1), null);
  // Numer otworu zamiast kilogramów: sesje w innej jednostce niż ostatnia są pomijane i policzone.
  const mieszane = { ...dane, serie: [...seriePozycji(w1, 'T01', [[5, 10]], 'otwor'), ...seriePozycji(w2, 'T01', [[40, 12]])] };
  const m = historiaCwiczenia(plan, mieszane, 'T01', T1, ND1);
  assert.deepEqual([m.jednostka, m.sesje.length, m.pominiete], ['kg', 1, 1]);
  // Ćwiczenie na czas i bez obciążenia (deska bokiem z wizyty lekkiej).
  const deska = { ...puste(), wizyty: [l1], serie: seriePozycji(l1, 'T19', [[null, 25], [null, 30]], 'brak') };
  const d = historiaCwiczenia(plan, deska, 'T19', T1, ND1);
  assert.deepEqual([d.jednostka, d.sesje[0].obciazenie, d.sesje[0].powtorzenia, d.sesje[0].sekundy, d.sesje[0].srednio, d.sesje[0].zakres], ['brak', null, [25, 30], true, 27.5, [20, 40]]);
  // Seria bez rekordu wizyty (np. po usunięciu wizyty) nie wywraca wykresu: nie ma tylko zakresu z planu.
  const sierota = { ...puste(), serie: seriePozycji(w1, 'T01', [[40, 10]]) };
  assert.deepEqual(historiaCwiczenia(plan, sierota, 'T01', T1, ND1).sesje, [{ dzien: T1, obciazenie: 40, powtorzenia: [10], srednio: 10, sekundy: false, zakres: null, rir: [4] }]);
});

test('serie na partię w tygodniu: zrobione z zapisanych serii, plan z harmonogramu tygodnia na jego poziomie', () => {
  // Plan codzienny, tydzień 1, poziom 1: trzy ciężkie sesje z kolejki (A, B, A) i cztery wizyty lekkie (L1, L2, L1, L2).
  const p = serieNaPartie(plan, codzienny, puste(), T1);
  const oczekiwane = {};
  const dodaj = (dzien, dane) => { for (const c of planWizyty(plan, codzienny, dane, dzien, {}).pozycje) if (!c.opcja) oczekiwane[c.modul] = (oczekiwane[c.modul] || 0) + c.serie; };
  const kolejka = [];
  for (let i = 0; i < 7; i++) { const d = dodajDni(T1, i); dodaj(d, { ...puste(), wizyty: [...kolejka] }); if ([0, 2, 4].includes(i)) kolejka.push(ciezka(d, kolejka.length % 2)); }
  assert.deepEqual(Object.fromEntries(p.map((x) => [x.id, x.plan])), oczekiwane);
  assert.deepEqual(p.map((x) => x.id), ['M1', 'M2', 'M3', 'M4', 'M5', 'M6', 'M7'], 'kolejność partii jak w planie, bez rozgrzewki');
  assert.deepEqual(p.find((x) => x.id === 'M6'), { id: 'M6', nazwa: 'Brzuch', zrobione: 0, plan: oczekiwane.M6 });
  assert.ok(p.every((x) => x.zrobione === 0));
  // Zrobione serie liczą się z zapisu, po partii pozycji z wizyty.
  const w1 = wizytaZPlanu(T1), l1 = wizytaZPlanu('2026-12-22');
  const dane = { ...puste(), wizyty: [w1, l1], serie: [...seriePozycji(w1, 'T09', [[30, 14], [30, 13]]), ...seriePozycji(w1, 'T01', [[40, 10]]), ...seriePozycji(l1, 'T19', [[null, 25]], 'brak'),
    ...seriePozycji({ ...w1, id: 'stara', dzien: '2026-12-18' }, 'T01', [[40, 10]])] };
  const z = Object.fromEntries(serieNaPartie(plan, codzienny, dane, T1).map((x) => [x.id, x.zrobione]));
  assert.deepEqual([z.M6, z.M1, z.M2], [3, 1, 0], 'serie sprzed tygodnia się nie liczą');
  // Plan podstawowy ma inny rozkład: same trzy ciężkie sesje, bez wizyt lekkich.
  const pod = serieNaPartie(plan, podstawowy, puste(), T1);
  assert.ok(pod.find((x) => x.id === 'M6').plan < p.find((x) => x.id === 'M6').plan, 'w planie codziennym brzuch ma więcej serii');
  // Seria bez rekordu wizyty trafia do partii z planu ćwiczenia.
  const sierota = { ...puste(), serie: seriePozycji(w1, 'T01', [[40, 10]]) };
  assert.equal(serieNaPartie(plan, codzienny, sierota, T1).find((x) => x.id === 'M1').zrobione, 1);
});

test('serie na partię w planie 5–16: plan z tabeli objętości, zrobione po partii slotu', () => {
  const u = { ...codzienny, plan516Start: T5, plan516Tryb: '3x' }, o = { p516: plan516 };
  const p = serieNaPartie(plan, u, puste(), T5, o), tabela = objetoscTygodnia(plan516, '3x', 5);
  assert.deepEqual(Object.fromEntries(p.map((x) => [x.id, x.plan])), tabela);
  assert.ok(p.length >= 8 && p.every((x) => x.nazwa.charAt(0) === x.nazwa.charAt(0).toUpperCase()));
  const w = wizytaZPlanu(T5, puste(), u, o), brzuch = w.pozycje.find((c) => c.partia === 'brzuch');
  assert.equal(w.sesja, idSesji516('A'));
  const dane = { ...puste(), wizyty: [w], serie: seriePozycji(w, brzuch.id, [[30, 12], [30, 12]]) };
  assert.equal(serieNaPartie(plan, u, dane, T5, o).find((x) => x.id === 'brzuch').zrobione, 2);
});

test('skala osi: czyste liczby, zapas wokół danych, jeden punkt i same równe wartości', () => {
  assert.deepEqual(skala([72.4, 71.9, 71.4]), { min: 71, max: 72.5, znaczniki: [71, 71.5, 72, 72.5] });
  assert.deepEqual(skala([37.5, 40, 42.5, 102.5]), { min: 20, max: 120, znaczniki: [20, 40, 60, 80, 100, 120] });
  assert.deepEqual(skala([2, 3, 6], { od0: true, calkowite: true }), { min: 0, max: 6, znaczniki: [0, 2, 4, 6] });
  assert.deepEqual(skala([80]), { min: 79, max: 81, znaczniki: [79, 80, 81] }, 'jeden punkt dostaje zapas z obu stron');
  assert.deepEqual(skala([10, 10, 10], { calkowite: true }), { min: 9, max: 11, znaczniki: [9, 10, 11] });
  // Numery otworów (5 i 7): oś liczb całkowitych nie pokazuje połówek, a bez tej opcji krok wynosi pół.
  assert.deepEqual(skala([5, 7], { calkowite: true }), { min: 5, max: 7, znaczniki: [5, 6, 7] });
  assert.deepEqual(skala([5, 7]).znaczniki, [5, 5.5, 6, 6.5, 7]);
  assert.deepEqual(skala([0, 0], { od0: true, calkowite: true }), { min: 0, max: 1, znaczniki: [0, 1] });
  assert.deepEqual(skala([]), { min: 0, max: 1, znaczniki: [0, 1] });
  // Linie odniesienia wchodzą do zakresu osi razem z danymi.
  assert.deepEqual(skala([2, 3], { od0: true, calkowite: true, takze: [5] }), { min: 0, max: 6, znaczniki: [0, 2, 4, 6] });
  // Znaczników jest najwyżej sześć, także przy szerokim zakresie.
  for (const dane of [[1, 999], [0.1, 0.35], [55, 61.5], [3, 47]]) {
    const s = skala(dane);
    assert.ok(s.znaczniki.length >= 2 && s.znaczniki.length <= 6, JSON.stringify(s));
    assert.ok(s.min <= Math.min(...dane) && s.max >= Math.max(...dane), JSON.stringify(s));
    assert.deepEqual([s.znaczniki[0], s.znaczniki[s.znaczniki.length - 1]], [s.min, s.max]);
  }
});

test('skala z minimalną rozpiętością: mała zmiana nie wypełnia całej wysokości wykresu', () => {
  assert.deepEqual(skala([72.4, 71.9], { minRozpietosc: 4 }), { min: 70, max: 74, znaczniki: [70, 71, 72, 73, 74] });
  assert.deepEqual(skala([80], { minRozpietosc: 4 }), { min: 78, max: 82, znaczniki: [78, 79, 80, 81, 82] });
  // Dane szersze niż minimum zostają w całości na osi.
  const s = skala([70.4, 74.3], { minRozpietosc: 4 });
  assert.ok(s.min <= 70.4 && s.max >= 74.3 && s.znaczniki.length <= 6, JSON.stringify(s));
  assert.deepEqual(skala([72.4, 66.1], { minRozpietosc: 4 }), skala([72.4, 66.1]), 'przy większej rozpiętości nic się nie zmienia');
  // Z osią od zera minimum nie schodzi poniżej zera.
  assert.deepEqual(skala([1], { od0: true, calkowite: true, minRozpietosc: 4 }), { min: 0, max: 4, znaczniki: [0, 1, 2, 3, 4] });
});

test('oś czasu: poniedziałki z zakresu, najwyżej pięć znaczników; w krótkim zakresie pierwszy i ostatni dzień', () => {
  assert.deepEqual(osCzasu('2026-12-21', '2027-01-10'), [{ dzien: '2026-12-21', x: 0 }, { dzien: '2026-12-28', x: 0.35 }, { dzien: '2027-01-04', x: 0.7 }]);
  assert.deepEqual(osCzasu('2026-12-22', '2026-12-26'), [{ dzien: '2026-12-22', x: 0 }, { dzien: '2026-12-26', x: 1 }], 'bez dwóch poniedziałków w zakresie');
  assert.deepEqual(osCzasu('2026-12-22', '2026-12-29'), [{ dzien: '2026-12-22', x: 0 }, { dzien: '2026-12-29', x: 1 }], 'jeden poniedziałek to za mało');
  // Dwanaście tygodni: co trzeci poniedziałek, ostatni zawsze opisany.
  assert.deepEqual(osCzasu('2026-10-19', '2027-01-10').map((z) => z.dzien), ['2026-11-02', '2026-11-23', '2026-12-14', '2027-01-04']);
  assert.ok(osCzasu('2025-01-06', '2027-01-10').length <= 5);
  assert.deepEqual(osCzasu('2026-12-21', '2026-12-21'), [{ dzien: '2026-12-21', x: 0.5 }], 'jeden dzień stoi na środku');
  assert.deepEqual([pozycjaX('2026-12-21', '2026-12-21', '2026-12-31'), pozycjaX('2026-12-26', '2026-12-21', '2026-12-31'), pozycjaX('2026-12-31', '2026-12-21', '2026-12-31'), pozycjaX('2026-12-21', '2026-12-21', '2026-12-21')], [0, 0.5, 1, 0.5]);
});

test('serie na partię w tygodniu sprzed zmiany wariantu liczą się planem, który wtedy obowiązywał', () => {
  const wpis = (od, wariant) => ({ od, wariant, plan516Start: null, plan516Tryb: null, plan516Tryby: [] });
  const u = { ...codzienny, historiaPlanu: [wpis('0000-00-00', 'podstawowy'), wpis(T2, 'codzienny')] };
  assert.deepEqual(serieNaPartie(plan, u, puste(), T1), serieNaPartie(plan, podstawowy, puste(), T1));
  assert.deepEqual(serieNaPartie(plan, u, puste(), T2), serieNaPartie(plan, codzienny, puste(), T2));
});

test('historia ćwiczenia we wskazanym wariancie sprzętu; check-iny o złym kształcie nie trafiają na wykres', () => {
  const w1 = wizytaZPlanu(T1), l1 = wizytaZPlanu('2026-12-22');
  const dane = { ...puste(), wizyty: [w1, l1], serie: [...seriePozycji(w1, 'T09', [[30, 14]]), ...seriePozycji({ ...w1, id: 'w2', dzien: '2026-12-25' }, 'T09', [[30, 15]]), ...seriePozycji(l1, 'T09', [[20, 12]])] };
  assert.equal(historiaCwiczenia(plan, dane, 'T09', T1, ND1).wariant, 'maszyna');
  const wyciag = historiaCwiczenia(plan, dane, 'T09', T1, ND1, 'wyciag-kleczac');
  assert.deepEqual([wyciag.wariant, wyciag.nazwa, wyciag.sesje.length], ['wyciag-kleczac', 'Spięcia brzucha na wyciągu', 1]);
  assert.equal(historiaCwiczenia(plan, dane, 'T09', T1, ND1, 'nie-ma-takiego'), null);
  const zle = { ...puste(), checkiny: [{ tydzien: 1, talia: 80 }, null, { tydzien: '2026-12-21', talia: '80' }, { tydzien: '2026-12-28', talia: 79 }] };
  assert.deepEqual(pomiary(zle, 'talia', '2026-12-01', '2027-01-31'), [{ tydzien: '2026-12-28', wartosc: 79 }]);
  assert.deepEqual(zakresDni(zle, '2027-01-10', 'all'), { od: '2026-12-21', do: '2027-01-10' });
});

test('historia ćwiczenia: przy różnych ciężarach w jednej wizycie liczy się największy, a kolejność sesji idzie po dniach', () => {
  const w1 = wizytaZPlanu(T1), w2 = { ...w1, id: 'w-pozniej', dzien: '2026-12-25' };
  const dane = { ...puste(), wizyty: [w1, w2], serie: [...seriePozycji(w2, 'T01', [[40, 12], [42.5, 8]]), ...seriePozycji(w1, 'T01', [[35, 12], [37.5, 10], [37.5, 9]])] };
  const h = historiaCwiczenia(plan, dane, 'T01', T1, ND1);
  assert.deepEqual(h.sesje.map((s) => [s.dzien, s.obciazenie, s.powtorzenia, s.srednio]), [[T1, 37.5, [12, 10, 9], 10.3], ['2026-12-25', 42.5, [12, 8], 10]]);
});

test('wariant główny ćwiczenia: ten z ciężkich sesji, nawet gdy wizyt lekkich z innym wariantem jest więcej', () => {
  // Plan codzienny: spięcia brzucha na maszynie w Sesji A (dwa razy), na wyciągu w wizycie L1 (trzy razy).
  const a1 = wizytaZPlanu(T1), a2 = { ...a1, id: 'a2', dzien: '2026-12-25' };
  const l = ['2026-12-22', '2026-12-26', '2026-12-29'].map((d) => ({ ...wizytaZPlanu('2026-12-22'), id: 'l-' + d, dzien: d }));
  const dane = { ...puste(), wizyty: [a1, a2, ...l], serie: [...seriePozycji(a1, 'T09', [[30, 14]]), ...seriePozycji(a2, 'T09', [[32.5, 12]]), ...l.flatMap((w) => seriePozycji(w, 'T09', [[20, 12]]))] };
  assert.equal(wariantGlowny(dane, 'T09'), 'maszyna');
  const h = historiaCwiczenia(plan, dane, 'T09', T1, '2026-12-31');
  assert.deepEqual([h.wariant, h.nazwa, h.sesje.length], ['maszyna', 'Spięcia brzucha', 2]);
  // Dowód postępu w karcie Regularność idzie po tym samym wariancie, choć ostatnia wizyta była na wyciągu.
  assert.deepEqual(przyrostOdStartu(dane, 'T09'), { wariant: 'maszyna', od: 30, do: 32.5, roznica: 2.5, wizyt: 2 });
  // Ćwiczenie tylko z wizyt lekkich: wariant z największą liczbą wizyt, przy remisie ostatnio używany.
  const lekkie = { ...puste(), wizyty: l, serie: [...seriePozycji(l[0], 'T09', [[20, 12]]), ...seriePozycji(l[1], 'T09', [[20, 12]]), { ...seriePozycji(l[2], 'T09', [[25, 10]])[0], wariant: 'maszyna' }] };
  assert.equal(wariantGlowny(lekkie, 'T09'), 'wyciag-kleczac');
  assert.equal(wariantGlowny({ ...lekkie, serie: lekkie.serie.slice(1) }, 'T09'), 'maszyna', 'remis 1:1, ostatnio maszyna');
  // Seria bez rekordu wizyty nie jest „z ciężkiej sesji”; bez serii nie ma wariantu.
  assert.equal(wariantGlowny({ ...puste(), serie: seriePozycji(a1, 'T09', [[30, 14]]) }, 'T09'), 'maszyna');
  assert.equal(wariantGlowny(puste(), 'T09'), null);
});

test('serie na partię: plan liczy się od dnia instalacji aplikacji, a tydzień w całości sprzed niej nie ma planu', () => {
  const caly = serieNaPartie(plan, codzienny, puste(), T1);
  // Tydzień w całości sprzed aplikacji nie ma planu także wtedy, gdy plan 5–16 ustawiono z datą wsteczną.
  const wstecz = { ...codzienny, plan516Start: '2026-12-14', plan516Tryb: '3x' };
  assert.deepEqual(serieNaPartie(plan, wstecz, puste(), '2026-12-14', { p516: plan516, od: T1 }), []);
  assert.ok(serieNaPartie(plan, wstecz, puste(), '2026-12-14', { p516: plan516 }).length > 0, 'bez dnia instalacji tabela planu 5–16 jest');
  assert.deepEqual(serieNaPartie(plan, codzienny, puste(), T1, { od: T1 }), caly, 'instalacja w poniedziałek niczego nie zmienia');
  assert.deepEqual(serieNaPartie(plan, codzienny, puste(), T1, { od: '2026-12-01' }), caly);
  // Instalacja w środę: plan to środa–niedziela, czyli ciężka sesja A (pierwsza z kolejki), L2, ciężka B, L1, L2.
  const odSrody = serieNaPartie(plan, codzienny, puste(), T1, { od: '2026-12-23' }), oczekiwane = {};
  const dodaj = (dzien, dane) => { for (const c of planWizyty(plan, codzienny, dane, dzien, {}).pozycje) if (!c.opcja) oczekiwane[c.modul] = (oczekiwane[c.modul] || 0) + c.serie; };
  const kolejka = [];
  for (let i = 2; i < 7; i++) { const d = dodajDni(T1, i); dodaj(d, { ...puste(), wizyty: [...kolejka] }); if ([2, 4].includes(i)) kolejka.push(ciezka(d, kolejka.length % 2)); }
  assert.deepEqual(Object.fromEntries(odSrody.map((x) => [x.id, x.plan])), oczekiwane);
  assert.ok(odSrody.find((x) => x.id === 'M1').plan < caly.find((x) => x.id === 'M1').plan);
  // Tydzień, który skończył się przed instalacją: żadnego planu i żadnych wierszy.
  assert.deepEqual(serieNaPartie(plan, codzienny, puste(), T1, { od: T2 }), []);
});

test('serie na partię: poziom tygodnia i miejsce w kolejce biorą się z historii; plan podstawowy ma we wtorek Dom D od poziomu 3', () => {
  // Tydzień 2 po pełnym tygodniu 1 (A, B, A): poziom 2, a kolejka zaczyna od B.
  const t1 = [ciezka(T1, 0), ciezka('2026-12-23', 1), ciezka('2026-12-25', 0)], dane1 = { ...puste(), wizyty: t1 };
  const zSilnika = (u, dane, pon) => {
    const suma = {}, zrobione = [...dane.wizyty];
    for (let i = 0; i < 7; i++) {
      const d = dodajDni(pon, i), p = planWizyty(plan, u, { ...dane, wizyty: zrobione }, d, {});
      for (const c of p.pozycje) if (!c.opcja) suma[c.modul] = (suma[c.modul] || 0) + c.serie;
      if (p.kolejka != null && p.typ === 'ciezka') zrobione.push(ciezka(d, p.kolejka));
    }
    return suma;
  };
  const t2 = Object.fromEntries(serieNaPartie(plan, codzienny, dane1, T2).map((x) => [x.id, x.plan]));
  assert.deepEqual(t2, zSilnika(codzienny, dane1, T2));
  assert.notDeepEqual(t2, Object.fromEntries(serieNaPartie(plan, codzienny, puste(), T2).map((x) => [x.id, x.plan])), 'poziom 2 i kolejka od B dają inny plan niż poziom 1 od A');
  // Plan podstawowy, tydzień 3 po dwóch pełnych tygodniach: poziom 3, więc wtorek to domyślnie Dom D (bez pozycji opcjonalnej).
  const pon = (t, dni) => dni.map((d, i) => ciezka(dodajDni(t, d), i % 2));
  const dwa = { ...puste(), wizyty: [...pon(T1, [0, 3, 5]), ...pon(T2, [0, 3, 5])] }, T3 = '2027-01-04';
  const t3 = Object.fromEntries(serieNaPartie(plan, podstawowy, dwa, T3).map((x) => [x.id, x.plan]));
  assert.deepEqual(t3, zSilnika(podstawowy, dwa, T3));
  const bezDomu = Object.fromEntries(serieNaPartie(plan, podstawowy, puste(), T3).map((x) => [x.id, x.plan]));
  assert.ok(t3.M1 > bezDomu.M1, 'Dom D dokłada serie klatki: ' + t3.M1 + ' wobec ' + bezDomu.M1);
});
