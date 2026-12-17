// Aktualizacja aplikacji: nowa wersja pobiera się w tle, włącza po dotknięciu paska na ekranie Dziś, a dane zostają.
// Test pracuje na kopii katalogu app/, żeby móc podmienić pliki „na serwerze” między jednym a drugim otwarciem.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { appendFileSync, cpSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createRequire } from 'node:module';
import { uruchomSerwer } from '../../tools/serwer.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const REPO = new URL('../../', import.meta.url).pathname;
const kopia = mkdtempSync(join(tmpdir(), 'silownia-akt-'));
let serwer = null, przegladarka = null;
after(async () => { if (przegladarka) await przegladarka.close(); if (serwer) await serwer.zamknij(); rmSync(kopia, { recursive: true, force: true }); });

const zbuduj = () => execFileSync('node', [join(REPO, 'tools/build-app.mjs')], { env: { ...process.env, SILOWNIA_APP: join(kopia, 'app') }, encoding: 'utf8' });
const skrot = () => JSON.parse(readFileSync(join(kopia, 'app/wersja.json'), 'utf8')).skrot;

test('nowa wersja: pasek na ekranie Dziś, włączenie jednym dotknięciem, dane zostają; bez dotknięcia nic się nie przeładowuje', async () => {
  cpSync(join(REPO, 'app'), join(kopia, 'app'), { recursive: true });
  zbuduj();
  const stary = skrot();
  serwer = await uruchomSerwer({ katalog: kopia });
  przegladarka = await chromium.launch();
  const kontekst = await przegladarka.newContext({ viewport: { width: 440, height: 956 }, locale: 'pl-PL', timezoneId: 'Europe/Warsaw' });
  const strona = await kontekst.newPage(), bledy = [];
  strona.on('pageerror', (e) => bledy.push(String(e)));
  await strona.goto(serwer.adres + 'app/');
  await strona.getByRole('button', { name: 'Gotowe, pokaż dzisiejszy dzień' }).click();
  await strona.locator('.scr[data-screen="dzis"]').waitFor();
  await strona.waitForFunction(() => !!navigator.serviceWorker.controller);
  assert.equal(await strona.locator('.baner', { hasText: 'nowa wersja' }).count(), 0);

  // „Na serwerze” pojawia się nowa wersja: zmieniony plik i nowy service worker.
  appendFileSync(join(kopia, 'app/css/powloka.css'), '\n/* zmiana w nowej wersji */\n');
  zbuduj();
  const nowy = skrot();
  assert.notEqual(nowy, stary);

  await strona.getByRole('button', { name: 'Ustawienia' }).click();
  await strona.locator('.scr[data-screen="ustawienia"]').waitFor();
  assert.match(await strona.locator('.scr').innerText(), new RegExp('\\(' + stary + '\\)'));
  await strona.getByRole('button', { name: 'Sprawdź' }).click();
  await strona.locator('.toast', { hasText: 'Jest nowa wersja' }).waitFor();
  assert.match(await strona.locator('.scr').innerText(), new RegExp('\\(' + stary + '\\)'), 'dopóki nie dotkniesz paska, działa stara wersja');

  await strona.getByRole('button', { name: 'Wróć do ekranu Dziś' }).click();
  await strona.locator('.baner', { hasText: 'Jest nowa wersja aplikacji' }).waitFor();
  await Promise.all([strona.waitForEvent('load'), strona.locator('.baner', { hasText: 'Jest nowa wersja aplikacji' }).click()]);
  await strona.locator('.scr[data-screen="dzis"]').waitFor();
  assert.equal(await strona.locator('.baner', { hasText: 'nowa wersja' }).count(), 0);
  assert.equal(await strona.locator('.hero h1').count(), 1, 'ustawienia planu przetrwały aktualizację: nie ma ekranu pierwszego uruchomienia');
  await strona.getByRole('button', { name: 'Ustawienia' }).click();
  await strona.locator('.scr[data-screen="ustawienia"]').waitFor();
  assert.match(await strona.locator('.scr').innerText(), new RegExp('\\(' + nowy + '\\)'), 'po przeładowaniu działa nowa wersja');
  assert.match(await strona.evaluate(() => fetch('css/powloka.css').then((r) => r.text())), /zmiana w nowej wersji/, 'pliki pochodzą z nowej pamięci aplikacji');
  assert.deepEqual(await strona.evaluate(() => caches.keys()), ['silownia-2A.1-' + nowy], 'stara pamięć została usunięta');
  assert.deepEqual(bledy, []);
  await kontekst.close();
});
