// Testy w przeglądarce kroku B1: karta Regularność ze stosem 12 tygodni i passą, ekran powrotu po przerwie,
// wyróżnienie wizyty po przerwie, wpis wsteczny dni sprzed aplikacji.
// Uruchomienie: node tools/build-app.mjs && node --test "test/e2e/*.test.mjs"
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { otworz, zamknijSrodowisko, ustawCzas, minelo, dokonczSerie, calaWizyta, zBazy, uklad, naEkran, karta, wpiszDoBazy, gotowaWizyta } from './pomoc.mjs';

after(zamknijSrodowisko);

const tekst = (strona, sel = '.scr') => strona.locator(sel).innerText();
const bezBledow = (bledy) => assert.deepEqual(bledy, [], 'konsola przeglądarki bez błędów');
async function dobryUklad(strona, gdzie) {
  assert.deepEqual(await uklad(strona), { male: [], zaSzerokie: [], przewijaniePoziome: false }, 'układ: ' + gdzie);
}
const dzien = (pon, n) => { const d = new Date(Date.parse(pon + 'T00:00:00Z') + n * 864e5); return d.toISOString().slice(0, 10); };
/** Wizyty z zapisu tygodni jak w prototypie (plan codzienny: ciężkie sesje w poniedziałek, środę i piątek):
 *  F pełna, P niepełna, S skrócona, W walking pad, Z odpoczynek z reguły, M opuszczona, kreska i kropka: nic. */
function zTygodni(tygodnie, pon0 = '2026-12-14') {
  const wizyty = [];
  let k = 0;
  const lekka = { sesja: 'CODZ_L1', nazwa: 'Wizyta L1', rodzaj: 'lekka', kolejka: null, zr: 4, ws: 4 };
  tygodnie.forEach((t, ti) => t.split('').forEach((s, di) => {
    const d = dzien(pon0, ti * 7 + di), ciezki = di === 0 || di === 2 || di === 4;
    const ciezka = (pola = {}) => { const w = gotowaWizyta(d, { sesja: k ? 'CODZ_B' : 'CODZ_A', nazwa: k ? 'Sesja B' : 'Sesja A', kolejka: k, ...pola }); k = (k + 1) % 2; return w; };
    if (s === 'F') wizyty.push(ciezki ? ciezka() : gotowaWizyta(d, lekka));
    else if (s === 'P') wizyty.push(ciezki ? ciezka({ stan: 'niepelna', zr: 6, ws: 12 }) : gotowaWizyta(d, { ...lekka, stan: 'niepelna', zr: 2 }));
    else if (s === 'S') wizyty.push(gotowaWizyta(d, { ...lekka, stan: 'skrocona', tryb: 'skrot', zr: 1, ws: 1 }));
    else if (s === 'W') wizyty.push(gotowaWizyta(d, { sesja: 'WALKING_PAD', nazwa: 'Walking pad', rodzaj: 'chod', kolejka: null, zr: 0, ws: 0, rozgrzewka: { co: 'Walking pad', minuty: [20, 40], zrobioneMin: 30 } }));
    else if (s === 'Z') wizyty.push(gotowaWizyta(d, { sesja: 'CODZ_L2', nazwa: 'Wizyta L2', rodzaj: 'odpoczynek', stan: 'odpoczynek', kolejka: null, zr: 0, ws: 0 }));
  }));
  return wizyty;
}
/** Przykład z prototypu: rozruch od środy 16.12, tydzień 1 z jednym opuszczonym dniem, tydzień 2 pełny. */
const PRZYKLAD = ['--FSFWF', 'FFPMWFZ', 'FWFFWFS'];
const przyklad = () => ({ ustawienia: { pierwszyDzien: '2026-12-16' }, wizyty: zTygodni(PRZYKLAD) });
/** Usuwa jedno ustawienie prosto z bazy aplikacji i otwiera ją ponownie. */
async function usunUstawienie(strona, klucz) {
  await strona.evaluate((k) => new Promise((ok, zle) => {
    const q = indexedDB.open('silownia');
    q.onerror = () => zle(q.error);
    q.onsuccess = () => { const db = q.result, t = db.transaction(['ustawienia'], 'readwrite'); t.objectStore('ustawienia').delete(k); t.oncomplete = () => { db.close(); ok(null); }; };
  }), klucz);
  await strona.reload(); await strona.locator('.scr').waitFor();
}
/** Cztery oceny poranne 2 (z nich powstaje baza) i dzisiejsza o podanej wartości. */
const oceny = (dzis, wartosc) => ['2026-12-17', '2026-12-18', '2026-12-19', '2026-12-20'].map((dzien) => ({ dzien, ocena: 2, flaga: false, masa: null }))
  .concat([{ dzien: dzis, ocena: wartosc, flaga: false, masa: null }]);
const ocenaDzis = (dzien) => [{ dzien, ocena: 2, flaga: false, masa: null, czas: Date.parse(dzien + 'T08:00:00+01:00') }];
const kafle = (strona) => strona.locator('.tile').allInnerTexts().then((l) => l.map((t) => t.replace(/\s+/g, ' ').trim()));
const klasyWiersza = (strona, nr) => strona.locator('.g-stack .cell').evaluateAll((els, n) => els.slice(n * 7, n * 7 + 7).map((e) => e.className.replace(/\s+/g, ' ').trim()), nr);

test('karta Regularność: stos 12 tygodni z rozruchem, zawleczka przy bieżącym tygodniu, passa, tygodnie ukończone i znacznik powrotu', async () => {
  // Poniedziałek tygodnia 3, przed wizytą.
  const { strona, kontekst, bledy } = await otworz({ czas: '2027-01-04T18:00:00+01:00' });
  await wpiszDoBazy(strona, przyklad());
  await naEkran(strona, 'dzis');
  await karta(strona, 'Regularność');
  assert.deepEqual(await kafle(strona), ['Tydzień 3 0 z 7 zaliczonych dni, próg tygodnia: 5', 'Passa 18 dni znosi jedno potknięcie']);
  assert.deepEqual(await strona.locator('.g-stack .wk').allInnerTexts(), ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12']);
  assert.equal(await strona.locator('.g-stack .wk.cur').innerText(), '3');
  assert.equal(await strona.locator('.g-stack .pin.cur').count(), 1);
  assert.deepEqual(await klasyWiersza(strona, 0), ['cell s-pre', 'cell s-pre', 'cell s-F', 'cell s-S', 'cell s-F', 'cell s-W', 'cell s-F']);
  assert.deepEqual(await klasyWiersza(strona, 1), ['cell s-F', 'cell s-F', 'cell s-P', 'cell s-M', 'cell s-W ret', 'cell s-F', 'cell s-Z']);
  assert.deepEqual(await klasyWiersza(strona, 3), ['cell is-today', 'cell', 'cell', 'cell', 'cell', 'cell', 'cell']);
  assert.equal(await strona.locator('.g-stack .cell').nth(11).getAttribute('aria-label'), 'Tydzień 1, piątek: walking pad, powrót po przerwie');
  assert.equal(await strona.locator('.g-stack .cell').nth(21).getAttribute('aria-label'), 'Tydzień 3, poniedziałek: przed nami, dziś');
  assert.match(await tekst(strona, '.gridwrap'), /12 tygodni planu\s+ukończone: 2, cel: 10 z 12/);
  assert.match(await tekst(strona, '.legend'), /powrót po przerwie/);
  assert.match(await tekst(strona), /Jedno potknięcie jej nie przerywa; przerywają dopiero dwa opuszczone dni z rzędu\./);
  assert.match(await tekst(strona), /Wiersz 0 to rozruch przed tygodniem 1\./);
  const dowody = (await strona.locator('.proofs').first().innerText()).replace(/\s+/g, ' ');
  assert.match(dowody, /Tygodnie ukończone 2 cel: 10 z 12 tygodni/);
  assert.match(dowody, /Zaliczone dni od początku 18/);
  await dobryUklad(strona, 'Regularność ze stosem');
  bezBledow(bledy); await kontekst.close();
});

test('ekran powrotu po dwóch opuszczonych dniach: cel, fakty, jeden przycisk; tego samego dnia nie wraca', async () => {
  // Środa tygodnia 3 przed godziną startu: poniedziałek (Sesja A) i wtorek (wizyta L1) wypadły.
  const { strona, kontekst, bledy } = await otworz({ czas: '2027-01-06T18:00:00+01:00' });
  await wpiszDoBazy(strona, przyklad());
  await naEkran(strona, 'powrot');
  assert.equal(await strona.locator('.tabbar').count(), 0, 'ekran powrotu nie ma paska kart');
  const t = await tekst(strona);
  assert.match(t, /Cel się nie zmienił: sylwetka do zdjęć i modelingu w ok\. 6 miesięcy\./);
  assert.match(t, /Ostatnia wizyta była 3 dni temu\./);
  assert.deepEqual((await strona.locator('.back-facts li').allInnerTexts()).map((x) => x.replace(/\s+/g, ' ')), ['Poniedziałek, Sesja A nie odbyła się', 'Wtorek, wizyta L1 nie odbyła się']);
  assert.match(t, /Najbliższa wizyta jest dziś: Sesja A wraca z poniedziałku\./);
  assert.doesNotMatch(t, /zerwan|stracon|niestety/i);
  assert.equal(await strona.locator('.view-powrot button').count(), 1, 'jeden przycisk');
  await dobryUklad(strona, 'ekran powrotu');
  await strona.getByRole('button', { name: 'Wracam do najbliższej wizyty' }).click();
  await naEkran(strona, 'dzis');
  assert.equal(await strona.locator('.hero h1').innerText(), 'Sesja A');
  assert.equal((await zBazy(strona)).ustawienia.find((x) => x.klucz === 'powrot:2027-01-06').wartosc, true);
  // Ponowne otwarcie tego samego dnia: bez ekranu powrotu. Także adres ekranu powrotu (np. po cofnięciu) prowadzi na Dziś.
  await strona.reload(); await strona.locator('.scr').waitFor();
  await naEkran(strona, 'dzis');
  await strona.evaluate(() => { location.hash = '#/powrot'; });
  await naEkran(strona, 'dzis');
  // Passa po dwóch opuszczonych dniach: liczba bez komunikatu o stracie.
  await karta(strona, 'Regularność');
  // Po przerwie kafel nie pokazuje zera (wniosek 5 z badań etapu 1): stoi w nim licznik, który nie maleje.
  assert.equal((await kafle(strona))[1], 'Zaliczone dni 18 dni nowa passa zaczyna się od najbliższej wizyty');
  assert.doesNotMatch((await kafle(strona)).join(' '), /Passa 0|\b0 dni/);
  // Następnego dnia, nadal bez wizyty, ekran wraca przy wejściu na Dziś i liczy dalej.
  await ustawCzas(strona, '2027-01-07T18:00:00+01:00');
  await strona.getByRole('link', { name: 'Dziś', exact: true }).click();
  await naEkran(strona, 'powrot');
  assert.match(await tekst(strona), /Ostatnia wizyta była 4 dni temu\./);
  assert.equal(await strona.locator('.back-facts li').count(), 3);
  bezBledow(bledy); await kontekst.close();
});

test('po godzinie startu przycisk powrotu od razu zaczyna wizytę, a po niej kratka ma znacznik powrotu', async () => {
  // Środa tygodnia 3, 22:30 (planowy start 22:10). Oceny porannej nie ma: wpisuje się ją na ekranie Dziś, a ten jest
  // za ekranem powrotu, więc warunek oceny odcinałby tę drogę całkowicie (ustalenie I2 z przeglądu kodu).
  const { strona, kontekst, bledy } = await otworz({ czas: '2027-01-06T22:30:00+01:00' });
  await wpiszDoBazy(strona, przyklad());
  await naEkran(strona, 'powrot');
  await strona.getByRole('button', { name: 'Wracam: zaczynam wizytę' }).click();
  await naEkran(strona, 'sesja');
  // W trakcie wizyty ekran powrotu nie wraca, także po ponownym otwarciu i nawet gdyby znacznik dnia zniknął.
  await usunUstawienie(strona, 'powrot:2027-01-06');
  await strona.evaluate(() => { location.hash = '#/dzis'; });
  await naEkran(strona, 'dzis');
  await strona.evaluate(() => { location.hash = '#/sesja'; }); await naEkran(strona, 'sesja');
  await minelo(strona, 11 * 60); await strona.getByRole('button', { name: 'Bieżnia zrobiona' }).click();
  await dokonczSerie(strona);
  await strona.getByRole('button', { name: 'Zakończ wizytę', exact: true }).click();
  await naEkran(strona, 'po');
  assert.match(await strona.locator('.lit .cell').getAttribute('class'), /\bret\b/);
  const linia = (await strona.locator('.proofline').innerText()).replace(/\s+/g, ' ');
  assert.match(linia, /Powrót po przerwie 2 dni bez wizyty zakończone tą wizytą\. Ta kratka dostaje znacznik powrotu\./);
  await strona.getByRole('button', { name: 'Zobacz regularność' }).click(); await naEkran(strona, 'regularnosc');
  assert.deepEqual(await klasyWiersza(strona, 3), ['cell s-M', 'cell s-M', 'cell s-F ret is-today', 'cell', 'cell', 'cell', 'cell']);
  assert.equal(await strona.locator('.weekstrip .wday.today .cell.ret').count(), 1, 'pasek bieżącego tygodnia też ma znacznik powrotu');
  assert.equal(await strona.locator('.weekstrip .cell.ret').count(), 1);
  assert.equal((await kafle(strona))[1], 'Passa 1 dzień znosi jedno potknięcie');
  bezBledow(bledy); await kontekst.close();
});

test('przed godziną startu przycisk prowadzi na ekran Dziś; godzina startu, znacznik dnia i wpis wsteczny liczą się w dobie planu', async () => {
  // 22:00: po godzinie wyjścia (21:50), ale przed godziną startu (wyjście plus 20 minut dojścia).
  const { strona, kontekst, bledy } = await otworz({ czas: '2027-01-06T22:00:00+01:00' });
  await wpiszDoBazy(strona, przyklad());
  await naEkran(strona, 'powrot');
  assert.equal(await strona.getByRole('button', { name: 'Wracam: zaczynam wizytę' }).count(), 0);
  // Pół godziny po północy to nadal ten sam dzień planu i już po godzinie startu.
  await ustawCzas(strona, '2027-01-07T00:30:00+01:00');
  await naEkran(strona, 'powrot');
  assert.equal(await strona.getByRole('button', { name: 'Wracam: zaczynam wizytę' }).count(), 1);
  assert.equal(await strona.locator('.back-facts li').count(), 2, 'środa trwa: do przerwy należą poniedziałek i wtorek');
  await ustawCzas(strona, '2027-01-06T22:00:00+01:00');
  await strona.getByRole('button', { name: 'Wracam do najbliższej wizyty' }).click();
  await naEkran(strona, 'dzis');
  assert.equal((await zBazy(strona)).wizyty.some((w) => w.dzien === '2027-01-06'), false, 'stoper bieżni nie ruszył w domu');
  // Po północy znacznik nadal dotyczy środy (ekran nie wraca), a arkusz uzupełniania kończy się na wtorku.
  await ustawCzas(strona, '2027-01-07T00:30:00+01:00');
  await naEkran(strona, 'dzis');
  assert.deepEqual((await zBazy(strona)).ustawienia.map((x) => x.klucz).filter((k) => k.startsWith('powrot:')), ['powrot:2027-01-06']);
  await karta(strona, 'Regularność');
  await strona.getByRole('button', { name: 'Uzupełnij wcześniejsze dni' }).click();
  assert.equal(await strona.locator('.sheet[data-typ="wsteczny"] .wst-dzien b').first().innerText(), 'Wtorek, 5 stycznia');
  await strona.locator('.sheet[data-typ="wsteczny"]').getByRole('button', { name: 'Gotowe' }).click();
  // O 4:30 zaczyna się czwartek: środa bez wizyty jest już opuszczona i ekran powrotu wraca z trzema dniami.
  await ustawCzas(strona, '2027-01-07T04:30:00+01:00');
  await strona.getByRole('link', { name: 'Dziś', exact: true }).click();
  await naEkran(strona, 'powrot');
  assert.equal(await strona.locator('.back-facts li').count(), 3);
  bezBledow(bledy); await kontekst.close();
});

test('dzień, w którym reguła oceny porannej pozwala odpocząć: przycisk prowadzi na ekran Dziś, gdzie jest wybór', async () => {
  // Wtorek tygodnia 1, 22:30. Aplikacja od soboty, trzy dni bez wizyty; dzisiejsza ocena o 3 powyżej bazy w dzień lekki.
  // (Ocena przy widocznym ekranie powrotu zdarza się rzadko, np. gdy przerwa urosła po wpisie wstecznym z tego samego dnia.)
  const { strona, kontekst, bledy } = await otworz({ czas: '2026-12-22T22:30:00+01:00' });
  await wpiszDoBazy(strona, { ustawienia: { pierwszyDzien: '2026-12-19' }, oceny: oceny('2026-12-22', 5) });
  await naEkran(strona, 'powrot');
  assert.equal(await strona.locator('.back-facts li').count(), 3);
  assert.equal(await strona.getByRole('button', { name: 'Wracam: zaczynam wizytę' }).count(), 0);
  await strona.getByRole('button', { name: 'Wracam do najbliższej wizyty' }).click();
  await naEkran(strona, 'dzis');
  assert.equal(await strona.getByRole('button', { name: 'Odpoczywam dziś' }).count(), 1, 'wybór odpoczynku jest na ekranie Dziś');
  assert.equal((await zBazy(strona)).wizyty.length, 0);
  bezBledow(bledy); await kontekst.close();
});

test('dzień wolny z planu po przerwie: ekran powrotu mówi o tym wprost i niczego nie zaczyna', async () => {
  // Plan podstawowy, środa tygodnia 1 (wolna), 22:30: wypadły poniedziałek i wtorek.
  const { strona, kontekst, bledy } = await otworz({ czas: '2026-12-23T22:30:00+01:00', wariant: 'podstawowy' });
  await wpiszDoBazy(strona, { ustawienia: { pierwszyDzien: '2026-12-21' } });
  await naEkran(strona, 'powrot');
  assert.match(await tekst(strona), /Dziś jest dzień wolny z planu\. Wracasz przy najbliższej wizycie\./);
  await strona.getByRole('button', { name: 'Wracam do najbliższej wizyty' }).click();
  await naEkran(strona, 'dzis');
  assert.equal((await zBazy(strona)).wizyty.length, 0);
  bezBledow(bledy); await kontekst.close();
});

test('dzień z zapisaną wizytą nie pokazuje ekranu powrotu, a stare znaczniki powrotu są sprzątane', async () => {
  // Środa tygodnia 3 po dwóch opuszczonych dniach; dzisiejsza wizyta jest już zapisana, znacznika dnia nie ma.
  const { strona, kontekst, bledy } = await otworz({ czas: '2027-01-06T23:30:00+01:00' });
  await wpiszDoBazy(strona, { ustawienia: { pierwszyDzien: '2026-12-16', 'powrot:2026-12-10': true, 'powrot:2027-01-05': true },
    wizyty: [...zTygodni(PRZYKLAD), gotowaWizyta('2027-01-06', { sesja: 'CODZ_A', kolejka: 0 })] });
  await naEkran(strona, 'dzis');
  assert.equal(await strona.locator('.hero h1').innerText(), 'Sesja A zrobiona');
  const klucze = (await zBazy(strona)).ustawienia.map((x) => x.klucz).filter((k) => k.startsWith('powrot:'));
  assert.deepEqual(klucze, ['powrot:2027-01-05'], 'znacznik sprzed ponad dwóch tygodni zniknął, wczorajszy został');
  bezBledow(bledy); await kontekst.close();
});

test('plan podstawowy: opuszczony walking pad jest nazwany poprawnie, a dzień wolny z planu nie liczy się do przerwy', async () => {
  // Czwartek tygodnia 1: wypadły poniedziałek (Sesja A) i wtorek (walking pad); środa jest wolna z planu.
  const { strona, kontekst, bledy } = await otworz({ czas: '2026-12-24T18:00:00+01:00', wariant: 'podstawowy' });
  assert.deepEqual(((await zBazy(strona)).ustawienia.find((x) => x.klucz === 'historiaPlanu') || { wartosc: [] }).wartosc, [], 'wybór wariantu przy pierwszym uruchomieniu nie jest zmianą planu');
  await wpiszDoBazy(strona, { ustawienia: { pierwszyDzien: '2026-12-21' } });
  await naEkran(strona, 'powrot');
  assert.deepEqual((await strona.locator('.back-facts li').allInnerTexts()).map((x) => x.replace(/\s+/g, ' ')), ['Poniedziałek, Sesja A nie odbyła się', 'Wtorek, walking pad nie odbył się']);
  assert.match(await tekst(strona), /Aplikacja nie ma jeszcze zapisanej żadnej wizyty\./);
  assert.match(await tekst(strona), /Najbliższa wizyta jest dziś: Sesja A wraca z poniedziałku\./);
  bezBledow(bledy); await kontekst.close();
});

test('jeden opuszczony dzień nie pokazuje ekranu powrotu i nie przerywa passy', async () => {
  // Wtorek tygodnia 3: wypadł tylko poniedziałek.
  const { strona, kontekst, bledy } = await otworz({ czas: '2027-01-05T18:00:00+01:00' });
  await wpiszDoBazy(strona, przyklad());
  await naEkran(strona, 'dzis');
  await karta(strona, 'Regularność');
  assert.equal((await kafle(strona))[1], 'Passa 18 dni znosi jedno potknięcie');
  // Wizyta po jednym opuszczonym dniu dostaje znacznik na kratce, ale linia pod kratką zostaje dla postępu.
  await karta(strona, 'Dziś');
  await calaWizyta(strona);
  assert.match(await strona.locator('.lit .cell').getAttribute('class'), /\bret\b/);
  assert.match(await tekst(strona, '.lit'), /Kratka ma znacznik powrotu po jednym opuszczonym dniu\./);
  assert.doesNotMatch(await strona.locator('.proofline').innerText(), /Powrót po przerwie/);
  bezBledow(bledy); await kontekst.close();
});

test('długa przerwa i brak jakiejkolwiek wizyty: ekran powrotu mieści się i mówi prawdę', async () => {
  // Dwanaście dni bez wizyty po przykładzie z prototypu; mały ekran.
  const { strona, kontekst, bledy } = await otworz({ czas: '2027-01-16T18:00:00+01:00', szer: 375, wys: 667 });
  await wpiszDoBazy(strona, przyklad());
  await naEkran(strona, 'powrot');
  const t = await tekst(strona);
  assert.match(t, /Ostatnia wizyta była 13 dni temu\./);
  assert.equal(await strona.locator('.back-facts li').count(), 3, 'lista pokazuje trzy ostatnie dni');
  assert.match(t, /Wypadło 12 dni z planu\. Poniżej trzy ostatnie\./);
  await dobryUklad(strona, 'ekran powrotu po długiej przerwie, 375 px');
  const przycisk = await strona.locator('.view-powrot .btn-primary').boundingBox();
  assert.ok(przycisk.y + przycisk.height <= 667, 'przycisk jest widoczny bez przewijania');
  await kontekst.close();
  // Aplikacja zainstalowana pięć dni temu, żadnej wizyty: ekran nie mówi o „ostatniej wizycie”.
  const nowa = await otworz({ czas: '2026-12-26T18:00:00+01:00' });
  await wpiszDoBazy(nowa.strona, { ustawienia: { pierwszyDzien: '2026-12-21' } });
  await naEkran(nowa.strona, 'powrot');
  const n = await tekst(nowa.strona);
  assert.match(n, /Aplikacja nie ma jeszcze zapisanej żadnej wizyty\./);
  assert.match(n, /Wypadło 5 dni z planu\. Poniżej trzy ostatnie\./);
  assert.doesNotMatch(n, /Ostatnia wizyta/);
  bezBledow(bledy); bezBledow(nowa.bledy); await nowa.kontekst.close();
});

test('wpis wsteczny: dni sprzed aplikacji dostają kratkę, wpis da się zmienić i usunąć, kolejka sesji zostaje', async () => {
  // Środa tygodnia 1. Aplikacja jest od soboty 19.12; w poniedziałek zapisana Sesja A.
  const { strona, kontekst, bledy } = await otworz({ czas: '2026-12-23T18:00:00+01:00' });
  await wpiszDoBazy(strona, { ustawienia: { pierwszyDzien: '2026-12-19', 'powrot:2026-12-23': true }, wizyty: [gotowaWizyta('2026-12-21', { sesja: 'CODZ_A', kolejka: 0 })] });
  await naEkran(strona, 'dzis');
  assert.equal(await strona.locator('.hero h1').innerText(), 'Sesja B');
  await karta(strona, 'Regularność');
  assert.deepEqual(await klasyWiersza(strona, 0), ['cell s-pre', 'cell s-pre', 'cell s-pre', 'cell s-pre', 'cell s-pre', 'cell s-M', 'cell s-M']);
  await strona.getByRole('button', { name: 'Uzupełnij wcześniejsze dni' }).click();
  const arkusz = strona.locator('.sheet[data-typ="wsteczny"]'); await arkusz.waitFor();
  assert.deepEqual(await arkusz.locator('.wst-dzien b').allInnerTexts(), ['Wtorek, 22 grudnia', 'Niedziela, 20 grudnia', 'Sobota, 19 grudnia', 'Piątek, 18 grudnia', 'Czwartek, 17 grudnia', 'Środa, 16 grudnia', 'Wtorek, 15 grudnia', 'Poniedziałek, 14 grudnia']);
  assert.match(await arkusz.innerText(), /nie zmienia kolejki sesji ani podpowiedzi ciężaru/);
  const wiersz = (nazwa) => arkusz.locator('.wst-dzien', { hasText: nazwa });
  await wiersz('Środa, 16 grudnia').getByRole('button', { name: 'Pełna' }).click();
  assert.deepEqual(await wiersz('Środa, 16 grudnia').locator('.seg button').evaluateAll((b) => b.map((x) => x.getAttribute('aria-pressed'))), ['true', 'false', 'false', 'false'], 'wybrany stan jest zaznaczony');
  await wiersz('Wtorek, 15 grudnia').getByRole('button', { name: 'Nie było' }).click();
  await wiersz('Czwartek, 17 grudnia').getByRole('button', { name: 'Nie było' }).click();
  await wiersz('Piątek, 18 grudnia').getByRole('button', { name: 'Walking pad' }).click();
  await wiersz('Sobota, 19 grudnia').getByRole('button', { name: 'Skrócona' }).click();
  await dobryUklad(strona, 'arkusz wpisu wstecznego');
  let b = await zBazy(strona);
  const wst = b.wizyty.filter((w) => w.wsteczny).map((w) => [w.id, w.dzien, w.stan, w.kolejka, w.zr]).sort();
  assert.deepEqual(wst, [['wst-2026-12-15', '2026-12-15', 'opuszczona', null, 0], ['wst-2026-12-16', '2026-12-16', 'pelna', null, 0], ['wst-2026-12-17', '2026-12-17', 'opuszczona', null, 0], ['wst-2026-12-18', '2026-12-18', 'chod', null, 0], ['wst-2026-12-19', '2026-12-19', 'skrocona', null, 0]]);
  // Zmiana wpisu i usunięcie: drugie dotknięcie zaznaczonej pozycji zdejmuje wpis.
  await wiersz('Czwartek, 17 grudnia').getByRole('button', { name: 'Skrócona' }).click();
  await wiersz('Sobota, 19 grudnia').getByRole('button', { name: 'Skrócona' }).click();
  b = await zBazy(strona);
  assert.equal(b.wizyty.find((w) => w.id === 'wst-2026-12-17').stan, 'skrocona');
  assert.equal(b.wizyty.some((w) => w.id === 'wst-2026-12-19'), false);
  await arkusz.getByRole('button', { name: 'Gotowe' }).click(); await arkusz.waitFor({ state: 'detached' });
  assert.deepEqual(await klasyWiersza(strona, 0), ['cell s-pre', 'cell s-M', 'cell s-F', 'cell s-S', 'cell s-W', 'cell s-M', 'cell s-M']);
  // Lista zapisanych wizyt pokazuje wpisy wsteczne bez liczb; dzień wpisany jako „nie było” wizytą nie jest.
  const lista = await strona.locator('.proofs').last().innerText();
  assert.match(lista, /Pełna wizyta, wpis wsteczny/);
  assert.equal((lista.match(/wpis wsteczny/g) || []).length, 3);
  assert.doesNotMatch(await tekst(strona), /undefined|NaN/);
  await karta(strona, 'Dziś');
  assert.equal(await strona.locator('.hero h1').innerText(), 'Sesja B');
  // Pozostałe ekrany działają z wpisami wstecznymi w bazie.
  await karta(strona, 'Postęp'); await karta(strona, 'Ćwiczenia'); await karta(strona, 'Dziś');
  bezBledow(bledy); await kontekst.close();
});

test('dzień wpisany wstecznie jako opuszczony nie odbiera pierwszej wizycie zdania o pierwszej kratce', async () => {
  // Wtorek tygodnia 1: poniedziałek uzupełniony jako „nie było”, dziś pierwsza wizyta zapisana w aplikacji.
  const { strona, kontekst, bledy } = await otworz({ czas: '2026-12-22T21:15:00+01:00' });
  await wpiszDoBazy(strona, { ustawienia: { pierwszyDzien: '2026-12-21' }, wizyty: [
    { id: 'wst-2026-12-21', dzien: '2026-12-21', wsteczny: true, stan: 'opuszczona', nazwa: 'Wpis wsteczny', rodzaj: 'wsteczny', kolejka: null, plan: null, zr: 0, ws: 0, start: null, koniec: null, pozycje: [], kolej: [] },
  ] });
  await naEkran(strona, 'dzis');
  assert.equal(await strona.locator('.hero h1').innerText(), 'Wizyta L1');
  await calaWizyta(strona);
  assert.equal((await tekst(strona, '.lit')).replace(/\s+/g, ' '), 'Kratka zapalona To pierwsza kratka w siatce.');
  assert.doesNotMatch(await strona.locator('.lit .cell').getAttribute('class'), /\bret\b/, 'pierwsza kratka nie jest powrotem');
  assert.doesNotMatch(await tekst(strona), /Powrót po przerwie/);
  bezBledow(bledy); await kontekst.close();
});

test('po wersji skróconej na żądanie podsumowanie pokazuje stan rezerwy', async () => {
  const { strona, kontekst, bledy } = await otworz();
  await strona.getByRole('button', { name: 'Inny plan na dziś' }).click();
  const arkusz = strona.locator('.sheet[data-typ="plan"]'); await arkusz.waitFor();
  await arkusz.locator('.opt[data-co="skrot"]').click();
  await arkusz.getByRole('button', { name: 'Gotowe' }).click(); await arkusz.waitFor({ state: 'detached' });
  await calaWizyta(strona);
  assert.match((await strona.locator('.proofline').innerText()).replace(/\s+/g, ' '), /Rezerwa na ten tydzień 1 z 2 dni Wersja skrócona na żądanie jest na dni, w których inaczej nie byłoby wizyty\./);
  bezBledow(bledy); await kontekst.close();
});

test('dzień pierwszy bez historii: pusty stos, passa bez słowa „nowa” i zachęta zamiast dowodów', async () => {
  const { strona, kontekst, bledy } = await otworz({ szer: 375, wys: 667 });
  await karta(strona, 'Regularność');
  assert.deepEqual(await kafle(strona), ['Tydzień 1 0 z 7 zaliczonych dni, próg tygodnia: 5', 'Passa 0 dni zaczyna się od pierwszej wizyty']);
  assert.equal(await strona.locator('.g-stack .cell.s-pre').count(), 7, 'cały wiersz rozruchu jest sprzed aplikacji');
  assert.equal(await strona.getByRole('button', { name: 'Uzupełnij wcześniejsze dni' }).count(), 1);
  assert.match(await tekst(strona), /Pierwsza kratka zapali się po dzisiejszej wizycie\./);
  assert.match(await tekst(strona), /Tu pojawi się lista wizyt z liczbą serii i czasem\./);
  await dobryUklad(strona, 'Regularność w dniu pierwszym, 375 px');
  bezBledow(bledy); await kontekst.close();
});

test('kafel tygodnia i zdanie pod siatką mówią o progu właściwym dla planu', async () => {
  // Plan podstawowy, poniedziałek tygodnia 1.
  const a = await otworz({ wariant: 'podstawowy' });
  await karta(a.strona, 'Regularność');
  assert.equal((await kafle(a.strona))[0], 'Tydzień 1 0 z 5 zaliczonych dni, próg: 2 ciężkie sesje');
  assert.match(await tekst(a.strona), /Tydzień jest ukończony od 2 ciężkich sesji\./);
  bezBledow(a.bledy); await a.kontekst.close();
  // Rozruch: środa przed tygodniem 1.
  const b = await otworz({ czas: '2026-12-16T18:00:00+01:00' });
  await karta(b.strona, 'Regularność');
  // Licznik liczy dni tygodnia planu, także te sprzed pierwszego uruchomienia aplikacji: można je uzupełnić.
  assert.equal((await kafle(b.strona))[0], 'Rozruch 0 z 7 zaliczonych dni, rozruch przed tygodniem 1');
  assert.equal(await b.strona.locator('.g-stack .wk.cur').innerText(), '0');
  bezBledow(b.bledy); await b.kontekst.close();
  // Plan codzienny, sobota tygodnia 2: pięć zaliczonych dni i dwie ciężkie sesje, więc tydzień jest już ukończony.
  const c = await otworz({ czas: '2027-01-02T18:00:00+01:00' });
  await wpiszDoBazy(c.strona, { ustawienia: { pierwszyDzien: '2026-12-16', 'powrot:2027-01-02': true }, wizyty: zTygodni(['--FSFWF', 'FFPMWFZ', 'FWFFW--']) });
  await naEkran(c.strona, 'dzis'); await karta(c.strona, 'Regularność');
  assert.equal((await kafle(c.strona))[0], 'Tydzień 2 5 z 7 zaliczonych dni, tydzień ukończony');
  assert.match(await tekst(c.strona, '.gridwrap'), /ukończone: 2, cel: 10 z 12/);
  bezBledow(c.bledy); await c.kontekst.close();
  // Plan 5–16 w trybie 3×, poniedziałek tygodnia 5.
  const d = await otworz({ czas: '2027-01-18T18:00:00+01:00' });
  await wpiszDoBazy(d.strona, { ustawienia: { plan516Start: '2027-01-18', plan516Tryb: '3x', pierwszyDzien: '2027-01-18' } });
  await naEkran(d.strona, 'dzis'); await karta(d.strona, 'Regularność');
  assert.equal((await kafle(d.strona))[0], 'Tydzień 5 0 z 3 zaliczonych dni, próg: 2 sesje rdzenia');
  assert.match(await tekst(d.strona), /Tydzień jest ukończony od 2 sesji rdzenia, w domu albo na siłowni\./);
  bezBledow(d.bledy); await d.kontekst.close();
});

test('sesja „wraca ze środy”, a po przerwie dłuższej niż tydzień ekran nie podaje dnia tygodnia', async () => {
  // Piątek tygodnia 3: poniedziałek i wtorek zrobione, środa (ciężka sesja) i czwartek opuszczone.
  const a = await otworz({ czas: '2027-01-08T18:00:00+01:00' });
  await wpiszDoBazy(a.strona, { ustawienia: { pierwszyDzien: '2026-12-16' }, wizyty: zTygodni([...PRZYKLAD, 'FF-----']) });
  await naEkran(a.strona, 'powrot');
  assert.match(await tekst(a.strona), /Najbliższa wizyta jest dziś: Sesja [AB] wraca ze środy\./);
  bezBledow(a.bledy); await a.kontekst.close();
  // Poniedziałek po dwóch tygodniach bez wizyty: która to była środa albo poniedziałek, nie da się powiedzieć jednym słowem.
  const b = await otworz({ czas: '2027-01-18T18:00:00+01:00' });
  await wpiszDoBazy(b.strona, przyklad());
  await naEkran(b.strona, 'powrot');
  assert.match(await tekst(b.strona), /Najbliższa wizyta jest dziś: Sesja [AB]\.\s/);
  assert.doesNotMatch(await tekst(b.strona), /wraca z/);
  bezBledow(b.bledy); await b.kontekst.close();
});

test('dzień z samym opcjonalnym walking padem: ekran powrotu nie nazywa go najbliższą wizytą i niczego nie zaczyna', async () => {
  // Plan podstawowy, niedziela tygodnia 1 (walking pad albo wolne), 22:30: wypadły piątkowy walking pad i sobotnia sesja.
  const a = await otworz({ czas: '2026-12-27T22:30:00+01:00', wariant: 'podstawowy' });
  await wpiszDoBazy(a.strona, { ustawienia: { pierwszyDzien: '2026-12-21' }, wizyty: [
    gotowaWizyta('2026-12-21', { sesja: 'PODST_A', kolejka: 0 }),
    gotowaWizyta('2026-12-22', { sesja: 'WALKING_PAD', nazwa: 'Walking pad', rodzaj: 'chod', kolejka: null, zr: 0, ws: 0, rozgrzewka: { co: 'Walking pad', minuty: [20, 40], zrobioneMin: 30 } }),
    gotowaWizyta('2026-12-24', { sesja: 'PODST_B', nazwa: 'Sesja B', kolejka: 1 }),
  ] });
  await naEkran(a.strona, 'powrot');
  assert.deepEqual((await a.strona.locator('.back-facts li').allInnerTexts()).map((x) => x.replace(/\s+/g, ' ')), ['Piątek, walking pad nie odbył się', 'Sobota, Sesja A nie odbyła się']);
  assert.match(await tekst(a.strona), /Dziś plan przewiduje tylko opcjonalny walking pad\. Wracasz przy najbliższej wizycie\./);
  assert.doesNotMatch(await tekst(a.strona), /Najbliższa wizyta jest dziś/);
  await a.strona.getByRole('button', { name: 'Wracam do najbliższej wizyty' }).click();
  await naEkran(a.strona, 'dzis');
  assert.equal((await zBazy(a.strona)).wizyty.length, 3, 'opcjonalny walking pad nie ruszył sam');
  bezBledow(a.bledy); await a.kontekst.close();
  // Plan 5–16 w trybie 3× (poniedziałek, czwartek, sobota), bez wizyt. W piątek nie ma sesji; w sobotę wraca Sesja A.
  const plan516 = { ustawienia: { plan516Start: '2027-01-18', plan516Tryb: '3x', pierwszyDzien: '2027-01-18' } };
  const b = await otworz({ czas: '2027-01-22T18:00:00+01:00' });
  await wpiszDoBazy(b.strona, plan516);
  await naEkran(b.strona, 'powrot');
  assert.deepEqual((await b.strona.locator('.back-facts li').allInnerTexts()).map((x) => x.replace(/\s+/g, ' ')), ['Poniedziałek, Sesja A nie odbyła się', 'Czwartek, Sesja A nie odbyła się']);
  assert.match(await tekst(b.strona), /Dziś plan przewiduje tylko opcjonalny walking pad\. Wracasz przy najbliższej wizycie\./);
  await ustawCzas(b.strona, '2027-01-23T18:00:00+01:00');
  await naEkran(b.strona, 'powrot');
  assert.match(await tekst(b.strona), /Najbliższa wizyta jest dziś: Sesja A wraca z poniedziałku\./);
  bezBledow(b.bledy); await b.kontekst.close();
});

test('powrót w planie z dniami wolnymi: liczba dni przerwy to dni kalendarzowe bez wizyty', async () => {
  // Plan podstawowy: poniedziałek Sesja A, wtorkowy walking pad opuszczony, środa wolna, czwartkowa sesja opuszczona.
  // W piątek walking pad kończy przerwę: bez wizyty były trzy dni (wtorek, środa, czwartek), choć z planu wypadły dwa.
  const { strona, kontekst, bledy } = await otworz({ czas: '2026-12-25T18:00:00+01:00', wariant: 'podstawowy' });
  await wpiszDoBazy(strona, { ustawienia: { pierwszyDzien: '2026-12-21' }, wizyty: [gotowaWizyta('2026-12-21', { sesja: 'PODST_A', kolejka: 0 })] });
  await naEkran(strona, 'powrot');
  assert.match(await tekst(strona), /Ostatnia wizyta była 4 dni temu\./);
  await strona.getByRole('button', { name: 'Wracam do najbliższej wizyty' }).click();
  await naEkran(strona, 'dzis');
  await calaWizyta(strona);
  assert.match(await strona.locator('.lit .cell').getAttribute('class'), /\bret\b/);
  assert.match((await strona.locator('.proofline').innerText()).replace(/\s+/g, ' '), /Powrót po przerwie 3 dni bez wizyty zakończone tą wizytą\. Ta kratka dostaje znacznik powrotu\./);
  bezBledow(bledy); await kontekst.close();
});

test('zmiana wariantu w Ustawieniach działa od dziś: wcześniejsze dni zostają w siatce bez zmian', async () => {
  // Plan podstawowy, czwartek tygodnia 1: poniedziałek zrobiony, wtorkowy walking pad opuszczony, środa wolna.
  const { strona, kontekst, bledy } = await otworz({ czas: '2026-12-24T18:00:00+01:00', wariant: 'podstawowy' });
  await wpiszDoBazy(strona, { ustawienia: { pierwszyDzien: '2026-12-21' }, wizyty: [gotowaWizyta('2026-12-21', { sesja: 'PODST_A', kolejka: 0 })] });
  await naEkran(strona, 'dzis');
  await strona.getByRole('button', { name: 'Ustawienia' }).click(); await naEkran(strona, 'ustawienia');
  assert.match(await tekst(strona), /Zmiana wariantu działa od dziś: wcześniejsze dni zostają w siatce bez zmian\./);
  await strona.getByRole('group', { name: 'Wariant planu' }).getByRole('button', { name: /^Codzienny/ }).click();
  const b = await zBazy(strona);
  assert.equal(b.ustawienia.find((x) => x.klucz === 'wariant').wartosc, 'codzienny');
  assert.deepEqual(b.ustawienia.find((x) => x.klucz === 'historiaPlanu').wartosc.map((z) => [z.od, z.wariant]), [['0000-00-00', 'podstawowy'], ['2026-12-24', 'codzienny']]);
  // Wolna środa planu podstawowego nie staje się dniem opuszczonym, więc ekran powrotu się nie pojawia.
  await strona.getByRole('button', { name: 'Wróć do ekranu Dziś' }).click();
  await naEkran(strona, 'dzis');
  assert.equal(await strona.locator('.hero h1').innerText(), 'Wizyta L2', 'od dziś obowiązuje plan codzienny');
  await karta(strona, 'Regularność');
  assert.deepEqual(await klasyWiersza(strona, 1), ['cell s-F', 'cell s-M', 'cell s-R', 'cell is-today', 'cell', 'cell', 'cell']);
  assert.equal((await kafle(strona))[1], 'Passa 1 dzień znosi jedno potknięcie');
  bezBledow(bledy); await kontekst.close();
});

test('wyłączenie planu 5–16 nie zamienia jego dni bez sesji w dni opuszczone', async () => {
  // Tydzień 5 w trybie 3× zrobiony w całości (poniedziałek, czwartek, sobota); w poniedziałek tygodnia 6 plan zostaje wyłączony.
  const { strona, kontekst, bledy } = await otworz({ czas: '2027-01-25T18:00:00+01:00' });
  const rdzen = (dzien, lit, kolejka) => gotowaWizyta(dzien, { plan: '5-16', sesja: '516_' + lit, nazwa: 'Sesja ' + lit, kolejka });
  await wpiszDoBazy(strona, { ustawienia: { plan516Start: '2027-01-18', plan516Tryb: '3x', pierwszyDzien: '2027-01-18' },
    wizyty: [rdzen('2027-01-18', 'A', 0), rdzen('2027-01-21', 'B', 1), rdzen('2027-01-23', 'C', 2)] });
  await naEkran(strona, 'dzis');
  await strona.getByRole('button', { name: 'Ustawienia' }).click(); await naEkran(strona, 'ustawienia');
  await strona.getByRole('button', { name: 'Wyłącz plan 5–16' }).click();
  const b = await zBazy(strona);
  assert.equal(b.ustawienia.some((x) => x.klucz === 'plan516Start'), false);
  assert.deepEqual(b.ustawienia.find((x) => x.klucz === 'historiaPlanu').wartosc.map((z) => [z.od, z.plan516Start, z.plan516Tryb]), [['0000-00-00', '2027-01-18', '3x'], ['2027-01-25', null, null]]);
  await strona.getByRole('button', { name: 'Wróć do ekranu Dziś' }).click();
  await naEkran(strona, 'dzis');
  await karta(strona, 'Regularność');
  assert.deepEqual(await klasyWiersza(strona, 5), ['cell s-F', 'cell s-R', 'cell s-R', 'cell s-F', 'cell s-R', 'cell s-F', 'cell s-R']);
  assert.equal((await kafle(strona))[1], 'Passa 3 dni znosi jedno potknięcie');
  bezBledow(bledy); await kontekst.close();
});

test('błąd w regułach regularności nie odcina ekranu Dziś, a błąd ekranu powrotu nie zatrzymuje na nim aplikacji', async () => {
  // Awaria wstrzyknięta w funkcję, która liczy przerwę: strażnik ekranu Dziś ma ją przeżyć i zapisać błąd.
  const SYGNATURA = 'export function przerwaPrzed(plan, ustawienia, dane, dzien, dzis, pierwszyDzien, opcje = {}) {';
  const a = await otworz({ czas: '2027-01-06T18:00:00+01:00', podmien: { 'js/logika/regularnosc.js': (z) => z.replace(SYGNATURA, SYGNATURA + ' throw new Error("test: awaria reguł regularności");') } });
  await wpiszDoBazy(a.strona, przyklad());
  await naEkran(a.strona, 'dzis');
  assert.equal(await a.strona.locator('.hero h1').innerText(), 'Sesja A');
  assert.equal(await a.strona.getByRole('button', { name: 'Zaczynam wizytę' }).count(), 1);
  assert.equal((await zBazy(a.strona)).dziennik.some((d) => d.typ === 'blad' && /awaria reguł regularności/.test(JSON.stringify(d))), true, 'błąd jest zapisany do wglądu w Ustawieniach');
  await a.kontekst.close();
  // Awaria w liczeniu kratki dnia: z niej korzystają też zdanie o dniu wolnym na ekranie Dziś i kropka z nowościami
  // w dolnym pasku, czyli kod rysowany razem z ekranem Dziś. Ekran Dziś ma ją przeżyć.
  const KRATKA = 'export function kodDnia(plan, ustawieniaDzis, dane, dzien, dzis, pierwszyDzien, opcje = {}) {';
  const k = await otworz({ czas: '2027-01-06T18:00:00+01:00', podmien: { 'js/logika/regularnosc.js': (z) => z.replace(KRATKA, KRATKA + ' throw new Error("test: awaria kratki dnia");') } });
  await wpiszDoBazy(k.strona, { ...przyklad(), ustawienia: { pierwszyDzien: '2026-12-16', dniWolne: ['2027-01-06'] } });
  await naEkran(k.strona, 'dzis');
  assert.equal(await k.strona.locator('.hero h1').innerText(), 'Sesja A');
  assert.equal(await k.strona.getByRole('button', { name: 'Zaczynam wizytę' }).count(), 1);
  assert.equal(await k.strona.locator('.tabbar .tab').count(), 4, 'dolny pasek jest narysowany');
  await k.kontekst.close();
  // Awaria samego ekranu powrotu: aplikacja oznacza dzień i pokazuje ekran Dziś zamiast ekranu awaryjnego.
  const b = await otworz({ czas: '2027-01-06T18:00:00+01:00', podmien: { 'js/ekrany/powrot.js': (z) => z.replace('export function ekranPowrot() {', 'export function ekranPowrot() { throw new Error("test: awaria ekranu powrotu");') } });
  await wpiszDoBazy(b.strona, przyklad());
  await naEkran(b.strona, 'dzis');
  assert.equal(await b.strona.locator('.hero h1').innerText(), 'Sesja A');
  assert.equal((await zBazy(b.strona)).ustawienia.some((x) => x.klucz === 'powrot:2027-01-06'), true);
  await b.kontekst.close();
});

test('wpis wsteczny z datą dzisiejszego dnia (po cofnięciu zegara) nie udaje dzisiejszej wizyty', async () => {
  const { strona, kontekst, bledy } = await otworz({ czas: '2026-12-22T18:00:00+01:00' });
  await wpiszDoBazy(strona, { ustawienia: { pierwszyDzien: '2026-12-21' }, wizyty: [
    gotowaWizyta('2026-12-21', { sesja: 'CODZ_A', kolejka: 0 }),
    { id: 'wst-2026-12-22', dzien: '2026-12-22', wsteczny: true, stan: 'pelna', nazwa: 'Wpis wsteczny', rodzaj: 'wsteczny', kolejka: null, plan: null, zr: 0, ws: 0, start: null, koniec: null, pozycje: [], kolej: [] },
  ] });
  await naEkran(strona, 'dzis');
  assert.equal(await strona.locator('.hero h1').innerText(), 'Wizyta L1');
  assert.equal(await strona.getByRole('button', { name: 'Zaczynam wizytę' }).count(), 1);
  bezBledow(bledy); await kontekst.close();
});

test('mały ekran i tryb jasny: stos z danymi, arkusz uzupełniania i ekran powrotu mieszczą się', async () => {
  const mala = { szer: 375, wys: 667, motyw: 'light' };
  const a = await otworz({ czas: '2027-01-04T18:00:00+01:00', ...mala });
  await wpiszDoBazy(a.strona, przyklad());
  await naEkran(a.strona, 'dzis'); await karta(a.strona, 'Regularność');
  await dobryUklad(a.strona, 'Regularność z danymi, 375 px, tryb jasny');
  const stos = await a.strona.locator('.g-stack').boundingBox();
  assert.ok(stos.x >= 0 && stos.x + stos.width <= 375, 'stos nie wychodzi poza ekran');
  await a.strona.getByRole('button', { name: 'Uzupełnij wcześniejsze dni' }).click();
  await a.strona.locator('.sheet[data-typ="wsteczny"]').waitFor();
  await dobryUklad(a.strona, 'arkusz uzupełniania, 375 px, tryb jasny');
  const przyciski = await a.strona.locator('.sheet .wst-dzien').first().locator('.seg button').evaluateAll((b) => b.map((x) => { const r = x.getBoundingClientRect(); return [Math.round(r.top), x.scrollWidth <= x.clientWidth + 1]; }));
  assert.equal(new Set(przyciski.map((x) => x[0])).size, 1, 'cztery przyciski stoją w jednym wierszu');
  assert.equal(przyciski.every((x) => x[1]), true, 'napisy mieszczą się w przyciskach');
  bezBledow(a.bledy); await a.kontekst.close();
  const b = await otworz({ czas: '2027-01-06T18:00:00+01:00', ...mala });
  await wpiszDoBazy(b.strona, przyklad());
  await naEkran(b.strona, 'powrot');
  await dobryUklad(b.strona, 'ekran powrotu, 375 px, tryb jasny');
  bezBledow(b.bledy); await b.kontekst.close();
});

test('baza sprzed tej wersji (bez zapisanego pierwszego dnia) otwiera Regularność i nie pokazuje ekranu powrotu bez powodu', async () => {
  const { strona, kontekst, bledy } = await otworz({ czas: '2026-12-23T18:00:00+01:00' });
  // Starszy zapis: wizyty bez pól planu i miejsca, ustawienie pierwszego dnia usunięte.
  await strona.evaluate(() => new Promise((ok, zle) => {
    const q = indexedDB.open('silownia');
    q.onerror = () => zle(q.error);
    q.onsuccess = () => { const db = q.result, t = db.transaction(['ustawienia'], 'readwrite'); t.objectStore('ustawienia').delete('pierwszyDzien'); t.oncomplete = () => { db.close(); ok(null); }; };
  }));
  await wpiszDoBazy(strona, { wizyty: [gotowaWizyta('2026-12-21', { sesja: 'CODZ_A', kolejka: 0 }), gotowaWizyta('2026-12-22', { sesja: 'CODZ_L1', nazwa: 'Wizyta L1', rodzaj: 'lekka', kolejka: null, zr: 4, ws: 4 })] });
  await naEkran(strona, 'dzis');
  await karta(strona, 'Regularność');
  assert.deepEqual(await klasyWiersza(strona, 0), ['cell s-pre', 'cell s-pre', 'cell s-pre', 'cell s-pre', 'cell s-pre', 'cell s-pre', 'cell s-pre'], 'dni sprzed pierwszej wizyty nie są opuszczone');
  assert.deepEqual(await klasyWiersza(strona, 1), ['cell s-F', 'cell s-F', 'cell is-today', 'cell', 'cell', 'cell', 'cell']);
  assert.equal((await kafle(strona))[1], 'Passa 2 dni znosi jedno potknięcie');
  await dobryUklad(strona, 'Regularność na starszej bazie');
  bezBledow(bledy); await kontekst.close();
});
