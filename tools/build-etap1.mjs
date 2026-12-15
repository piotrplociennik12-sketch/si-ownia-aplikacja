// Składa pliki etapu 1 w samodzielne strony HTML (jeden plik = jedna strona).
// Uruchom: node tools/build-etap1.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
const has = (p) => fs.existsSync(path.join(root, p));
const json = (p) => JSON.parse(read(p));

const FONTY = 'https://fonts.googleapis.com/css2?family=Barlow:wght@400;500;600&family=Barlow+Condensed:wght@500;600;700&family=IBM+Plex+Mono:wght@500;600&family=IBM+Plex+Sans:wght@400;500;600&family=Big+Shoulders+Display:wght@600;800&family=Instrument+Sans:wght@400;500;600&display=swap';
const css = read('etap-1/src/tokens.css') + '\n' + read('etap-1/src/app.css');
const filmy = has('data/filmy.json') ? json('data/filmy.json') : {};
const dane = `window.PLAN=${JSON.stringify(json('data/plan.json'))};window.KARTY=${JSON.stringify(json('data/cwiczenia.json'))};window.FILMY=${JSON.stringify(filmy)};`;
const app = (has('etap-1/src/paleta.js') ? read('etap-1/src/paleta.js') + '\n' : '') + read('etap-1/src/app.js');

// Wstawiamy przez funkcję, żeby znaki "$" w kodzie nie były traktowane jak wzorce zamiany.
const fill = (tpl, map) => Object.entries(map).reduce((s, [k, v]) => s.split(`/*${k}*/`).join(v), tpl);

const out = [];
const build = (src, dest, extra = {}) => {
  if (!has(src)) return;
  const html = fill(read(src), { FONTY, CSS: css, DANE: dane, APP: app, ...extra });
  fs.writeFileSync(path.join(root, dest), html);
  out.push(`${dest}  ${(html.length / 1024).toFixed(0)} KB`);
};
build('etap-1/src/prototyp.html', 'etap-1/prototyp.html');
if (has('etap-1/src/mapa.html')) {
  build('etap-1/src/mapa.html', 'etap-1/design-mapa.html', {
    MAPACSS: read('etap-1/src/mapa.css'), DECYZJE: read('etap-1/src/decyzje.js'), MAPA: read('etap-1/src/mapa.js'),
  });
}
console.log(out.join('\n'));
