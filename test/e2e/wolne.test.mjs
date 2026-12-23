// Testy w przeglądarce: planowany dzień wolny (przycisk w karcie Regularność, arkusz, kratka, limit) i jednorazowa
// informacja o nowościach na ekranie Dziś.
// Uruchomienie: node tools/build-app.mjs && node --test "test/e2e/*.test.mjs"
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { otworz, zamknijSrodowisko, ustawCzas, calaWizyta, zBazy, uklad, naEkran, karta, wpiszDoBazy, gotowaWizyta } from './pomoc.mjs';

after(zamknijSrodowisko);

const tekst = (strona, sel = '.scr') => strona.locator(sel).innerText();
const bezBledow = (bledy) => assert.deepEqual(bledy, [], 'konsola przeglądarki bez błędów');
async function dobryUklad(strona, gdzie) {
  assert.deepEqual(await uklad(strona), { male: [], zaSzerokie: [], przewijaniePoziome: false }, 'układ: ' + gdzie);
}
const kafle = (strona) => strona.locator('.tile').allInnerTexts().then((l) => l.map((t) => t.replace(/\s+/g, ' ').trim()));
const klasyWiersza = (strona, nr) => strona.locator('.g-stack .cell').evaluateAll((els, n) => els.slice(n * 7, n * 7 + 7).map((e) => e.className.replace(/\s+/g, ' ').trim()), nr);
const lekka = (dzien, sesja = 'CODZ_L1') => gotowaWizyta(dzien, { sesja, nazwa: sesja === 'CODZ_L1' ? 'Wizyta L1' : 'Wizyta L2', rodzaj: 'lekka', kolejka: null, zr: 4, ws: 4 });
const SWIETA = ['2026-12-24', '2026-12-25', '2026-12-26'];
/** Tydzień 1 planu codziennego: poniedziałek i wtorek zrobione; informacja o nowościach schowana, żeby nie mieszała się do testu. */
const dwaDni = (ustawienia = {}) => ({ ustawienia: { pierwszyDzien: '2026-12-21', 'nowosci:regularnosc': { ukryte: true }, ...ustawienia },
  wizyty: [gotowaWizyta('2026-12-21', { sesja: 'CODZ_A', kolejka: 0 }), lekka('2026-12-22')] });
const wiersz = (arkusz, nazwa) => arkusz.locator('.toggle', { hasText: nazwa });
const dniWolne = async (strona) => ((await zBazy(strona)).ustawienia.find((x) => x.klucz === 'dniWolne') || { wartosc: [] }).wartosc;

test('święta: trzy dni wolne zaznaczone w karcie Regularność mają własną kratkę, a czwarty dzień tygodnia blokuje limit', async () => {
  // Środa 23.12, przed wizytą.
  const { strona, kontekst, bledy } = await otworz({ czas: '2026-12-23T18:00:00+01:00' });
  await wpiszDoBazy(strona, dwaDni());
  await naEkran(strona, 'dzis');
  assert.equal(await strona.getByRole('button', { name: 'Zaplanuj dzień wolny' }).count(), 0, 'na ekranie Dziś takiego przycisku nie ma');
  await karta(strona, 'Regularność');
  assert.equal((await kafle(strona))[0], 'Tydzień 1 2 z 7 zaliczonych dni, próg tygodnia: 5');
  await strona.getByRole('button', { name: 'Zaplanuj dzień wolny' }).click();
  const arkusz = strona.locator('.sheet[data-typ="wolne"]'); await arkusz.waitFor();
  assert.equal(await arkusz.locator('.toggle').count(), 14);
  assert.match(await arkusz.locator('.toggle').first().innerText(), /Środa, 23 grudnia, dziś/);
  assert.match(await arkusz.innerText(), /nie przerywa passy i nie wywołuje ekranu powrotu\. Najwyżej 3 w tygodniu\./);
  await dobryUklad(strona, 'arkusz dni wolnych, pusty');
  for (const d of ['Czwartek, 24 grudnia', 'Piątek, 25 grudnia', 'Sobota, 26 grudnia']) await wiersz(arkusz, d).click();
  assert.deepEqual(await dniWolne(strona), SWIETA);
  assert.equal(await wiersz(arkusz, 'Piątek, 25 grudnia').getAttribute('aria-pressed'), 'true');
  assert.match((await arkusz.locator('.wol-tydz').first().innerText()).replace(/\s+/g, ' '), /Ten tydzień dni wolne: 3 z 3/);
  // Limit: dziś i niedziela tego tygodnia są niedostępne, a poniedziałek następnego tygodnia nie.
  assert.equal(await wiersz(arkusz, 'Niedziela, 27 grudnia').isDisabled(), true);
  assert.match(await wiersz(arkusz, 'Niedziela, 27 grudnia').innerText(), /limit 3 dni w tym tygodniu/);
  assert.equal(await wiersz(arkusz, 'Środa, 23 grudnia').isDisabled(), true);
  assert.equal(await wiersz(arkusz, 'Poniedziałek, 28 grudnia').isDisabled(), false);
  await dobryUklad(strona, 'arkusz dni wolnych z limitem');
  await arkusz.getByRole('button', { name: 'Gotowe' }).click(); await arkusz.waitFor({ state: 'detached' });
  // Siatka: trzy kratki „wolne zaplanowane” widoczne z wyprzedzeniem, licznik tygodnia bez tych dni.
  assert.deepEqual(await klasyWiersza(strona, 1), ['cell s-F', 'cell s-F', 'cell is-today', 'cell s-U', 'cell s-U', 'cell s-U', 'cell']);
  assert.equal(await strona.locator('.g-stack .cell').nth(10).getAttribute('aria-label'), 'Tydzień 1, czwartek: wolne zaplanowane');
  assert.equal((await kafle(strona))[0], 'Tydzień 1 2 z 4 zaliczonych dni, próg tygodnia: 5');
  assert.match(await tekst(strona, '.legend'), /wolne zaplanowane/);
  assert.match(await tekst(strona), /Dzień wolny, z planu albo zaplanowany przez Ciebie, nie jest przerwą\./);
  await dobryUklad(strona, 'Regularność z dniami wolnymi');
  // Zdjęcie zaznaczenia zwalnia miejsce w limicie.
  await strona.getByRole('button', { name: 'Zaplanuj dzień wolny' }).click(); await arkusz.waitFor();
  await wiersz(arkusz, 'Piątek, 25 grudnia').click();
  assert.deepEqual(await dniWolne(strona), ['2026-12-24', '2026-12-26']);
  assert.equal(await wiersz(arkusz, 'Niedziela, 27 grudnia').isDisabled(), false);
  assert.match((await arkusz.locator('.wol-tydz').first().innerText()).replace(/\s+/g, ' '), /Ten tydzień dni wolne: 2 z 3/);
  bezBledow(bledy); await kontekst.close();
});

test('po trzech dniach wolnych passa trwa i nie ma ekranu powrotu; bez zaznaczenia te same dni są przerwą', async () => {
  const trzy = (ustawienia) => ({ ...dwaDni(ustawienia), wizyty: [...dwaDni().wizyty, gotowaWizyta('2026-12-23', { sesja: 'CODZ_B', nazwa: 'Sesja B', kolejka: 1 })] });
  const a = await otworz({ czas: '2026-12-27T18:00:00+01:00' });
  await wpiszDoBazy(a.strona, trzy({ dniWolne: SWIETA }));
  await naEkran(a.strona, 'dzis');
  await karta(a.strona, 'Regularność');
  assert.equal((await kafle(a.strona))[1], 'Passa 3 dni znosi jedno potknięcie');
  assert.deepEqual(await klasyWiersza(a.strona, 1), ['cell s-F', 'cell s-F', 'cell s-F', 'cell s-U', 'cell s-U', 'cell s-U', 'cell is-today']);
  // Dnia, który minął, nie da się już zdjąć: arkusz zaczyna się od dziś.
  await a.strona.getByRole('button', { name: 'Zaplanuj dzień wolny' }).click();
  assert.match(await a.strona.locator('.sheet[data-typ="wolne"] .toggle').first().innerText(), /Niedziela, 27 grudnia, dziś/);
  bezBledow(a.bledy); await a.kontekst.close();
  const b = await otworz({ czas: '2026-12-27T18:00:00+01:00' });
  await wpiszDoBazy(b.strona, trzy());
  await naEkran(b.strona, 'powrot');
  assert.equal(await b.strona.locator('.back-facts li').count(), 3);
  bezBledow(b.bledy); await b.kontekst.close();
});

test('dzień wolny niczego nie zakrywa: po dwóch opuszczonych dniach ekran powrotu czeka do pierwszego zwykłego dnia', async () => {
  // Poniedziałek zrobiony, wtorek i środa opuszczone, czwartek–sobota wolne. Dziś czwartek.
  const { strona, kontekst, bledy } = await otworz({ czas: '2026-12-24T18:00:00+01:00' });
  await wpiszDoBazy(strona, { ustawienia: { pierwszyDzien: '2026-12-21', dniWolne: SWIETA, 'nowosci:regularnosc': { ukryte: true } }, wizyty: [gotowaWizyta('2026-12-21', { sesja: 'CODZ_A', kolejka: 0 })] });
  await naEkran(strona, 'dzis');
  assert.match(await tekst(strona), /Dziś masz zaplanowany dzień wolny: nic nie przepada\. Jeśli jednak pójdziesz, wizyta liczy się normalnie\./);
  assert.equal(await strona.locator('.hero h1').innerText(), 'Wizyta L2', 'plan dnia jest taki jak zwykle');
  await dobryUklad(strona, 'Dziś w dniu wolnym');
  await karta(strona, 'Regularność');
  assert.deepEqual(await klasyWiersza(strona, 1), ['cell s-F', 'cell s-M', 'cell s-M', 'cell s-U is-today', 'cell s-U', 'cell s-U', 'cell']);
  assert.equal((await kafle(strona))[1], 'Zaliczone dni 1 dzień nowa passa zaczyna się od najbliższej wizyty');
  // Niedziela: pierwszy zwykły dzień po dniach wolnych. Przerwa to nadal wtorek i środa.
  await ustawCzas(strona, '2026-12-27T18:00:00+01:00');
  await strona.getByRole('link', { name: 'Dziś', exact: true }).click();
  await naEkran(strona, 'powrot');
  assert.deepEqual((await strona.locator('.back-facts li').allInnerTexts()).map((x) => x.replace(/\s+/g, ' ')), ['Wtorek, wizyta L1 nie odbyła się', 'Środa, Sesja B nie odbyła się']);
  bezBledow(bledy); await kontekst.close();
});

test('wizyta zrobiona w zaplanowany dzień wolny liczy się normalnie i zwalnia miejsce w limicie', async () => {
  const { strona, kontekst, bledy } = await otworz({ czas: '2026-12-24T21:15:00+01:00' });
  await wpiszDoBazy(strona, { ...dwaDni({ dniWolne: SWIETA }), wizyty: [...dwaDni().wizyty, gotowaWizyta('2026-12-23', { sesja: 'CODZ_B', nazwa: 'Sesja B', kolejka: 1 })] });
  await naEkran(strona, 'dzis');
  assert.match(await tekst(strona), /Dziś masz zaplanowany dzień wolny/);
  await calaWizyta(strona);
  await strona.getByRole('button', { name: 'Zobacz regularność' }).click(); await naEkran(strona, 'regularnosc');
  assert.deepEqual(await klasyWiersza(strona, 1), ['cell s-F', 'cell s-F', 'cell s-F', 'cell s-F is-today', 'cell s-U', 'cell s-U', 'cell']);
  await strona.getByRole('button', { name: 'Zaplanuj dzień wolny' }).click();
  const arkusz = strona.locator('.sheet[data-typ="wolne"]'); await arkusz.waitFor();
  assert.equal(await wiersz(arkusz, 'Czwartek, 24 grudnia').isDisabled(), true);
  assert.match(await wiersz(arkusz, 'Czwartek, 24 grudnia').innerText(), /ten dzień ma już zapis/);
  assert.match((await arkusz.locator('.wol-tydz').first().innerText()).replace(/\s+/g, ' '), /Ten tydzień dni wolne: 2 z 3/);
  assert.equal(await wiersz(arkusz, 'Niedziela, 27 grudnia').isDisabled(), false, 'czwartek z wizytą nie zużywa limitu');
  await arkusz.getByRole('button', { name: 'Gotowe' }).click();
  await karta(strona, 'Dziś');
  assert.doesNotMatch(await tekst(strona), /Dziś masz zaplanowany dzień wolny/);
  bezBledow(bledy); await kontekst.close();
});

test('informacja o nowościach: kropka przy karcie Regularność, dwa przyciski w karcie, ekran Dziś bez zmian; znika na stałe', async () => {
  // Świeża instalacja, poniedziałek tygodnia 1.
  const { strona, kontekst, bledy } = await otworz();
  const info = strona.locator('[data-nowosci]'), kropka = strona.locator('.tabbar .tab .nowe');
  assert.equal(await info.count(), 0, 'ekran Dziś nie dostaje informacji: film pierwszego ćwiczenia zostaje na pierwszym ekranie');
  assert.equal(await kropka.count(), 1);
  assert.equal(await strona.locator('.tabbar .tab', { has: strona.locator('.nowe') }).innerText(), 'Regularność');
  await karta(strona, 'Regularność');
  assert.match(await info.innerText(), /Nowe w tej karcie\./);
  assert.deepEqual(await info.locator('.chip').allInnerTexts(), ['Uzupełnij dni', 'Zaplanuj dni wolne', 'Ukryj']);
  await dobryUklad(strona, 'Regularność z informacją o nowościach');
  // Pierwszy przycisk otwiera arkusz uzupełniania; po użyciu znika.
  await info.getByRole('button', { name: 'Uzupełnij dni' }).click();
  await strona.locator('.sheet[data-typ="wsteczny"]').waitFor();
  await strona.locator('.sheet').getByRole('button', { name: 'Gotowe' }).click();
  await strona.locator('.sheet').waitFor({ state: 'detached' });
  assert.deepEqual(await info.locator('.chip').allInnerTexts(), ['Zaplanuj dni wolne', 'Ukryj']);
  // Drugi przycisk otwiera arkusz dni wolnych. Po obu informacja i kropka znikają i nie wracają po ponownym otwarciu.
  await info.getByRole('button', { name: 'Zaplanuj dni wolne' }).click();
  await strona.locator('.sheet[data-typ="wolne"]').waitFor();
  await strona.locator('.sheet').getByRole('button', { name: 'Gotowe' }).click();
  await strona.locator('.sheet').waitFor({ state: 'detached' });
  assert.equal(await info.count(), 0);
  assert.equal(await kropka.count(), 0);
  await strona.reload(); await strona.locator('.scr').waitFor(); await naEkran(strona, 'regularnosc');
  assert.equal(await info.count(), 0);
  bezBledow(bledy); await kontekst.close();
  // „Ukryj” chowa ją od razu razem z kropką.
  const b = await otworz();
  await karta(b.strona, 'Regularność');
  await b.strona.locator('[data-nowosci]').getByRole('button', { name: 'Ukryj' }).click();
  assert.equal(await b.strona.locator('[data-nowosci]').count(), 0);
  assert.equal(await b.strona.locator('.tabbar .tab .nowe').count(), 0);
  assert.equal((await zBazy(b.strona)).ustawienia.find((x) => x.klucz === 'nowosci:regularnosc').wartosc.ukryte, true);
  bezBledow(b.bledy); await b.kontekst.close();
  // W trakcie wizyty kropki nie ma.
  const c = await otworz();
  await c.strona.getByRole('button', { name: 'Zaczynam wizytę' }).click(); await naEkran(c.strona, 'sesja');
  await c.strona.getByRole('button', { name: 'Wróć do ekranu Dziś' }).click(); await naEkran(c.strona, 'dzis');
  assert.equal(await c.strona.locator('.tabbar .tab .nowe').count(), 0);
  bezBledow(c.bledy); await c.kontekst.close();
});

test('mały ekran i tryb jasny: arkusz dni wolnych, kratki i informacja o nowościach mieszczą się', async () => {
  const { strona, kontekst, bledy } = await otworz({ czas: '2026-12-23T18:00:00+01:00', szer: 375, wys: 667, motyw: 'light' });
  await wpiszDoBazy(strona, { ustawienia: { pierwszyDzien: '2026-12-21', dniWolne: SWIETA }, wizyty: dwaDni().wizyty });
  await naEkran(strona, 'dzis');
  await karta(strona, 'Regularność');
  assert.equal(await strona.locator('[data-nowosci]').count(), 1);
  await dobryUklad(strona, 'Regularność z dniami wolnymi i informacją o nowościach, 375 px');
  await strona.getByRole('button', { name: 'Zaplanuj dzień wolny' }).click();
  await strona.locator('.sheet[data-typ="wolne"]').waitFor();
  await dobryUklad(strona, 'arkusz dni wolnych, 375 px');
  const wiersze = await strona.locator('.sheet .toggle').evaluateAll((els) => els.map((e) => e.scrollWidth <= e.clientWidth + 1));
  assert.equal(wiersze.every(Boolean), true, 'wiersze arkusza nie wychodzą poza ekran');
  bezBledow(bledy); await kontekst.close();
});
