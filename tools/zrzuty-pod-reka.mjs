#!/usr/bin/env node
// Robi zrzuty ekranu aplikacji do pliku „Pod ręką” (pod-reka/obrazy/*.jpg). Właściciel widzi na nich to, co doszło
// w bieżącym wydaniu, bez otwierania aplikacji. Zrzuty pochodzą z aplikacji uruchomionej w przeglądarce bez okna,
// z danymi testowymi; nie ma na nich żadnych danych właściciela.
//
// Uruchomienie: node tools/build-app.mjs && node tools/zrzuty-pod-reka.mjs
// Po zmianie wyglądu ekranów zrób zrzuty od nowa, a potem zbuduj plik: node tools/build-pod-reka.mjs <katalog>.

import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { otworz, zamknijSrodowisko, wpiszDoBazy, minelo, zrobione, pomin, naEkran, gotowaWizyta } from '../test/e2e/pomoc.mjs';

const KAT = join(dirname(fileURLToPath(import.meta.url)), '..', 'pod-reka', 'obrazy');
mkdirSync(KAT, { recursive: true });
const SZER = 440, START516 = '2027-01-18';
/** Zrzut górnej części ekranu o podanej wysokości (w punktach), w podwójnej gęstości, żeby był ostry na telefonie. */
async function zrzut(strona, nazwa, wys, odGory = 0) {
  await strona.waitForTimeout(400);
  await strona.screenshot({ path: join(KAT, nazwa + '.jpg'), type: 'jpeg', quality: 78, clip: { x: 0, y: odGory, width: SZER, height: wys } });
  console.log('zrzut: pod-reka/obrazy/' + nazwa + '.jpg');
}
const otworzCiemny = (czas) => otworz({ czas, motyw: 'dark', szer: SZER, wys: 956, skala: 2 });

// 1. Dzień lekki planu 1–4: karta z odnośnikiem „Inny plan na dziś” i arkusz po wyborze domu.
{
  const { strona, kontekst } = await otworzCiemny('2026-12-22T18:00:00+01:00');
  await zrzut(strona, 'dzis-inny-plan', 650);
  await strona.getByRole('button', { name: 'Inny plan na dziś' }).click();
  const arkusz = strona.locator('.sheet[data-typ="plan"]'); await arkusz.waitFor();
  await arkusz.locator('.seg button', { hasText: /^Dom/ }).click();
  const gora = Math.max(0, Math.floor((await arkusz.boundingBox()).y) - 12);
  await zrzut(strona, 'arkusz-plan-dom', 956 - gora, gora);
  await kontekst.close();
}
// 1b. Plan 5–16, dzień po sesji rdzenia zrobionej dzień wcześniej: arkusz z pozycją „Dzień bez sesji”.
{
  const { strona, kontekst } = await otworzCiemny('2027-01-20T18:00:00+01:00');
  await wpiszDoBazy(strona, { ustawienia: { plan516Start: START516, plan516Tryb: 'codzienny' }, wizyty: [
    gotowaWizyta('2027-01-18', { plan: '5-16', sesja: '516_A', kolejka: 0 }),
    gotowaWizyta('2027-01-19', { plan: '5-16', sesja: '516_B', nazwa: 'Sesja B', kolejka: 1 }),
  ] });
  await strona.evaluate(() => { location.hash = '#/dzis'; }); await naEkran(strona, 'dzis');
  await strona.getByRole('button', { name: 'Inny plan na dziś' }).click();
  const arkusz = strona.locator('.sheet[data-typ="plan"]'); await arkusz.waitFor();
  await arkusz.locator('.opt[data-co="wolne"]').click();
  const gora = Math.max(0, Math.floor((await arkusz.boundingBox()).y) - 12);
  await zrzut(strona, 'arkusz-dzien-bez-sesji', 956 - gora, gora);
  await kontekst.close();
}
// 2. Ustawienia: plan 5–16 z datą i trybem, przed dniem startu.
{
  const { strona, kontekst } = await otworzCiemny('2026-12-22T18:00:00+01:00');
  await wpiszDoBazy(strona, { ustawienia: { plan516Start: START516, plan516Tryb: '3x' } });
  await strona.evaluate(() => { location.hash = '#/ustawienia'; }); await naEkran(strona, 'ustawienia');
  await strona.locator('section[data-dzial="plan516"] h2').evaluate((el) => el.scrollIntoView({ block: 'start' }));
  await strona.waitForTimeout(200);
  const dzial = await strona.locator('section[data-dzial="plan516"]').boundingBox();
  await zrzut(strona, 'ustawienia-plan-516', Math.min(956, Math.ceil(dzial.height) + 28), Math.max(0, Math.floor(dzial.y) - 14));
  await kontekst.close();
}
// 3. Plan 5–16 na siłowni: arkusz „Zajęta?” z wariantami slotu.
{
  const { strona, kontekst } = await otworzCiemny(START516 + 'T21:15:00+01:00');
  await wpiszDoBazy(strona, { ustawienia: { plan516Start: START516, plan516Tryb: '3x' } });
  await strona.evaluate(() => { location.hash = '#/dzis'; }); await naEkran(strona, 'dzis');
  await strona.getByRole('button', { name: 'Zaczynam wizytę' }).click(); await naEkran(strona, 'sesja');
  await minelo(strona, 11 * 60); await strona.getByRole('button', { name: 'Bieżnia zrobiona' }).click();
  for (let i = 0; i < 3; i++) { await zrobione(strona, '30'); if (await strona.getByRole('button', { name: 'Pomiń' }).count()) await pomin(strona); }
  await strona.getByRole('button', { name: 'Zajęta?' }).click();
  const arkusz = strona.locator('.sheet[data-typ="zamien"]'); await arkusz.waitFor();
  const gora = Math.max(0, Math.floor((await arkusz.boundingBox()).y) - 12);
  await zrzut(strona, 'arkusz-warianty', 956 - gora, gora);
  await kontekst.close();
}
await zamknijSrodowisko();
