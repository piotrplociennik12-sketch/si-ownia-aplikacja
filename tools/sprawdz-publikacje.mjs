#!/usr/bin/env node
// Sprawdza opublikowaną aplikację: czy każdy plik z wykazu service workera jest na serwerze i ma zawartość tej wersji.
// Telefon robi to samo przy instalacji aktualizacji; to narzędzie pozwala zobaczyć wynik od razu po publikacji.
//
// Uruchomienie: node tools/sprawdz-publikacje.mjs https://piotrplociennik12-sketch.github.io/si-ownia-aplikacja/app/
// Kończy się błędem, gdy czegoś brakuje albo gdy serwer podaje jeszcze pliki poprzedniej wersji (wtedy ponów za kilka minut).

import { createHash } from 'node:crypto';

const adres = process.argv[2];
if (!adres || !/^https?:\/\/.+\/$/.test(adres)) { console.error('Podaj adres katalogu aplikacji zakończony ukośnikiem, np. https://…/app/'); process.exit(2); }

async function pobierz(sciezka) {
  const r = await fetch(new URL(sciezka, adres), { cache: 'no-store' });
  if (!r.ok) throw new Error(sciezka + ': odpowiedź ' + r.status);
  return Buffer.from(await r.arrayBuffer());
}

try {
  const sw = (await pobierz('sw.js')).toString('utf8');
  const wersja = /const WERSJA = "([^"]+)"/.exec(sw), pliki = /const PLIKI = (\[.*\]);/.exec(sw);
  if (!wersja || !pliki) throw new Error('sw.js nie wygląda na plik wygenerowany przez tools/build-app.mjs');
  const lista = JSON.parse(pliki[1]), zle = [];
  await Promise.all(lista.map(async ([sciezka, skrot]) => {
    try { if (createHash('sha256').update(await pobierz(sciezka)).digest('hex') !== skrot) zle.push(sciezka + ': inna zawartość niż w wersji ' + wersja[1]); }
    catch (e) { zle.push(String(e.message || e)); }
  }));
  if (zle.length) { console.error('Wersja ' + wersja[1] + ': ' + zle.length + ' z ' + lista.length + ' plików nie zgadza się:\n  ' + zle.sort().join('\n  ')); process.exit(1); }
  console.log('Wersja ' + wersja[1] + ': wszystkie pliki (' + lista.length + ') są na serwerze i zgadzają się z wykazem.');
} catch (e) {
  console.error('Nie udało się sprawdzić publikacji: ' + (e.message || e));
  process.exit(1);
}
