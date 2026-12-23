// Testy silnika planu. Uruchom: node --test test/logika/
// Każda reguła planu i każde kryterium liczbowe ze specyfikacji (docs/SPEC.md, sekcja 7) ma tu swoje sprawdzenie.
import test from 'node:test';
import assert from 'node:assert/strict';
import { plan, codzienny, podstawowy, puste, ciezka, lekka, ocena, serie, pelnyTydzienCodzienny } from './pomoc.mjs';
import { dzienPlanu, tydzienPlanu, dzienTygodnia, dodajDni, roznicaDni, poniedzialek, czyDzien, minutyDnia, minutyDniaPlanu } from '../../app/js/logika/czas.js';
import { dzienWPlanie, poziomTygodnia, przegladTygodnia, pozycjaWKolejce, nastepnyDzienCiezki } from '../../app/js/logika/harmonogram.js';
import { bazaOceny, korektaDnia } from '../../app/js/logika/korekty.js';
import { planWizyty, pozycjeSesji, sesjaPoId, sumaSerii } from '../../app/js/logika/sesja.js';
import { zamienniki, pozycjaZamiennika } from '../../app/js/logika/zamienniki.js';
import { ostatnieSerie, warunekProgresji, wartosciStartowe } from '../../app/js/logika/progresja.js';
import { odm, ile, SERIA, godzina, minutyZ, przerwaTxt, liczba } from '../../app/js/logika/tekst.js';

const lokalnie = (r, m, d, g, min = 0) => new Date(r, m - 1, d, g, min);

test('doba planu kończy się o 4:00', () => {
  assert.equal(dzienPlanu(lokalnie(2026, 12, 17, 3, 59)), '2026-12-16');
  assert.equal(dzienPlanu(lokalnie(2026, 12, 17, 4, 0)), '2026-12-17');
  assert.equal(dzienPlanu(lokalnie(2026, 12, 16, 23, 30)), '2026-12-16');
  assert.equal(dzienPlanu(lokalnie(2027, 1, 1, 0, 30)), '2026-12-31');
});

test('godziny po północy liczą się w dobie planu dalej, a nie od zera', () => {
  // 3:01 w nocy z czwartku na piątek to wciąż czwartek planu: od jego północy minęło 27 h 1 min.
  assert.equal(minutyDniaPlanu(minutyDnia(lokalnie(2026, 12, 18, 3, 1))), 27 * 60 + 1);
  assert.equal(minutyDniaPlanu(0), 24 * 60);
  assert.equal(minutyDniaPlanu(3 * 60 + 59), 27 * 60 + 59);
  // Od 4:00 zaczyna się nowy dzień planu i minuty liczą się zwyczajnie.
  assert.equal(minutyDniaPlanu(4 * 60), 4 * 60);
  assert.equal(minutyDniaPlanu(21 * 60 + 50), 21 * 60 + 50);
  // Wyjście 21:50 jest więc o 3:01 „5 h 11 min temu”, a nie „za 18 h 49 min”.
  assert.equal((21 * 60 + 50) - minutyDniaPlanu(minutyDnia(lokalnie(2026, 12, 18, 3, 1))), -(5 * 60 + 11));
});

test('rachunki na dniach nie gubią się na przełomie roku ani przy zmianie czasu', () => {
  assert.equal(dodajDni('2026-12-28', 7), '2027-01-04');
  assert.equal(dodajDni('2027-03-27', 2), '2027-03-29');          // zmiana czasu na letni 28.03.2027
  assert.equal(roznicaDni('2026-12-21', '2027-01-04'), 14);
  assert.equal(dzienTygodnia('2026-12-21'), 0);
  assert.equal(dzienTygodnia('2026-12-16'), 2);
  assert.equal(dzienTygodnia('2026-12-20'), 6);
  assert.equal(poniedzialek('2026-12-20'), '2026-12-14');
  assert.ok(czyDzien('2026-12-21') && !czyDzien('2026-02-30') && !czyDzien('21.12.2026'));
});

test('tydzień z 16.12 to rozruch, tydzień 1 zaczyna się 21.12 (decyzja właściciela)', () => {
  assert.equal(tydzienPlanu('2026-12-16', codzienny.dataStartu), 0);
  assert.equal(tydzienPlanu('2026-12-20', codzienny.dataStartu), 0);
  assert.equal(tydzienPlanu('2026-12-21', codzienny.dataStartu), 1);
  assert.equal(tydzienPlanu('2026-12-27', codzienny.dataStartu), 1);
  assert.equal(tydzienPlanu('2026-12-28', codzienny.dataStartu), 2);
  assert.equal(tydzienPlanu('2027-03-08', codzienny.dataStartu), 12);
});

test('rozruch: środa 16.12 to Sesja A na poziomie 1, czwartek L2, piątek Sesja B po zrobionej A', () => {
  const d = puste();
  const sr = dzienWPlanie(plan, codzienny, d, '2026-12-16');
  assert.deepEqual([sr.tydzien, sr.poziom, sr.typ, sr.sesjaId], [0, 1, 'ciezka', 'CODZ_A']);
  assert.deepEqual([dzienWPlanie(plan, codzienny, d, '2026-12-17').typ, dzienWPlanie(plan, codzienny, d, '2026-12-17').sesjaId], ['lekka', 'CODZ_L2']);
  d.wizyty.push(ciezka('2026-12-16', 0));
  assert.equal(dzienWPlanie(plan, codzienny, d, '2026-12-18').sesjaId, 'CODZ_B');
  assert.equal(dzienWPlanie(plan, codzienny, d, '2026-12-19').sesjaId, 'CODZ_L1');
  assert.equal(dzienWPlanie(plan, codzienny, d, '2026-12-20').sesjaId, 'CODZ_L2');
});

test('kryterium 2: codzienny, tydzień 1, środa to Sesja B', () => {
  const d = puste();
  d.wizyty.push(ciezka('2026-12-16', 0), ciezka('2026-12-18', 1), ciezka('2026-12-21', 0));
  const sr = dzienWPlanie(plan, codzienny, d, '2026-12-23');
  assert.deepEqual([sr.tydzien, sr.sesjaId], [1, 'CODZ_B']);
  assert.equal(dzienWPlanie(plan, codzienny, d, '2026-12-21').sesjaId, 'CODZ_A', 'poniedziałek tygodnia 1 to A, jak w tabeli planu');
});

test('kryterium 2: podstawowy, tydzień 2, czwartek to Sesja A', () => {
  const d = puste(), w = (dzien, k) => ciezka(dzien, k, { sesja: k === 0 ? 'PODST_A' : 'PODST_B' });
  d.wizyty.push(w('2026-12-21', 0), w('2026-12-24', 1), w('2026-12-26', 0), w('2026-12-28', 1));
  const cz = dzienWPlanie(plan, podstawowy, d, '2026-12-31');
  assert.deepEqual([cz.tydzien, cz.typ, cz.sesjaId], [2, 'ciezka', 'PODST_A']);
  assert.equal(dzienWPlanie(plan, podstawowy, d, '2026-12-30').typ, 'wolne', 'środa w podstawowym jest wolna');
  assert.equal(dzienWPlanie(plan, podstawowy, d, '2026-12-29').sesjaId, 'WALKING_PAD');
});

test('opuszczona ciężka sesja wraca do kolejki, nie przepada', () => {
  const d = puste();
  d.wizyty.push(ciezka('2026-12-16', 0), ciezka('2026-12-18', 1));
  // poniedziałek 21.12 (Sesja A) opuszczony: w środę nadal A
  assert.equal(dzienWPlanie(plan, codzienny, d, '2026-12-23').sesjaId, 'CODZ_A');
  d.wizyty.push(lekka('2026-12-22'));
  assert.equal(dzienWPlanie(plan, codzienny, d, '2026-12-23').sesjaId, 'CODZ_A', 'wizyta lekka nie rusza kolejki');
});

test('sesja przerwana przed połową serii wraca do kolejki, przerwana po połowie już nie', () => {
  const d = puste();
  d.wizyty.push(ciezka('2026-12-16', 0, { stan: 'niepelna', zr: 3, ws: 12 }));
  assert.equal(pozycjaWKolejce(plan, 'codzienny', d, '2026-12-18'), 0);
  d.wizyty[0] = ciezka('2026-12-16', 0, { stan: 'niepelna', zr: 6, ws: 12 });
  assert.equal(pozycjaWKolejce(plan, 'codzienny', d, '2026-12-18'), 1);
  d.wizyty[0] = ciezka('2026-12-16', 0, { stan: 'skrocona', kolejka: null });
  assert.equal(pozycjaWKolejce(plan, 'codzienny', d, '2026-12-18'), 0, 'wersja skrócona zamiast A: A wraca do kolejki');
});

test('awans: wszystkie ciężkie sesje i brak flagi; inaczej tydzień się powtarza (kryterium 5)', () => {
  const d = puste();
  assert.equal(poziomTygodnia(plan, codzienny, d, 0), 1);
  assert.equal(poziomTygodnia(plan, codzienny, d, 1), 1);
  assert.equal(poziomTygodnia(plan, codzienny, d, 2), 1, 'tydzień 1 bez wizyt: tydzień 2 powtarza poziom 1');
  d.wizyty.push(...pelnyTydzienCodzienny('2026-12-21', 0, dodajDni));
  assert.equal(poziomTygodnia(plan, codzienny, d, 2), 2);
  assert.deepEqual(przegladTygodnia(plan, codzienny, d, 1).awans, true);
  // flaga w tygodniu 1 blokuje awans mimo trzech sesji
  d.oceny.push(ocena('2026-12-24', 4, true));
  assert.equal(poziomTygodnia(plan, codzienny, d, 2), 1);
  d.oceny.length = 0;
  // tydzień 2: tylko dwie ciężkie sesje, więc tydzień 3 powtarza poziom 2
  d.wizyty.push(ciezka('2026-12-28', 1), ciezka('2026-12-30', 0));
  assert.equal(poziomTygodnia(plan, codzienny, d, 3), 2);
  d.wizyty.push(ciezka('2027-01-01', 1));
  assert.equal(poziomTygodnia(plan, codzienny, d, 3), 3);
  // sesja niepełna nie liczy się do awansu
  d.wizyty.push(ciezka('2027-01-04', 0), ciezka('2027-01-06', 1), ciezka('2027-01-08', 0, { stan: 'niepelna', zr: 10, ws: 16 }));
  assert.equal(poziomTygodnia(plan, codzienny, d, 4), 3);
});

test('po poziomie 4 zostaje poziom 4', () => {
  const d = puste();
  for (let t = 0; t < 8; t++) d.wizyty.push(...pelnyTydzienCodzienny(dodajDni('2026-12-21', t * 7), t % 2, dodajDni));
  assert.equal(poziomTygodnia(plan, codzienny, d, 4), 4);
  assert.equal(poziomTygodnia(plan, codzienny, d, 9), 4);
});

test('kryterium 3: T01 w tygodniu 3 to 3 serie, 8–12 powtórzeń, RIR 3, przerwa 2 min', () => {
  const lista = pozycjeSesji(plan, sesjaPoId(plan, 'CODZ_A'), 3, 'codzienny'), t01 = lista.find((c) => c.id === 'T01');
  assert.deepEqual([t01.serie, t01.powt, t01.rir, t01.przerwa], [3, [8, 12], 3, 120]);
  const pA = pozycjeSesji(plan, sesjaPoId(plan, 'PODST_A'), 3, 'podstawowy').find((c) => c.id === 'T01');
  assert.deepEqual([pA.serie, pA.powt, pA.rir, pA.przerwa], [3, [8, 12], 3, 120]);
});

test('liczby serii, powtórzeń, RIR i przerw każdej sesji zgadzają się z plan.json na każdym poziomie', () => {
  // Sesje domowe (Dom D, zamiennik wizyty L) mają serie podane zakresem, a nie na poziomy: sprawdzają je testy wyboru i Dom D.
  for (const s of plan.sesje.filter((x) => x.pozycje && x.id !== 'DOM_D' && x.id !== 'DOM_L')) for (let poziom = 1; poziom <= 4; poziom++) {
    const lista = pozycjeSesji(plan, s, poziom, s.wariant);
    assert.equal(lista.length, s.pozycje.length);
    s.pozycje.forEach((p, i) => {
      const c = lista[i], gdzie = `${s.id} ${p.cwiczenie} poziom ${poziom}`;
      assert.equal(c.id, p.cwiczenie, gdzie);
      assert.equal(c.serie, p.serie[poziom - 1], gdzie + ': serie');
      assert.deepEqual(c.powt, p.powt || null, gdzie + ': powtórzenia');
      assert.deepEqual(c.czas, p.czasSek || null, gdzie + ': sekundy');
      assert.equal(c.rir, p.rir ? p.rir[poziom - 1] : p.rirZakres ? p.rirZakres[0] : null, gdzie + ': RIR');
      assert.equal(c.przerwa, p.przerwaSek[1], gdzie + ': przerwa');
    });
  }
  assert.equal(sumaSerii(pozycjeSesji(plan, sesjaPoId(plan, 'CODZ_A'), 1, 'codzienny')), 12);
  assert.equal(sumaSerii(pozycjeSesji(plan, sesjaPoId(plan, 'CODZ_A'), 3, 'codzienny')), 16);
});

test('Dom D: poziomy 1–2 dolna liczba serii i RIR 3, poziomy 3–4 górna i RIR 2; w codziennym brzuch idzie pierwszy', () => {
  const d1 = pozycjeSesji(plan, sesjaPoId(plan, 'DOM_D'), 1, 'codzienny'), d3 = pozycjeSesji(plan, sesjaPoId(plan, 'DOM_D'), 3, 'codzienny');
  assert.deepEqual(d1.slice(0, 2).map((c) => c.id), ['T18', 'T19']);
  const t15a = d1.find((c) => c.id === 'T15'), t15b = d3.find((c) => c.id === 'T15');
  assert.deepEqual([t15a.serie, t15a.rir, t15b.serie, t15b.rir], [2, 3, 3, 2]);
  assert.equal(d3.find((c) => c.id === 'T18').serie, 3, 'T18 w codziennym ma 2–3 serie');
  assert.equal(pozycjeSesji(plan, sesjaPoId(plan, 'DOM_D'), 3, 'podstawowy').find((c) => c.id === 'T18').serie, 2);
  assert.equal(pozycjeSesji(plan, sesjaPoId(plan, 'DOM_D'), 1, 'podstawowy')[0].id, 'T15');
});

test('seria rozgrzewkowa: przed pierwszym ćwiczeniem sesji oraz klatki, pleców i nóg', () => {
  const a = pozycjeSesji(plan, sesjaPoId(plan, 'CODZ_A'), 1, 'codzienny').filter((c) => c.rozgrzewkowa).map((c) => c.id);
  assert.deepEqual(a, ['T09', 'T01', 'T03', 'T12']);
  const b = pozycjeSesji(plan, sesjaPoId(plan, 'CODZ_B'), 1, 'codzienny').filter((c) => c.rozgrzewkowa).map((c) => c.id);
  assert.deepEqual(b, ['T02', 'T04', 'T13'], 'T10 jest pierwsze, ale bez ciężaru; T05 to ta sama partia co T04; T14 to ta sama partia co T13');
});

test('baza oceny porannej: średnia z pierwszych 4 ocen, połówki w dół; wcześniej plan bez korekt', () => {
  const d = puste();
  d.oceny.push(ocena('2026-12-16', 3), ocena('2026-12-17', 4), ocena('2026-12-18', 3));
  assert.equal(bazaOceny(plan, d).wartosc, null);
  assert.equal(korektaDnia(plan, d, '2026-12-18').rodzaj, 'bezbazy');
  assert.equal(korektaDnia(plan, d, '2026-12-19').rodzaj, 'brak');
  d.oceny.push(ocena('2026-12-19', 4));
  assert.equal(bazaOceny(plan, d).wartosc, 3, 'średnia 3,5 daje bazę 3');
  d.oceny.push(ocena('2026-12-20', 9));
  assert.equal(bazaOceny(plan, d).wartosc, 3, 'piąta ocena nie zmienia bazy');
  d.dziennik.push({ typ: 'baza-od-nowa', dzien: '2026-12-20' });
  assert.equal(bazaOceny(plan, d).wartosc, null, 'po „ustal od nowa” baza powstaje z kolejnych 4 ocen');
});

test('kryterium 4: baza + 2 zdejmuje serię i podnosi RIR, baza + 3 albo objawy dają wersję skróconą', () => {
  const d = puste();
  ['2026-12-16', '2026-12-17', '2026-12-18', '2026-12-19'].forEach((x) => d.oceny.push(ocena(x, 3)));
  d.wizyty.push(ciezka('2026-12-16', 0), ciezka('2026-12-18', 1));
  const pn = '2026-12-21';                                    // tydzień 1, poniedziałek, Sesja A, poziom 1
  d.oceny.push(ocena(pn, 4));
  let p = planWizyty(plan, codzienny, d, pn);
  assert.deepEqual([p.tryb, p.sesjaId, sumaSerii(p.pozycje)], ['pelna', 'CODZ_A', 12]);
  d.oceny.at(-1).ocena = 5;
  p = planWizyty(plan, codzienny, d, pn);
  assert.equal(p.tryb, 'mniej');
  assert.deepEqual(p.pozycje.map((c) => c.serie), [1, 1, 1, 1, 1, 1], 'poziom 1 ma po 2 serie, więc zostaje po 1');
  assert.deepEqual(p.pozycje.map((c) => c.rir), p.pelne.map((c) => c.rir + 1));
  d.oceny.at(-1).ocena = 6;
  p = planWizyty(plan, codzienny, d, pn);
  assert.deepEqual([p.tryb, p.pozycje.length, p.pozycje[0].id, p.pozycje[0].serie, p.rozgrzewka.minuty], ['skrot', 1, 'T09', 1, [15, 20]]);
  d.oceny.at(-1).ocena = 3; d.oceny.at(-1).flaga = true;
  p = planWizyty(plan, codzienny, d, pn);
  assert.deepEqual([p.tryb, p.korekta.powod, p.zReguly], ['skrot', 'flaga', true]);
});

test('korekta „o serię mniej” nie schodzi poniżej jednej serii (poziom 3: 16 serii → 10)', () => {
  const d = puste();
  ['2026-12-16', '2026-12-17', '2026-12-18', '2026-12-19'].forEach((x) => d.oceny.push(ocena(x, 3)));
  d.wizyty.push(...pelnyTydzienCodzienny('2026-12-21', 0, dodajDni), ...pelnyTydzienCodzienny('2026-12-28', 1, dodajDni));
  d.oceny.push(ocena('2027-01-04', 5));
  const p = planWizyty(plan, codzienny, d, '2027-01-04');
  assert.deepEqual([p.poziom, p.tryb, sumaSerii(p.pelne), sumaSerii(p.pozycje)], [3, 'mniej', 16, 10]);
  assert.ok(p.czasMin < 65 && p.czasMin >= 40, 'szacunek czasu maleje po zdjęciu serii: ' + p.czasMin);
});

test('wizyta lekka: baza + 2 daje wersję skróconą, baza + 3 samą bieżnię albo odpoczynek', () => {
  const d = puste();
  ['2026-12-16', '2026-12-17', '2026-12-18', '2026-12-19'].forEach((x) => d.oceny.push(ocena(x, 3)));
  const wt = '2026-12-22';
  d.oceny.push(ocena(wt, 5));
  let p = planWizyty(plan, codzienny, d, wt);
  assert.deepEqual([p.sesjaId, p.tryb, p.pozycje.map((c) => c.id + ':' + c.serie)], ['CODZ_L1', 'skrot', ['T09:1']]);
  d.oceny.at(-1).ocena = 7;
  p = planWizyty(plan, codzienny, d, wt);
  assert.deepEqual([p.tryb, p.pozycje.length, p.odpoczynekDozwolony, p.rozgrzewka.minuty], ['bieznia', 0, true, [15, 20]]);
  d.oceny.at(-1).ocena = 3;
  p = planWizyty(plan, codzienny, d, wt);
  assert.deepEqual([p.tryb, sumaSerii(p.pozycje), p.rozgrzewka.minuty], ['pelna', 4, [20, 25]]);
});

test('po fladze wizyty lekkie są skrócone przez 4 dni, a ciężkie zostają według oceny', () => {
  const d = puste();
  d.oceny.push(ocena('2026-12-21', 4, true));                 // poniedziałek tygodnia 1
  assert.equal(planWizyty(plan, codzienny, d, '2026-12-21').tryb, 'skrot');
  assert.equal(planWizyty(plan, codzienny, d, '2026-12-22').tryb, 'skrot', 'wtorek L1: dzień 2 po fladze');
  assert.equal(planWizyty(plan, codzienny, d, '2026-12-23').tryb, 'pelna', 'środa: ciężka sesja bez oceny idzie według planu');
  assert.equal(planWizyty(plan, codzienny, d, '2026-12-24').tryb, 'skrot', 'czwartek L2: dzień 4');
  assert.equal(planWizyty(plan, codzienny, d, '2026-12-26').tryb, 'pelna', 'sobota L1: po oknie');
});

test('plan podstawowy przy bazie + 3: walking pad 15–20 min albo odpoczynek zamiast ciężkiej sesji', () => {
  const d = puste();
  ['2026-12-16', '2026-12-17', '2026-12-18', '2026-12-19'].forEach((x) => d.oceny.push(ocena(x, 2)));
  d.oceny.push(ocena('2026-12-21', 6));
  const p = planWizyty(plan, podstawowy, d, '2026-12-21');
  assert.deepEqual([p.sesjaId, p.tryb, p.rozgrzewka.co, p.odpoczynekDozwolony], ['PODST_A', 'bieznia', 'Walking pad', true]);
  assert.equal(planWizyty(plan, podstawowy, d, '2026-12-23').tryb, 'wolne');
});

test('wersja skrócona na żądanie: bieżnia 15–20 min i jedna seria pierwszego ćwiczenia brzucha', () => {
  const p = planWizyty(plan, codzienny, puste(), '2026-12-18', { naZadanie: true });
  assert.deepEqual([p.tryb, p.naZadanie, p.zReguly, p.pozycje.map((c) => c.id + ':' + c.serie)], ['skrot', true, false, ['T09:1']]);
  assert.equal(nastepnyDzienCiezki(plan, 'codzienny', '2026-12-18'), '2026-12-21');
});

test('zamienniki: ta sama funkcja mięśnia, własny zakres i przerwa, serie i RIR z pozycji planu (decyzja 4A)', () => {
  const a3 = pozycjeSesji(plan, sesjaPoId(plan, 'CODZ_A'), 3, 'codzienny');
  const t01 = a3.find((c) => c.id === 'T01'), t07 = a3.find((c) => c.id === 'T07'), t12 = a3.find((c) => c.id === 'T12');
  assert.deepEqual(zamienniki(plan, t01), [['T02:maszyna'], ['T02:brama'], ['T01:talerze-skos']]);
  // Decyzje właściciela z 23.12.2026: żadnych ćwiczeń z asystą, a zamiennikiem prostowania ramion na wyciągu jest
  // prostowanie ramienia nad głową z hantlem (to samo ćwiczenie plan podaje w tym module jako wersję domową).
  assert.deepEqual(zamienniki(plan, t07), [['T17:hantel']], 'dipy z asystą są wykluczone, a triceps nie zamienia się w biceps');
  const m5 = plan.moduly.find((m) => m.id === 'M5');
  assert.equal(m5.zamiennikSilownia.includes('T22:asysta'), true, 'dane planu zostają jak w dokumencie');
  assert.equal(m5.zamiennikSilownia.includes('T17:hantel'), false, 'zamiennik z hantlem jest dopisany po stronie aplikacji');
  // Zamiennik bierze serie i RIR z prostowania ramion, a zakres powtórzeń i przerwę z własnego wiersza w planie.
  const h = pozycjaZamiennika(plan, t07, 'T17:hantel', false, 3, 'codzienny');
  assert.deepEqual([h.id, h.wariant, h.serie, h.rir, h.powt, h.przerwa, h.plan.id], ['T17', 'hantel', 2, 2, [10, 15], 60, 'T07']);
  // Po zamianie lista jest pusta (powrót do planu ma własny przycisk); w domu zamienników nie ma; hantel, który już
  // jest w wizycie, nie pojawia się drugi raz.
  assert.deepEqual(zamienniki(plan, h), []);
  assert.deepEqual(zamienniki(plan, t07, { wDomu: true }), []);
  assert.deepEqual(zamienniki(plan, t07, { obecne: ['T17:hantel'] }), []);
  const b1 = pozycjeSesji(plan, sesjaPoId(plan, 'CODZ_B'), 1, 'codzienny');
  assert.deepEqual(zamienniki(plan, b1.find((c) => c.id === 'T08')), [['T08:modlitewnik'], ['T08:hantle']]);
  const z = pozycjaZamiennika(plan, t01, 'T02:maszyna', false, 3, 'codzienny');
  assert.deepEqual([z.id, z.serie, z.rir, z.powt, z.przerwa, z.plan.id], ['T02', 3, 3, [10, 15], 90, 'T01']);
  assert.deepEqual(zamienniki(plan, t12), [['T13:maszyna', 'T14:maszyna']]);
  const para = zamienniki(plan, t12)[0].map((k) => pozycjaZamiennika(plan, t12, k, true, 3, 'codzienny'));
  assert.deepEqual(para.map((c) => [c.id, c.serie, c.rir, c.powt]), [['T13', 1, 3, [12, 15]], ['T14', 1, 3, [12, 15]]]);
  assert.deepEqual(zamienniki(plan, z).map((o) => o[0]), ['T02:brama', 'T01:talerze-skos'], 'po zamianie lista nie proponuje bieżącego ćwiczenia');
});

test('kryterium 6: poprzedni wynik i podpowiedź podwójnej progresji', () => {
  const d = puste(), t01 = pozycjeSesji(plan, sesjaPoId(plan, 'CODZ_A'), 1, 'codzienny').find((c) => c.id === 'T01');   // 2 serie, 8–12, RIR 4
  assert.equal(ostatnieSerie(d, 'T01', 'maszyna'), null);
  assert.deepEqual(wartosciStartowe(t01, null, 0), { obciazenie: null, jednostka: 'kg', ile: 8, podnies: false });
  d.serie.push(...serie('w1', '2026-12-16', 'T01', 'maszyna', [[35, 10, 4], [35, 9, 4]]), ...serie('w1', '2026-12-16', 'T01', 'talerze-skos', [[20, 12, 4]]));
  let o = ostatnieSerie(d, 'T01', 'maszyna');
  assert.deepEqual([o.dzien, o.serie.map((s) => s.powtorzenia)], ['2026-12-16', [10, 9]], 'wariant na talerze ma osobną historię');
  assert.equal(warunekProgresji(t01, o), false);
  assert.deepEqual(wartosciStartowe(t01, o, 1), { obciazenie: 35, jednostka: 'kg', ile: 9, podnies: false });
  d.serie.push(...serie('w2', '2026-12-21', 'T01', 'maszyna', [[35, 12, 4], [35, 12, 4]]));
  o = ostatnieSerie(d, 'T01', 'maszyna');
  assert.equal(warunekProgresji(t01, o), true);
  assert.deepEqual(wartosciStartowe(t01, o, 0), { obciazenie: 35, jednostka: 'kg', ile: 8, podnies: true }, 'ciężaru aplikacja sama nie zmienia; powtórzenia startują od dolnej granicy');
  d.serie.push(...serie('w3', '2026-12-25', 'T01', 'maszyna', [[35, 12, 2], [35, 12, 4]]));
  assert.equal(warunekProgresji(t01, ostatnieSerie(d, 'T01', 'maszyna')), false, 'górna granica przy mniejszym zapasie niż zadany nie wystarcza');
  assert.equal(ostatnieSerie(d, 'T01', 'maszyna', 'w3').wizytaId, 'w2', 'bieżąca wizyta jest pomijana');
  const t3 = { ...t01, serie: 3 };
  assert.equal(warunekProgresji(t3, ostatnieSerie(d, 'T01', 'maszyna', 'w3')), false, 'dwie serie na górnej granicy nie wystarczą, gdy plan ma trzy');
});

test('teksty: odmiana i formaty', () => {
  assert.deepEqual([1, 2, 5, 12, 22, 25].map((n) => odm(n, SERIA)), ['seria', 'serie', 'serii', 'serii', 'serie', 'serii']);
  assert.equal(ile(16, SERIA), '16 serii');
  assert.deepEqual([godzina(22 * 60 + 10 + 65), godzina(23 * 60 + 50 + 20), minutyZ('21:50'), minutyZ('7:05'), minutyZ('25:00')], ['23:15', '0:10', 1310, 425, null]);
  assert.deepEqual([przerwaTxt(120), przerwaTxt(90), przerwaTxt(45), liczba(37.5), liczba(null)], ['2 min', '90 s', '45 s', '37,5', '?']);
});
