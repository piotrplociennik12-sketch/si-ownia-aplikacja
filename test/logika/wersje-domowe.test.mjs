// Domowe wersje sesji A, B, L1 i L2 (dokument autora planu z 26.12.2026): te same sesje, kolejka, poziomy, serie i przerwy
// co na siłowni; inne ćwiczenia, zakres powtórzeń i RIR. „Dom D” zostaje krótką sesją awaryjną.
// Uruchomienie: node --test "test/logika/*.test.mjs"
import test from 'node:test';
import assert from 'node:assert/strict';
import { plan, plan516, karty, codzienny, podstawowy, puste, ciezka, lekka, serie, pelnyTydzienCodzienny } from './pomoc.mjs';
import { dodajDni } from '../../app/js/logika/czas.js';
import { historiaPoZmianie } from '../../app/js/logika/historia.js';
import { mniejSerii, wersjaSkrocona } from '../../app/js/logika/sesja.js';
import { planWizyty, sesjaPoId, pozycjeSesji } from '../../app/js/logika/sesja.js';
import { opcjeDnia, skutekPlanu } from '../../app/js/logika/wybor.js';
import { literaSesji, wierszDomowy, opcjeDomowe, pozycjaZamiennikaDomowego, kluczPamieci, odpowiednikDomowy, bezpieczenstwoDomowe, komunikatCwiczenia, sprzetPrzedSeria, bezpieczenstwoPrzedTreningiem, wstawanieDomowe, daSieZapamietac } from '../../app/js/logika/dom14.js';
import { kluczoweDla, KLUCZOWE, historiaCwiczenia } from '../../app/js/logika/wykresy.js';
import { przyrostPowtorzenOdStartu, przyrostOdStartu, warunekProgresji, wartosciStartowe, krokProgresji, dowodPostepu, maHistorie, serieHistorii } from '../../app/js/logika/progresja.js';
import { liczbyTygodnia, tekstCheckinu } from '../../app/js/logika/checkin.js';
import { przegladOkresu } from '../../app/js/logika/przeglad.js';
import { pozycje516, wariantySlotu, pozycjaWariantu } from '../../app/js/logika/plan516.js';
import { bezObciazenia, wykluczone, wariantyRazem, maMaszyne, nazwa, NAZWY } from '../../app/js/logika/nazwy.js';
import { pozycjaWKolejce, kolejka as kolejkaSesji } from '../../app/js/logika/harmonogram.js';
import { kodWizyty, ciezkaDoProgu } from '../../app/js/logika/regularnosc.js';

// Tydzień 1 planu: poniedziałek 21.12.2026 (ciężki, Sesja A), wtorek (L1), środa (Sesja B), czwartek (L2).
const PON = '2026-12-21', WT = '2026-12-22', SR = '2026-12-23', CZW = '2026-12-24';
const wDomu = { ...codzienny, miejsce: 'dom' };
const klucze = (p) => p.pozycje.map((c) => c.id + ':' + c.wariant);
const idCo = (o) => o.co.map((x) => x.id);
/** Dane po poniedziałkowej Sesji A: w środę z kolejki wypada Sesja B. */
function poPoniedzialku(wariant = 'codzienny') { const d = puste(); d.wizyty.push(ciezka(PON, 0, wariant === 'podstawowy' ? { sesja: 'PODST_A' } : {})); return d; }
/** Dane z pełnymi tygodniami planu od 21.12.2026: `ile` tygodni z kompletem ciężkich sesji (poziom rośnie co tydzień). */
function poTygodniach(ile) {
  const dane = puste();
  for (let i = 0; i < ile; i++) dane.wizyty.push(...pelnyTydzienCodzienny(dodajDni(PON, 7 * i), i % 2, dodajDni));
  return dane;
}
const wszystkieNazwy = wariantyRazem(wariantyRazem(plan.warianty, plan516.warianty), plan.dom.warianty);
const wszystkieNazwyZDomem = wariantyRazem(wariantyRazem(plan.warianty, plan516.warianty), plan.dom.warianty, true);
const maNazwe = (id, wariant) => (wszystkieNazwy[id] || []).some((w) => w.klucz === wariant);
const maKarte = (id) => karty.some((k) => k.id === id);

test('dane: każda pozycja sesji A, B, L1 i L2 w obu wariantach planu ma wersję domową z kartą i nazwą wariantu', () => {
  for (const id of ['CODZ_A', 'CODZ_B', 'CODZ_L1', 'CODZ_L2', 'PODST_A', 'PODST_B']) {
    const sesja = sesjaPoId(plan, id);
    for (const p of sesja.pozycje) {
      const w = wierszDomowy(plan, id, p.cwiczenie);
      assert.ok(w, id + ': brak wersji domowej dla ' + p.cwiczenie);
      assert.ok(w.opcje.length >= 2, id + ' ' + p.cwiczenie + ': wersja i zamiennik');
      for (const o of w.opcje) {
        assert.ok(maKarte(o.id), 'karta ' + o.id);
        assert.ok(maNazwe(o.id, o.wariant), 'nazwa wariantu ' + o.id + ':' + o.wariant);
        assert.ok(!wykluczone(o.id), 'ćwiczenie wykluczone przez właściciela: ' + o.id);
        assert.ok(o.powt || o.czasSek, 'cel serii ' + o.id);
        assert.ok(!maMaszyne({ id: o.id, wariant: o.wariant }), 'sprzęt domowy nie ma ustawienia maszyny: ' + o.id + ':' + o.wariant);
        assert.ok(o.id + ':' + o.wariant in plan.dom.sprzet, 'sprzęt wariantu ' + o.id + ':' + o.wariant);
        assert.ok(NAZWY[o.id], 'krótka nazwa ' + o.id);
      }
    }
  }
  assert.equal(literaSesji('CODZ_L2'), 'L2');
  assert.equal(literaSesji('PODST_B'), 'B');
  assert.equal(literaSesji('DOM_D'), null);
  assert.equal(wierszDomowy(plan, 'DOM_D', 'T15'), null);
});

test('dane: w danych z dokumentu nie ma imienia właściciela ani znacznika spraw otwartych', () => {
  const tekst = JSON.stringify(plan.dom) + JSON.stringify(plan516.slots);
  assert.ok(!/Piotr/.test(tekst));
  assert.ok(!/DO USTALENIA/.test(tekst));
});

test('dane planu 5–16: warianty domowe slotów pochodzą z tego samego dokumentu co wersje domowe i mają karty oraz nazwy', () => {
  assert.equal(plan516.meta.wersjeDomowe.sha256, plan.dom.meta.sha256);
  for (const [slot, s] of Object.entries(plan516.slots)) {
    assert.ok(s.dom.length >= 2, slot + ': co najmniej dwa warianty domowe');
    for (const w of s.dom) {
      assert.ok(maKarte(w.id) && maNazwe(w.id, w.wariant), slot + ': ' + w.id + ':' + w.wariant);
      assert.ok(w.id + ':' + w.wariant in plan.dom.sprzet, slot + ': sprzęt ' + w.id + ':' + w.wariant);
    }
  }
  assert.deepEqual(plan516.slots.PL_VERT.dom.map((w) => w.id), ['T32', 'T33', 'T23']);
  assert.deepEqual(plan516.slots.BRZ_DOL.dom.map((w) => w.id + ':' + w.wariant), ['T10:wieza', 'T36:drazek', 'T24:mata']);
});

test('dzień ciężki w domu: ta sama Sesja A z kolejki, ćwiczenia i zakresy z tabeli autora planu, serie jak na siłowni', () => {
  const p = planWizyty(plan, wDomu, puste(), PON, {});
  assert.deepEqual([p.nazwa, p.sesjaId, p.typ, p.miejsce, p.kolejka, p.zamiast, p.tryb, p.poziom], ['Sesja A', 'CODZ_A', 'ciezka', 'dom', 0, null, 'pelna', 1]);
  assert.deepEqual(klucze(p), ['T25:hantel', 'T15:podloga', 'T32:podchwyt', 'T06:hantle', 'T35:hantle', 'T20:kettlebell']);
  const silownia = planWizyty(plan, codzienny, puste(), PON, {});
  assert.deepEqual(p.pozycje.map((c) => c.serie), silownia.pozycje.map((c) => c.serie));
  assert.deepEqual(p.pozycje.map((c) => c.przerwa), silownia.pozycje.map((c) => c.przerwa));
  assert.deepEqual(p.pozycje.map((c) => c.modul), silownia.pozycje.map((c) => c.modul));
  const [brzuch, pompki, podciaganie, , triceps, przysiad] = p.pozycje;
  assert.deepEqual([brzuch.powt, brzuch.rir, brzuch.rirTxt, brzuch.ostatniaSeria], [[10, 20], 3, '3', null]);
  assert.deepEqual([pompki.powt, pompki.rir, pompki.bezObc, pompki.rozgrzewkowa], [[6, 20], 4, true, false]);
  assert.deepEqual([podciaganie.powt, podciaganie.rir, podciaganie.bezObc], [[3, 10], 3, true]);
  assert.deepEqual([triceps.powt, triceps.rir, triceps.bezUpadku], [[10, 20], 3, true]);
  assert.deepEqual([przysiad.powt, przysiad.rir, przysiad.bezUpadku, przysiad.bezObc], [[10, 20], 4, true, false]);
  // Pozycja pamięta, którą pozycję siłownianą zastępuje: po tym idzie zamiennik i jego zapamiętanie.
  assert.deepEqual(podciaganie.dom, { sesja: 'A', zamiast: 'T03' });
  assert.equal(brzuch.rozgrzewkowa, true);
  // Rozgrzewka: ten sam czas co w sesji, na walking padzie i z jego prędkością z planu.
  assert.deepEqual(p.rozgrzewka, { co: 'Walking pad', minuty: [10, 15], predkosc: [4, 5.5] });
  // Wybór siłowni na jeden dzień daje zwykłą Sesję A.
  assert.deepEqual(klucze(planWizyty(plan, wDomu, puste(), PON, { wybor: { co: 'plan', gdzie: 'silownia' } })).slice(0, 2), ['T09:maszyna', 'T01:maszyna']);
});

test('dzień ciężki w domu, Sesja B: stabilizacja, strony i ćwiczenia bez dokładanego ciężaru', () => {
  const p = planWizyty(plan, wDomu, poPoniedzialku(), SR, {});
  assert.deepEqual([p.nazwa, p.sesjaId, p.kolejka], ['Sesja B', 'CODZ_B', 1]);
  assert.deepEqual(klucze(p), ['T10:wieza', 'T11:guma', 'T31:rozpietki', 'T16:kettlebell', 'T05:hantle', 'T08:hantle', 'T39:podparcie', 'T40:podloga']);
  const [kolana, pallof, , wioslo, , , sissy, slizg] = p.pozycje;
  assert.deepEqual([kolana.bezObc, kolana.powt], [true, [10, 15]]);
  assert.deepEqual([pallof.powt, pallof.naStrone, pallof.rir, pallof.bezObc], [[10, 10], true, 3, true]);
  assert.deepEqual([wioslo.powt, wioslo.naStrone, wioslo.bezObc, wioslo.rozgrzewkowa], [[8, 15], true, false, true]);
  assert.deepEqual([sissy.serie, sissy.bezObc, sissy.bezUpadku], [1, true, true]);
  assert.equal(sissy.uwagaWariantu, 'prostowanie nóg nie ma w domu odpowiednika izolowanego; to najbliższy bodziec');
  assert.deepEqual([slizg.serie, slizg.uwagaWariantu], [1, 'tylko na gładkiej podłodze']);
});

test('od poziomu 3 w domu: niższy RIR i ostatnia seria do upadku tam, gdzie tabela to przewiduje', () => {
  const p3 = planWizyty(plan, wDomu, poTygodniach(2), dodajDni(PON, 14), {});
  assert.deepEqual([p3.poziom, p3.nazwa], [3, 'Sesja A']);
  const [brzuch, pompki, podciaganie, , triceps, przysiad] = p3.pozycje;
  assert.deepEqual([brzuch.serie, brzuch.rir, brzuch.rirTxt, brzuch.ostatniaSeria], [3, 1, '1, w ostatniej serii 0', '0']);
  assert.deepEqual([pompki.rir, pompki.rirTxt], [2, '2, w ostatniej serii 0']);
  // Podciąganie: upadek dopiero na poziomie 4; prostowanie ramion i przysiad nigdy.
  assert.deepEqual([podciaganie.rir, podciaganie.rirTxt, podciaganie.ostatniaSeria], [2, '2', null]);
  assert.deepEqual([triceps.rir, triceps.rirTxt, triceps.ostatniaSeria], [2, '2', null]);
  assert.deepEqual([przysiad.rir, przysiad.ostatniaSeria], [3, null]);
  const p4 = planWizyty(plan, wDomu, poTygodniach(3), dodajDni(PON, 21), {});
  assert.deepEqual([p4.poziom, p4.nazwa], [4, 'Sesja B']);
  const tydzien4 = poTygodniach(3); tydzien4.wizyty.push(ciezka(dodajDni(PON, 21), 1));
  const a4 = planWizyty(plan, wDomu, tydzien4, dodajDni(PON, 23), {});
  assert.deepEqual([a4.nazwa, a4.pozycje[2].rirTxt], ['Sesja A', '1, w ostatniej serii 0']);
});

test('reguła oceny porannej w domu: o serię mniej zdejmuje serię do upadku, a RIR rośnie o 1', () => {
  const dane = poTygodniach(2), dzien = dodajDni(PON, 14);
  // Baza z trzech ocen i dzisiejsza o 2 wyższa: korekta „o serię mniej”.
  for (let i = 3; i >= 1; i--) dane.oceny.push({ dzien: dodajDni(dzien, -i), ocena: 3, flaga: false });
  dane.oceny.push({ dzien, ocena: 5, flaga: false });
  const p = planWizyty(plan, wDomu, dane, dzien, {});
  assert.equal(p.tryb, 'mniej');
  assert.deepEqual([p.pozycje[0].serie, p.pozycje[0].rir, p.pozycje[0].rirTxt, p.pozycje[0].ostatniaSeria], [2, 2, '2', null]);
});

test('dzień lekki w domu: domowa wersja wizyty L1 i L2, a nie „walking pad i dead bug”', () => {
  const l1 = planWizyty(plan, wDomu, puste(), WT, {});
  assert.deepEqual([l1.nazwa, l1.sesjaId, l1.typ, l1.miejsce, l1.kolejka, l1.zamiast], ['Wizyta L1', 'CODZ_L1', 'lekka', 'dom', null, null]);
  assert.deepEqual(klucze(l1), ['T25:hantel', 'T19:mata', 'T06:hantle']);
  const [brzuch, deska, barki] = l1.pozycje;
  assert.deepEqual([brzuch.serie, brzuch.rir, brzuch.uwagaWariantu, brzuch.ostatniaSeria], [1, 3, 'lżej niż w A', null]);
  assert.deepEqual([deska.serie, deska.czas, deska.naStrone, deska.rir], [1, [20, 40], true, null]);
  assert.deepEqual([barki.serie, barki.powt, barki.rirTxt], [2, [12, 20], '3–4']);
  assert.deepEqual(l1.rozgrzewka, { co: 'Walking pad', minuty: [20, 25], predkosc: [4, 5.5] });
  const l2 = planWizyty(plan, wDomu, puste(), CZW, {});
  assert.deepEqual([l2.sesjaId, klucze(l2)], ['CODZ_L2', ['T10:wieza', 'T19:mata', 'T05:hantle']]);
  // Od poziomu 3 wizyta L ma po 2 serie brzucha, ale nadal bez upadku.
  const l1p3 = planWizyty(plan, wDomu, poTygodniach(2), dodajDni(WT, 14), {});
  assert.deepEqual([l1p3.pozycje[0].serie, l1p3.pozycje[0].rirTxt, l1p3.pozycje[0].ostatniaSeria], [2, '3', null]);
});

test('wersja skrócona w domu: walking pad 15–20 min i jedna seria pierwszego ćwiczenia w wersji domowej', () => {
  const skrot = planWizyty(plan, wDomu, puste(), WT, { wybor: { co: 'skrot' } });
  assert.deepEqual([skrot.tryb, skrot.miejsce, skrot.rozgrzewka.co, skrot.rozgrzewka.minuty, klucze(skrot), skrot.pozycje[0].serie], ['skrot', 'dom', 'Walking pad', [15, 20], ['T25:hantel'], 1]);
  // W wersji skróconej wizyty L plan dopuszcza dead bug zamiast pierwszego ćwiczenia.
  assert.deepEqual(opcjeDomowe(plan, skrot.pozycje[0], { skroconaL: true }).map((o) => o.id + ':' + o.wariant), ['T25:hantel', 'T25:nogi-krzeslo', 'T18:mata']);
  const ciezki = planWizyty(plan, wDomu, puste(), PON, { wybor: { co: 'skrot' } });
  assert.deepEqual([ciezki.tryb, klucze(ciezki), ciezki.rozgrzewka.co], ['skrot', ['T25:hantel'], 'Walking pad']);
  assert.deepEqual(opcjeDomowe(plan, ciezki.pozycje[0]).map((o) => o.id + ':' + o.wariant), ['T25:hantel', 'T25:nogi-krzeslo']);
});

test('plan podstawowy w domu: kolejność i liczba serii z planu podstawowego, wersje domowe te same', () => {
  const u = { ...podstawowy, miejsce: 'dom' };
  const a = planWizyty(plan, u, puste(), PON, {});
  assert.deepEqual([a.sesjaId, a.miejsce, a.typ], ['PODST_A', 'dom', 'ciezka']);
  assert.deepEqual(klucze(a), ['T15:podloga', 'T32:podchwyt', 'T06:hantle', 'T35:hantle', 'T25:hantel', 'T20:kettlebell']);
  const b = planWizyty(plan, u, poPoniedzialku('podstawowy'), CZW, {});
  assert.equal(b.sesjaId, 'PODST_B');
  const silownia = planWizyty(plan, podstawowy, poPoniedzialku('podstawowy'), CZW, {});
  assert.deepEqual(b.pozycje.map((c) => c.serie), silownia.pozycje.map((c) => c.serie));
  assert.deepEqual(klucze(b), ['T31:rozpietki', 'T16:kettlebell', 'T05:hantle', 'T08:hantle', 'T10:wieza', 'T11:guma', 'T39:podparcie', 'T40:podloga']);
  // Wtorek planu podstawowego zostaje walking padem.
  assert.equal(planWizyty(plan, u, puste(), WT, {}).tryb, 'chod');
});

test('równoważność: w każdej sesji i na każdym poziomie liczba serii na partię w domu jest taka sama jak na siłowni', () => {
  for (const u of [codzienny, podstawowy]) for (let tydzien = 0; tydzien < 4; tydzien++) {
    const dane = poTygodniach(tydzien);
    if (u.wariant === 'podstawowy') dane.wizyty = dane.wizyty.map((w) => ({ ...w, sesja: w.sesja.replace('CODZ', 'PODST') }));
    for (let d = 0; d < 7; d++) {
      const dzien = dodajDni(PON, 7 * tydzien + d);
      const s = planWizyty(plan, u, dane, dzien, {}), dom = planWizyty(plan, { ...u, miejsce: 'dom' }, dane, dzien, {});
      const suma = (p) => { const m = {}; for (const c of p.pozycje) m[c.modul] = (m[c.modul] || 0) + c.serie; return m; };
      assert.deepEqual(suma(dom), suma(s), u.wariant + ' ' + dzien);
      assert.equal(dom.sesjaId, s.sesjaId, u.wariant + ' ' + dzien);
    }
  }
});

test('zamiennik domowy: lista, pozycja po zamianie i zapamiętany wybór', () => {
  const p = planWizyty(plan, wDomu, puste(), PON, {}), podciaganie = p.pozycje[2];
  assert.deepEqual(opcjeDomowe(plan, podciaganie).map((o) => o.id + ':' + o.wariant), ['T32:podchwyt', 'T33:drazek']);
  const neg = pozycjaZamiennikaDomowego(plan, podciaganie, 'T33:drazek', 1);
  assert.deepEqual([neg.id, neg.wariant, neg.serie, neg.powt, neg.rir, neg.rirTxt, neg.bezObc, neg.tempo, neg.koniec], ['T33', 'drazek', 2, [3, 5], null, null, true, '5 s opuszczania', 'koniec, gdy opuszczanie < 3 s']);
  assert.deepEqual(neg.dom, { sesja: 'A', zamiast: 'T03' });
  assert.equal(neg.uwagaWariantu, 'gdy T32 wychodzi na mniej niż 3 powtórzenia');
  // Powrót do wersji z planu to ta sama funkcja; nieznany klucz nie daje pozycji.
  assert.equal(pozycjaZamiennikaDomowego(plan, neg, 'T32:podchwyt', 1).id, 'T32');
  assert.equal(pozycjaZamiennikaDomowego(plan, podciaganie, 'T01:maszyna', 1), null);
  assert.equal(pozycjaZamiennikaDomowego(plan, podciaganie, 'T32:podchwyt', 1), null);
  // Zapamiętany zamiennik wraca przy następnej takiej sesji; w sesji B i przy kluczu, którego już nie ma, zostaje plan.
  assert.equal(kluczPamieci(podciaganie), 'A:T03');
  const zPamiecia = planWizyty(plan, wDomu, puste(), PON, { pamiecDom: { 'A:T03': 'T33:drazek', 'A:T09': 'T99:nic', 'B:T10': 'T24:mata' } });
  assert.deepEqual(klucze(zPamiecia), ['T25:hantel', 'T15:podloga', 'T33:drazek', 'T06:hantle', 'T35:hantle', 'T20:kettlebell']);
  assert.equal(klucze(planWizyty(plan, wDomu, poPoniedzialku(), SR, { pamiecDom: { 'A:T03': 'T33:drazek', 'B:T10': 'T24:mata' } }))[0], 'T24:mata');
  // Zamiennik robiony stroną po stronie i spacer na czas.
  const b = planWizyty(plan, wDomu, poPoniedzialku(), SR, { pamiecDom: { 'B:T11': 'T37:kettlebell', 'B:T13': 'T28:dom' } });
  assert.deepEqual([b.pozycje[1].czas, b.pozycje[1].naStrone, b.pozycje[1].rir, b.pozycje[1].bezObc], [[30, 30], true, null, false]);
  assert.deepEqual([b.pozycje[6].id, b.pozycje[6].naStrone, b.pozycje[6].powt], ['T28', true, [8, 15]]);
});

test('ćwiczenia bez dokładanego ciężaru: masa ciała, guma i wieża; kettlebell i hantle mają ciężar', () => {
  for (const k of ['T15:podloga', 'T32:podchwyt', 'T33:drazek', 'T34:porecze', 'T36:drazek', 'T38:guma', 'T39:podparcie', 'T40:podloga', 'T11:guma', 'T10:wieza', 'T24:mata']) {
    const [id, wariant] = k.split(':'); assert.equal(bezObciazenia(id, wariant), true, k);
  }
  for (const k of ['T25:hantel', 'T25:nogi-krzeslo', 'T16:kettlebell', 'T37:kettlebell', 'T11:wyciag', 'T20:kettlebell', 'T41:kettlebell']) {
    const [id, wariant] = k.split(':'); assert.equal(bezObciazenia(id, wariant), false, k);
  }
  assert.equal(nazwa({ id: 'T16', wariant: 'kettlebell' }), 'Wiosłowanie kettlebellem');
  assert.equal(nazwa({ id: 'T32', wariant: 'podchwyt' }), 'Podciąganie na drążku');
});

test('„Dom D” jako sesja awaryjna: do wyboru w dniu ciężkim, nie zajmuje miejsca w kolejce i nie liczy się do poziomu', () => {
  const o = opcjeDnia(plan, wDomu, puste(), PON, {});
  assert.deepEqual(idCo(o), ['plan', 'domd', 'skrot']);
  assert.deepEqual(o.miejscaDla('domd'), ['dom']);
  const d = o.plan('domd', 'dom');
  assert.deepEqual([d.nazwa, d.sesjaId, d.zamiast, d.kolejka, d.awaryjna, d.miejsce, d.typ, d.tryb], ['Dom D', 'DOM_D', 'Sesja A', null, true, 'dom', 'dom', 'pelna']);
  assert.ok(d.pozycje.length >= 7);
  assert.match(skutekPlanu(d, o.rezerwa), /Sesja A zostaje następna w kolejce/);
  // Przy ustawieniu „siłownia” pozycja też jest, a jej miejscem jest dom.
  const naSilowni = opcjeDnia(plan, codzienny, puste(), PON, { wybor: { co: 'domd' } });
  assert.deepEqual([idCo(naSilowni).includes('domd'), naSilowni.wybrane], [true, { co: 'domd', gdzie: 'dom' }]);
  // W dniu lekkim i w dniu walking padu „Dom D” nie ma na liście.
  assert.ok(!idCo(opcjeDnia(plan, wDomu, puste(), WT, {})).includes('domd'));
  assert.equal(planWizyty(plan, wDomu, puste(), WT, { wybor: { co: 'domd' } }).sesjaId, 'CODZ_L1');
  // Zapisana wizyta awaryjna: kratka jak wizyta, ale bez miejsca w kolejce, więc Sesja A zostaje następna.
  const dane = puste();
  dane.wizyty.push({ id: 'd1', dzien: PON, rodzaj: 'dom', sesja: 'DOM_D', kolejka: null, stan: 'pelna', zr: 12, ws: 12, miejsce: 'dom' });
  assert.equal(kodWizyty(dane.wizyty[0]), 'F');
  assert.equal(ciezkaDoProgu(plan, wDomu, dane.wizyty[0]), false);
  assert.equal(kolejkaSesji(plan, 'codzienny')[pozycjaWKolejce(plan, 'codzienny', dane, SR, undefined)], 'CODZ_A');
  assert.equal(planWizyty(plan, wDomu, dane, SR, {}).nazwa, 'Sesja A');
});

test('plan 5–16 w domu: sesja A bierze pierwsze warianty z nowych list', () => {
  const kiedy = { blok: 1, tb: 1 };
  const a = pozycje516(plan516, plan, 'A', kiedy, 'dom', {});
  assert.deepEqual(a.map((c) => c.id + ':' + c.wariant), ['T25:hantel', 'T15:podloga', 'T32:podchwyt', 'T06:hantle', 'T35:hantle', 'T20:kettlebell']);
  assert.deepEqual(wariantySlotu(plan516, 'TRICEPS', 'dom').map((w) => w.id), ['T35', 'T17', 'T34', 'T26']);
  // Ćwiczenia z masą ciała i gumą nie mają pola ciężaru; wiosłowanie kettlebellem jest na stronę.
  const b = pozycje516(plan516, plan, 'B', kiedy, 'dom', {});
  const wioslo = b.find((c) => c.slot === 'PL_ROW');
  assert.deepEqual([wioslo.id + ':' + wioslo.wariant, wioslo.naStrone, wioslo.bezObc], ['T16:kettlebell', true, false]);
  assert.equal(a.find((c) => c.slot === 'PL_VERT').bezObc, true);
});

test('plan 5–16 w domu: ćwiczenia z listy „bez upadku” nie dostają dopisku o ostatniej serii, a spacer z kettlebellem jest na czas', () => {
  const blok3 = { blok: 3, tb: 3 };
  const a = pozycje516(plan516, plan, 'A', blok3, 'dom', {});
  const triceps = a.find((c) => c.slot === 'TRICEPS'), barki = a.find((c) => c.slot === 'BARK_BOK');
  assert.deepEqual([triceps.id, triceps.ostatniaSeria, triceps.rirTxt, triceps.bezUpadku], ['T35', null, String(triceps.rir), true]);
  assert.deepEqual([barki.id, barki.ostatniaSeria], ['T06', '0–1']);
  // Na siłowni nic się nie zmienia: prostowanie ramion na wyciągu ma dopisek.
  assert.equal(pozycje516(plan516, plan, 'A', blok3, 'silownia', {}).find((c) => c.slot === 'TRICEPS').ostatniaSeria, '0–1');
  const zeStab = Object.entries(plan516.sessions).find(([, s]) => s.pozycje.some((p) => p.slot === 'BRZ_STAB'));
  const spacer = pozycje516(plan516, plan, zeStab[0], { blok: 1, tb: 1 }, 'dom', { BRZ_STAB: 'T37:kettlebell' }).find((c) => c.slot === 'BRZ_STAB');
  assert.deepEqual([spacer.id, spacer.czas, spacer.naStrone, spacer.powt, spacer.rir, spacer.bezObc], ['T37', [30, 30], true, null, null, false]);
});

test('starsze zapisy: sesje „Dom D” i „walking pad i dead bug” z dni sprzed wersji domowych nadal mają swoje pozycje', () => {
  assert.equal(pozycjeSesji(plan, sesjaPoId(plan, 'DOM_D'), 1, 'codzienny').length, 8);
  assert.equal(pozycjeSesji(plan, sesjaPoId(plan, 'DOM_L'), 1, 'codzienny').length, 1);
  assert.equal(kodWizyty({ id: 'x', dzien: PON, rodzaj: 'dom', sesja: 'DOM_L', kolejka: null, stan: 'pelna', zr: 1, ws: 1 }), 'W');
});

// ---------- postęp, check-in i przegląd po sprzęcie z miejsca treningu ----------

/** Seria bez dokładanego ciężaru (same powtórzenia). */
const bezCiezaru = (wizytaId, dzien, cwiczenie, wariant, powtorzenia, czas = 1) => powtorzenia.map((p, i) => ({ id: wizytaId + ':' + cwiczenie + ':' + i, wizytaId, dzien, sesja: 'CODZ_A', cwiczenie, wariant, nr: i + 1, obciazenie: null, jednostka: 'brak', powtorzenia: p, sekundy: null, rir: 3, czas: czas + i }));

test('ćwiczenia kluczowe dla miejsca: w domu wersje domowe czterech głównych; ćwiczenia z drugiego miejsca zostają, gdy mają zapisane serie', () => {
  assert.deepEqual(odpowiednikDomowy(plan, 'T01'), { id: 'T15', wariant: 'podloga' });
  assert.deepEqual(['T03', 'T04', 'T09', 'T10'].map((id) => odpowiednikDomowy(plan, id).id), ['T32', 'T16', 'T25', 'T10']);
  assert.equal(odpowiednikDomowy(plan, 'T99'), null);
  assert.deepEqual(kluczoweDla(plan, 'silownia', puste()), KLUCZOWE.map((id) => ({ id, wariant: null })));
  assert.deepEqual(kluczoweDla(plan, 'dom', puste()), [{ id: 'T15', wariant: 'podloga' }, { id: 'T32', wariant: 'podchwyt' }, { id: 'T16', wariant: 'kettlebell' }, { id: 'T25', wariant: 'hantel' }]);
  // Historia z siłowni nie znika po przejściu do domu, a na siłowni nie pojawiają się puste ćwiczenia domowe.
  const dane = puste(); dane.serie.push(...serie('w1', PON, 'T01', 'maszyna', [[40, 10, 3]]));
  assert.deepEqual(kluczoweDla(plan, 'dom', dane).map((x) => x.id), ['T15', 'T32', 'T16', 'T25', 'T01']);
  assert.deepEqual(kluczoweDla(plan, 'silownia', dane).map((x) => x.id), ['T01', 'T03', 'T04', 'T09']);
  dane.serie.push(...bezCiezaru('w2', WT, 'T32', 'podchwyt', [4, 3]));
  assert.deepEqual(kluczoweDla(plan, 'silownia', dane).map((x) => x.id), ['T01', 'T03', 'T04', 'T09', 'T32']);
  // Lista przeglądu ma też unoszenie kolan: w domu to to samo ćwiczenie na wieży, więc jest raz.
  assert.deepEqual(kluczoweDla(plan, 'dom', puste(), [...KLUCZOWE, 'T10']).map((x) => x.id), ['T15', 'T32', 'T16', 'T25', 'T10']);
});

test('dowód postępu w powtórzeniach dla ćwiczenia bez ciężaru: najlepsza seria pierwszego i ostatniego dnia', () => {
  const dane = puste(), a1 = ciezka(PON, 0, { miejsce: 'dom' }), a2 = ciezka(dodajDni(PON, 4), 0, { miejsce: 'dom' });
  dane.wizyty.push(a1, a2);
  dane.serie.push(...bezCiezaru(a1.id, PON, 'T32', 'podchwyt', [4, 3]), ...bezCiezaru(a2.id, dodajDni(PON, 4), 'T32', 'podchwyt', [6, 5], 10));
  assert.deepEqual(przyrostPowtorzenOdStartu(dane, 'T32'), { wariant: 'podchwyt', od: 4, do: 6, roznica: 2, wizyt: 2 });
  // Jeden dzień, brak przyrostu i ćwiczenie z ciężarem nie dają dowodu w powtórzeniach.
  assert.equal(przyrostPowtorzenOdStartu({ ...dane, serie: dane.serie.slice(0, 2) }, 'T32'), null);
  assert.equal(przyrostPowtorzenOdStartu({ ...dane, serie: [...bezCiezaru(a1.id, PON, 'T32', 'podchwyt', [6]), ...bezCiezaru(a2.id, dodajDni(PON, 4), 'T32', 'podchwyt', [6], 10)] }, 'T32'), null);
  assert.equal(przyrostPowtorzenOdStartu({ ...dane, serie: serie(a1.id, PON, 'T25', 'hantel', [[8, 12, 3]]) }, 'T25'), null);
  assert.equal(przyrostPowtorzenOdStartu(puste(), 'T32'), null);
});

test('podpowiedź po górnej granicy: ćwiczenie bez ciężaru ma ją tylko wtedy, gdy plan podaje dla pozycji kroki progresji', () => {
  const ostatnie = { serie: [{ powtorzenia: 20, rir: 4 }, { powtorzenia: 20, rir: 4 }], zaplanowane: 2, rirPlan: 4, taSamaSesja: true };
  const pompki = { id: 'T15', wariant: 'podloga', serie: 2, powt: [6, 20], czas: null, rir: 4, bezObc: true };
  assert.equal(warunekProgresji(pompki, ostatnie), false);
  assert.equal(warunekProgresji({ ...pompki, progresja: 'powtórzenia → pauza 1 s na dole' }, ostatnie), true);
  assert.equal(warunekProgresji({ ...pompki, progresja: 'powtórzenia → pauza 1 s na dole' }, { ...ostatnie, serie: [{ powtorzenia: 20, rir: 4 }, { powtorzenia: 18, rir: 4 }] }), false);
});

test('check-in: wynik brzucha idzie po ćwiczeniu z miejsca treningu, a gdy go w tym tygodniu nie było, po drugim', () => {
  const ND = dodajDni(PON, 6), a = ciezka(PON, 0, { miejsce: 'dom' }), dane = puste();
  dane.wizyty.push(a);
  dane.serie.push(...serie(a.id, PON, 'T25', 'hantel', [[8, 14, 3], [8, 12, 3]], 1, 'CODZ_A'));
  // Aplikacja ma jeden spis nazw wariantów (plan 1–4, plan 5–16, wersje domowe); test składa go tak samo jak main.js.
  const zNazwami = { ...plan, warianty: wszystkieNazwyZDomem };
  const wDomuWynik = liczbyTygodnia(zNazwami, wDomu, dane, PON, ND, PON).t09;
  assert.deepEqual(wDomuWynik, { id: 'T25', wariant: 'hantel', nazwa: 'Spięcia brzucha z obciążeniem', sprzet: 'kettlebell lub hantel na klatce', obciazenie: 8, jednostka: 'kg', powtorzenia: [14, 12] });
  assert.match(tekstCheckinu(liczbyTygodnia(zNazwami, wDomu, dane, PON, ND, PON), {}), /Spięcia brzucha z obciążeniem \(kettlebell lub hantel na klatce\): 8 kg × 14, 12/);
  // Tydzień ze zmianą miejsca: na siłowni była maszyna, w domu kettlebell. Liczy się ćwiczenie z miejsca na koniec tygodnia.
  const s = ciezka(SR, 1), mieszane = { ...dane, wizyty: [a, s], serie: [...dane.serie, ...serie(s.id, SR, 'T09', 'maszyna', [[30, 12, 3]], 20)] };
  assert.equal(liczbyTygodnia(plan, wDomu, mieszane, PON, ND, PON).t09.id, 'T25');
  assert.equal(liczbyTygodnia(plan, codzienny, mieszane, PON, ND, PON).t09.id, 'T09');
  // W domu bez spięć z obciążeniem w tym tygodniu zostaje wynik z maszyny (i odwrotnie): liczba nie znika.
  const tylkoSilownia = { ...puste(), wizyty: [s], serie: serie(s.id, SR, 'T09', 'maszyna', [[30, 12, 3]], 20) };
  assert.equal(liczbyTygodnia(plan, wDomu, tylkoSilownia, PON, ND, PON).t09.id, 'T09');
  assert.equal(liczbyTygodnia(plan, codzienny, dane, PON, ND, PON).t09.id, 'T25');
});

test('przegląd po 2 tygodniach w domu: lista ćwiczeń to wersje domowe, a ćwiczenia z siłowni zostają tylko z zapisanymi seriami', () => {
  const dane = poTygodniach(2), ND2 = dodajDni(PON, 13);
  dane.wizyty = dane.wizyty.map((w) => ({ ...w, miejsce: 'dom' }));
  const a1 = dane.wizyty[0], a2 = dane.wizyty[2];
  dane.serie.push(...serie(a1.id, a1.dzien, 'T25', 'hantel', [[8, 12, 3]], 1, 'CODZ_A'), ...serie(a2.id, a2.dzien, 'T25', 'hantel', [[10, 12, 3]], 10, 'CODZ_A'));
  const p = przegladOkresu(plan, wDomu, dane, 2, ND2, PON, {});
  assert.deepEqual(p.cwiczenia.map((c) => c.id), ['T15', 'T32', 'T16', 'T25', 'T10']);
  const brzuch = p.cwiczenia.find((c) => c.id === 'T25');
  assert.deepEqual([brzuch.nazwa, brzuch.sesji, brzuch.pierwsza.wynik, brzuch.ostatnia.wynik], ['Spięcia brzucha z obciążeniem', 2, '8 kg × 12', '10 kg × 12']);
  assert.equal(p.cwiczenia.find((c) => c.id === 'T15').nazwa, 'Pompki na podłodze');
  // Na siłowni lista jest taka jak dotąd.
  assert.deepEqual(przegladOkresu(plan, codzienny, puste(), 2, ND2, PON, {}).cwiczenia.map((c) => c.id), ['T01', 'T03', 'T04', 'T09', 'T10']);
});

test('komunikaty bezpieczeństwa w domu: ćwiczenie zawsze, sprzęt przed serią raz na wizytę, wieża przed treningiem', () => {
  const p = planWizyty(plan, wDomu, puste(), PON, {}), kolej = p.pozycje.map((_, i) => i);
  // Sesja A: brzuch (kettlebell lub hantel), pompki, podciąganie (wieża), wznosy (hantle), prostowanie ramion (hantle), przysiad (kettlebell).
  // Komunikat ćwiczenia i komunikat sprzętu są osobno: pierwszy stoi nad przyciskiem serii, drugi pod nim.
  assert.equal(komunikatCwiczenia(plan, p.pozycje[0]), null);
  assert.deepEqual(sprzetPrzedSeria(plan, p.pozycje, kolej, 0), ['Kettlebell: przed każdą serią sprawdź blokadę talerzy. Ćwicz z wolną przestrzenią wokół siebie.', 'Hantle: przed każdą serią sprawdź, czy zakrętki są dokręcone.']);
  assert.equal(komunikatCwiczenia(plan, p.pozycje[1]), null);
  assert.deepEqual(sprzetPrzedSeria(plan, p.pozycje, kolej, 1), []);
  assert.equal(komunikatCwiczenia(plan, p.pozycje[2]), 'Wchodź na drążek ze stopnia, nie skacz. Schodź kontrolowanie. W negatywach kończ, gdy nie kontrolujesz opuszczania.');
  assert.deepEqual(sprzetPrzedSeria(plan, p.pozycje, kolej, 2), [], 'wieża jest sprawdzana przed treningiem, nie przed serią');
  assert.deepEqual(sprzetPrzedSeria(plan, p.pozycje, kolej, 3), [], 'hantle były już przy pierwszym ćwiczeniu');
  assert.equal(komunikatCwiczenia(plan, p.pozycje[4]), 'Bez upadku. Hantle prowadź obok głowy, nie nad twarzą. Odkładaj hantle bokiem na podłogę.');
  assert.equal(komunikatCwiczenia(plan, p.pozycje[5]), 'Bez upadku.');
  assert.deepEqual(sprzetPrzedSeria(plan, p.pozycje, kolej, 5), [], 'kettlebell był już przy pierwszym ćwiczeniu');
  // Kolejność wykonywania decyduje, przy którym ćwiczeniu stoi komunikat sprzętu („Zrób później” przesuwa pierwsze na koniec).
  assert.deepEqual(sprzetPrzedSeria(plan, p.pozycje, [3, 1, 2, 4, 5, 0], 3), ['Hantle: przed każdą serią sprawdź, czy zakrętki są dokręcone.']);
  assert.deepEqual(sprzetPrzedSeria(plan, p.pozycje, [3, 1, 2, 4, 5, 0], 5), ['Kettlebell: przed każdą serią sprawdź blokadę talerzy. Ćwicz z wolną przestrzenią wokół siebie.']);
  assert.deepEqual(bezpieczenstwoPrzedTreningiem(plan, p.pozycje), ['Wieża: przed treningiem sprawdź, czy wieża stoi stabilnie i śruby są dokręcone. Maksymalne obciążenie według producenta: 300 kg.']);
  // Wizyta lekka L1 nie używa wieży; sesja na siłowni nie ma komunikatów domowych.
  assert.deepEqual(bezpieczenstwoPrzedTreningiem(plan, planWizyty(plan, wDomu, puste(), WT, {}).pozycje), []);
  const silownia = planWizyty(plan, codzienny, puste(), PON, {});
  assert.deepEqual(bezpieczenstwoPrzedTreningiem(plan, silownia.pozycje), []);
  assert.equal(komunikatCwiczenia(plan, silownia.pozycje[0]), null);
  assert.deepEqual(sprzetPrzedSeria(plan, silownia.pozycje, silownia.pozycje.map((_, i) => i), 0), []);
  assert.equal(bezpieczenstwoDomowe(plan, 'T01', 'maszyna'), null);
  // Krótka guma: komunikat sprzętu obejmuje Pallof press i rozciąganie gumy.
  assert.match(bezpieczenstwoDomowe(plan, 'T11', 'guma').sprzet[0].tekst, /^Guma: przed serią sprawdź gumę pod kątem pęknięć/);
});

test('powolne wstawanie w domu: po ćwiczeniach w leżeniu „najpierw usiądź”, po przysiadach samo „wstawaj powoli”', () => {
  // Dane muszą mieć kształt, który czyta ekran: dwie listy. Lista płaska znaczyła, że przypomnienie nie pokazywało się wcale.
  assert.deepEqual(Object.keys(plan.dom.wolneWstawanie).sort(), ['lezenie', 'przysiady']);
  const znane = new Set(Object.keys(plan.dom.sprzet));
  for (const lista of Object.values(plan.dom.wolneWstawanie)) {
    assert.ok(Array.isArray(lista) && lista.length > 0);
    for (const k of lista) assert.ok(k.includes(':') ? znane.has(k) : [...znane].some((x) => x.startsWith(k + ':')), 'pozycja listy jest ćwiczeniem domowym: ' + k);
  }
  assert.equal(wstawanieDomowe(plan, { id: 'T35', wariant: 'hantle' }), 'lezenie');
  assert.equal(wstawanieDomowe(plan, { id: 'T40', wariant: 'podloga' }), 'lezenie');
  assert.equal(wstawanieDomowe(plan, { id: 'T06', wariant: 'lezac' }), 'lezenie');
  assert.equal(wstawanieDomowe(plan, { id: 'T06', wariant: 'hantle' }), null, 'wznosy bokiem stojąc nie są ćwiczeniem w leżeniu');
  assert.equal(wstawanieDomowe(plan, { id: 'T20', wariant: 'kettlebell' }), 'przysiady');
  assert.equal(wstawanieDomowe(plan, { id: 'T28', wariant: 'dom' }), 'przysiady');
  assert.equal(wstawanieDomowe(plan, { id: 'T39', wariant: 'podparcie' }), 'przysiady');
  assert.equal(wstawanieDomowe(plan, { id: 'T32', wariant: 'podchwyt' }), null);
  assert.equal(wstawanieDomowe({ ...plan, dom: undefined }, { id: 'T35', wariant: 'hantle' }), null, 'plan bez wersji domowych');
  // Każda pozycja domowych sesji A i B w leżeniu albo z przysiadem ma przypomnienie.
  const a = planWizyty(plan, wDomu, puste(), PON, {}).pozycje, b = planWizyty(plan, wDomu, poPoniedzialku(), SR, {}).pozycje;
  assert.deepEqual(a.filter((c) => wstawanieDomowe(plan, c)).map((c) => c.id), ['T35', 'T20']);
  assert.deepEqual(b.filter((c) => wstawanieDomowe(plan, c)).map((c) => c.id), ['T39', 'T40']);
});

// ---------- sprawdzenia dopisane po próbie celowych usterek ----------

test('zamiana w wizycie po korekcie: przy „o serię mniej” zamiennik ma RIR o 1 wyżej i nie ma serii do upadku, w wersji skróconej też nie', () => {
  // Poziom 3, Sesja A w domu: spięcia brzucha mają RIR 1 i ostatnią serię do upadku.
  const p3 = planWizyty(plan, wDomu, poTygodniach(2), dodajDni(PON, 14), {}), brzuch = p3.pozycje[0];
  assert.deepEqual([brzuch.rir, brzuch.ostatniaSeria, brzuch.serie], [1, '0', 3]);
  const zwykla = pozycjaZamiennikaDomowego(plan, brzuch, 'T25:nogi-krzeslo', 3, { tryb: 'pelna' });
  assert.deepEqual([zwykla.rir, zwykla.rirTxt, zwykla.ostatniaSeria, zwykla.serie], [1, '1, w ostatniej serii 0', '0', 3]);
  const mniej = mniejSerii(p3.pozycje)[0], poKorekcie = pozycjaZamiennikaDomowego(plan, mniej, 'T25:nogi-krzeslo', 3, { tryb: 'mniej' });
  assert.deepEqual([poKorekcie.serie, poKorekcie.rir, poKorekcie.rirTxt, poKorekcie.ostatniaSeria], [2, 2, '2', null]);
  const skrot = wersjaSkrocona(p3.pozycje)[0], wSkrocie = pozycjaZamiennikaDomowego(plan, skrot, 'T25:nogi-krzeslo', 3, { tryb: 'skrot' });
  assert.deepEqual([wSkrocie.serie, wSkrocie.rir, wSkrocie.rirTxt, wSkrocie.ostatniaSeria], [1, 1, '1', null]);
  // Wizyta lekka z zakresem RIR 3–4 po korekcie: zamiennik ma jedną liczbę, o 1 wyżej.
  const l1 = planWizyty(plan, wDomu, puste(), WT, {}), barki = mniejSerii(l1.pozycje)[2];
  assert.deepEqual([pozycjaZamiennikaDomowego(plan, barki, 'T06:lezac', 1, { tryb: 'mniej' }).rirTxt, pozycjaZamiennikaDomowego(plan, l1.pozycje[2], 'T06:lezac', 1, {}).rirTxt], ['4', '3–4']);
});

test('seria rozgrzewkowa po zamianie: zostaje przy ćwiczeniu z ciężarem, znika przy ćwiczeniu bez ciężaru', () => {
  const b = planWizyty(plan, wDomu, poPoniedzialku(), SR, {}), rozpietki = b.pozycje[2];
  assert.deepEqual([rozpietki.id, rozpietki.rozgrzewkowa], ['T31', true]);
  assert.equal(pozycjaZamiennikaDomowego(plan, rozpietki, 'T15:pauza-2s', 1).rozgrzewkowa, false, 'pompki nie mają ciężaru do rozgrzewki');
  const a = planWizyty(plan, wDomu, puste(), PON, {});
  assert.equal(pozycjaZamiennikaDomowego(plan, a.pozycje[0], 'T25:nogi-krzeslo', 1).rozgrzewkowa, true);
  assert.equal(pozycjaZamiennikaDomowego(plan, a.pozycje[5], 'T28:dom', 1).rozgrzewkowa, true);
  assert.equal(pozycjaZamiennikaDomowego(plan, a.pozycje[3], 'T06:lezac', 1).rozgrzewkowa, false, 'pozycja bez serii rozgrzewkowej jej nie dostaje');
});

test('plan podstawowy w domu ma te same przerwy co na siłowni, także tam, gdzie plan podaje zakres', () => {
  for (const [dzien, dane] of [[PON, puste()], [CZW, poPoniedzialku('podstawowy')]]) {
    const s = planWizyty(plan, podstawowy, dane, dzien, {}), d = planWizyty(plan, { ...podstawowy, miejsce: 'dom' }, dane, dzien, {});
    assert.deepEqual(d.pozycje.map((c) => c.przerwa), s.pozycje.map((c) => c.przerwa), dzien);
  }
});

test('plan 5–16 na siłowni: wariant domowy wzięty na siłowni zachowuje regułę planu o ostatniej serii', () => {
  const blok3 = { blok: 3, tb: 3 };
  const naSilowni = pozycje516(plan516, plan, 'A', blok3, 'silownia', { TRICEPS: 'T17:hantel' }).find((c) => c.slot === 'TRICEPS');
  assert.deepEqual([naSilowni.id, naSilowni.ostatniaSeria, naSilowni.bezUpadku], ['T17', '0–1', false]);
  const wDomuPoz = pozycje516(plan516, plan, 'A', blok3, 'dom', { TRICEPS: 'T17:hantel' }).find((c) => c.slot === 'TRICEPS');
  assert.deepEqual([wDomuPoz.id, wDomuPoz.ostatniaSeria, wDomuPoz.bezUpadku], ['T17', null, true]);
});

test('dowód w powtórzeniach nie powstaje dla ćwiczenia, które ma też serie z ciężarem', () => {
  const dane = puste(), a1 = ciezka(PON, 0), a2 = ciezka(dodajDni(PON, 4), 0);
  dane.wizyty.push(a1, a2);
  // Pierwszego dnia bez ciężaru (10 i 12 powtórzeń), drugiego z kettlebellem: przyrost powtórzeń nic by tu nie znaczył.
  dane.serie.push(...bezCiezaru(a1.id, PON, 'T25', 'hantel', [10]), ...bezCiezaru(a1.id, dodajDni(PON, 2), 'T25', 'hantel', [12], 5), ...serie(a2.id, dodajDni(PON, 4), 'T25', 'hantel', [[8, 12, 3]], 10));
  assert.equal(przyrostPowtorzenOdStartu(dane, 'T25'), null);
});

test('check-in tygodnia sprzed zmiany miejsca bierze ćwiczenie z miejsca, które obowiązywało w tamtym tygodniu', () => {
  // Tydzień 1 na siłowni (maszyna i, raz, spięcia z obciążeniem), od poniedziałku tygodnia 2 dom.
  const ND = dodajDni(PON, 6), PON2 = dodajDni(PON, 7), a = ciezka(PON, 0), b = ciezka(SR, 1);
  const dane = { ...puste(), wizyty: [a, b], serie: [...serie(a.id, PON, 'T09', 'maszyna', [[30, 12, 3]], 1), ...serie(b.id, SR, 'T25', 'hantel', [[8, 12, 3]], 10)] };
  const u = { ...wDomu, historiaPlanu: historiaPoZmianie([], codzienny, wDomu, PON2) };
  assert.equal(liczbyTygodnia(plan, u, dane, PON, dodajDni(PON2, 1), PON).t09.id, 'T09', 'tydzień 1 był na siłowni');
  assert.equal(liczbyTygodnia(plan, wDomu, dane, PON, ND, PON).t09.id, 'T25');
});

// ---------- poprawki po niezależnym przeglądzie kodu (26.12.2026) ----------

test('ćwiczenie z ciężkiej sesji i z lżejszej wizyty L (spięcia z obciążeniem w domu): wykres, dowód postępu i check-in biorą ciężkie sesje', () => {
  // Poniedziałek Sesja A 10 kg × 14, 12; wtorek wizyta L1 8 kg × 15; piątek Sesja A 12 kg × 12, 11; sobota wizyta L1 8 kg × 16.
  // Na siłowni te dwie wizyty miały inny sprzęt (maszyna i wyciąg); w domu to ten sam klucz, więc bez rozdzielenia wykres
  // skakałby 10 → 8 → 12 → 8, a check-in podawał autorowi planu wynik z lżejszej wizyty.
  const PT = dodajDni(PON, 4), SOB = dodajDni(PON, 5), ND = dodajDni(PON, 6);
  const a1 = ciezka(PON, 0, { miejsce: 'dom' }), l1 = lekka(WT, 'CODZ_L1', { miejsce: 'dom' }), a2 = ciezka(PT, 0, { miejsce: 'dom' }), l2 = lekka(SOB, 'CODZ_L1', { miejsce: 'dom' });
  const dane = puste();
  dane.wizyty.push(a1, l1, a2, l2);
  dane.serie.push(...serie(a1.id, PON, 'T25', 'hantel', [[10, 14, 3], [10, 12, 3]], 1, 'CODZ_A'), ...serie(l1.id, WT, 'T25', 'hantel', [[8, 15, 3]], 10, 'CODZ_L1'),
    ...serie(a2.id, PT, 'T25', 'hantel', [[12, 12, 3], [12, 11, 3]], 20, 'CODZ_A'), ...serie(l2.id, SOB, 'T25', 'hantel', [[8, 16, 3]], 30, 'CODZ_L1'));
  const zNazwami = { ...plan, warianty: wszystkieNazwyZDomem };
  assert.deepEqual(serieHistorii(dane, 'T25', 'hantel').map((s) => s.dzien), [PON, PON, PT, PT]);
  assert.deepEqual(historiaCwiczenia(zNazwami, dane, 'T25', PON, ND).sesje.map((s) => [s.dzien, s.obciazenie]), [[PON, 10], [PT, 12]]);
  assert.deepEqual(przyrostOdStartu(dane, 'T25'), { wariant: 'hantel', od: 10, do: 12, roznica: 2, wizyt: 2 });
  const l = liczbyTygodnia(zNazwami, wDomu, dane, PON, ND, PON);
  assert.deepEqual([l.t09.obciazenie, l.t09.powtorzenia], [12, [12, 11]], 'wynik z piątkowej Sesji A, a nie z sobotniej wizyty L1');
  // Tydzień, w którym z tego ćwiczenia była tylko wizyta L1: liczba nie znika z check-inu.
  const tylkoL = { ...puste(), wizyty: [a1, l2], serie: [...serie(a1.id, dodajDni(PON, -7), 'T25', 'hantel', [[10, 14, 3]], 1, 'CODZ_A').map((s) => ({ ...s, dzien: dodajDni(PON, -7) })), ...serie(l2.id, SOB, 'T25', 'hantel', [[8, 16, 3]], 30, 'CODZ_L1')] };
  assert.deepEqual(liczbyTygodnia(zNazwami, wDomu, tylkoL, PON, ND, PON).t09.powtorzenia, [16]);
  // Ćwiczenie, którego w ciężkich sesjach planu nie ma (dead bug: wizyty L i starsza sesja „Dom D” z miejscem w kolejce),
  // bierze wszystkie wizyty.
  const domD = ciezka(PON, 0, { rodzaj: 'dom', sesja: 'DOM_D' }), lekkaPo = lekka(WT, 'CODZ_L1', { miejsce: 'dom' });
  const bezCiezkich = { ...puste(), wizyty: [domD, lekkaPo], serie: [...serie(domD.id, PON, 'T18', 'mata', [[null, 8, 3]], 1, 'DOM_D'), ...serie(lekkaPo.id, WT, 'T18', 'mata', [[null, 10, 3]], 10, 'CODZ_L1')] };
  assert.deepEqual(serieHistorii(bezCiezkich, 'T18', 'mata').map((s) => s.dzien), [PON, WT]);
  // Wznosy bokiem z hantlami: to samo rozdzielenie (Sesja A i wizyta L1).
  const wznosy = { ...puste(), wizyty: [a1, l1], serie: [...serie(a1.id, PON, 'T06', 'hantle', [[4, 15, 3]], 1, 'CODZ_A'), ...serie(l1.id, WT, 'T06', 'hantle', [[3, 20, 3]], 10, 'CODZ_L1')] };
  assert.deepEqual(historiaCwiczenia(zNazwami, wznosy, 'T06', PON, ND).sesje.map((s) => s.dzien), [PON]);
});

test('dowód postępu po wizycie w domu: ćwiczenie bez ciężaru ma dowód w powtórzeniach, ciężar nadal liczy się bardziej', () => {
  const pozycje = planWizyty(plan, wDomu, puste(), PON, {}).pozycje;        // spięcia, pompki, podciąganie, wznosy, prostowanie ramion, przysiad
  const wizyta = (id, dzien, wyniki) => {
    const w = { ...ciezka(dzien, 0, { miejsce: 'dom' }), id, pozycje, kolej: pozycje.map((_, i) => i) }, s = [];
    pozycje.forEach((c, i) => { if (wyniki[c.id]) s.push(...serie(id, dzien, c.id, c.wariant, wyniki[c.id], 1, 'CODZ_A').map((x) => ({ ...x, pozycja: i, ...(c.bezObc ? { obciazenie: null, jednostka: 'brak' } : {}) }))); });
    return { w, s };
  };
  const d = puste();
  const a = wizyta('h1', PON, { T25: [[8, 12, 3], [8, 12, 3]], T15: [[null, 6, 4], [null, 6, 4]], T32: [[null, 3, 3], [null, 3, 3]] });
  d.wizyty.push(a.w); d.serie.push(...a.s);
  assert.equal(dowodPostepu(d, a.w), null, 'pierwsza wizyta nie ma z czym porównać');
  // Druga Sesja A: spięcia bez zmian, pompki 9 i 9 zamiast 6 i 6, podciąganie 5 i 5 zamiast 3 i 3.
  const b = wizyta('h2', dodajDni(PON, 4), { T25: [[8, 12, 3], [8, 12, 3]], T15: [[null, 9, 4], [null, 9, 4]], T32: [[null, 5, 3], [null, 5, 3]] });
  d.wizyty.push(b.w); d.serie.push(...b.s);
  const dowod = dowodPostepu(d, b.w);
  assert.ok(dowod, 'przyrost powtórzeń w ćwiczeniu bez ciężaru jest dowodem postępu');
  assert.deepEqual([dowod.rodzaj, dowod.roznica, dowod.pozycja.id, dowod.dzis, dowod.powtDzis, dowod.powtOstatnio], ['powt', 6, 'T15', null, [9, 9], [6, 6]]);
  assert.equal(maHistorie(d, b.w), true);
  // Trzecia: ciężar w spięciach z 8 na 10 kg liczy się bardziej niż kolejne powtórzenia w pompkach.
  const c = wizyta('h3', dodajDni(PON, 9), { T25: [[10, 10, 3], [10, 10, 3]], T15: [[null, 12, 4], [null, 12, 4]], T32: [[null, 5, 3], [null, 5, 3]] });
  d.wizyty.push(c.w); d.serie.push(...c.s);
  assert.deepEqual([dowodPostepu(d, c.w).rodzaj, dowodPostepu(d, c.w).pozycja.id], ['kg', 'T25']);
  // Czwarta: nic nie urosło.
  const e = wizyta('h4', dodajDni(PON, 14), { T25: [[10, 10, 3], [10, 10, 3]], T15: [[null, 12, 4], [null, 12, 4]], T32: [[null, 5, 3], [null, 5, 3]] });
  d.wizyty.push(e.w); d.serie.push(...e.s);
  assert.equal(dowodPostepu(d, e.w), null);
});

test('ćwiczenia kluczowe w domu idą po zapamiętanym zamienniku: z negatywami zamiast podciągania wykres ma negatywy', () => {
  const ids = (dane) => kluczoweDla(plan, 'dom', dane).map((x) => x.id + ':' + x.wariant);
  assert.deepEqual(ids(puste()), ['T15:podloga', 'T32:podchwyt', 'T16:kettlebell', 'T25:hantel']);
  assert.deepEqual(ids({ ...puste(), ustawienia: { 'wdom:A:T03': 'T33:drazek' } }), ['T15:podloga', 'T33:drazek', 'T16:kettlebell', 'T25:hantel']);
  // Zapamiętany klucz, którego wiersz nie zna (np. z innej wersji danych), nie zmienia listy.
  assert.deepEqual(ids({ ...puste(), ustawienia: { 'wdom:A:T03': 'T99:nic', 'wdom:B:T04': 'T16:hantel' } }), ['T15:podloga', 'T32:podchwyt', 'T16:hantel', 'T25:hantel']);
  assert.deepEqual(odpowiednikDomowy(plan, 'T03', { 'A:T03': 'T33:drazek' }), { id: 'T33', wariant: 'drazek' });
});

test('podpowiedź po górnej granicy w domu: cytuje plan pozycji, nie gubi pierwszego kroku, a licznik wraca na dół zakresu tylko przed większym ciężarem', () => {
  const a = planWizyty(plan, wDomu, puste(), PON, {}).pozycje, b = planWizyty(plan, wDomu, poPoniedzialku(), SR, {}).pozycje, l1 = planWizyty(plan, wDomu, puste(), WT, {}).pozycje;
  const po = (lista, id) => lista.find((c) => c.id === id), ogolna = plan.dom.progresja;
  // Spięcia z obciążeniem: po powtórzeniach idzie ciężar, więc następna seria startuje od dołu zakresu.
  assert.deepEqual(krokProgresji(po(a, 'T25'), 'dom', ogolna), { tekst: 'Kolejny krok z planu: ciężar (do 18 kg) (potem: ciężar wyżej nad klatką na prostych rękach, pauza 2 s).', odDolu: true });
  // Pompki: kolejny krok to pauza, nie ciężar. Licznik zostaje przy ostatnim wyniku.
  assert.deepEqual(krokProgresji(po(a, 'T15'), 'dom', ogolna), { tekst: 'Kolejny krok z planu: pauza 1 s na dole (potem: nogi na krześle, wolne opuszczanie 3 s).', odDolu: false });
  // Podciąganie: plan zaczyna od negatywów, a nie od „powtórzeń”, więc aplikacja nie zgaduje, który krok jest następny.
  assert.deepEqual(krokProgresji(po(a, 'T32'), 'dom', ogolna), { tekst: 'Z planu, kolejne kroki: negatywy; 1–3 pełne powtórzenia + negatywy; pełne serie; nachwyt; wolne opuszczanie 3 s.', odDolu: false });
  assert.equal(krokProgresji(po(b, 'T40'), 'dom', ogolna).tekst, 'Z planu, kolejne kroki: obie nogi; wolny powrót 3 s; jednonóż.');
  // Wizyta lekka: plan podaje jedno zdanie; licznik zostaje.
  assert.deepEqual(krokProgresji(po(l1, 'T06'), 'dom', ogolna), { tekst: 'Z planu: bez progresji w L (progresja w sesji A).', odDolu: false });
  assert.deepEqual(krokProgresji(po(l1, 'T25'), 'dom', ogolna), { tekst: 'Z planu: powtórzenia (ciężar jak w A minus 1 krok).', odDolu: false });
  assert.equal(krokProgresji(po(l1, 'T19'), 'dom', ogolna).tekst, 'Z planu, kolejne kroki: dłuższe utrzymanie; noga górna uniesiona.');
  // Zamiennik nie dziedziczy kroków wersji głównej (pompki z pauzą nie mają „ciężaru”): dostaje kolejność ogólną z dokumentu.
  const OGOLNE = 'W domu plan podaje kolejność: większy ciężar, jeśli sprzęt pozwala (hantle do 10 kg, kettlebell do 18 kg); potem tempo 3 s w dół i pauza 1–2 s w najtrudniejszym punkcie; potem trudniejszy wariant (dłuższa dźwignia, jednorącz lub jednonóż, podwyższenie).';
  assert.deepEqual(krokProgresji(pozycjaZamiennikaDomowego(plan, po(b, 'T31'), 'T15:pauza-2s', 1), 'dom', ogolna), { tekst: OGOLNE, odDolu: false });
  assert.deepEqual(krokProgresji(pozycjaZamiennikaDomowego(plan, po(b, 'T16'), 'T16:hantel', 1), 'dom', ogolna), { tekst: OGOLNE, odDolu: true });
  // Plan 5–16 w domu: ta sama kolejność ogólna; ćwiczenie z ciężarem startuje od dołu zakresu.
  const p516 = pozycje516(plan516, plan, 'A', { blok: 1, tb: 1 }, 'dom');
  assert.deepEqual(krokProgresji(p516.find((c) => !c.bezObc && c.powt), 'dom', ogolna), { tekst: OGOLNE, odDolu: true });
  // Siłownia bez zmian.
  const wyciskanie = planWizyty(plan, codzienny, puste(), PON, {}).pozycje.find((c) => c.id === 'T01');
  assert.deepEqual(krokProgresji(wyciskanie, 'silownia', ogolna), { tekst: 'Dziś ciężar o jeden poziom wyżej, od ' + wyciskanie.powt[0] + ' powtórzeń.', odDolu: true });

  // Zakres bez rozpiętości w domu (Pallof press z gumą: 10 na stronę; spacer z kettlebellem: 30 s): „górna granica” jest
  // spełniona zawsze, więc podpowiedź wracałaby przy każdej sesji. Nie ma jej wcale.
  const pallof = po(b, 'T11'), dziesiec = { serie: [{ powtorzenia: 10, rir: 3 }, { powtorzenia: 10, rir: 3 }], zaplanowane: 2, rirPlan: 3, taSamaSesja: true };
  assert.deepEqual(pallof.powt, [10, 10]);
  assert.equal(warunekProgresji(pallof, dziesiec), false);
  const spacer = pozycjaZamiennikaDomowego(plan, pallof, 'T37:kettlebell', 1);
  assert.equal(warunekProgresji(spacer, { serie: [{ sekundy: 30, rir: null }, { sekundy: 30, rir: null }], zaplanowane: 2, rirPlan: null, taSamaSesja: true }), false);

  // Licznik powtórzeń na start serii po spełnionym warunku.
  const dwadziescia = (obciazenie, rir) => ({ serie: [{ powtorzenia: 20, rir, obciazenie, jednostka: obciazenie == null ? 'brak' : 'kg' }, { powtorzenia: 20, rir, obciazenie, jednostka: obciazenie == null ? 'brak' : 'kg' }], zaplanowane: 2, rirPlan: rir, taSamaSesja: true });
  assert.deepEqual([wartosciStartowe(po(a, 'T25'), dwadziescia(8, 3), 0).podnies, wartosciStartowe(po(a, 'T25'), dwadziescia(8, 3), 0).ile], [true, 10], 'przed większym ciężarem od dołu zakresu');
  assert.deepEqual([wartosciStartowe(po(a, 'T15'), dwadziescia(null, 4), 0).podnies, wartosciStartowe(po(a, 'T15'), dwadziescia(null, 4), 0).ile], [true, 20], 'przed pauzą licznik zostaje');
  assert.deepEqual([wartosciStartowe(po(l1, 'T06'), dwadziescia(4, 3), 0).podnies, wartosciStartowe(po(l1, 'T06'), dwadziescia(4, 3), 0).ile], [true, 20], 'w wizycie lekkiej plan nie przewiduje progresji');
});

test('plan 5–16 w domu: zamiana wariantu w trakcie wizyty przelicza zapas i dopiski dla nowego ćwiczenia', () => {
  const k1 = { blok: 1, tb: 1 }, a = pozycje516(plan516, plan, 'A', k1, 'dom'), podciaganie = a.find((c) => c.slot === 'PL_VERT');
  assert.deepEqual([podciaganie.id, podciaganie.powt], ['T32', [3, 10]]);
  assert.ok(podciaganie.rir != null);
  // Podciąganie → negatywy: negatywy nie mają RIR, tylko tempo i warunek końca serii.
  const negatywy = pozycjaWariantu(plan516, plan, 'A', k1, 'dom', podciaganie, 'T33:drazek');
  assert.deepEqual([negatywy.id, negatywy.powt, negatywy.rir, negatywy.rirTxt, negatywy.tempo, negatywy.serie], ['T33', [3, 5], null, null, '5 s opuszczania', podciaganie.serie]);
  assert.ok(negatywy.koniec);
  // I z powrotem: podciąganie odzyskuje RIR z planu tego tygodnia.
  const zPowrotem = pozycjaWariantu(plan516, plan, 'A', k1, 'dom', negatywy, 'T32:podchwyt');
  assert.deepEqual([zPowrotem.rir, zPowrotem.rirTxt, zPowrotem.koniec], [podciaganie.rir, podciaganie.rirTxt, null]);
  // Po korekcie „o serię mniej” zapas jest o 1 większy także po zamianie przez ćwiczenie bez RIR.
  const mniej = mniejSerii(a).find((c) => c.slot === 'PL_VERT'), negMniej = pozycjaWariantu(plan516, plan, 'A', k1, 'dom', mniej, 'T33:drazek', { tryb: 'mniej' });
  assert.deepEqual([negMniej.serie, negMniej.rir], [mniej.serie, null]);
  assert.equal(pozycjaWariantu(plan516, plan, 'A', k1, 'dom', negMniej, 'T32:podchwyt', { tryb: 'mniej' }).rir, podciaganie.rir + 1);
  // Blok 3, tydzień 3: plan dopuszcza ostatnią serię bliżej upadku. Ćwiczenie z listy „bez upadku” nie dostaje tego dopisku
  // także wtedy, gdy wchodzi przez zamianę (wyciskanie kettlebella jednorącz, prostowanie ramion leżąc).
  const k3 = { blok: 3, tb: 3 }, c3 = pozycje516(plan516, plan, 'C', k3, 'dom');
  for (const [slot, klucz] of [['BARK_PRESS', 'T41:kettlebell'], ['TRICEPS', 'T35:hantle'], ['TRICEPS', 'T17:hantel'], ['TRICEPS', 'T34:porecze']]) {
    const obecna = c3.find((c) => c.slot === slot);
    if (!obecna || obecna.id + ':' + obecna.wariant === klucz) continue;
    const n = pozycjaWariantu(plan516, plan, 'C', k3, 'dom', obecna, klucz);
    assert.ok(n, 'zamiana na ' + klucz);
    assert.deepEqual([n.bezUpadku, n.ostatniaSeria], [true, null], klucz);
    assert.doesNotMatch(n.rirTxt || '', /ostatniej serii/, klucz + ': „bez upadku” nie ma dopisku o ostatniej serii');
  }
  // W drugą stronę: ćwiczenie, które wolno doprowadzić bliżej upadku, dostaje dopisek po zamianie z ćwiczenia „bez upadku”.
  const triceps = c3.find((c) => c.slot === 'TRICEPS'), pompki = pozycjaWariantu(plan516, plan, 'C', k3, 'dom', triceps, 'T26:podloga');
  if (pompki) assert.equal(pompki.bezUpadku, false);
  // Na siłowni podciąganie i negatywy wzięte jako wariant domowy mają własny zakres z dokumentu, a nie ogólne 8–30.
  const naSilowni = pozycje516(plan516, plan, 'A', k1, 'silownia').find((c) => c.slot === 'PL_VERT');
  assert.deepEqual(pozycjaWariantu(plan516, plan, 'A', k1, 'silownia', naSilowni, 'T32:podchwyt').powt, [3, 10]);
  const negNaSilowni = pozycjaWariantu(plan516, plan, 'A', k1, 'silownia', naSilowni, 'T33:drazek');
  assert.deepEqual([negNaSilowni.powt, negNaSilowni.rir, negNaSilowni.tempo], [[3, 5], null, '5 s opuszczania']);
  // Wersja skrócona: bez dopisku o ostatniej serii, zapas z planu.
  const bark = c3.find((c) => c.slot === 'BARK_BOK');
  if (bark && bark.ostatniaSeria) {
    const inny = wariantySlotu(plan516, 'BARK_BOK', 'dom').find((w) => w.id + ':' + w.wariant !== bark.id + ':' + bark.wariant);
    const skrot = pozycjaWariantu(plan516, plan, 'C', k3, 'dom', bark, inny.id + ':' + inny.wariant, { tryb: 'skrot' });
    assert.deepEqual([skrot.ostatniaSeria, skrot.rirTxt], [null, String(skrot.rir)]);
  }
});

test('krótka sesja „Dom D” w check-inie i w opisie wyboru: autor planu widzi, że była, a właściciel, czego nie zastępuje', () => {
  const ND = dodajDni(PON, 6), a = ciezka(PON, 0, { miejsce: 'dom' }), domD = { ...lekka(SR, 'DOM_D', { miejsce: 'dom' }), rodzaj: 'dom', nazwa: 'Dom D', awaryjna: true, zaplanowana: 'CODZ_B' };
  const dane = { ...puste(), wizyty: [a, domD] };
  const l = liczbyTygodnia(plan, wDomu, dane, PON, ND, PON);
  assert.deepEqual(l.ciezkie, { zrobione: 1, plan: 3, wDomu: 1, awaryjne: 1 });
  assert.match(tekstCheckinu(l, {}), /ciężkie sesje: 1 z 3 \(w domu: 1; do tego krótka sesja „Dom D”: 1\)/);
  // Bez sesji awaryjnej pola nie ma, a dopisek zostaje jak był.
  const bez = liczbyTygodnia(plan, wDomu, { ...puste(), wizyty: [a] }, PON, ND, PON);
  assert.deepEqual(bez.ciezkie, { zrobione: 1, plan: 3, wDomu: 1 });
  assert.match(tekstCheckinu(bez, {}), /ciężkie sesje: 1 z 3 \(w domu: 1\)/);
  // Na siłowni: sam dopisek o krótkiej sesji.
  const naSilowni = liczbyTygodnia(plan, codzienny, { ...puste(), wizyty: [ciezka(PON, 0), domD] }, PON, ND, PON);
  assert.match(tekstCheckinu(naSilowni, {}), /ciężkie sesje: 1 z 3 \(do tego krótka sesja „Dom D”: 1\)/);
  // Opis wyboru w arkuszu „Plan na dziś”.
  const o = opcjeDnia(plan, wDomu, puste(), PON, {});
  assert.match(skutekPlanu(o.plan('domd', 'dom'), o.rezerwa), /Sesja A zostaje następna w kolejce, a Dom D nie liczy się do poziomu planu ani do ciężkich sesji tygodnia\./);
});

test('zapamiętać da się tylko opcję z wiersza planu: dead bug z wersji skróconej wizyty lekkiej działa na jeden dzień', () => {
  const l1 = planWizyty(plan, wDomu, puste(), WT, {}).pozycje, spiecia = l1[0];
  assert.equal(daSieZapamietac(plan, spiecia), true, 'wersja z planu');
  assert.equal(daSieZapamietac(plan, pozycjaZamiennikaDomowego(plan, spiecia, 'T25:nogi-krzeslo', 1)), true, 'zamiennik z wiersza');
  const deadBug = pozycjaZamiennikaDomowego(plan, spiecia, 'T18:mata', 1, { tryb: 'skrot', skroconaL: true });
  assert.equal(deadBug.id, 'T18');
  assert.equal(daSieZapamietac(plan, deadBug), false, 'dead bug nie jest opcją wiersza, więc następna wizyta i tak zaczęłaby od wersji z planu');
  assert.equal(daSieZapamietac(plan, planWizyty(plan, codzienny, puste(), WT, {}).pozycje[0]), false, 'pozycja siłowniana');
});

test('dane planu 5–16: domyślny wariant sesji istnieje na liście swojego slotu, także po podmianie list domowych', () => {
  // Sesja C miała w domu własny wariant domyślny (wiosłowanie hantlem), którego nowa lista slotu „najszerszy” nie zawiera.
  // Wpis, którego lista nie zna, nie działa, a sesja po cichu bierze co innego, niż zapisano; narzędzie ma go usuwać.
  const braki = [];
  for (const [sesja, sloty] of Object.entries(plan516.domyslne)) for (const [slot, miejsca] of Object.entries(sloty)) for (const [miejsce, klucz] of Object.entries(miejsca)) {
    if (!wariantySlotu(plan516, slot, miejsce).some((w) => w.id + ':' + w.wariant === klucz)) braki.push([sesja, slot, miejsce, klucz].join(' / '));
  }
  assert.deepEqual(braki, []);
  // Sesja C w domu: klatka ma inne ćwiczenie niż w A (ustalenie właściciela z 23.12.2026), najszerszy pierwszy wariant listy.
  const c = pozycje516(plan516, plan, 'C', { blok: 1, tb: 1 }, 'dom'), a = pozycje516(plan516, plan, 'A', { blok: 1, tb: 1 }, 'dom');
  assert.equal(c.find((x) => x.slot === 'KL_PRESS').id, 'T31');
  assert.equal(a.find((x) => x.slot === 'KL_PRESS').id, 'T15');
  assert.equal(c.find((x) => x.slot === 'PL_VERT').id, 'T32');
});
