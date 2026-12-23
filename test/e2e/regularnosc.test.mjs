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
  assert.equal(await strona.locator('.g-stack .cell').nth(11).getAttribute('aria-label'), 'Tydzień 1, piątek: dom, walking pad, powrót po przerwie');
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
  // Ponowne otwarcie tego samego dnia: bez ekranu powrotu.
  await strona.reload(); await strona.locator('.scr').waitFor();
  await naEkran(strona, 'dzis');
  // Passa po dwóch opuszczonych dniach: liczba bez komunikatu o stracie.
  await karta(strona, 'Regularność');
  assert.equal((await kafle(strona))[1], 'Passa 0 dni nowa zaczyna się od najbliższej wizyty');
  // Następnego dnia, nadal bez wizyty, ekran wraca przy wejściu na Dziś i liczy dalej.
  await ustawCzas(strona, '2027-01-07T18:00:00+01:00');
  await strona.getByRole('link', { name: 'Dziś', exact: true }).click();
  await naEkran(strona, 'powrot');
  assert.match(await tekst(strona), /Ostatnia wizyta była 4 dni temu\./);
  assert.equal(await strona.locator('.back-facts li').count(), 3);
  bezBledow(bledy); await kontekst.close();
});

test('po godzinie startu przycisk powrotu od razu zaczyna wizytę, a po niej kratka ma znacznik powrotu', async () => {
  // Środa tygodnia 3, 22:30 (planowy start 22:10), ocena poranna wpisana.
  const { strona, kontekst, bledy } = await otworz({ czas: '2027-01-06T22:30:00+01:00' });
  await wpiszDoBazy(strona, { ...przyklad(), oceny: [{ dzien: '2027-01-06', ocena: 2, flaga: false, masa: null, czas: Date.parse('2027-01-06T08:00:00+01:00') }] });
  await naEkran(strona, 'powrot');
  await strona.getByRole('button', { name: 'Wracam: zaczynam wizytę' }).click();
  await naEkran(strona, 'sesja');
  // W trakcie wizyty ekran powrotu nie wraca, także po ponownym otwarciu.
  await strona.evaluate(() => { location.hash = '#/dzis'; });
  await strona.locator('.scr[data-screen="dzis"], .scr[data-screen="sesja"]').first().waitFor();
  assert.equal(await strona.locator('.scr[data-screen="powrot"]').count(), 0);
  await strona.evaluate(() => { location.hash = '#/sesja'; }); await naEkran(strona, 'sesja');
  await minelo(strona, 11 * 60); await strona.getByRole('button', { name: 'Bieżnia zrobiona' }).click();
  await dokonczSerie(strona);
  await strona.getByRole('button', { name: 'Zakończ wizytę', exact: true }).click();
  await naEkran(strona, 'po');
  assert.match(await strona.locator('.lit .cell').getAttribute('class'), /\bret\b/);
  const linia = (await strona.locator('.proofline').innerText()).replace(/\s+/g, ' ');
  assert.match(linia, /Powrót po przerwie 2 dni przerwy zakończone tą wizytą\. Ta kratka dostaje znacznik powrotu\./);
  await strona.getByRole('button', { name: 'Zobacz regularność' }).click(); await naEkran(strona, 'regularnosc');
  assert.deepEqual(await klasyWiersza(strona, 3), ['cell s-M', 'cell s-M', 'cell s-F ret is-today', 'cell', 'cell', 'cell', 'cell']);
  assert.equal((await kafle(strona))[1], 'Passa 1 dzień znosi jedno potknięcie');
  bezBledow(bledy); await kontekst.close();
});

test('po godzinie startu bez oceny porannej przycisk prowadzi na ekran Dziś, gdzie ocenę da się wpisać', async () => {
  const { strona, kontekst, bledy } = await otworz({ czas: '2027-01-06T22:30:00+01:00' });
  await wpiszDoBazy(strona, przyklad());
  await naEkran(strona, 'powrot');
  assert.equal(await strona.getByRole('button', { name: 'Wracam: zaczynam wizytę' }).count(), 0);
  await strona.getByRole('button', { name: 'Wracam do najbliższej wizyty' }).click();
  await naEkran(strona, 'dzis');
  assert.match(await tekst(strona), /Ocena poranna jeszcze niewpisana/);
  assert.equal((await zBazy(strona)).wizyty.some((w) => w.dzien === '2027-01-06'), false, 'wizyta nie zaczęła się sama');
  bezBledow(bledy); await kontekst.close();
});

test('plan podstawowy: opuszczony walking pad jest nazwany poprawnie, a dzień wolny z planu nie liczy się do przerwy', async () => {
  // Czwartek tygodnia 1: wypadły poniedziałek (Sesja A) i wtorek (walking pad); środa jest wolna z planu.
  const { strona, kontekst, bledy } = await otworz({ czas: '2026-12-24T18:00:00+01:00', wariant: 'podstawowy' });
  await wpiszDoBazy(strona, { ustawienia: { pierwszyDzien: '2026-12-21' } });
  await naEkran(strona, 'powrot');
  assert.deepEqual((await strona.locator('.back-facts li').allInnerTexts()).map((x) => x.replace(/\s+/g, ' ')), ['Poniedziałek, Sesja A nie odbyła się', 'Wtorek, walking pad nie odbył się']);
  assert.match(await tekst(strona), /Od pierwszego uruchomienia aplikacji nie było jeszcze wizyty\./);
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
  assert.match(n, /Od pierwszego uruchomienia aplikacji nie było jeszcze wizyty\./);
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
  await wiersz('Czwartek, 17 grudnia').getByRole('button', { name: 'Nie było' }).click();
  await wiersz('Piątek, 18 grudnia').getByRole('button', { name: 'W domu' }).click();
  await wiersz('Sobota, 19 grudnia').getByRole('button', { name: 'Skrócona' }).click();
  await dobryUklad(strona, 'arkusz wpisu wstecznego');
  let b = await zBazy(strona);
  const wst = b.wizyty.filter((w) => w.wsteczny).map((w) => [w.id, w.dzien, w.stan, w.kolejka, w.zr]).sort();
  assert.deepEqual(wst, [['wst-2026-12-16', '2026-12-16', 'pelna', null, 0], ['wst-2026-12-17', '2026-12-17', 'opuszczona', null, 0], ['wst-2026-12-18', '2026-12-18', 'dom', null, 0], ['wst-2026-12-19', '2026-12-19', 'skrocona', null, 0]]);
  // Zmiana wpisu i usunięcie: drugie dotknięcie zaznaczonej pozycji zdejmuje wpis.
  await wiersz('Czwartek, 17 grudnia').getByRole('button', { name: 'Skrócona' }).click();
  await wiersz('Sobota, 19 grudnia').getByRole('button', { name: 'Skrócona' }).click();
  b = await zBazy(strona);
  assert.equal(b.wizyty.find((w) => w.id === 'wst-2026-12-17').stan, 'skrocona');
  assert.equal(b.wizyty.some((w) => w.id === 'wst-2026-12-19'), false);
  await arkusz.getByRole('button', { name: 'Gotowe' }).click(); await arkusz.waitFor({ state: 'detached' });
  assert.deepEqual(await klasyWiersza(strona, 0), ['cell s-pre', 'cell s-pre', 'cell s-F', 'cell s-S', 'cell s-W', 'cell s-M', 'cell s-M']);
  // Lista zapisanych wizyt pokazuje wpisy wsteczne bez liczb, a kolejka sesji się nie zmieniła.
  assert.match(await tekst(strona), /Pełna wizyta, wpis wsteczny/);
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
  assert.match(await tekst(strona, '.lit'), /To pierwsza kratka w siatce\. Kratka ma znacznik powrotu po jednym opuszczonym dniu\./);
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
