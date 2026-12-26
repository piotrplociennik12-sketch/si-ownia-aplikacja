// Testy w przeglądarce: trening w domu jako miejsce domyślne (decyzja właściciela z 26.12.2026). Ustawienie „Gdzie
// trenujesz”, ekran Dziś bez codziennego wybierania, godzina startu zamiast wyjścia, kratka sesji zrobionej w domu.
// Uruchomienie: node tools/build-app.mjs && node --test "test/e2e/*.test.mjs"
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { otworz, zamknijSrodowisko, uklad, naEkran, karta, wpiszDoBazy, gotowaWizyta, zBazy, ustawCzas, minelo, zrobione, pomin, wpiszCiezar, dokonczSerie } from './pomoc.mjs';

after(zamknijSrodowisko);

const norm = (t) => t.replace(/\s+/g, ' ').trim();
/** Dół głównego przycisku ma zostać nad wcięciami ekranu iPhone’a (ten sam próg co w teście pierwszej wizyty na siłowni). */
const GRANICA = 956 - 34 - 52;
const tekst = async (strona, sel = '.scr') => norm(await strona.locator(sel).innerText());
const bezBledow = (bledy) => assert.deepEqual(bledy, [], 'konsola przeglądarki bez błędów');
async function dobryUklad(strona, gdzie) {
  assert.deepEqual(await uklad(strona), { male: [], zaSzerokie: [], przewijaniePoziome: false }, 'układ: ' + gdzie);
}
const h1 = (strona) => strona.locator('.hero h1').innerText();
const naDzis = async (strona) => { await strona.evaluate(() => { location.hash = '#/dzis'; }); await naEkran(strona, 'dzis'); };
const doUstawien = async (strona) => { await strona.getByRole('button', { name: 'Ustawienia' }).click(); await naEkran(strona, 'ustawienia'); };
const miejsceWUstawieniach = (strona) => strona.locator('[role="group"][aria-label="Gdzie trenujesz"]');
const wcisniete = (grupa) => grupa.locator('button[aria-pressed="true"]').innerText().then(norm);
const rzeczy = async (strona) => (await strona.locator('.checks .check').allInnerTexts()).map(norm);
const fakty = async (strona) => (await strona.locator('.hero .facts > div').allInnerTexts()).map(norm);
/** Zapisuje serie i pomija przerwy, aż na ekranie będzie podane ćwiczenie przed swoją pierwszą serią. */
async function doCwiczenia(strona, nazwa) {
  for (let i = 0; i < 60; i++) {
    const tytul = norm(await strona.locator('.ex-title h1').innerText()), przerwa = await strona.getByRole('button', { name: 'Pomiń' }).count();
    if (tytul === nazwa && !przerwa) return;
    const dalej = strona.getByRole('button', { name: /^Dalej: / });
    if (await dalej.count()) { await dalej.click(); continue; }
    if (przerwa) { await pomin(strona); continue; }
    await zrobione(strona, '8');
  }
  throw new Error('Wizyta nie doszła do ćwiczenia: ' + nazwa);
}

test('Ustawienia „Gdzie trenujesz: Dom”: każdy dzień od razu w wersji domowej, a siłownia na jeden dzień jest wyborem', async () => {
  // Poniedziałek tygodnia 1, 21:15: z harmonogramu Sesja A.
  const { strona, kontekst, bledy } = await otworz();
  assert.equal(await h1(strona), 'Sesja A');
  // Przy domyślnej siłowni arkusz i Ustawienia mówią o siłowni.
  await strona.getByRole('button', { name: 'Inny plan na dziś' }).click();
  const pierwszy = strona.locator('.sheet[data-typ="plan"]'); await pierwszy.waitFor();
  assert.match(norm(await pierwszy.innerText()), /Na co dzień trenujesz na siłowni\. Zmienisz to w Ustawieniach\./);
  await pierwszy.getByRole('button', { name: 'Gotowe' }).click(); await pierwszy.waitFor({ state: 'detached' });
  await doUstawien(strona);
  const grupa = miejsceWUstawieniach(strona);
  assert.match(await wcisniete(grupa), /^Siłownia/);
  assert.match(await tekst(strona), /Wyjście z domu/);
  assert.match(await tekst(strona), /Każdy dzień ma od razu wersję na siłownię\. Pojedynczy dzień zmienisz w „Inny plan na dziś”\./);
  await grupa.getByRole('button', { name: /^Dom/ }).click();
  assert.match(await wcisniete(grupa), /^Dom/);
  // W domu godzina z Ustawień jest godziną startu, a dojście dotyczy tylko siłowni.
  const t = await tekst(strona);
  assert.match(t, /Start treningu/);
  assert.doesNotMatch(t, /Wyjście z domu/);
  assert.match(t, /Dojście na siłownię, minuty/);
  // Opisy wariantów planu nie mówią o siłowni, gdy miejscem treningu jest dom.
  const warianty = async () => (await strona.locator('[role="group"][aria-label="Wariant planu"] button').allInnerTexts()).map(norm);
  assert.deepEqual(await warianty(), ['Codzienny 7 dni, 3 ciężkie sesje', 'Podstawowy 3 sesje, poza nimi walking pad']);
  assert.doesNotMatch(t, /byłeś już na siłowni/);
  await dobryUklad(strona, 'Ustawienia z miejscem treningu');
  const u = Object.fromEntries((await zBazy(strona)).ustawienia.map((x) => [x.klucz, x.wartosc]));
  assert.equal(u.miejsce, 'dom');
  assert.deepEqual(u.historiaPlanu.map((z) => [z.od, z.miejsce]), [['0000-00-00', 'silownia'], ['2026-12-21', 'dom']], 'zmiana działa od dziś');

  // Ekran Dziś bez otwierania arkusza: ta sama Sesja A w wersji domowej, bez dopisku o wyborze.
  await strona.getByRole('button', { name: 'Wróć do ekranu Dziś' }).click(); await naEkran(strona, 'dzis');
  assert.equal(await h1(strona), 'Sesja A');
  const dzis = await tekst(strona);
  assert.match(dzis, /W domu: 6 ćwiczeń, 12 serii, ok\. 65 min/);
  assert.match(dzis, /Najpierw walking pad 10–15 min/);
  assert.match(dzis, /Spięcia brzucha z obciążeniem.*Pompki na podłodze.*Podciąganie na drążku/);
  assert.doesNotMatch(dzis, /Wyciskanie na maszynie|Dead bug/);
  assert.doesNotMatch(dzis, /Twój wybór na dziś/);
  assert.equal(await strona.getByRole('button', { name: 'Zaczynam', exact: true }).count(), 1);

  // Arkusz „Plan na dziś”: dom jest zaznaczony; siłownia na dziś to wybór, a karta podaje plan domyślny.
  await strona.getByRole('button', { name: 'Inny plan na dziś' }).click();
  const arkusz = strona.locator('.sheet[data-typ="plan"]'); await arkusz.waitFor();
  assert.match(norm(await arkusz.locator('.seg button[aria-pressed="true"]').innerText()), /^Dom/);
  assert.match(norm(await arkusz.innerText()), /Na co dzień trenujesz w domu\. Zmienisz to w Ustawieniach\./);
  assert.deepEqual(await arkusz.locator('.opt b').allInnerTexts(), ['Sesja A', 'Dom D, krótka sesja', 'Wersja skrócona'], 'w dniu ciężkim jest krótka sesja „Dom D”, a nie ma pozycji „Walking pad”');
  await arkusz.locator('.seg button', { hasText: /^Siłownia/ }).click();
  await arkusz.getByRole('button', { name: 'Gotowe' }).click(); await arkusz.waitFor({ state: 'detached' });
  assert.equal(await h1(strona), 'Sesja A');
  assert.match(await tekst(strona), /Twój wybór na dziś \(plan z harmonogramu: Sesja A w domu\)\./);
  assert.match(await tekst(strona), /Wyciskanie na maszynie/);
  assert.match(await tekst(strona), /do wyjścia o 21:50/);

  // Wtorek: wybór z poniedziałku nie obowiązuje, dzień lekki jest od razu w domu.
  await ustawCzas(strona, '2026-12-22T18:00:00+01:00'); await naDzis(strona);
  assert.equal(await h1(strona), 'Wizyta L1');
  assert.doesNotMatch(await tekst(strona), /Twój wybór na dziś/);
  // Wizyta lekka w wersji domowej: te same trzy pozycje co na siłowni, na sprzęcie domowym.
  assert.match(await tekst(strona, '.hero'), /Dzień lekki z planu, w domu: 3 ćwiczenia, 4 serie/);
  assert.match(await tekst(strona), /Najpierw walking pad 20–25 min/);
  assert.match(await tekst(strona), /Spięcia brzucha z obciążeniem.*Deska bokiem.*Wznosy bokiem z hantlami/);

  // Powrót na siłownię jednym dotknięciem w Ustawieniach.
  await doUstawien(strona);
  await miejsceWUstawieniach(strona).getByRole('button', { name: /^Siłownia/ }).click();
  assert.deepEqual((await strona.locator('[role="group"][aria-label="Wariant planu"] button').allInnerTexts()).map(norm), ['Codzienny siłownia 7 dni, 3 ciężkie sesje', 'Podstawowy 3 wizyty, w domu walking pad']);
  await strona.getByRole('button', { name: 'Wróć do ekranu Dziś' }).click(); await naEkran(strona, 'dzis');
  assert.equal(await h1(strona), 'Wizyta L1');
  bezBledow(bledy); await kontekst.close();
});

test('ekran Dziś w domu: wieczorem odliczanie do startu i lista rzeczy ze sprzętem, rano Start i Koniec, bez wyjścia i dojścia', async () => {
  const { strona, kontekst, bledy } = await otworz({ czas: '2026-12-21T21:15:00+01:00' });
  await wpiszDoBazy(strona, { ustawienia: { miejsce: 'dom' } });
  await naDzis(strona);
  assert.equal(await h1(strona), 'Sesja A');
  assert.equal(norm(await strona.locator('.leave .pre-count').innerText()), '35 min do startu o 21:50');
  const f = await fakty(strona);
  assert.equal(f[0], 'Start 21:50', 'start o godzinie z Ustawień, bez doliczania dojścia');
  assert.match(f[1], /^Koniec ok\. 22:\d\d$/);
  assert.deepEqual(await rzeczy(strona), ['Woda', 'Słuchawki', 'Ręcznik', 'Sprzęt']);
  const sprzet = strona.locator('.checks .check', { hasText: 'Sprzęt' });
  // Przed zaznaczeniem pozycja ma własną ikonę (po zaznaczeniu zastępuje ją znak „zrobione”).
  assert.ok(await sprzet.locator('svg > *').count() > 0, 'pozycja „Sprzęt” ma narysowaną ikonę');
  await sprzet.click();
  assert.equal(await sprzet.getAttribute('aria-pressed'), 'true');
  assert.doesNotMatch(await tekst(strona), /wyjści|Wyjście|Torba/);
  await dobryUklad(strona, 'ekran Dziś w domu wieczorem');

  // Po planowej godzinie: bez straszenia, tak jak przy wyjściu na siłownię.
  await ustawCzas(strona, '2026-12-21T22:00:00+01:00'); await naDzis(strona);
  assert.equal(norm(await strona.locator('.leave .pre-count').innerText()), '21:50 czas zaczynać');
  await ustawCzas(strona, '2026-12-21T23:00:00+01:00'); await naDzis(strona);
  assert.equal(norm(await strona.locator('.leave .pre-count').innerText()), '21:50 planowa godzina startu');
  // Rano: same godziny.
  await ustawCzas(strona, '2026-12-22T09:00:00+01:00'); await naDzis(strona);
  assert.equal(await strona.locator('.leave').count(), 0);
  const rano = await fakty(strona);
  assert.equal(rano.length, 2);
  assert.equal(rano[0], 'Start 21:50');
  assert.match(rano[1], /^Koniec ok\. \d\d:\d\d$/);
  // Popołudniu, dużo przed startem: godzina i czas do startu.
  await ustawCzas(strona, '2026-12-22T14:00:00+01:00'); await naDzis(strona);
  assert.equal(norm(await strona.locator('.leave .pre-count').innerText()), '21:50 start w domu, za 7 h 50 min');
  bezBledow(bledy); await kontekst.close();

  // Siłownia zostaje taka, jak była: wyjście, dojście, torba.
  const b = await otworz({ czas: '2026-12-21T21:15:00+01:00' });
  assert.equal(norm(await b.strona.locator('.leave .pre-count').innerText()), '35 min do wyjścia o 21:50');
  assert.equal((await fakty(b.strona))[0], 'Start 22:10');
  assert.deepEqual(await rzeczy(b.strona), ['Torba', 'Woda', 'Słuchawki', 'Ręcznik']);
  bezBledow(b.bledy); await b.kontekst.close();
});

test('Regularność: pełna sesja w domu to kratka pełnej wizyty; walking pad zostaje osobno w siatce, legendzie i wpisie wstecznym', async () => {
  // Środa tygodnia 1: w poniedziałek Dom D zamiast Sesji A (pełna), we wtorek lekki zamiennik domowy.
  const sr = '2026-12-23';
  const { strona, kontekst, bledy } = await otworz({ czas: sr + 'T18:00:00+01:00' });
  await wpiszDoBazy(strona, { ustawienia: { pierwszyDzien: '2026-12-21', miejsce: 'dom', 'nowosci:regularnosc': { ukryte: true } }, wizyty: [
    gotowaWizyta('2026-12-21', { sesja: 'DOM_D', nazwa: 'Dom D', rodzaj: 'dom', miejsce: 'dom', zamiast: 'Sesja A', kolejka: 0, zr: 16, ws: 16 }),
    gotowaWizyta('2026-12-22', { sesja: 'DOM_L', nazwa: 'Walking pad i dead bug', rodzaj: 'dom', miejsce: 'dom', zamiast: 'Wizyta L1', kolejka: null, zr: 1, ws: 1 }),
  ] });
  await karta(strona, 'Regularność');
  const kratki = strona.locator('.g-stack .cell');
  // Wiersz 0 to rozruch, wiersz 1 to tydzień 1: poniedziałek ma indeks 7.
  assert.equal(await kratki.nth(7).getAttribute('aria-label'), 'Tydzień 1, poniedziałek: pełna');
  assert.match(await kratki.nth(7).getAttribute('class'), /s-F/);
  assert.equal(await kratki.nth(8).getAttribute('aria-label'), 'Tydzień 1, wtorek: walking pad');
  assert.match(await kratki.nth(8).getAttribute('class'), /s-W/);
  const legenda = await tekst(strona, '.legend');
  assert.match(legenda, /walking pad/);
  assert.doesNotMatch(legenda, /dom, walking pad/);
  // Wpis wsteczny (dni rozruchu sprzed aplikacji): trening w domu bez telefonu to „Pełna” albo „Skrócona”; czwarty stan
  // to walking pad.
  await strona.getByRole('button', { name: 'Uzupełnij wcześniejsze dni' }).click();
  const arkusz = strona.locator('.sheet[data-typ="wsteczny"]'); await arkusz.waitFor();
  assert.deepEqual((await arkusz.locator('.wst-dzien').first().locator('button').allInnerTexts()).map(norm), ['Pełna', 'Skrócona', 'Walking pad', 'Nie było']);
  await dobryUklad(strona, 'arkusz uzupełniania dni');
  // „Walking pad” zapisuje własny stan (nie liczy się jak ciężka sesja); drugie dotknięcie zdejmuje wpis.
  const wpisy = async () => (await zBazy(strona)).wizyty.filter((w) => w.wsteczny).map((w) => w.dzien + ':' + w.stan).sort();
  const niedziela = arkusz.locator('.wst-dzien', { hasText: 'Niedziela, 20 grudnia' }), pad = niedziela.getByRole('button', { name: 'Walking pad' });
  await pad.click();
  assert.deepEqual(await wpisy(), ['2026-12-20:chod']);
  assert.equal(await pad.getAttribute('aria-pressed'), 'true');
  assert.equal(norm(await niedziela.locator('.wst-glowa small').innerText()), 'walking pad');
  assert.match(await tekst(strona, '.scr[data-screen="regularnosc"]'), /Walking pad, wpis wsteczny/, 'lista wizyt nazywa wpis');
  await pad.click();
  assert.deepEqual(await wpisy(), []);
  // Starszy wpis „W domu” (sprzed tej zmiany) jest pokazany pod tym samym przyciskiem i schodzi jednym dotknięciem.
  await arkusz.getByRole('button', { name: 'Gotowe' }).click(); await arkusz.waitFor({ state: 'detached' });
  await wpiszDoBazy(strona, { wizyty: [{ id: 'wst-2026-12-19', dzien: '2026-12-19', wsteczny: true, stan: 'dom', nazwa: 'Wpis wsteczny', rodzaj: 'wsteczny', kolejka: null, plan: null, zr: 0, ws: 0, start: null, koniec: null, pozycje: [], kolej: [] }] });
  await karta(strona, 'Regularność');
  await strona.getByRole('button', { name: 'Uzupełnij wcześniejsze dni' }).click();
  const drugi = strona.locator('.sheet[data-typ="wsteczny"]'); await drugi.waitFor();
  const sobota = drugi.locator('.wst-dzien', { hasText: 'Sobota, 19 grudnia' }), padSoboty = sobota.getByRole('button', { name: 'Walking pad' });
  assert.equal(await padSoboty.getAttribute('aria-pressed'), 'true');
  assert.equal(norm(await sobota.locator('.wst-glowa small').innerText()), 'w domu albo walking pad, starszy wpis');
  await padSoboty.click();
  assert.deepEqual(await wpisy(), []);
  bezBledow(bledy); await kontekst.close();
});

test('tryb domowy na małym ekranie w trybie jasnym: Ustawienia i ekran Dziś mieszczą się bez przewijania w poziomie', async () => {
  const { strona, kontekst, bledy } = await otworz({ czas: '2026-12-21T21:15:00+01:00', motyw: 'light', szer: 375, wys: 667 });
  await wpiszDoBazy(strona, { ustawienia: { miejsce: 'dom' } });
  await naDzis(strona);
  assert.equal(await h1(strona), 'Sesja A');
  await dobryUklad(strona, 'ekran Dziś w domu, 375 px, tryb jasny');
  // Główny przycisk zostaje na pierwszym ekranie mimo karty z godzinami i listy rzeczy.
  const przycisk = await strona.getByRole('button', { name: 'Zaczynam', exact: true }).boundingBox(), pasekKart = await strona.locator('.tabbar').boundingBox();
  assert.ok(przycisk.y + przycisk.height <= pasekKart.y, 'przycisk „Zaczynam” jest nad paskiem kart: ' + Math.round(przycisk.y + przycisk.height) + ' a pasek od ' + Math.round(pasekKart.y));
  await doUstawien(strona);
  await dobryUklad(strona, 'Ustawienia, 375 px, tryb jasny');
  bezBledow(bledy); await kontekst.close();
});

test('kopia zrobiona przed przejściem na dom: arkusz przywracania nazywa różnicę, a po zgodzie wraca miejsce z kopii', async () => {
  const { strona, kontekst, bledy } = await otworz();
  await doUstawien(strona);
  const [pobranie] = await Promise.all([strona.waitForEvent('download'), strona.getByRole('button', { name: 'Zrób kopię danych' }).click()]);
  // Kopia taka, jaką zrobiła wersja sprzed tej zmiany: bez ustawienia miejsca treningu.
  const kopia = JSON.parse(readFileSync(await pobranie.path(), 'utf8'));
  assert.equal(kopia.dane.ustawienia.miejsce, 'silownia', 'nowa instalacja zapisuje miejsce wprost');
  delete kopia.dane.ustawienia.miejsce;
  const plik = { name: pobranie.suggestedFilename(), mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(kopia)) };
  await strona.locator('.toast', { hasText: 'Kopia pobrana jako plik' }).waitFor();
  // Po kopii właściciel przełącza się na dom.
  await miejsceWUstawieniach(strona).getByRole('button', { name: /^Dom/ }).click();
  await strona.locator('[data-plik-kopii]').setInputFiles(plik);
  const arkusz = strona.locator('.sheet[data-typ="przywroc"]'); await arkusz.waitFor();
  assert.match(norm(await arkusz.innerText()), /Ustawienia w telefonie różnią się od tych w kopii: ustawienia planu, miejsce treningu\. Po przywróceniu telefon będzie miał to, co jest w kopii\./);
  const zastap = arkusz.getByRole('button', { name: 'Zastąp dane w telefonie' });
  assert.equal(await zastap.isDisabled(), true);
  await arkusz.getByRole('button', { name: 'Zastąp ustawienia tymi z kopii' }).click();
  await zastap.click();
  await naEkran(strona, 'dzis');
  // Kopia nie ma ustawienia miejsca: po przywróceniu aplikacja znów układa dzień na siłowni.
  assert.equal(await h1(strona), 'Sesja A');
  const u = Object.fromEntries((await zBazy(strona)).ustawienia.map((x) => [x.klucz, x.wartosc]));
  assert.equal(u.miejsce, undefined);
  bezBledow(bledy); await kontekst.close();
});

// ---------- poprawki po niezależnym przeglądzie kodu (26.12.2026) ----------

test('ekran powrotu w domu: nazywa sesje tak jak na siłowni, mówi, skąd wraca sesja, i nie dolicza dojścia do godziny startu', async () => {
  // Środa tygodnia 1, 22:00: w domu jest już po godzinie startu (21:50); na siłowni byłoby jeszcze przed nią (dojście 20 min).
  const { strona, kontekst, bledy } = await otworz({ czas: '2026-12-23T22:00:00+01:00' });
  await wpiszDoBazy(strona, { ustawienia: { pierwszyDzien: '2026-12-21', miejsce: 'dom' } });
  await naEkran(strona, 'powrot');
  assert.deepEqual((await strona.locator('.back-facts li').allInnerTexts()).map(norm), ['Poniedziałek, Sesja A nie odbyła się', 'Wtorek, wizyta L1 nie odbyła się']);
  assert.match(await tekst(strona), /Najbliższa wizyta jest dziś: Sesja A wraca z poniedziałku\./);
  assert.equal(await strona.getByRole('button', { name: 'Wracam: zaczynam wizytę' }).count(), 1, 'w domu godzina startu to godzina z Ustawień');
  await dobryUklad(strona, 'ekran powrotu w domu');
  // Przed godziną startu przycisk prowadzi na ekran Dziś.
  await ustawCzas(strona, '2026-12-23T21:40:00+01:00');
  await naEkran(strona, 'powrot');
  assert.equal(await strona.getByRole('button', { name: 'Wracam: zaczynam wizytę' }).count(), 0);
  await strona.getByRole('button', { name: 'Wracam do najbliższej wizyty' }).click();
  await naEkran(strona, 'dzis');
  assert.equal(await h1(strona), 'Sesja A');
  assert.match(await tekst(strona, '.hero'), /W domu: 6 ćwiczeń/);
  bezBledow(bledy); await kontekst.close();
});

test('plan 5–16 przy domyślnym domu: sesja z wariantami domowymi od razu, a siłownia na jeden dzień jest nazwana wprost', async () => {
  const { strona, kontekst, bledy } = await otworz({ czas: '2027-01-18T18:00:00+01:00' });
  await wpiszDoBazy(strona, { ustawienia: { plan516Start: '2027-01-18', plan516Tryb: '3x', miejsce: 'dom' } });
  await naDzis(strona);
  assert.equal(await h1(strona), 'Sesja A');
  let hero = await tekst(strona, '.hero');
  assert.match(hero, /W domu: /);
  assert.doesNotMatch(hero, /Twój wybór na dziś/);
  assert.match(hero, /21:50 start w domu, za 3 h 50 min/);
  assert.equal((await fakty(strona))[0], 'Start 21:50');
  // Siłownia na jeden dzień: tytuł sesji jest ten sam, więc zdanie mówi, że plan z harmonogramu był w domu.
  await strona.getByRole('button', { name: 'Inny plan na dziś' }).click();
  const arkusz = strona.locator('.sheet[data-typ="plan"]'); await arkusz.waitFor();
  assert.match(norm(await arkusz.locator('.seg button[aria-pressed="true"]').innerText()), /^Dom/);
  await arkusz.locator('.seg button', { hasText: /^Siłownia/ }).click();
  await arkusz.getByRole('button', { name: 'Gotowe' }).click(); await arkusz.waitFor({ state: 'detached' });
  hero = await tekst(strona, '.hero');
  assert.equal(await h1(strona), 'Sesja A');
  assert.match(hero, /Twój wybór na dziś \(plan z harmonogramu: Sesja A w domu\)\./);
  assert.match(hero, /21:50 wyjście z domu, za 3 h 50 min/);
  assert.equal((await fakty(strona))[0], 'Start 22:10');
  await dobryUklad(strona, 'plan 5–16, siłownia na jeden dzień');
  bezBledow(bledy); await kontekst.close();

  // Odwrotnie: na co dzień siłownia, dom na jeden dzień.
  const b = await otworz({ czas: '2027-01-18T18:00:00+01:00' });
  await wpiszDoBazy(b.strona, { ustawienia: { plan516Start: '2027-01-18', plan516Tryb: '3x', 'wybor:2027-01-18': { co: 'plan', gdzie: 'dom' } } });
  await naDzis(b.strona);
  assert.match(await tekst(b.strona, '.hero'), /Twój wybór na dziś \(plan z harmonogramu: Sesja A na siłowni\)\./);
  bezBledow(b.bledy); await b.kontekst.close();
});

test('dzień samego walking padu (plan podstawowy): godzina startu i końca bez dojścia, lista rzeczy bez sprzętu, także przy domyślnej siłowni', async () => {
  for (const miejsce of ['silownia', 'dom']) {
    // Wtorek tygodnia 1 w planie podstawowym.
    const { strona, kontekst, bledy } = await otworz({ czas: '2026-12-22T21:15:00+01:00', wariant: 'podstawowy' });
    await wpiszDoBazy(strona, { ustawienia: { miejsce } });
    await naDzis(strona);
    assert.equal(await h1(strona), 'Walking pad', miejsce);
    assert.equal(norm(await strona.locator('.leave .pre-count').innerText()), '35 min do startu o 21:50', miejsce);
    assert.deepEqual((await fakty(strona)).map((x) => x.replace(/\d\d:\d\d$/, '')), ['Start ', 'Koniec ok. '], miejsce);
    assert.equal((await fakty(strona))[0], 'Start 21:50', miejsce);
    assert.deepEqual(await rzeczy(strona), ['Woda', 'Słuchawki', 'Ręcznik'], 'sam walking pad nie wymaga rozkładania sprzętu');
    // Trzy pozycje wypełniają cały wiersz (bez pustego miejsca po czwartej).
    const wiersz = await strona.locator('.checks').boundingBox(), ostatnia = await strona.locator('.checks .check').last().boundingBox();
    assert.ok(Math.abs((ostatnia.x + ostatnia.width) - (wiersz.x + wiersz.width)) <= 1, 'ostatnia pozycja kończy się na krawędzi wiersza');
    assert.doesNotMatch(await tekst(strona, '.hero'), /Twój wybór na dziś|wyjści|Wyjście|Torba/);
    await dobryUklad(strona, 'dzień walking padu, ' + miejsce);
    bezBledow(bledy); await kontekst.close();
  }
});

test('sesja w domu: wersje domowe ćwiczeń, zamiennik z planu i jego zapamiętanie, komunikaty z planu; nic o zajętej maszynie', async () => {
  const { strona, kontekst, bledy } = await otworz({ czas: '2026-12-21T21:15:00+01:00' });
  await wpiszDoBazy(strona, { ustawienia: { miejsce: 'dom' } });
  await naDzis(strona);
  await strona.getByRole('button', { name: 'Zaczynam', exact: true }).click();
  await naEkran(strona, 'sesja');
  // Rozgrzewka na walking padzie. Sprzęt, który plan każe sprawdzić przed treningiem (wieża), jest tutaj, a nie przy ćwiczeniu.
  const rozgrzewka = await tekst(strona);
  assert.match(rozgrzewka, /Walking pad 10–15 min, 4–5,5 km\/h/);
  assert.match(rozgrzewka, /Wieża: przed treningiem sprawdź, czy wieża stoi stabilnie i śruby są dokręcone\. Maksymalne obciążenie według producenta: 300 kg\./);
  await minelo(strona, 11 * 60);
  await strona.getByRole('button', { name: /zrobion[ay]$/ }).filter({ hasText: /Walking pad/ }).click();
  await strona.locator('.sess-head .prog-bars').first().waitFor();
  const tytul = async () => norm(await strona.locator('.ex-title h1').innerText());
  const etykieta = async () => norm(await strona.locator('.target-top .t-label').innerText());
  assert.equal(await tytul(), 'Spięcia brzucha z obciążeniem');
  assert.match(await tekst(strona, '.ex-title'), /kettlebell lub hantel na klatce/);
  assert.deepEqual((await strona.locator('.chips .chip').allInnerTexts()).map(norm), ['Film', 'Zamień']);
  assert.equal(await etykieta(), 'Seria 1 z 2, cel 10–20 powt., RIR 3');
  // Pierwsze ćwiczenie z kettlebellem albo hantlem: komunikat każdego sprzętu, z jego nazwą; wieża była przy rozgrzewce.
  // Stoi pod przyciskiem serii, żeby nie spychać go z pierwszego ekranu.
  assert.equal(await strona.locator('.hint.bezp').count(), 0, 'spięcia brzucha nie mają własnego komunikatu');
  assert.equal(await tekst(strona, '.hint.sprzet'), 'Kettlebell: przed każdą serią sprawdź blokadę talerzy. Ćwicz z wolną przestrzenią wokół siebie. Hantle: przed każdą serią sprawdź, czy zakrętki są dokręcone.');
  const przyciskSerii = await strona.locator('.setbtn').boundingBox(), poleSprzetu = await strona.locator('.hint.sprzet').boundingBox();
  assert.ok(poleSprzetu.y >= przyciskSerii.y + przyciskSerii.height, 'komunikat sprzętu jest pod przyciskiem „Zrobione”');
  assert.ok(przyciskSerii.y + przyciskSerii.height < GRANICA, 'przycisk „Zrobione” nad wcięciami ekranu: dół ' + Math.round(przyciskSerii.y + przyciskSerii.height));
  await strona.locator('.setbtn').click();
  const korekta = strona.locator('.sheet[data-typ="korekta"]'); await korekta.waitFor();
  assert.match(norm(await korekta.innerText()), /Pierwszy raz w tym ćwiczeniu: wpisz ciężar, z którym zrobiłeś serię\./);
  assert.doesNotMatch(norm(await korekta.innerText()), /maszyn/);
  await wpiszCiezar(strona, '8');
  await strona.getByRole('button', { name: 'Zapisz serię' }).click();
  assert.equal(await strona.locator('.hint.sprzet').count(), 0, 'po pierwszej serii komunikat znika');
  // Także po przerwie, przed drugą serią tego samego ćwiczenia: komunikat sprzętu jest raz na wizytę.
  await pomin(strona);
  assert.equal(await etykieta(), 'Seria 2 z 2, cel 10–20 powt., RIR 3');
  assert.equal(await strona.locator('.hint.sprzet').count(), 0, 'przed drugą serią komunikatu już nie ma');
  // Pompki: bez dokładanego ciężaru, bez komunikatu sprzętu; po nich podciąganie na drążku wieży.
  await doCwiczenia(strona, 'Pompki na podłodze');
  assert.equal(await etykieta(), 'Seria 1 z 2, cel 6–20 powt., RIR 4');
  assert.equal(await strona.locator('.hint.bezp').count(), 0);
  assert.equal(await strona.locator('.hint.sprzet').count(), 0);
  await doCwiczenia(strona, 'Podciąganie na drążku');
  assert.equal(await etykieta(), 'Seria 1 z 2, cel 3–10 powt., RIR 3');
  assert.equal(await tekst(strona, '.hint.bezp'), 'Wchodź na drążek ze stopnia, nie skacz. Schodź kontrolowanie. W negatywach kończ, gdy nie kontrolujesz opuszczania.');

  // Arkusz zamiany w domu: zamiennik z planu domowego, bez słowa o zajętej maszynie.
  await strona.locator('.chips .chip', { hasText: 'Zamień' }).click();
  const zamiana = strona.locator('.sheet[data-typ="zamien"]'); await zamiana.waitFor();
  assert.match(norm(await zamiana.innerText()), /^Zamień ćwiczenie Podciąganie na drążku /);
  assert.doesNotMatch(norm(await zamiana.innerText()), /zajęt/i);
  assert.deepEqual(await zamiana.locator('.opt b').allInnerTexts(), ['Zrób później', 'Negatywne podciąganie']);
  assert.match(norm(await zamiana.locator('.opt', { hasText: 'Negatywne podciąganie' }).innerText()), /drążek wieży, wejście ze stopnia, 2 serie, 3–5 powt\. po 5 s opuszczania, gdy podciąganie na drążku wychodzi na mniej niż 3 powtórzenia/);
  assert.equal(await zamiana.locator('.toggle').count(), 0, 'wersji z planu nie trzeba zapamiętywać');
  await dobryUklad(strona, 'arkusz zamiany w domu');
  await zamiana.locator('.opt', { hasText: 'Negatywne podciąganie' }).click();
  await zamiana.waitFor({ state: 'detached' });
  assert.equal(await tytul(), 'Negatywne podciąganie');
  assert.equal(await etykieta(), 'Seria 1 z 2, cel 3–5 powt.', 'negatywy nie mają RIR, tylko warunek końca serii');
  assert.match(await tekst(strona), /Z planu: każde powtórzenie to 5 s opuszczania; koniec, gdy opuszczanie krótsze niż 3 s\./);
  assert.doesNotMatch(await tekst(strona), /Bez upadku: zostaw zapas/);
  assert.doesNotMatch(await tekst(strona), /mniej niż 3 powtórzenia/, 'warunek zamiennika jest w arkuszu zamiany, a nie na ekranie ćwiczenia');
  // Zapamiętanie: negatywy zostają dla tej pozycji sesji A w domu, dopóki właściciel tego nie cofnie.
  await strona.locator('.chips .chip', { hasText: 'Zamień' }).click();
  await zamiana.waitFor();
  assert.deepEqual(await zamiana.locator('.opt b').allInnerTexts(), ['Zrób później', 'Podciąganie na drążku']);
  assert.match(norm(await zamiana.locator('.opt', { hasText: 'Podciąganie na drążku' }).innerText()), /wersja z planu/);
  const przelacznik = zamiana.locator('.toggle');
  assert.equal(norm(await przelacznik.innerText()), 'Zapamiętaj to ćwiczenie dla tej sesji w domu');
  await przelacznik.click();
  assert.equal(await przelacznik.getAttribute('aria-pressed'), 'true');
  const zapisane = async () => Object.fromEntries((await zBazy(strona)).ustawienia.map((x) => [x.klucz, x.wartosc]))['wdom:A:T03'];
  assert.equal(await zapisane(), 'T33:drazek');
  await zamiana.getByRole('button', { name: 'Zamknij' }).click(); await zamiana.waitFor({ state: 'detached' });
  bezBledow(bledy); await kontekst.close();

  // Następna Sesja A w domu zaczyna od zapamiętanego zamiennika; powrót do wersji z planu kasuje zapamiętanie.
  const c = await otworz({ czas: '2026-12-21T21:15:00+01:00' });
  await wpiszDoBazy(c.strona, { ustawienia: { miejsce: 'dom', 'wdom:A:T03': 'T33:drazek' } });
  await naDzis(c.strona);
  assert.match(await tekst(c.strona), /Negatywne podciąganie/);
  assert.doesNotMatch(await tekst(c.strona), /Podciąganie na drążku/);
  await c.strona.getByRole('button', { name: 'Zaczynam', exact: true }).click();
  await naEkran(c.strona, 'sesja');
  await minelo(c.strona, 11 * 60);
  await c.strona.getByRole('button', { name: /zrobion[ay]$/ }).filter({ hasText: /Walking pad/ }).click();
  await c.strona.locator('.sess-head .prog-bars').first().waitFor();
  await doCwiczenia(c.strona, 'Negatywne podciąganie');
  await zrobione(c.strona);
  await pomin(c.strona);
  assert.equal(norm(await c.strona.locator('.target-top .t-label').innerText()), 'Seria 2 z 2, cel 3–5 powt.');
  assert.match(await tekst(c.strona), /Z planu: każde powtórzenie to 5 s opuszczania; koniec, gdy opuszczanie krótsze niż 3 s\./, 'tempo zostaje przed każdą serią');
  assert.equal(await c.strona.locator('.hint.bezp').count(), 0);
  await c.strona.locator('.chips .chip', { hasText: 'Zamień' }).click();
  const drugi = c.strona.locator('.sheet[data-typ="zamien"]'); await drugi.waitFor();
  assert.equal(await drugi.locator('.toggle').getAttribute('aria-pressed'), 'true');
  await drugi.locator('.opt', { hasText: 'Podciąganie na drążku' }).click();
  await drugi.waitFor({ state: 'detached' });
  await c.strona.locator('.chips .chip', { hasText: 'Zamień' }).click();
  await drugi.waitFor();
  assert.equal(norm(await drugi.locator('.toggle').innerText()), 'Od następnej takiej sesji znów wersja z planu');
  await drugi.locator('.toggle').click();
  assert.equal(Object.fromEntries((await zBazy(c.strona)).ustawienia.map((x) => [x.klucz, x.wartosc]))['wdom:A:T03'], undefined);
  assert.equal(await drugi.locator('.toggle').count(), 0);
  bezBledow(c.bledy); await c.kontekst.close();

  // Zamiana po pierwszej zapisanej serii (dwa podciągnięcia, więc druga seria to negatywy): tempo, warunek końca serii
  // i komunikat ćwiczenia stoją na ekranie, choć pozycja ma już zapisaną serię.
  const d = await otworz({ czas: '2026-12-21T21:15:00+01:00' });
  await wpiszDoBazy(d.strona, { ustawienia: { miejsce: 'dom' } });
  await naDzis(d.strona);
  await d.strona.getByRole('button', { name: 'Zaczynam', exact: true }).click();
  await naEkran(d.strona, 'sesja');
  await minelo(d.strona, 11 * 60);
  await d.strona.getByRole('button', { name: /zrobion[ay]$/ }).filter({ hasText: /Walking pad/ }).click();
  await d.strona.locator('.sess-head .prog-bars').first().waitFor();
  await doCwiczenia(d.strona, 'Podciąganie na drążku');
  await zrobione(d.strona);
  await pomin(d.strona);
  assert.equal(norm(await d.strona.locator('.target-top .t-label').innerText()), 'Seria 2 z 2, cel 3–10 powt., RIR 3');
  assert.equal(await d.strona.locator('.hint.bezp').count(), 0, 'przed drugą serią tego samego ćwiczenia komunikatu już nie ma');
  await d.strona.locator('.chips .chip', { hasText: 'Zamień' }).click();
  const poSerii = d.strona.locator('.sheet[data-typ="zamien"]'); await poSerii.waitFor();
  await poSerii.locator('.opt', { hasText: 'Negatywne podciąganie' }).click();
  await poSerii.waitFor({ state: 'detached' });
  assert.equal(norm(await d.strona.locator('.ex-title h1').innerText()), 'Negatywne podciąganie');
  assert.equal(norm(await d.strona.locator('.target-top .t-label').innerText()), 'Seria 2 z 2, cel 3–5 powt.');
  assert.match(await tekst(d.strona), /Z planu: każde powtórzenie to 5 s opuszczania; koniec, gdy opuszczanie krótsze niż 3 s\./);
  assert.equal(await tekst(d.strona, '.hint.bezp'), 'Wchodź na drążek ze stopnia, nie skacz. Schodź kontrolowanie. W negatywach kończ, gdy nie kontrolujesz opuszczania.');
  // Tempo jest częścią ćwiczenia, więc zostaje także przed kolejną serią negatywów (tu: po cofnięciu do pierwszej nie ma
  // drugiej, dlatego sprawdzamy na zapamiętanej wersji w następnej wizycie niżej).
  bezBledow(d.bledy); await d.kontekst.close();

  // Na siłowni zostaje „Zajęta?” i „Maszyna zajęta”.
  const b = await otworz({ czas: '2026-12-21T21:15:00+01:00' });
  await b.strona.getByRole('button', { name: 'Zaczynam wizytę', exact: true }).click();
  await naEkran(b.strona, 'sesja');
  await minelo(b.strona, 11 * 60);
  await b.strona.getByRole('button', { name: /zrobion[ay]$/ }).filter({ hasText: /Bieżnia/ }).click();
  await b.strona.locator('.sess-head .prog-bars').first().waitFor();
  assert.ok((await b.strona.locator('.chips .chip').allInnerTexts()).map(norm).includes('Zajęta?'));
  await b.strona.locator('.chips .chip', { hasText: 'Zajęta?' }).click();
  assert.match(norm(await b.strona.locator('.sheet[data-typ="zamien"]').innerText()), /^Maszyna zajęta /);
  bezBledow(b.bledy); await b.kontekst.close();
});

test('karta Postęp w domu: podpis „Serie na partię” mówi, jaki plan jest liczony', async () => {
  const { strona, kontekst, bledy } = await otworz({ czas: '2026-12-23T18:00:00+01:00' });
  await wpiszDoBazy(strona, { ustawienia: { pierwszyDzien: '2026-12-21', miejsce: 'dom', 'powrot:2026-12-23': true } });
  await naDzis(strona);
  await karta(strona, 'Postęp');
  const t = await tekst(strona);
  assert.match(t, /Plan tygodnia 1: ciężkie sesje i wizyty lekkie z harmonogramu, w wersji domowej \(tyle samo serii co na siłowni\)\./);
  assert.doesNotMatch(t, /Dom D|dead bug/);
  bezBledow(bledy); await kontekst.close();

  // Dom od środy: w tym tygodniu oba miejsca.
  const wpis = (od, miejsce) => ({ od, wariant: 'codzienny', miejsce, plan516Start: null, plan516Tryb: null, plan516Tryby: [] });
  const c = await otworz({ czas: '2026-12-23T18:00:00+01:00' });
  await wpiszDoBazy(c.strona, { ustawienia: { pierwszyDzien: '2026-12-21', miejsce: 'dom', 'powrot:2026-12-23': true, historiaPlanu: [wpis('0000-00-00', 'silownia'), wpis('2026-12-23', 'dom')] } });
  await naDzis(c.strona);
  await karta(c.strona, 'Postęp');
  assert.match(await tekst(c.strona), /Plan tygodnia 1: ciężkie sesje i wizyty lekkie z harmonogramu; wersja domowa ma tyle samo serii co siłowniana\./);
  bezBledow(c.bledy); await c.kontekst.close();

  // Siłownia: podpis jak dotąd.
  const b = await otworz({ czas: '2026-12-23T18:00:00+01:00' });
  await wpiszDoBazy(b.strona, { ustawienia: { pierwszyDzien: '2026-12-21', 'powrot:2026-12-23': true } });
  await naDzis(b.strona);
  await karta(b.strona, 'Postęp');
  assert.match(await tekst(b.strona), /Plan tygodnia 1: ciężkie sesje i wizyty lekkie z harmonogramu\./);
  bezBledow(b.bledy); await b.kontekst.close();
});

test('dom, dzień lekki, zaplanowany dzień wolny i dzisiejsza ocena: film pierwszego ćwiczenia zostaje nad paskiem kart', async () => {
  const { strona, kontekst, bledy } = await otworz({ czas: '2026-12-22T21:15:00+01:00' });
  await wpiszDoBazy(strona, { ustawienia: { miejsce: 'dom', dniWolne: ['2026-12-22'] }, oceny: [{ dzien: '2026-12-22', ocena: 3, flaga: false, masa: null, czas: 1 }] });
  await naDzis(strona);
  assert.equal(await h1(strona), 'Wizyta L1');
  assert.match(await tekst(strona), /Dziś zaplanowany dzień wolny: nie przerywa passy\. Trening zrobiony dziś liczy się normalnie\./);
  const film = await strona.locator('.exrow .icon-btn.film').first().boundingBox(), pasek = await strona.locator('.tabbar').boundingBox();
  assert.ok(film.y + film.height <= pasek.y, 'film: dół ' + Math.round(film.y + film.height) + ', pasek od ' + Math.round(pasek.y));
  await dobryUklad(strona, 'dom, dzień lekki z banerem i oceną');
  bezBledow(bledy); await kontekst.close();
});

test('check-in po tygodniu w domu: arkusz i tekst do skopiowania mówią, ile ciężkich sesji było w domu', async () => {
  // Niedziela tygodnia 1 wieczorem: dwie ciężkie sesje w domu (Dom D), dni lekkie zrobione.
  const domD = (dzien, kolejka) => gotowaWizyta(dzien, { sesja: 'DOM_D', nazwa: 'Dom D', rodzaj: 'dom', miejsce: 'dom', zamiast: kolejka ? 'Sesja B' : 'Sesja A', kolejka, zr: 16, ws: 16 });
  const lekka = (dzien) => gotowaWizyta(dzien, { sesja: 'DOM_L', nazwa: 'Walking pad i dead bug', rodzaj: 'dom', miejsce: 'dom', kolejka: null, zr: 1, ws: 1 });
  const { strona, kontekst, bledy } = await otworz({ czas: '2026-12-27T19:00:00+01:00' });
  await kontekst.grantPermissions(['clipboard-read', 'clipboard-write']);
  await wpiszDoBazy(strona, { ustawienia: { pierwszyDzien: '2026-12-21', miejsce: 'dom', 'powrot:2026-12-27': true }, wizyty: [domD('2026-12-21', 0), lekka('2026-12-22'), domD('2026-12-23', 1), lekka('2026-12-24'), lekka('2026-12-26')] });
  await naDzis(strona);
  await karta(strona, 'Postęp');
  await strona.locator('[data-checkin-karta]').getByRole('button', { name: 'Zrób check-in' }).click();
  const a = strona.locator('.sheet[data-typ="checkin"]'); await a.waitFor();
  assert.match(norm(await a.innerText()), /ciężkie sesje: 2 z 3 \(w domu: 2\)/);
  await a.getByRole('button', { name: 'Zapisz i skopiuj do rozmowy' }).click();
  await a.waitFor({ state: 'detached' });
  await strona.locator('.toast', { hasText: 'skopiowany' }).waitFor();
  assert.match(await strona.evaluate(() => navigator.clipboard.readText()), /ciężkie sesje: 2 z 3 \(w domu: 2\)/);
  bezBledow(bledy); await kontekst.close();
});

test('plan 1–4 w domu po górnej granicy powtórzeń: podpowiedź podaje kolejny krok z planu tej pozycji, także w ćwiczeniu bez ciężaru', async () => {
  // Poniedziałkowa Sesja A w domu: spięcia 2 × 20 z kettlebellem 8 kg i pompki 2 × 20, wszystko z zapasem z planu.
  // W środę Sesja B, więc w piątek znowu Sesja A.
  const { strona, kontekst, bledy } = await otworz({ czas: '2026-12-25T18:00:00+01:00' });
  const poz = (id, wariant, zamiast, rir, powt) => ({ id, wariant, modul: 'M6', serie: 2, powt, czas: null, rir, rirTxt: String(rir), przerwa: 90, naStrone: false, bezObc: id === 'T15', opcja: false, rozgrzewkowa: false, plan: null, dom: { sesja: 'A', zamiast }, miejsce: 'dom' });
  const poprzednia = gotowaWizyta('2026-12-21', { sesja: 'CODZ_A', nazwa: 'Sesja A', kolejka: 0, miejsce: 'dom', plan: '1-4',
    pozycje: [poz('T25', 'hantel', 'T09', 3, [10, 20]), poz('T15', 'podloga', 'T01', 4, [6, 20])], kolej: [0, 1], zr: 4, ws: 4 });
  const seria = (pozycja, cwiczenie, wariant, nr, obciazenie, rir) => ({ id: 'ser-' + cwiczenie + nr, wizytaId: poprzednia.id, dzien: '2026-12-21', sesja: 'CODZ_A', pozycja, cwiczenie, wariant, nr,
    obciazenie, jednostka: obciazenie == null ? 'brak' : 'kg', powtorzenia: 20, sekundy: null, rir, rirWpisany: true, czas: poprzednia.start + (pozycja * 2 + nr) * 120000 });
  await wpiszDoBazy(strona, { ustawienia: { pierwszyDzien: '2026-12-21', miejsce: 'dom' }, wizyty: [poprzednia,
    gotowaWizyta('2026-12-23', { sesja: 'CODZ_B', nazwa: 'Sesja B', kolejka: 1, miejsce: 'dom', plan: '1-4' })],
    serie: [seria(0, 'T25', 'hantel', 1, 8, 3), seria(0, 'T25', 'hantel', 2, 8, 3), seria(1, 'T15', 'podloga', 1, null, 4), seria(1, 'T15', 'podloga', 2, null, 4)] });
  await naDzis(strona);
  assert.equal(await h1(strona), 'Sesja A');
  await strona.getByRole('button', { name: 'Zaczynam', exact: true }).click(); await naEkran(strona, 'sesja');
  await minelo(strona, 11 * 60);
  await strona.getByRole('button', { name: /zrobion[ay]$/ }).filter({ hasText: /Walking pad/ }).click();
  await strona.locator('.sess-head .prog-bars').first().waitFor();
  assert.equal(norm(await strona.locator('.ex-title h1').innerText()), 'Spięcia brzucha z obciążeniem');
  let t = await tekst(strona);
  assert.match(t, /Ostatnio górna granica we wszystkich seriach\. Kolejny krok z planu: ciężar \(do 18 kg\) \(potem: ciężar wyżej nad klatką na prostych rękach, pauza 2 s\)\./);
  assert.doesNotMatch(t, /ciężar o jeden poziom wyżej/);
  assert.match(t, /Ostatnio: 8 kg × 20, 20/);
  // Pompki nie mają ciężaru do podniesienia, ale plan domowy podaje dla nich kolejne kroki.
  await doCwiczenia(strona, 'Pompki na podłodze');
  t = await tekst(strona);
  assert.match(t, /Ostatnio górna granica we wszystkich seriach\. Kolejny krok z planu: pauza 1 s na dole \(potem: nogi na krześle, wolne opuszczanie 3 s\)\./);
  bezBledow(bledy); await kontekst.close();
});

test('wizyta lekka w domu po górnej granicy powtórzeń: podpowiedź powtarza zdanie z planu tej pozycji, bez „ciężaru o poziom wyżej”', async () => {
  // Wtorkowa wizyta L1 w domu: spięcia 1 × 20 z kettlebellem 6 kg, z zapasem z planu. W sobotę znowu wizyta L1.
  // Plan podaje dla tej pozycji jedno zdanie („powtórzenia (ciężar jak w A minus 1 krok)”), a nie listę kroków.
  const { strona, kontekst, bledy } = await otworz({ czas: '2026-12-26T18:00:00+01:00' });
  const poz = { id: 'T25', wariant: 'hantel', modul: 'M6', serie: 1, powt: [10, 20], czas: null, rir: 3, rirTxt: '3', przerwa: 90, naStrone: false, bezObc: false, opcja: false, rozgrzewkowa: false, plan: null, dom: { sesja: 'L1', zamiast: 'T09' }, miejsce: 'dom' };
  const poprzednia = gotowaWizyta('2026-12-22', { sesja: 'CODZ_L1', nazwa: 'Wizyta L1', rodzaj: 'lekka', kolejka: null, miejsce: 'dom', plan: '1-4', pozycje: [poz], kolej: [0], zr: 1, ws: 1 });
  await wpiszDoBazy(strona, { ustawienia: { pierwszyDzien: '2026-12-21', miejsce: 'dom' }, wizyty: [poprzednia,
    gotowaWizyta('2026-12-21', { sesja: 'CODZ_A', nazwa: 'Sesja A', kolejka: 0, miejsce: 'dom', plan: '1-4' }),
    gotowaWizyta('2026-12-23', { sesja: 'CODZ_B', nazwa: 'Sesja B', kolejka: 1, miejsce: 'dom', plan: '1-4' }),
    gotowaWizyta('2026-12-25', { sesja: 'CODZ_A', nazwa: 'Sesja A', kolejka: 2, miejsce: 'dom', plan: '1-4' })],
    serie: [{ id: 'ser-T25-L1', wizytaId: poprzednia.id, dzien: '2026-12-22', sesja: 'CODZ_L1', pozycja: 0, cwiczenie: 'T25', wariant: 'hantel', nr: 1,
      obciazenie: 6, jednostka: 'kg', powtorzenia: 20, sekundy: null, rir: 3, rirWpisany: true, czas: poprzednia.start + 120000 }] });
  await naDzis(strona);
  assert.equal(await h1(strona), 'Wizyta L1');
  await strona.getByRole('button', { name: 'Zaczynam', exact: true }).click(); await naEkran(strona, 'sesja');
  // Wizyta lekka ma w planie 2–3 minuty zwolnienia na koniec: ekran i komunikat po walking padzie mówią to samo.
  assert.match(await tekst(strona), /Na koniec zwolnij na 2–3 min, zamiast schodzić od razu\./);
  await minelo(strona, 21 * 60);
  await strona.getByRole('button', { name: /zrobion[ay]$/ }).filter({ hasText: /Walking pad/ }).click();
  assert.equal(norm(await strona.locator('.toast').innerText()), 'Zwolnij na 2–3 min');
  await strona.locator('.sess-head .prog-bars').first().waitFor();
  assert.equal(norm(await strona.locator('.ex-title h1').innerText()), 'Spięcia brzucha z obciążeniem');
  const t = await tekst(strona);
  assert.match(t, /Ostatnio górna granica we wszystkich seriach\. Z planu: powtórzenia \(ciężar jak w A minus 1 krok\)\./);
  assert.doesNotMatch(t, /ciężar o jeden poziom wyżej/);
  assert.match(t, /Ostatnio: 6 kg × 20/);
  bezBledow(bledy); await kontekst.close();
});

test('Postęp i Regularność w domu: wykresy i dowody postępu idą po ćwiczeniach domowych, a historia z siłowni zostaje', async () => {
  // Wtorek tygodnia 2. Poniedziałek tygodnia 1 na siłowni (wyciskanie na maszynie), potem dwa razy Sesja A w domu:
  // podciąganie 4 i 6 powtórzeń, spięcia z kettlebellem 8 i 10 kg.
  const { strona, kontekst, bledy } = await otworz({ czas: '2026-12-29T18:00:00+01:00' });
  const wizyta = (dzien, miejsce, kolejka) => gotowaWizyta(dzien, { sesja: 'CODZ_A', nazwa: 'Sesja A', kolejka, miejsce, plan: '1-4', zr: 2, ws: 2 });
  const s = wizyta('2026-12-21', 'silownia', 0), d1 = wizyta('2026-12-25', 'dom', 0), d2 = wizyta('2026-12-28', 'dom', 1);
  let n = 0;
  const seria = (w, cwiczenie, wariant, obciazenie, powtorzenia) => ({ id: 'ser-' + ++n, wizytaId: w.id, dzien: w.dzien, sesja: 'CODZ_A', pozycja: 0, cwiczenie, wariant, nr: 1,
    obciazenie, jednostka: obciazenie == null ? 'brak' : 'kg', powtorzenia, sekundy: null, rir: 3, rirWpisany: true, czas: w.start + n * 60000 });
  await wpiszDoBazy(strona, { ustawienia: { pierwszyDzien: '2026-12-21', miejsce: 'dom', 'powrot:2026-12-29': true, 'nowosci:regularnosc': { ukryte: true } }, wizyty: [s, d1, d2], serie: [
    seria(s, 'T01', 'maszyna', 40, 10),
    seria(d1, 'T32', 'podchwyt', null, 4), seria(d2, 'T32', 'podchwyt', null, 6),
    seria(d1, 'T25', 'hantel', 8, 12), seria(d2, 'T25', 'hantel', 10, 12)] });
  await naDzis(strona);
  await karta(strona, 'Postęp');
  const cw = async () => norm(await strona.locator('[data-sekcja="cwiczenia"]').innerText());
  assert.match(await cw(), /^Główne ćwiczenia/);
  // Wykres mają ćwiczenia domowe z dwiema wizytami; pozostałe mówią, czego brakuje; wyciskanie z siłowni zostaje na liście.
  assert.equal(await strona.locator('[data-sekcja="cwiczenia"] [data-wykres^="cw-T32"], [data-sekcja="cwiczenia"] [data-wykres^="cw-T25"]').count(), 2);
  assert.match(await cw(), /Pompki na podłodze brak zapisanych serii/);
  assert.match(await cw(), /Wiosłowanie kettlebellem brak zapisanych serii/);
  assert.match(await cw(), /Wyciskanie na maszynie jedna wizyta: 40 kg × 10/);
  assert.doesNotMatch(await cw(), /Ściąganie drążka|Wiosłowanie siedząc/, 'ćwiczenia z siłowni bez zapisanych serii nie zajmują miejsca');
  await dobryUklad(strona, 'Postęp w domu');
  // Regularność: dowód w kilogramach dla spięć i w powtórzeniach dla podciągania.
  await karta(strona, 'Regularność');
  const dowody = norm(await strona.locator('.proofs').first().innerText());
  assert.match(dowody, /Spięcia brzucha z obciążeniem 8 → 10 kg \+2 kg od pierwszej wizyty/);
  assert.match(dowody, /Podciąganie na drążku 4 → 6 powt\. \+2 powt\. w najlepszej serii od pierwszej wizyty/);
  bezBledow(bledy); await kontekst.close();

  // Bez żadnych serii: w domu lista zapowiada ćwiczenia domowe, na siłowni cztery ćwiczenia z planu.
  const pusty = await otworz({ czas: '2026-12-21T18:00:00+01:00' });
  await wpiszDoBazy(pusty.strona, { ustawienia: { miejsce: 'dom' } });
  await naDzis(pusty.strona);
  await karta(pusty.strona, 'Postęp');
  assert.match(norm(await pusty.strona.locator('[data-sekcja="cwiczenia"]').innerText()), /po drugiej wizycie z danym ćwiczeniem: Pompki na podłodze, Podciąganie na drążku, Wiosłowanie kettlebellem, Spięcia brzucha z obciążeniem\./);
  bezBledow(pusty.bledy); await pusty.kontekst.close();
});

test('poziom 3 w domu: ostatnia seria do upadku jest zapowiedziana jednym zdaniem z planu domowego, bez reguły planu 5–16', async () => {
  // Dwa pełne tygodnie ciężkich sesji w domu dają poziom 3 w poniedziałek 4.01.2027 (Sesja A).
  const { strona, kontekst, bledy } = await otworz({ czas: '2027-01-04T21:55:00+01:00' });
  const tydzien = (pon, pierwsza) => [0, 2, 4].map((d, i) => { const k = (pierwsza + i) % 2, dzien = new Date(Date.parse(pon + 'T12:00:00Z') + d * 864e5).toISOString().slice(0, 10);
    return gotowaWizyta(dzien, { sesja: k ? 'CODZ_B' : 'CODZ_A', nazwa: k ? 'Sesja B' : 'Sesja A', kolejka: k, miejsce: 'dom', plan: '1-4' }); });
  await wpiszDoBazy(strona, { ustawienia: { pierwszyDzien: '2026-12-21', miejsce: 'dom', 'powrot:2027-01-04': true }, wizyty: [...tydzien('2026-12-21', 0), ...tydzien('2026-12-28', 1)] });
  await naDzis(strona);
  assert.equal(await h1(strona), 'Sesja A');
  assert.match(await tekst(strona), /3 serie, 10–20 powt\., RIR 1, w ostatniej serii 0/);
  await strona.getByRole('button', { name: 'Zaczynam', exact: true }).click(); await naEkran(strona, 'sesja');
  await minelo(strona, 11 * 60);
  await strona.getByRole('button', { name: /zrobion[ay]$/ }).filter({ hasText: /Walking pad/ }).click();
  await strona.locator('.sess-head .prog-bars').first().waitFor();
  const t = await tekst(strona);
  assert.match(t, /Seria 1 z 3, cel 10–20 powt\., RIR 1, w ostatniej serii 0/);
  assert.match(t, /Z planu domowego: ostatnia seria do upadku \(RIR 0\), wcześniejsze z zapasem 1\./);
  assert.doesNotMatch(t, /tylko w bloku 3/, 'reguła o upadku z planu 5–16 nie dotyczy planu 1–4');
  // Główny przycisk mieści się nad wcięciami ekranu mimo wskazówek przed pierwszą serią.
  const przycisk = await strona.locator('.setbtn').boundingBox();
  assert.ok(przycisk.y + przycisk.height < GRANICA, 'przycisk „Zrobione” jest na pierwszym ekranie: dół ' + Math.round(przycisk.y + przycisk.height));
  // Po pierwszej serii zamiana na zamiennik: zapowiedź serii do upadku dotyczy też nowego ćwiczenia, choć pozycja ma już
  // zapisaną serię. Przed drugą serią tego samego ćwiczenia zapowiedź nie wraca.
  await zrobione(strona, '8'); await pomin(strona);
  assert.match(await tekst(strona), /Seria 2 z 3, cel 10–20 powt\., RIR 1, w ostatniej serii 0/);
  assert.doesNotMatch(await tekst(strona), /Z planu domowego: ostatnia seria do upadku/);
  await strona.locator('.chips .chip', { hasText: 'Zamień' }).click();
  const zamiana = strona.locator('.sheet[data-typ="zamien"]'); await zamiana.waitFor();
  await zamiana.locator('.opt', { hasText: 'nogi na krześle' }).click(); await zamiana.waitFor({ state: 'detached' });
  assert.equal(norm(await strona.locator('.ex-title h1').innerText()), 'Spięcia brzucha, nogi na krześle');
  assert.match(await tekst(strona), /Seria 2 z 3, cel 10–20 powt\., RIR 1, w ostatniej serii 0/);
  assert.match(await tekst(strona), /Z planu domowego: ostatnia seria do upadku \(RIR 0\), wcześniejsze z zapasem 1\./, 'po zamianie w trakcie pozycji zapowiedź dotyczy nowego ćwiczenia');
  // Przysiad z kettlebellem: zawsze z zapasem.
  await doCwiczenia(strona, 'Przysiad z kettlebellem');
  assert.match(await tekst(strona), /Seria 1 z 2, cel 10–20 powt\., RIR 3$|Seria 1 z 2, cel 10–20 powt\., RIR 3[^,]/);
  assert.equal(await tekst(strona, '.hint.bezp'), 'Bez upadku.');
  bezBledow(bledy); await kontekst.close();
});

test('poziom 4 w domu, sesje A, B, L1 i L2: przycisk „Zrobione” zostaje nad wcięciami ekranu przy każdym ćwiczeniu, a po ćwiczeniach w leżeniu i po przysiadach jest przypomnienie o powolnym wstawaniu', async () => {
  // Trzy pełne tygodnie ciężkich sesji w domu dają poziom 4 w tygodniu od 11.01.2027: najwięcej serii i wskazówek.
  const tydzien = (pon, pierwsza, doDnia = '9999') => [0, 2, 4].map((d, i) => { const k = (pierwsza + i) % 2, dzien = new Date(Date.parse(pon + 'T12:00:00Z') + d * 864e5).toISOString().slice(0, 10);
    return gotowaWizyta(dzien, { sesja: k ? 'CODZ_B' : 'CODZ_A', nazwa: k ? 'Sesja B' : 'Sesja A', kolejka: k, miejsce: 'dom', plan: '1-4' }); }).filter((w) => w.dzien < doDnia);
  const widziane = {};
  for (const [dzien, sesja] of [['2027-01-11', 'Sesja B'], ['2027-01-12', 'Wizyta L1'], ['2027-01-13', 'Sesja A'], ['2027-01-14', 'Wizyta L2']]) {
    const { strona, kontekst, bledy } = await otworz({ czas: dzien + 'T21:55:00+01:00' });
    await wpiszDoBazy(strona, { ustawienia: { pierwszyDzien: '2026-12-21', miejsce: 'dom', ['powrot:' + dzien]: true },
      wizyty: [...tydzien('2026-12-21', 0), ...tydzien('2026-12-28', 1), ...tydzien('2027-01-04', 0), ...tydzien('2027-01-11', 1, dzien)] });
    await naDzis(strona);
    assert.equal(await h1(strona), sesja);
    await strona.getByRole('button', { name: 'Zaczynam', exact: true }).click(); await naEkran(strona, 'sesja');
    const rozgrzewka = await strona.locator('.view-sesja .btn-primary').boundingBox();
    assert.ok(rozgrzewka.y + rozgrzewka.height < GRANICA, sesja + ', rozgrzewka: przycisk kończy się na ' + Math.round(rozgrzewka.y + rozgrzewka.height));
    await minelo(strona, 26 * 60);
    await strona.getByRole('button', { name: /zrobion[ay]$/ }).filter({ hasText: /Walking pad/ }).click();
    await strona.locator('.sess-head .prog-bars').first().waitFor();
    // Przejście przez całą wizytę: przy każdym ćwiczeniu pomiar przed pierwszą serią i tekst ekranu przed pierwszą i drugą.
    for (let i = 0; i < 120; i++) {
      if (await strona.getByRole('button', { name: 'Zakończ wizytę', exact: true }).count()) break;
      const dalej = strona.getByRole('button', { name: /^Dalej: / });
      if (await dalej.count()) { await dalej.click(); continue; }
      if (await strona.getByRole('button', { name: 'Pomiń' }).count()) { await pomin(strona); continue; }
      const nazwa = norm(await strona.locator('.ex-title h1').innerText()), nr = norm(await strona.locator('.target-top .t-label').innerText()).match(/^Seria (\d+)/)[1];
      const klucz = sesja + ' / ' + nazwa + ' / ' + nr;
      if (!widziane[klucz]) {
        widziane[klucz] = await tekst(strona);
        const p = await strona.locator('.setbtn').boundingBox();
        assert.ok(p.y + p.height < GRANICA, klucz + ': przycisk „Zrobione” kończy się na ' + Math.round(p.y + p.height) + ', próg ' + GRANICA);
      }
      await zrobione(strona, '8');
    }
    await dobryUklad(strona, sesja + ' na poziomie 4');
    bezBledow(bledy); await kontekst.close();
  }
  const ekran = (klucz) => { assert.ok(widziane[klucz], 'przejście doszło do: ' + klucz); return widziane[klucz]; };
  // Sesja A: po prostowaniu ramion leżąc „najpierw usiądź”; po przysiadzie samo „wstawaj powoli”.
  assert.match(ekran('Sesja A / Prostowanie ramion leżąc / 1'), /Po serii wstawaj powoli: najpierw usiądź na 3–5 s\./);
  assert.match(ekran('Sesja A / Przysiad z kettlebellem / 1'), /Wstań powoli: najpierw usiądź na 3–5 s\. Po tej serii też wstawaj powoli\./, 'właśnie wstajesz po ćwiczeniu w leżeniu');
  assert.match(ekran('Sesja A / Przysiad z kettlebellem / 2'), /Po serii wstawaj powoli\./);
  assert.doesNotMatch(ekran('Sesja A / Przysiad z kettlebellem / 2'), /najpierw usiądź/);
  // Sesja B: przysiad sissy i ślizgowe uginanie nóg.
  assert.match(ekran('Sesja B / Przysiad sissy / 1'), /Po serii wstawaj powoli\./);
  assert.doesNotMatch(ekran('Sesja B / Przysiad sissy / 1'), /najpierw usiądź/);
  assert.match(ekran('Sesja B / Ślizgowe uginanie nóg / 1'), /Po serii wstawaj powoli: najpierw usiądź na 3–5 s\./);
  // Poziom 4: seria do upadku zapowiedziana przy pierwszym ćwiczeniu sesji A, a komunikat sprzętu raz na wizytę.
  assert.match(ekran('Sesja A / Spięcia brzucha z obciążeniem / 1'), /Seria 1 z 3, cel 10–20 powt\., RIR 1, w ostatniej serii 0/);
  assert.match(ekran('Sesja A / Spięcia brzucha z obciążeniem / 1'), /Kettlebell: przed każdą serią sprawdź blokadę talerzy/);
  assert.doesNotMatch(ekran('Sesja A / Spięcia brzucha z obciążeniem / 2'), /sprawdź blokadę talerzy/);
  assert.match(ekran('Sesja B / Wiosłowanie kettlebellem / 1'), /Kettlebell: przed każdą serią sprawdź blokadę talerzy/);
  assert.match(ekran('Wizyta L1 / Spięcia brzucha z obciążeniem / 1'), /RIR 3/);
});

test('po wizycie w domu: przyrost powtórzeń w pompkach jest dowodem postępu, a nie „bez przyrostu”', async () => {
  // Poniedziałek: Sesja A w domu, spięcia 8 kg × 12, 12 i pompki 6, 6. W piątek spięcia bez zmian, pompki 9 i 9.
  const { strona, kontekst, bledy } = await otworz({ czas: '2026-12-25T18:00:00+01:00' });
  const poz = (id, wariant, zamiast, rir, powt) => ({ id, wariant, modul: 'M6', serie: 2, powt, czas: null, rir, rirTxt: String(rir), przerwa: 90, naStrone: false, bezObc: id === 'T15', opcja: false, rozgrzewkowa: false, plan: null, dom: { sesja: 'A', zamiast }, miejsce: 'dom' });
  const poprzednia = gotowaWizyta('2026-12-21', { sesja: 'CODZ_A', nazwa: 'Sesja A', kolejka: 0, miejsce: 'dom', plan: '1-4',
    pozycje: [poz('T25', 'hantel', 'T09', 3, [10, 20]), poz('T15', 'podloga', 'T01', 4, [6, 20])], kolej: [0, 1], zr: 4, ws: 4 });
  const seria = (pozycja, cwiczenie, wariant, nr, obciazenie, powtorzenia) => ({ id: 'ser-' + cwiczenie + nr, wizytaId: poprzednia.id, dzien: '2026-12-21', sesja: 'CODZ_A', pozycja, cwiczenie, wariant, nr,
    obciazenie, jednostka: obciazenie == null ? 'brak' : 'kg', powtorzenia, sekundy: null, rir: 3, rirWpisany: true, czas: poprzednia.start + (pozycja * 2 + nr) * 120000 });
  await wpiszDoBazy(strona, { ustawienia: { pierwszyDzien: '2026-12-21', miejsce: 'dom' }, wizyty: [poprzednia,
    gotowaWizyta('2026-12-23', { sesja: 'CODZ_B', nazwa: 'Sesja B', kolejka: 1, miejsce: 'dom', plan: '1-4' })],
    serie: [seria(0, 'T25', 'hantel', 1, 8, 12), seria(0, 'T25', 'hantel', 2, 8, 12), seria(1, 'T15', 'podloga', 1, null, 6), seria(1, 'T15', 'podloga', 2, null, 6)] });
  await naDzis(strona);
  assert.equal(await h1(strona), 'Sesja A');
  await strona.getByRole('button', { name: 'Zaczynam', exact: true }).click(); await naEkran(strona, 'sesja');
  await minelo(strona, 11 * 60);
  await strona.getByRole('button', { name: /zrobion[ay]$/ }).filter({ hasText: /Walking pad/ }).click();
  await strona.locator('.sess-head .prog-bars').first().waitFor();
  // Spięcia: ciężar i powtórzenia jak ostatnio.
  await zrobione(strona); await pomin(strona);
  await zrobione(strona); await pomin(strona);
  await doCwiczenia(strona, 'Pompki na podłodze');
  for (let s = 0; s < 2; s++) {
    assert.match(await strona.locator('.steprow .stepper .val').innerText(), /^6$/, 'powtórzenia z poprzedniej sesji wstawione z góry');
    for (let i = 0; i < 3; i++) await strona.getByRole('button', { name: 'Więcej', exact: true }).first().click();
    await zrobione(strona);
    if (await strona.getByRole('button', { name: 'Pomiń' }).count()) await pomin(strona);
  }
  await dokonczSerie(strona, { ciezar: '8' });
  await strona.getByRole('button', { name: 'Zakończ wizytę', exact: true }).click();
  await naEkran(strona, 'po');
  const po = await tekst(strona);
  assert.match(po, /Dowód postępu \+6 powt\. Pompki na podłodze: 9, 9 \(ostatnio 6, 6\)/);
  assert.doesNotMatch(po, /Bez przyrostu/);
  bezBledow(bledy); await kontekst.close();
});

test('wersja skrócona wizyty lekkiej w domu: dead bug jest zamiennikiem na dziś i nie ma przy nim przełącznika zapamiętania', async () => {
  // W ustawieniach został wybór z wcześniejszej wersji („zapamiętaj dead bug”), którego wiersz planu nie zna.
  const { strona, kontekst, bledy } = await otworz({ czas: '2026-12-22T18:00:00+01:00' });
  await wpiszDoBazy(strona, { ustawienia: { pierwszyDzien: '2026-12-21', miejsce: 'dom', 'wdom:L1:T09': 'T18:mata' }, wizyty: [gotowaWizyta('2026-12-21', { sesja: 'CODZ_A', nazwa: 'Sesja A', kolejka: 0, miejsce: 'dom', plan: '1-4' })] });
  await naDzis(strona);
  assert.equal(await h1(strona), 'Wizyta L1');
  assert.match(await tekst(strona), /Spięcia brzucha z obciążeniem/, 'nieznany zapamiętany klucz nie zmienia planu');
  await strona.getByRole('button', { name: 'Inny plan na dziś' }).click();
  const plan = strona.locator('.sheet[data-typ="plan"]'); await plan.waitFor();
  await plan.locator('.opt', { hasText: 'Wersja skrócona' }).click();
  await plan.getByRole('button', { name: 'Gotowe' }).click(); await plan.waitFor({ state: 'detached' });
  await strona.getByRole('button', { name: /^Zaczynam/ }).click(); await naEkran(strona, 'sesja');
  await minelo(strona, 16 * 60);
  await strona.getByRole('button', { name: /zrobion[ay]$/ }).filter({ hasText: /Walking pad/ }).click();
  await strona.locator('.sess-head .prog-bars').first().waitFor();
  assert.equal(norm(await strona.locator('.ex-title h1').innerText()), 'Spięcia brzucha z obciążeniem');
  await strona.locator('.chips .chip', { hasText: 'Zamień' }).click();
  const zamiana = strona.locator('.sheet[data-typ="zamien"]'); await zamiana.waitFor();
  assert.deepEqual(await zamiana.locator('.opt b').allInnerTexts(), ['Zrób później', 'Spięcia brzucha, nogi na krześle', 'Dead bug']);
  assert.equal(await zamiana.locator('.toggle').count(), 0, 'stary zapis nieznanej opcji nie daje przełącznika przy wersji z planu');
  await zamiana.locator('.opt', { hasText: 'Dead bug' }).click(); await zamiana.waitFor({ state: 'detached' });
  assert.equal(norm(await strona.locator('.ex-title h1').innerText()), 'Dead bug');
  await strona.locator('.chips .chip', { hasText: 'Zamień' }).click(); await zamiana.waitFor();
  assert.equal(await zamiana.locator('.toggle').count(), 0, 'dead bug działa tylko dziś');
  assert.match(norm(await zamiana.innerText()), /Dead bug jest zamiennikiem tylko w wersji skróconej wizyty lekkiej: działa dziś, a następnym razem wraca wersja z planu\./);
  bezBledow(bledy); await kontekst.close();
});
