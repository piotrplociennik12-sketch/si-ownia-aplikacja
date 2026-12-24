// Przegląd po 2 i 4 tygodniach: liczby z okresu obok reguł z dokumentów planu. Aplikacja sama sprawdza tylko reguły
// o jednoznacznym warunku (objawy po wysiłku, liczba wizyt albo sesji); reszta zostaje do oceny właściciela.
// Wartości masy i obwodów są przykładowe.
import test from 'node:test';
import assert from 'node:assert/strict';
import { plan, plan516, codzienny, podstawowy, puste, ciezka, lekka, ocena, serie } from './pomoc.mjs';
import { dodajDni } from '../../app/js/logika/czas.js';
import { tydzienOdniesienia, przegladOkresu, tekstPrzegladu, przegladWypada } from '../../app/js/logika/przeglad.js';
import { liczbyTygodnia } from '../../app/js/logika/checkin.js';

const T1 = '2026-12-21', ND1 = '2026-12-27', T2 = '2026-12-28', ND2 = '2027-01-03', T3 = '2027-01-04', T4 = '2027-01-11', T5 = '2027-01-18';
const LEKKIE = { 1: 'CODZ_L1', 3: 'CODZ_L2', 5: 'CODZ_L1', 6: 'CODZ_L2' };
/** Wizyty tygodnia planu codziennego w podanych dniach (0 = poniedziałek): ciężkie w poniedziałek, środę i piątek, lekkie w pozostałe. */
function tydzienWizyt(pon, dni) { return dni.map((d) => ([0, 2, 4].includes(d) ? ciezka(dodajDni(pon, d), d === 2 ? 1 : 0) : lekka(dodajDni(pon, d), LEKKIE[d]))); }
const BAZA = ['2026-12-17', '2026-12-18', '2026-12-19', '2026-12-20'].map((d) => ocena(d, 2));
const zMasa = (dzien, kg, o = 2, flaga = false) => ({ dzien, ocena: o, flaga, masa: kg });
const stany = (p) => p.reguly.map((r) => r.stan);

test('reguły przeglądu w danych planu: siedem w planie codziennym, sześć w podstawowym, bez danych o właścicielu', () => {
  const r = plan.reguly.przeglad;
  assert.deepEqual([r.poTygodniach, r.codzienny.length, r.podstawowy.length], [[2, 4], 7, 6]);
  assert.deepEqual(r.codzienny.map((x) => x.warunek || null), [null, 'flaga', 'wizyty', null, null, null, null]);
  assert.deepEqual(r.podstawowy.map((x) => x.warunek || null), [null, 'flaga', 'ciezkie', null, null, null]);
  assert.deepEqual([r.codzienny[2].prog, r.codzienny[2].tygodni, r.podstawowy[2].prog, r.podstawowy[2].tygodni], [5, 2, 2, 2]);
  // Repozytorium jest publiczne: reguła o masie mówi ogólnie „masa spada”, bez słowa, które opisywałoby czyjąś historię.
  for (const x of [...r.codzienny, ...r.podstawowy]) assert.doesNotMatch(x.obserwacja + ' ' + x.dzialanie, /dalej|nadal|wciąż/);
});

test('tydzień odniesienia: w niedzielę bieżący, w pozostałe dni ostatni zakończony', () => {
  assert.equal(tydzienOdniesienia(ND2), T2);
  assert.equal(tydzienOdniesienia(T3), T2);
  assert.equal(tydzienOdniesienia('2027-01-09'), T2, 'sobota tygodnia 3: ostatni zakończony to tydzień 2');
  assert.equal(tydzienOdniesienia('2027-01-10'), T3);
});

test('za wcześnie na przegląd, okres krótszy niż zamówiony i plan 5–16', () => {
  assert.deepEqual(przegladOkresu(plan, codzienny, puste(), 2, '2026-12-23', T1), { brak: 'za-wczesnie' });
  assert.deepEqual(przegladOkresu(plan, codzienny, puste(), 2, '2026-12-20', '2026-12-16'), { brak: 'za-wczesnie' }, 'rozruch');
  // Niedziela tygodnia 1: jest jeden tydzień, więc przegląd obejmuje tylko jego, a reguła o dwóch tygodniach czeka.
  const p = przegladOkresu(plan, codzienny, { ...puste(), wizyty: tydzienWizyt(T1, [0, 1, 2, 3, 4, 5, 6]) }, 2, ND1, T1);
  assert.deepEqual([p.ile, p.okres, p.niepelny], [2, { od: T1, do: ND1, numery: [1] }, true]);
  assert.deepEqual([p.reguly[2].stan, p.reguly[2].zDanych], ['brak-danych', 'Za wcześnie: ta reguła potrzebuje 2 tygodni planu.']);
  // Tydzień sprzed instalacji aplikacji nie wchodzi do okresu.
  const pozny = przegladOkresu(plan, codzienny, puste(), 4, T3, T2);
  assert.deepEqual([pozny.okres.numery, pozny.niepelny], [[2], true]);
  // Plan 5–16 nie ma przeglądu po 2 i 4 tygodniach: to reguły planu na tygodnie 1–4.
  const u = { ...codzienny, plan516Start: T5, plan516Tryb: '3x' };
  assert.equal(przegladOkresu(plan, u, puste(), 2, T5, T1, { p516: plan516 }).brak, undefined, 'tydzień 4 kończy się przed planem 5–16');
  // Po starcie planu 5–16 przegląd nie znika: obejmuje ostatnie tygodnie planu 1–4 i mówi, że ten plan się skończył.
  const po = przegladOkresu(plan, u, puste(), 4, dodajDni(T5, 20), T1, { p516: plan516 });
  assert.deepEqual([po.okres, po.poPlanie], [{ od: T1, do: '2027-01-17', numery: [1, 2, 3, 4] }, true]);
  assert.equal(przegladOkresu(plan, u, puste(), 2, T3, T1, { p516: plan516 }).poPlanie, false);
  // Gdy plan 5–16 ruszył od razu, planu 1–4 w ogóle nie było i przeglądu nie ma.
  assert.deepEqual(przegladOkresu(plan, { ...codzienny, plan516Start: T1, plan516Tryb: '3x' }, puste(), 2, T3, T1, { p516: plan516 }), { brak: 'plan-5-16' });
});

test('dwa tygodnie planu codziennego: liczby tydzień po tygodniu, ćwiczenia, masa, talia i reguły sprawdzone z liczb', () => {
  const w1 = tydzienWizyt(T1, [0, 1, 2, 3, 5]), w2 = tydzienWizyt(T2, [0, 1, 2, 3, 4, 5, 6]);
  const dane = { ...puste(), wizyty: [...w1, ...w2],
    serie: [...serie(w1[0].id, T1, 'T01', 'maszyna', [[37.5, 10, 4], [37.5, 9, 4]], 1), ...serie(w2[0].id, T2, 'T01', 'maszyna', [[40, 12, 4], [40, 11, 4]], 10), ...serie(w2[4].id, '2027-01-01', 'T01', 'maszyna', [[40, 12, 3], [40, 12, 3]], 20),
      ...serie(w1[0].id, T1, 'T09', 'maszyna', [[30, 14, 3]], 30), ...serie(w2[1].id, '2026-12-29', 'T10', 'podpor', [[null, 8, 3], [null, 7, 3]], 40)],
    oceny: [...BAZA, zMasa(T1, 72.0, 3), zMasa('2026-12-23', 72.4, 4), zMasa('2026-12-25', 72.8, 2), zMasa('2026-12-30', 71.9, 3)],
    checkiny: [{ tydzien: T1, talia: 80.5 }, { tydzien: T2, talia: 80 }] };
  const p = przegladOkresu(plan, codzienny, dane, 2, T3, T1);
  assert.deepEqual([p.ile, p.okres, p.niepelny, p.wariant], [2, { od: T1, do: ND2, numery: [1, 2] }, false, 'codzienny']);
  assert.deepEqual(p.tygodnie.map((t) => [t.numer, t.wizyty, t.ciezkie, t.ocena.najwyzsza, t.ocena.flagi, t.masa.srednia, t.talia]),
    [[1, { zaliczone: 5, planowe: 7 }, { zrobione: 2, plan: 3 }, 4, 0, 72.4, 80.5], [2, { zaliczone: 7, planowe: 7 }, { zrobione: 3, plan: 3 }, 3, 0, 71.9, 80]]);
  // Liczby tygodnia są tymi samymi liczbami co w check-inie.
  assert.deepEqual(p.tygodnie[0].wizyty, liczbyTygodnia(plan, codzienny, dane, T1, T3, T1).wizyty);
  assert.deepEqual(p.cwiczenia, [
    { id: 'T01', nazwa: 'Wyciskanie na maszynie', sesji: 3, pierwsza: { dzien: T1, wynik: '37,5 kg × 10, 9' }, ostatnia: { dzien: '2027-01-01', wynik: '40 kg × 12, 12' } },
    { id: 'T03', nazwa: 'Ściąganie drążka', sesji: 0, pierwsza: null, ostatnia: null },
    { id: 'T04', nazwa: 'Wiosłowanie siedząc', sesji: 0, pierwsza: null, ostatnia: null },
    { id: 'T09', nazwa: 'Spięcia brzucha', sesji: 1, pierwsza: { dzien: T1, wynik: '30 kg × 14' }, ostatnia: { dzien: T1, wynik: '30 kg × 14' } },
    { id: 'T10', nazwa: 'Unoszenie kolan w podporze', sesji: 1, pierwsza: { dzien: '2026-12-29', wynik: '8, 7' }, ostatnia: { dzien: '2026-12-29', wynik: '8, 7' } },
  ]);
  assert.deepEqual(p.masa, { od: { tydzien: T1, srednia: 72.4 }, do: { tydzien: T2, srednia: 71.9 } });
  assert.deepEqual(p.talia, { od: { tydzien: T1, wartosc: 80.5 }, do: { tydzien: T2, wartosc: 80 } });
  // Reguły: dwie sprawdzone z liczb, pięć do oceny właściciela. Kolejność i treść jak w dokumencie planu.
  assert.deepEqual(stany(p), [null, 'nie-dotyczy', 'nie-dotyczy', null, null, null, null]);
  assert.equal(p.reguly[1].zDanych, 'W tym okresie nie zaznaczono objawów po wysiłku.');
  assert.equal(p.reguly[2].zDanych, 'Nie było dwóch tygodni z rzędu poniżej 5 zaliczonych dni (było: 5 i 7).');
  assert.deepEqual(p.reguly.map((r) => r.obserwacja), plan.reguly.przeglad.codzienny.map((r) => r.obserwacja));
  assert.equal(p.reguly[6].dzialanie, 'Sprawdzamy technikę i przerwy albo zamieniamy je na odpowiednik z modułu');
  assert.equal(p.reguly[0].zDanych, null);
});

test('objawy po wysiłku w okresie: reguła dotyczy, z datami i z tym, co aplikacja robi po objawach sama', () => {
  const dane = { ...puste(), wizyty: [...tydzienWizyt(T1, [0, 1, 2, 3, 4, 5, 6]), ...tydzienWizyt(T2, [0, 1, 2, 3, 4, 5, 6])],
    oceny: [...BAZA, ocena('2026-12-20', 5, true), ocena('2026-12-29', 6, true), { dzien: '2027-01-02', ocena: null, flaga: true }, ocena('2027-01-04', 7, true)] };
  const p = przegladOkresu(plan, codzienny, dane, 2, T3, T1);
  assert.deepEqual([p.reguly[1].stan, p.reguly[1].zDanych], ['dotyczy', 'Dni z objawami po wysiłku w tym okresie: 2 (29.12, 2.01).']);
  assert.equal(p.reguly[1].uwaga, 'W aplikacji po objawach wizyty lekkie są skrócone przez 4 dni, a kolejny tydzień powtarza poziom planu.');
  assert.deepEqual(p.tygodnie.map((t) => t.ocena.flagi), [0, 2], 'dni spoza okresu się nie liczą');
  const jeden = przegladOkresu(plan, codzienny, { ...dane, oceny: [ocena('2026-12-29', 6, true)] }, 2, T3, T1);
  assert.equal(jeden.reguly[1].zDanych, 'Dni z objawami po wysiłku w tym okresie: 1 (29.12).');
  // Plan podstawowy nie ma wizyt lekkich, więc zdanie o aplikacji mówi tylko o poziomie.
  const pod = przegladOkresu(plan, podstawowy, { ...puste(), oceny: [ocena('2026-12-29', 6, true)] }, 2, T3, T1);
  assert.deepEqual([pod.reguly[1].stan, pod.reguly[1].uwaga], ['dotyczy', 'W aplikacji po objawach kolejny tydzień powtarza poziom planu.']);
  assert.equal(pod.reguly[1].dzialanie, 'Powtarzamy ostatni tydzień bez pogorszenia; ewentualnie 2 sesje zamiast 3');
  assert.equal(p.reguly[2].uwaga, undefined);
});

test('za mało wizyt: reguła dotyczy dopiero przy dwóch tygodniach z rzędu poniżej progu', () => {
  const wTygodniach = (...ile) => ({ ...puste(), wizyty: ile.flatMap((n, i) => tydzienWizyt(dodajDni(T1, 7 * i), [0, 1, 2, 3, 4, 5, 6].slice(0, n))) });
  let p = przegladOkresu(plan, codzienny, wTygodniach(3, 4), 2, T3, T1);
  assert.deepEqual([p.reguly[2].stan, p.reguly[2].zDanych], ['dotyczy', 'Tygodnie 1 i 2 miały mniej niż 5 zaliczonych dni (3 i 4).']);
  p = przegladOkresu(plan, codzienny, wTygodniach(3, 7), 2, T3, T1);
  assert.deepEqual([p.reguly[2].stan, p.reguly[2].zDanych], ['nie-dotyczy', 'Nie było dwóch tygodni z rzędu poniżej 5 zaliczonych dni (było: 3 i 7).']);
  // Cztery tygodnie: wystarczy jedna para kolejnych tygodni poniżej progu.
  p = przegladOkresu(plan, codzienny, wTygodniach(7, 4, 3, 7), 4, T5, T1);
  assert.deepEqual([p.okres.numery, p.reguly[2].stan, p.reguly[2].zDanych], [[1, 2, 3, 4], 'dotyczy', 'Tygodnie 2 i 3 miały mniej niż 5 zaliczonych dni (4 i 3).']);
  p = przegladOkresu(plan, codzienny, wTygodniach(4, 7, 4, 7), 4, T5, T1);
  assert.deepEqual([p.reguly[2].stan, p.reguly[2].zDanych], ['nie-dotyczy', 'Nie było dwóch tygodni z rzędu poniżej 5 zaliczonych dni (było: 4, 7, 4 i 7).']);
  // Niedziela, dzisiejszy dzień jeszcze otwarty: gdy to on rozstrzyga, aplikacja nie zgaduje.
  p = przegladOkresu(plan, codzienny, wTygodniach(3, 4), 2, ND2, T1);
  assert.deepEqual([p.tygodnie[1].wizyty.zaliczone, p.tygodnie[1].otwarte, p.reguly[2].stan], [4, 1, 'brak-danych']);
  assert.equal(p.reguly[2].zDanych, 'Rozstrzygnie się po dzisiejszym dniu: w tym tygodniu jest 4, a próg to 5.');
  // Tekst do skopiowania mówi przy takim tygodniu, że dzisiejszy dzień jest jeszcze otwarty; przy zamkniętym nie.
  assert.match(tekstPrzegladu(p), /\nTydzień 2 \(dzisiejszy dzień jeszcze otwarty\): zaliczone dni 4 z 7, /);
  assert.match(tekstPrzegladu(p), /\nTydzień 1: zaliczone dni /);
  p = przegladOkresu(plan, codzienny, wTygodniach(3, 3), 2, ND2, T1);
  assert.equal(p.reguly[2].stan, 'dotyczy', 'nawet z dzisiejszą wizytą tydzień zostaje poniżej progu');
  p = przegladOkresu(plan, codzienny, wTygodniach(3, 5), 2, ND2, T1);
  assert.equal(p.reguly[2].stan, 'nie-dotyczy');
});

test('plan podstawowy: reguła liczy ciężkie sesje, próg 2 z 3', () => {
  const sesje = (pon, dni) => dni.map((d) => ciezka(dodajDni(pon, d), 0));
  let p = przegladOkresu(plan, podstawowy, { ...puste(), wizyty: [...sesje(T1, [0]), ...sesje(T2, [3])] }, 2, T3, T1);
  assert.equal(p.wariant, 'podstawowy');
  assert.deepEqual(stany(p), [null, 'nie-dotyczy', 'dotyczy', null, null, null]);
  assert.equal(p.reguly[2].zDanych, 'Tygodnie 1 i 2 miały mniej niż 2 ciężkie sesje (1 i 1).');
  p = przegladOkresu(plan, podstawowy, { ...puste(), wizyty: [...sesje(T1, [0, 3]), ...sesje(T2, [3])] }, 2, T3, T1);
  assert.deepEqual([p.reguly[2].stan, p.reguly[2].zDanych], ['nie-dotyczy', 'Nie było dwóch tygodni z rzędu poniżej 2 ciężkich sesji (było: 2 i 1).']);
  // Niedziela planu podstawowego to dzień do wyboru (walking pad albo wolne), ale ciężką sesję da się w nim zrobić:
  // dopóki jest otwarta, tydzień z jedną sesją nie jest jeszcze „pewnie poniżej progu”.
  p = przegladOkresu(plan, podstawowy, { ...puste(), wizyty: [...sesje(T1, [0]), ...sesje(T2, [3])] }, 2, ND2, T1);
  assert.deepEqual([p.tygodnie[1].otwarte, p.reguly[2].stan, p.reguly[2].zDanych], [1, 'brak-danych', 'Rozstrzygnie się po dzisiejszym dniu: w tym tygodniu jest 1, a próg to 2.']);
});

test('kiedy przegląd wypada: w oknie check-inu tygodnia 2 i 4 planu na tygodnie 1–4', () => {
  assert.equal(przegladWypada(plan, codzienny, ND2), 2);
  assert.equal(przegladWypada(plan, codzienny, T3), 2, 'poniedziałek po tygodniu 2');
  assert.equal(przegladWypada(plan, codzienny, '2027-01-06'), 2, 'środa: ostatni dzień zapasu');
  assert.equal(przegladWypada(plan, codzienny, '2027-01-07'), null);
  assert.equal(przegladWypada(plan, codzienny, ND1), null, 'po tygodniu 1 przeglądu nie ma');
  assert.equal(przegladWypada(plan, codzienny, '2027-01-17'), 4);
  assert.equal(przegladWypada(plan, codzienny, dodajDni(T5, 6)), null, 'po tygodniu 5 już nie');
  assert.equal(przegladWypada(plan, { ...codzienny, plan516Start: T3, plan516Tryb: '3x' }, '2027-01-17', { p516: plan516 }), null, 'w planie 5–16 nie wypada');
});

test('tekst przeglądu do skopiowania: tygodnie, ćwiczenia, masa, talia i reguły sprawdzone z liczb', () => {
  const w1 = tydzienWizyt(T1, [0, 1, 2, 3, 5]), w2 = tydzienWizyt(T2, [0, 1, 2, 3, 4, 5, 6]);
  const dane = { ...puste(), wizyty: [...w1, ...w2],
    serie: [...serie(w1[0].id, T1, 'T01', 'maszyna', [[37.5, 10, 4], [37.5, 9, 4]], 1), ...serie(w2[4].id, '2027-01-01', 'T01', 'maszyna', [[40, 12, 3], [40, 12, 3]], 20), ...serie(w1[0].id, T1, 'T09', 'maszyna', [[30, 14, 3]], 30)],
    oceny: [...BAZA, zMasa(T1, 72.0, 3), zMasa('2026-12-23', 72.4, 4), zMasa('2026-12-25', 72.8, 2), zMasa('2026-12-30', 71.9, 3)],
    checkiny: [{ tydzien: T1, talia: 80.5 }, { tydzien: T2, talia: 80 }] };
  assert.equal(tekstPrzegladu(przegladOkresu(plan, codzienny, dane, 2, T3, T1)), [
    'Przegląd po 2 tygodniach: tygodnie 1–2 (21.12.2026–3.01.2027)',
    'Tydzień 1: zaliczone dni 5 z 7, ciężkie sesje 2 z 3, najwyższa ocena 4 (baza 2), dni z objawami 0, średnia masa 72,4 kg, talia 80,5 cm',
    'Tydzień 2: zaliczone dni 7 z 7, ciężkie sesje 3 z 3, najwyższa ocena 3 (baza 2), dni z objawami 0, średnia masa 71,9 kg, talia 80 cm',
    'Ćwiczenia (pierwsza i ostatnia wizyta w okresie):',
    '- Wyciskanie na maszynie: 37,5 kg × 10, 9 (21.12) → 40 kg × 12, 12 (1.01)',
    '- Ściąganie drążka: brak wizyt',
    '- Wiosłowanie siedząc: brak wizyt',
    '- Spięcia brzucha: 30 kg × 14 (21.12), jedna wizyta',
    '- Unoszenie kolan w podporze: brak wizyt',
    'Masa, średnia tygodniowa: 72,4 kg → 71,9 kg',
    'Talia: 80,5 cm → 80 cm',
    'Reguły sprawdzone z liczb:',
    '- Pogorszenie po wysiłku co najmniej raz: nie dotyczy. W tym okresie nie zaznaczono objawów po wysiłku.',
    '- Zrobione mniej niż 5 z 7 wizyt przez 2 tygodnie: nie dotyczy. Nie było dwóch tygodni z rzędu poniżej 5 zaliczonych dni (było: 5 i 7).',
  ].join('\n'));
  // Braki: bez ocen, bez masy i talii, jeden tydzień.
  const pusty = tekstPrzegladu(przegladOkresu(plan, codzienny, puste(), 2, ND1, T1));
  assert.match(pusty, /^Przegląd po 2 tygodniach: tydzień 1 \(21–27\.12\.2026\)\nTydzień 1 \(dzisiejszy dzień jeszcze otwarty\): zaliczone dni 0 z 7, ciężkie sesje 0 z 3, najwyższa ocena brak, dni z objawami 0, średnia masa brak, talia brak\n/);
  assert.match(pusty, /\nMasa, średnia tygodniowa: brak pomiarów\nTalia: brak pomiarów\n/);
  assert.match(pusty, /- Zrobione mniej niż 5 z 7 wizyt przez 2 tygodnie: nierozstrzygnięte\. Za wcześnie: ta reguła potrzebuje 2 tygodni planu\.$/);
});

test('reguła o wizytach zostaje nierozstrzygnięta, gdy liczby nie pozwalają jej uczciwie sprawdzić', () => {
  const wTygodniach = (...ile) => ({ ...puste(), wizyty: ile.flatMap((n, i) => tydzienWizyt(dodajDni(T1, 7 * i), [0, 1, 2, 3, 4, 5, 6].slice(0, n))) });
  // Zmiana wariantu w okresie: tydzień 1 w planie podstawowym, tydzień 2 w codziennym. Reguły planu codziennego nie
  // wolno przykładać do tygodnia planu podstawowego.
  const wpis = (od, wariant) => ({ od, wariant, plan516Start: null, plan516Tryb: null, plan516Tryby: [] });
  const zmiana = { ...codzienny, historiaPlanu: [wpis('0000-00-00', 'podstawowy'), wpis(T2, 'codzienny')] };
  let p = przegladOkresu(plan, zmiana, wTygodniach(3, 3), 2, T3, T1);
  assert.deepEqual([p.wariant, p.reguly[2].stan, p.reguly[2].zDanych], ['codzienny', 'brak-danych', 'W tym okresie zmienił się wariant planu, więc tej reguły nie da się sprawdzić z samych liczb.']);
  // Tydzień, w którym aplikacja zaczęła działać w środku: cztery dni z czterech możliwych to nie „mniej niż 5 z 7”.
  const odCzwartku = { ...puste(), wizyty: [...tydzienWizyt(T1, [3, 4, 5, 6]), ...tydzienWizyt(T2, [0, 1, 2, 3])] };
  p = przegladOkresu(plan, codzienny, odCzwartku, 2, T3, '2026-12-24');
  assert.deepEqual([p.tygodnie[0].wizyty, p.tygodnie[0].odDnia], [{ zaliczone: 4, planowe: 4 }, '2026-12-24']);
  assert.deepEqual([p.reguly[2].stan, p.reguly[2].zDanych], ['brak-danych', 'Tydzień 1 aplikacja liczy dopiero od 24.12, więc tej reguły nie da się sprawdzić z samych liczb.']);
  assert.match(tekstPrzegladu(p), /\nTydzień 1 \(aplikacja liczy od 24\.12\): zaliczone dni 4 z 4, /);
  // Niedziela zaznaczona jako dzień wolny jest nadal dniem, w którym wizyta się liczy: reguła czeka do końca dnia.
  p = przegladOkresu(plan, { ...codzienny, dniWolne: [ND2] }, wTygodniach(3, 4), 2, ND2, T1);
  assert.deepEqual([p.tygodnie[1].otwarte, p.reguly[2].stan], [1, 'brak-danych']);
  // Zaplanowane dni wolne w tygodniu poniżej progu są nazwane przy werdykcie.
  const wolne = { ...codzienny, dniWolne: ['2026-12-24', '2026-12-25', '2026-12-26'] };
  p = przegladOkresu(plan, wolne, wTygodniach(3, 4), 2, T3, T1);
  assert.deepEqual([p.tygodnie[0].wolne, p.tygodnie[1].wolne, p.reguly[2].stan], [3, 0, 'dotyczy']);
  assert.equal(p.reguly[2].zDanych, 'Tygodnie 1 i 2 miały mniej niż 5 zaliczonych dni (3 i 4). Zaplanowane dni wolne w tych tygodniach: 3 i 0.');
});

test('plan podstawowy: ciężka sesja dopisana wstecznie liczy się do reguły tak jak do tygodnia ukończonego', () => {
  const wst = (dzien) => ({ id: 'wst-' + dzien, dzien, wsteczny: true, stan: 'pelna', rodzaj: 'wsteczny', kolejka: null, zr: 0, ws: 0 });
  // Dwa tygodnie po dwie ciężkie sesje, z których jedna w każdym tygodniu jest dopisana wstecznie (poniedziałek i czwartek to dni ciężkie).
  const dane = { ...puste(), wizyty: [ciezka(T1, 0), wst('2026-12-24'), ciezka(T2, 0), wst('2026-12-31')] };
  const p = przegladOkresu(plan, podstawowy, dane, 2, T3, T1);
  assert.deepEqual(p.tygodnie.map((t) => t.ciezkie.zrobione), [2, 2]);
  assert.deepEqual([p.reguly[2].stan, p.reguly[2].zDanych], ['nie-dotyczy', 'Nie było dwóch tygodni z rzędu poniżej 2 ciężkich sesji (było: 2 i 2).']);
});
