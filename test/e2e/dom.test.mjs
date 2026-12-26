// Testy w przeglądarce: trening w domu jako miejsce domyślne (decyzja właściciela z 26.12.2026). Ustawienie „Gdzie
// trenujesz”, ekran Dziś bez codziennego wybierania, godzina startu zamiast wyjścia, kratka sesji zrobionej w domu.
// Uruchomienie: node tools/build-app.mjs && node --test "test/e2e/*.test.mjs"
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { otworz, zamknijSrodowisko, uklad, naEkran, karta, wpiszDoBazy, gotowaWizyta, zBazy, ustawCzas } from './pomoc.mjs';

after(zamknijSrodowisko);

const norm = (t) => t.replace(/\s+/g, ' ').trim();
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

test('Ustawienia „Gdzie trenujesz: Dom”: każdy dzień od razu w wersji domowej, a siłownia na jeden dzień jest wyborem', async () => {
  // Poniedziałek tygodnia 1, 21:15: z harmonogramu Sesja A.
  const { strona, kontekst, bledy } = await otworz();
  assert.equal(await h1(strona), 'Sesja A');
  await doUstawien(strona);
  const grupa = miejsceWUstawieniach(strona);
  assert.match(await wcisniete(grupa), /^Siłownia/);
  assert.match(await tekst(strona), /Wyjście z domu/);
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

  // Ekran Dziś bez otwierania arkusza: Dom D zamiast Sesji A, bez dopisku o wyborze.
  await strona.getByRole('button', { name: 'Wróć do ekranu Dziś' }).click(); await naEkran(strona, 'dzis');
  assert.equal(await h1(strona), 'Dom D');
  const dzis = await tekst(strona);
  assert.match(dzis, /W domu zamiast Sesji A/);
  assert.doesNotMatch(dzis, /Twój wybór na dziś/);
  assert.equal(await strona.getByRole('button', { name: 'Zaczynam', exact: true }).count(), 1);

  // Arkusz „Plan na dziś”: dom jest zaznaczony; siłownia na dziś to wybór, a karta podaje plan domyślny.
  await strona.getByRole('button', { name: 'Inny plan na dziś' }).click();
  const arkusz = strona.locator('.sheet[data-typ="plan"]'); await arkusz.waitFor();
  assert.match(norm(await arkusz.locator('.seg button[aria-pressed="true"]').innerText()), /^Dom/);
  assert.match(norm(await arkusz.innerText()), /Na co dzień trenujesz w domu\. Zmienisz to w Ustawieniach\./);
  assert.deepEqual(await arkusz.locator('.opt b').allInnerTexts(), ['Sesja A', 'Wersja skrócona'], 'w dniu ciężkim nie ma pozycji „Walking pad”');
  await arkusz.locator('.seg button', { hasText: /^Siłownia/ }).click();
  await arkusz.getByRole('button', { name: 'Gotowe' }).click(); await arkusz.waitFor({ state: 'detached' });
  assert.equal(await h1(strona), 'Sesja A');
  assert.match(await tekst(strona), /Twój wybór na dziś \(plan z harmonogramu: Dom D\)\./);
  assert.match(await tekst(strona), /do wyjścia o 21:50/);

  // Wtorek: wybór z poniedziałku nie obowiązuje, dzień lekki jest od razu w domu.
  await ustawCzas(strona, '2026-12-22T18:00:00+01:00'); await naDzis(strona);
  assert.equal(await h1(strona), 'Walking pad i dead bug');
  assert.doesNotMatch(await tekst(strona), /Twój wybór na dziś/);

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
  assert.equal(await h1(strona), 'Dom D');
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
  await padSoboty.click();
  assert.deepEqual(await wpisy(), []);
  bezBledow(bledy); await kontekst.close();
});

test('tryb domowy na małym ekranie w trybie jasnym: Ustawienia i ekran Dziś mieszczą się bez przewijania w poziomie', async () => {
  const { strona, kontekst, bledy } = await otworz({ czas: '2026-12-21T21:15:00+01:00', motyw: 'light', szer: 375, wys: 667 });
  await wpiszDoBazy(strona, { ustawienia: { miejsce: 'dom' } });
  await naDzis(strona);
  assert.equal(await h1(strona), 'Dom D');
  await dobryUklad(strona, 'ekran Dziś w domu, 375 px, tryb jasny');
  // Główny przycisk zostaje na pierwszym ekranie mimo karty z godzinami i listy rzeczy.
  const przycisk = await strona.getByRole('button', { name: 'Zaczynam', exact: true }).boundingBox();
  assert.ok(przycisk.y + przycisk.height <= 667, 'przycisk „Zaczynam” widać bez przewijania: ' + Math.round(przycisk.y + przycisk.height));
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
