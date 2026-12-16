// Odporność wyliczania palety (etap-1/src/paleta.js). Uruchom: node tools/test-paleta.cjs
// 1) Wzory OKLab na wartościach wzorcowych i przejście tam i z powrotem.
// 2) Paleta marki (kierunek 1B): 13 akcentów × 12 teł, te same pary kontrastu co w tools/kontrast.mjs.
// 3) Akcent kierunku 1A: osiem odcieni z panelu mapy na stałych powierzchniach kierunku, tryb ciemny i jasny.
// Progi: tekst co najmniej 4,5:1, wypełnienia i obrysy niosące informację co najmniej 3:1 (WCAG 2.x).
const fs = require('node:fs');
const path = require('node:path');

const window = {};
new Function('window', fs.readFileSync(path.resolve(__dirname, '..', 'etap-1/src/paleta.js'), 'utf8'))(window);
const P = window.Paleta;
const rgb = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const hex = (c) => '#' + c.map((v) => ('0' + Math.round(v).toString(16)).slice(-2)).join('').toUpperCase();
const nad = (przod, a, tlo) => hex(rgb(przod).map((v, i) => v * a + rgb(tlo)[i] * (1 - a)));   // kolor półprzezroczysty złożony z tłem
let bledy = 0;
const zle = (tekst) => { bledy++; console.log('  BŁĄD  ' + tekst); };

// ---------- 1) OKLab ----------
// Wartości wzorcowe barw podstawowych sRGB; 16.12.2026 całe przeliczenie porównano z biblioteką culori 4.0.2
// na 2008 kolorach: różnice jasności i nasycenia poniżej 0,0000001, kąta barwy poniżej 0,0001 stopnia.
for (const [h, L, C, kat] of [['#FF0000', .628, .2577, 29.23], ['#00FF00', .8664, .2948, 142.5], ['#0000FF', .452, .3132, 264.05]]) {
  const o = P.oklch(h), k = (o[2] * 180 / Math.PI + 360) % 360;
  if (Math.abs(o[0] - L) > .001 || Math.abs(o[1] - C) > .001 || Math.abs(k - kat) > .1) zle(`OKLCH ${h}: L ${o[0].toFixed(4)} C ${o[1].toFixed(4)} h ${k.toFixed(2)}, oczekiwane ${L} ${C} ${kat}`);
}
for (const h of ['#FFFFFF', '#000000', '#9F1239', '#7C3AED', '#FFD21F', '#808080']) {
  const o = P.oklch(h), z = P.zOklch(o[0], o[1], o[2]);
  if (z !== h) zle(`tam i z powrotem ${h} daje ${z}`);
}
console.log('OKLab: wartości wzorcowe i przejście tam i z powrotem' + (bledy ? '' : ' w porządku'));

// ---------- 2) paleta marki ----------
const pary = [['--text', '--bg', 4.5], ['--text', '--surface', 4.5], ['--text', '--surface2', 4.5], ['--text2', '--bg', 4.5], ['--text2', '--surface', 4.5], ['--text2', '--surface2', 4.5], ['--text3', '--bg', 4.5], ['--text3', '--surface', 4.5],
  ['--on-accent', '--accent', 4.5], ['--on-fill', '--fill', 4.5], ['--accent-text', '--bg', 4.5], ['--accent-text', '--surface', 4.5], ['--accent-text', '--surface2', 4.5], ['--accent-text', 'soft/--bg', 4.5], ['--accent-text', 'soft/--surface', 4.5],
  ['--on-second', '--second', 4.5], ['--on-setting', '--setting', 4.5], ['--warn', '--bg', 4.5], ['--warn', '--surface', 4.5], ['--edge', '--bg', 3], ['--edge', '--surface', 3], ['--edge', '--surface2', 3],
  ['--fill', '--bg', 3], ['--fill', '--surface', 3], ['--fill', '--surface2', 3], ['--fill', '--cell', 3], ['--second', '--bg', 3], ['--second', '--cell', 3], ['--text', '--cell', 3], ['--cta', '--bg', 3]];
const akcenty = ['#7C3AED', '#8B5CF6', '#6D28D9', '#A855F7', '#5B21B6', '#9333EA', '#4F46E5', '#FFD21F', '#FFFFFF', '#000000', '#FF0055', '#00C2A8', '#808080'];
const tla = ['#09080C', '#000000', '#FFFFFF', '#F5F3FA', '#7C3AED', '#1E1B4B', '#EDE9FE', '#808080', '#3B3B3B', '#C0C0C0', '#FFD21F', '#4F46E5'];
let n = 0; const slabe = {};
for (const a of akcenty) for (const t of tla) {
  const tok = P.z(a, t);
  const soft = /rgba\((\d+), (\d+), (\d+), ([\d.]+)\)/.exec(tok['--accent-soft']);
  tok['--cta'] = tok['--cta-edge'] !== 'transparent' ? tok['--cta-edge'] : tok['--accent'];
  for (const [f, b, min] of pary) {
    const tlo = b.startsWith('soft/') ? nad(hex([+soft[1], +soft[2], +soft[3]]), +soft[4], tok[b.slice(5)]) : tok[b];
    const r = P.kontrast(tok[f], tlo); n++;
    if (r < min - .005) { const k = f + ' na ' + b; (slabe[k] = slabe[k] || []).push(`${a}/${t} ${r.toFixed(2)}`); }
  }
}
const ileSlabych = Object.values(slabe).reduce((s, x) => s + x.length, 0);
console.log(`Paleta marki: ${n} sprawdzeń, poniżej progu: ${ileSlabych}`);
for (const k in slabe) zle(`${k} (${slabe[k].length}): ${slabe[k].slice(0, 6).join(', ')}`);

// ---------- 3) akcent kierunku 1A ----------
// Powierzchnie przepisane z etap-1/src/tokens.css; test regresji sprawdza to samo w przeglądarce na prawdziwych tokenach.
const BAZY = {
  ciemny: { bg: '#070B11', surface: '#121A24', surface2: '#1B2634', cell: '#18222F', text: '#F4F2EC' },
  jasny: { bg: '#ECEDEF', surface: '#FFFFFF', surface2: '#F3F4F6', cell: '#DCDFE4', text: '#0E131A' },
};
const ODCIENIE = [['Bordo', '#9F1239'], ['Burgund', '#881337'], ['Malina', '#BE123C'], ['Karmin', '#E11D48'], ['Amarant', '#D7263D'], ['Czerwień', '#DC2626'], ['Jasny karmin', '#F43F5E'], ['Żółty', '#FFD21F']];
let m = 0;
for (const [nazwa, akc] of ODCIENIE) for (const tryb of ['ciemny', 'jasny']) {
  const b = BAZY[tryb], t = P.akcent(akc, b);
  const soft = /rgba\((\d+), (\d+), (\d+), ([\d.]+)\)/.exec(t['--accent-soft']);
  const cta = t['--cta-edge'] !== 'transparent' ? t['--cta-edge'] : t['--accent'];
  const p = [['napis na przycisku', t['--on-accent'], t['--accent'], 4.5], ['znak na wypełnieniu', t['--on-fill'], t['--fill'], 4.5],
    ['tekst akcentu na tle', t['--accent-text'], b.bg, 4.5], ['tekst akcentu na karcie', t['--accent-text'], b.surface, 4.5], ['tekst akcentu na przycisku', t['--accent-text'], b.surface2, 4.5],
    ['tekst akcentu na przycisku filmu (tło)', t['--accent-text'], nad(akc, +soft[4], b.bg), 4.5], ['tekst akcentu na przycisku filmu (karta)', t['--accent-text'], nad(akc, +soft[4], b.surface), 4.5],
    ['wypełnienie na tle', t['--fill'], b.bg, 3], ['wypełnienie na karcie', t['--fill'], b.surface, 3], ['wypełnienie na przycisku', t['--fill'], b.surface2, 3], ['kratka pełna obok pustej', t['--fill'], b.cell, 3],
    ['główny przycisk na tle', cta, b.bg, 3], ['główny przycisk na karcie', cta, b.surface, 3]];
  for (const [co, f, g, min] of p) { m++; const r = P.kontrast(f, g); if (r < min - .005) zle(`${nazwa} ${akc}, tryb ${tryb}: ${co} ${r.toFixed(2)} < ${min}`); }
  if (nazwa === 'Bordo') console.log(`  bordo, tryb ${tryb}: przycisk ${t['--accent']}${t['--cta-edge'] !== 'transparent' ? ' z obrysem ' + t['--cta-edge'] : ''}, tekst ${t['--accent-text']}, wypełnienie ${t['--fill']}`);
}
console.log(`Akcent kierunku A: ${m} sprawdzeń dla 8 odcieni w 2 trybach`);
console.log(bledy ? `\nNie przeszło: ${bledy}` : `\nRazem ${n + m} sprawdzeń kontrastu, wszystkie w normie.`);
process.exit(bledy ? 1 : 0);
