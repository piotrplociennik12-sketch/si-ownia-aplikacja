// Plik „Pod ręką” (tools/build-pod-reka.mjs): strona składa się z treści bez błędów, zaznaczone odpowiedzi trafiają
// do tekstu do skopiowania, zostają po ponownym otwarciu i mieszczą się na ekranie telefonu.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createRequire } from 'node:module';
import { uruchomSerwer } from '../../tools/serwer.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const REPO = new URL('../../', import.meta.url).pathname;
const kat = mkdtempSync(join(tmpdir(), 'pod-reka-'));
let serwer = null, przegladarka = null;
after(async () => { if (przegladarka) await przegladarka.close(); if (serwer) await serwer.zamknij(); rmSync(kat, { recursive: true, force: true }); });

test('plik „Pod ręką”: odpowiedzi składają się w tekst do skopiowania i zostają po ponownym otwarciu', async () => {
  const wynik = execFileSync('node', [join(REPO, 'tools/build-pod-reka.mjs'), kat], { encoding: 'utf8' });
  assert.match(wynik, /pozycji do odpowiedzi/);
  const html = readFileSync(join(kat, 'index.html'), 'utf8');
  // Strona jest samowystarczalna: żadnych plików z zewnątrz (odnośniki do kliknięcia są dozwolone, a zrzuty ekranu
  // są wpisane w stronę w całości).
  assert.doesNotMatch(html, /<link\b|<script[^>]+src=|url\(\s*["']?https?:|<img\b(?![^>]*\bsrc="data:image\/jpeg;base64,)|<iframe\b/);
  assert.equal((html.match(/<img\b/g) || []).length, 25, 'dwadzieścia pięć zrzutów ekranu');
  assert.match(html, /<meta name="claude:search" content="[^"]{40,600}">/);

  serwer = await uruchomSerwer({ katalog: kat });
  przegladarka = await chromium.launch();
  const kontekst = await przegladarka.newContext({ viewport: { width: 390, height: 844 }, locale: 'pl-PL', hasTouch: true, colorScheme: 'light' });
  await kontekst.grantPermissions(['clipboard-read', 'clipboard-write']);
  const strona = await kontekst.newPage(), bledy = [];
  strona.on('console', (m) => { if (m.type() === 'error') bledy.push(m.text()); });
  strona.on('pageerror', (e) => bledy.push(String(e.stack || e)));
  await strona.goto(serwer.adres + 'index.html');

  const odpowiedz = () => strona.locator('#gotowa-odpowiedz').inputValue();
  const ile = () => strona.locator('.pasek [data-ile]').innerText();
  assert.equal(await strona.locator('h1').innerText(), 'Pod ręką');
  // Wydanie 11 z 25.12.2026: 5 decyzji i 2 wymagane informacje z telefonu.
  assert.equal(await ile(), '0 z 7');
  assert.match(await odpowiedz(), /^Odpowiedź do pliku „Pod ręką”, wydanie \d\d\.\d\d\.\d{4}( \(\d\))?\nBez odpowiedzi: D1, D2, D3, D4, D5, I1, I2$/);

  // Jedna odpowiedź ręcznie, reszta decyzji przyciskiem rekomendacji; ręczny wybór zostaje.
  await strona.locator('label.opcja', { has: strona.locator('#koniec-od-biezacej-chwili-B') }).click();
  assert.match(await odpowiedz(), /D4 \(godzina końca przy późniejszym wyjściu\): B/);
  await strona.getByRole('button', { name: 'Zaznacz rekomendacje' }).click();
  const poRek = await odpowiedz();
  assert.match(poRek, /D1 \(reguła o talii w przeglądzie\): A\nD2 \(trening bez telefonu a awans\): A\nD3 \(wieczorny przycisk powrotu\): A\nD4 \(godzina końca przy późniejszym wyjściu\): B\nD5 \(porządek na GitHubie\): A/);
  assert.equal(await ile(), '5 z 7');

  await strona.locator('#wersja-ios-pole').fill('26.2');
  assert.match(await odpowiedz(), /I1 \(wersja iOS\): 26\.2/);
  assert.match(await odpowiedz(), /Bez odpowiedzi: I2$/);
  // Pola nieobowiązkowe (filmy, poprawki własnymi słowami) nie są na liście braków, ale wpisane trafiają do odpowiedzi.
  await strona.locator('#uwagi-pole').fill('Z12: w seriach przed ostatnią RIR 2');
  assert.match(await odpowiedz(), /I5 \(poprawki\): Z12: w seriach przed ostatnią RIR 2/);
  await strona.locator('#pomiar-ramienia-i-klatki-pole').fill('ramię prawe, napięte');
  assert.match(await odpowiedz(), /I4 \(sposób pomiaru ramienia i klatki\): ramię prawe, napięte/);

  // Raport z telefonu: dwa punkty ręcznie, reszta jednym przyciskiem.
  await strona.locator('details.zwin:has([data-poz]) > summary').click();
  await strona.locator('label', { has: strona.locator('#odbior-inny-plan-ok') }).click();
  await strona.locator('label', { has: strona.locator('#odbior-ustawienia-516-zle') }).click();
  assert.match(await odpowiedz(), /Raport z telefonu: działa 14; nie działa 16; bez odpowiedzi 1–13, 15, 17–33/);
  await strona.getByRole('button', { name: 'Zaznacz „działa” w pozostałych' }).click();
  assert.match(await odpowiedz(), /Raport z telefonu: działa 1–15, 17–33; nie działa 16\n/);
  assert.equal(await strona.locator('summary [data-ile-spr]').innerText(), '33 z 33');

  // Kopiowanie z paska na dole.
  await strona.locator('.pasek').getByRole('button', { name: 'Kopiuj odpowiedź' }).click();
  await strona.locator('[data-stan-kopii]', { hasText: 'Skopiowano' }).waitFor();
  assert.equal(await strona.evaluate(() => navigator.clipboard.readText()), await odpowiedz());

  // Prośba do autora planu (dział „Trening w domu”): cały tekst jest w pliku i kopiuje się jednym przyciskiem, także
  // gdy blok z treścią jest zwinięty. Tekst nie zawiera podpisu właściciela ani adresu e-mail.
  const prosba = await strona.locator('#prosba-do-autora').evaluate((el) => el.textContent);
  assert.match(prosba, /^# Prośba do autora planu: wersje domowe sesji/);
  assert.match(prosba, /Kettlebell regulowany[\s\S]+PLAN_wersje_domowe\.md[\s\S]+Czego nie zmieniać bez wyraźnej decyzji/);
  assert.doesNotMatch(prosba, /Wklejam tę prośbę jako|@/);
  assert.equal(await strona.locator('#prosba-do-autora').isVisible(), false, 'treść prośby jest zwinięta');
  const kopiujProsbe = strona.getByRole('button', { name: 'Kopiuj prośbę' });
  await kopiujProsbe.click();
  await strona.getByRole('button', { name: 'Skopiowano' }).waitFor();
  assert.equal(await strona.evaluate(() => navigator.clipboard.readText()), prosba);

  // Po ponownym otwarciu zaznaczenia zostają (pamięć przeglądarki).
  const przed = await odpowiedz();
  await strona.reload();
  assert.equal(await odpowiedz(), przed);
  assert.equal(await strona.locator('#koniec-od-biezacej-chwili-B').isChecked(), true);

  // Układ na telefonie: bez przewijania w poziomie, cele dotyku co najmniej 44 px.
  const uklad = await strona.evaluate(() => {
    const male = [...document.querySelectorAll('button, .spis a, label.opcja, .trzy label, summary')].filter((el) => {
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0 && r.height < 43.5;
    }).map((el) => el.textContent.trim().slice(0, 30) + ' ' + Math.round(el.getBoundingClientRect().height));
    return { male, poziom: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1 };
  });
  assert.deepEqual(uklad.male, [], 'cele dotyku');
  assert.equal(uklad.poziom, false, 'strona nie przewija się w poziomie');

  await strona.getByRole('button', { name: 'Wyczyść odpowiedzi' }).click();
  assert.equal(await ile(), '0 z 7');
  assert.deepEqual(bledy, [], 'konsola bez błędów');
  await kontekst.close();
});
