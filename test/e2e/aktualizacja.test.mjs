// Aktualizacja aplikacji: nowa wersja pobiera się w tle, włącza po dotknięciu paska na ekranie Dziś, a dane zostają.
// Test pracuje na kopii katalogu app/, żeby móc podmienić pliki „na serwerze” między jednym a drugim otwarciem.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { appendFileSync, cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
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
const wersja = () => JSON.parse(readFileSync(join(kopia, 'app/wersja.json'), 'utf8'));
const skrot = () => wersja().skrot;
/** Nazwa pamięci plików, którą service worker zakłada dla wersji o danym skrócie. */
const pamiec = (s) => 'silownia-' + wersja().wersja + '-' + s;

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
  assert.deepEqual(await strona.evaluate(() => caches.keys()), [pamiec(nowy)], 'stara pamięć została usunięta');
  assert.deepEqual(bledy, []);
  await kontekst.close();
});

/** Otwiera kopię aplikacji w czystej „instalacji” i przechodzi pierwsze uruchomienie. */
async function nowaInstalacja(opcje = {}) {
  const kontekst = await przegladarka.newContext({ viewport: { width: 440, height: 956 }, locale: 'pl-PL', timezoneId: 'Europe/Warsaw' });
  if (opcje.ratunekMs) await kontekst.addInitScript((ms) => { window['__RATUNEK_MS'] = ms; }, opcje.ratunekMs);
  const strona = await kontekst.newPage();
  await strona.goto(serwer.adres + 'app/');
  await strona.getByRole('button', { name: 'Gotowe, pokaż dzisiejszy dzień' }).click();
  await strona.locator('.scr[data-screen="dzis"]').waitFor();
  await strona.waitForFunction(() => !!navigator.serviceWorker.controller);
  return { kontekst, strona };
}
const wersjaZUstawien = async (strona) => {
  await strona.getByRole('button', { name: 'Ustawienia' }).click();
  await strona.locator('.scr[data-screen="ustawienia"]').waitFor();
  return strona.locator('.scr').innerText();
};

test('strona systemu projektowego otwiera się także wtedy, gdy aplikacja działa już z pamięci telefonu', async () => {
  const { kontekst, strona } = await nowaInstalacja();
  assert.match(await wersjaZUstawien(strona), /Praca bez sieci\s+Gotowa/);
  await strona.goto(serwer.adres + 'app/system/');
  await strona.locator('.g-ikony').waitFor();
  assert.match(await strona.locator('h1').innerText(), /System projektowy/);
  await kontekst.close();
});

test('nowa wersja z plikiem innym niż w jej wykazie nie instaluje się: zostaje stara, a „Sprawdź” mówi prawdę', async () => {
  zbuduj();
  const stary = skrot();
  const { kontekst, strona } = await nowaInstalacja();
  // Na serwerze jest wykaz nowej wersji, ale jeden plik ma jeszcze inną zawartość (tak bywa tuż po publikacji).
  appendFileSync(join(kopia, 'app/css/powloka.css'), '\n/* wersja z wykazu */\n');
  zbuduj();
  appendFileSync(join(kopia, 'app/css/powloka.css'), '\n/* a to już inna zawartość niż w wykazie */\n');
  assert.match(await wersjaZUstawien(strona), new RegExp('\\(' + stary + '\\)'));
  await strona.getByRole('button', { name: 'Sprawdź' }).click();
  await strona.locator('.toast', { hasText: 'nie udało się jej pobrać' }).waitFor({ timeout: 20000 });
  assert.deepEqual(await strona.evaluate(() => caches.keys()), [pamiec(stary)], 'niepełna pamięć nowej wersji została usunięta');
  await strona.reload();
  await strona.locator('.scr[data-screen="ustawienia"]').waitFor();
  assert.match(await strona.locator('.scr').innerText(), new RegExp('\\(' + stary + '\\)'), 'aplikacja dalej działa w starej wersji');
  // Gdy serwer poda już właściwy plik, ta sama aktualizacja przechodzi.
  zbuduj();
  await strona.getByRole('button', { name: 'Sprawdź' }).click();
  await strona.locator('.toast', { hasText: 'Jest nowa wersja' }).waitFor({ timeout: 20000 });
  await kontekst.close();
});

test('zepsute wydanie da się naprawić jednym przyciskiem, a dane zostają', async () => {
  zbuduj();
  const { kontekst, strona } = await nowaInstalacja({ ratunekMs: 1500 });
  const dobry = readFileSync(join(kopia, 'app/js/stan.js'), 'utf8');
  // Wydanie z błędem składni w jednym module: po włączeniu aplikacja nie umie się uruchomić.
  writeFileSync(join(kopia, 'app/js/stan.js'), dobry + '\n)(;\n');
  zbuduj();
  await strona.getByRole('button', { name: 'Ustawienia' }).click();
  await strona.getByRole('button', { name: 'Sprawdź' }).click();
  await strona.locator('.toast', { hasText: 'Jest nowa wersja' }).waitFor({ timeout: 20000 });
  await strona.getByRole('button', { name: 'Wróć do ekranu Dziś' }).click();
  await Promise.all([strona.waitForEvent('load'), strona.locator('.baner', { hasText: 'Jest nowa wersja aplikacji' }).click()]);
  await strona.locator('#ratunek').waitFor({ timeout: 15000 });
  assert.match(await strona.locator('#ratunek').innerText(), /Aplikacja nie uruchamia się poprawnie/);
  // Na serwerze pojawia się poprawione wydanie.
  writeFileSync(join(kopia, 'app/js/stan.js'), dobry + '\n// poprawione wydanie\n');
  zbuduj();
  const naprawiony = skrot();
  await Promise.all([strona.waitForEvent('load'), strona.getByRole('button', { name: 'Napraw aplikację' }).click()]);
  await strona.locator('.scr[data-screen="dzis"]').waitFor({ timeout: 20000 });
  assert.equal(await strona.locator('.hero h1').count(), 1, 'plan ustawiony przed awarią jest na miejscu');
  assert.match(await wersjaZUstawien(strona), new RegExp('\\(' + naprawiony + '\\)'));
  await kontekst.close();
});
