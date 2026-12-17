#!/usr/bin/env node
// Mały serwer plików do pracy nad aplikacją i do testów. Podaje katalog repozytorium tak, jak robi to GitHub Pages,
// więc aplikacja jest pod adresem /app/ (albo /prefiks/app/, gdy podasz prefiks, np. nazwę repozytorium).
//
// Uruchomienie: node tools/serwer.mjs [port] [prefiks]      np. node tools/serwer.mjs 8080 si-ownia-aplikacja
// W testach: import { uruchomSerwer } from './serwer.mjs'.

import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { dirname, extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO = join(dirname(fileURLToPath(import.meta.url)), '..');
const TYPY = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.md': 'text/markdown; charset=utf-8', '.txt': 'text/plain; charset=utf-8',
};

/** Uruchamia serwer. Port 0 oznacza dowolny wolny. Zwraca { adres, port, zamknij }. */
export function uruchomSerwer({ port = 0, prefiks = '', katalog = REPO } = {}) {
  const baza = prefiks ? '/' + prefiks.replace(/^\/|\/$/g, '') : '';
  const serwer = createServer(async (zadanie, odpowiedz) => {
    try {
      let sciezka = decodeURIComponent(new URL(zadanie.url, 'http://x').pathname);
      if (baza) {
        if (sciezka !== baza && !sciezka.startsWith(baza + '/')) { odpowiedz.writeHead(404).end('Brak'); return; }
        sciezka = sciezka.slice(baza.length) || '/';
      }
      let plik = normalize(join(katalog, sciezka));
      if (plik !== katalog && !plik.startsWith(katalog + sep)) { odpowiedz.writeHead(403).end('Zabronione'); return; }
      let s = await stat(plik).catch(() => null);
      if (s && s.isDirectory()) {
        if (!sciezka.endsWith('/')) { odpowiedz.writeHead(301, { Location: baza + sciezka + '/' }).end(); return; }
        plik = join(plik, 'index.html'); s = await stat(plik).catch(() => null);
      }
      if (!s) { odpowiedz.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }).end('Nie ma takiego pliku'); return; }
      odpowiedz.writeHead(200, { 'Content-Type': TYPY[extname(plik).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
      odpowiedz.end(await readFile(plik));
    } catch (e) {
      odpowiedz.writeHead(500).end('Błąd serwera');
    }
  });
  return new Promise((ok) => {
    serwer.listen(port, '127.0.0.1', () => {
      const p = serwer.address().port;
      ok({ port: p, adres: 'http://127.0.0.1:' + p + baza + '/', zamknij: () => new Promise((z) => { serwer.closeAllConnections?.(); serwer.close(() => z()); }) });
    });
  });
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const port = Number(process.argv[2]) || 8080, prefiks = process.argv[3] || '';
  const s = await uruchomSerwer({ port, prefiks });
  console.log('Aplikacja: ' + s.adres + 'app/   (Ctrl+C kończy)');
}
