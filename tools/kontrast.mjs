// Sprawdza kontrast (WCAG 2.x) par kolorów w etap-1/src/tokens.css i w app/css/tokens.css (aplikacja).
// Uruchom: node tools/kontrast.mjs
// Zakres: pary tekst/tło (co najmniej 4,5:1) oraz wypełnienia i obrysy, które niosą informację (co najmniej 3:1).
// Poza zakresem: wypełnienia ozdobne (karta wobec tła, przycisk wobec karty); granicę kontrolek wyznacza obrys --edge.
import fs from 'node:fs';
const css = fs.readFileSync(new URL('../etap-1/src/tokens.css', import.meta.url), 'utf8');
const rgb = (hex) => { const n = parseInt(hex.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const lumRgb = (c) => { const [r, g, b] = c.map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; };
const ratio = (a, b) => { const [x, y] = [lumRgb(a), lumRgb(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };
const nad = (przod, alfa, tlo) => przod.map((v, i) => v * alfa + tlo[i] * (1 - alfa));   // kolor półprzezroczysty złożony z tłem
const pairs = [ // [przód, tło, minimum, opis]
  ['--text', '--bg', 4.5, 'tekst na tle'], ['--text', '--surface', 4.5, 'tekst na karcie'], ['--text', '--surface2', 4.5, 'tekst na przycisku'],
  ['--text2', '--bg', 4.5, 'tekst 2 na tle'], ['--text2', '--surface', 4.5, 'tekst 2 na karcie'], ['--text2', '--surface2', 4.5, 'tekst 2 na przycisku'],
  ['--text3', '--bg', 4.5, 'tekst 3 na tle'], ['--text3', '--surface', 4.5, 'tekst 3 na karcie'],
  ['--on-accent', '--accent', 4.5, 'napis na akcencie'], ['--on-fill', '--fill', 4.5, 'znak na wypełnieniu'],
  ['--accent-text', '--bg', 4.5, 'tekst akcentu na tle'], ['--accent-text', '--surface', 4.5, 'tekst akcentu na karcie'], ['--accent-text', '--surface2', 4.5, 'tekst akcentu na przycisku'],
  ['--accent-text', 'soft/--bg', 4.5, 'tekst akcentu na przycisku filmu (tło)'], ['--accent-text', 'soft/--surface', 4.5, 'tekst akcentu na przycisku filmu (karta)'],
  ['--on-second', '--second', 4.5, 'napis na drugim tonie'], ['--on-setting', '--setting', 4.5, 'napis na ustawieniu'],
  ['--warn', '--bg', 4.5, 'ostrzeżenie na tle'], ['--warn', '--surface', 4.5, 'ostrzeżenie na karcie'], ['--bg', '--warn', 3, 'gałka włączonego przełącznika'],
  ['--edge', '--bg', 3, 'obrys kontrolki i pustej kratki na tle'], ['--edge', '--surface', 3, 'obrys kontrolki na karcie'], ['--edge', '--surface2', 3, 'obrys kontrolki na przycisku'],
  ['--fill', '--bg', 3, 'wypełnienie na tle (łuk timera, zawleczka, kratka)'], ['--fill', '--surface', 3, 'wypełnienie na karcie'], ['--fill', '--surface2', 3, 'wypełnienie na przycisku'], ['--fill', '--cell', 3, 'kratka pełna obok pustej'],
  ['--second', '--bg', 3, 'kratka domowa na tle'], ['--second', '--cell', 3, 'kratka domowa obok pustej'],
  ['--text', '--cell', 3, 'znacznik w kratce'], ['--cta', '--bg', 3, 'główny przycisk (wypełnienie albo obrys) na tle'], ['--cta', '--surface', 3, 'główny przycisk na karcie'],
];
let bad = 0, n = 0, zestawy = 0;
const hexy = (blok) => Object.fromEntries([...blok.matchAll(/(--[\w-]+):\s*(#[0-9A-Fa-f]{6})/g)].map(x => [x[1], x[2].toUpperCase()]));
const miekki = (blok) => /--accent-soft:\s*rgba\((\d+),\s*(\d+),\s*(\d+),\s*([\d.]+)\)/.exec(blok);
function sprawdz(nazwa, blok) {
  const vars = Object.fromEntries(Object.entries(hexy(blok)).map(([k, v]) => [k, rgb(v)]));
  const soft = miekki(blok);
  vars['--cta'] = vars['--cta-edge'] || vars['--accent'];
  const out = [];
  for (const [f, b, min, name] of pairs) {
    let tlo = vars[b];
    if (b.startsWith('soft/')) tlo = soft && vars[b.slice(5)] ? nad([+soft[1], +soft[2], +soft[3]], +soft[4], vars[b.slice(5)]) : null;
    if (!vars[f] || !tlo) { bad++; out.push(`  BRAK TOKENU  ${name} (${f} na ${b})`); continue; }
    n++;
    const r = ratio(vars[f], tlo);
    if (r < min) { bad++; out.push(`  ZA MAŁO ${r.toFixed(2)} < ${min}  ${name} (${f} na ${b})`); }
  }
  zestawy++;
  console.log(`${nazwa}: ${out.length ? '\n' + out.join('\n') : `par: ${pairs.length}, wszystkie w normie`}`);
}
const etap1 = {};
for (const m of css.matchAll(/\.app\[data-dir="(\w)"\]\[data-mode="(\w+)"\]\s*\{([^}]*)\}/g)) { etap1[m[1] + ' ' + m[2]] = m[3]; sprawdz(m[1] + ' ' + m[2], m[3]); }

// Aplikacja (etap 2): te same pary w obu trybach, a do tego zgodność z kierunkiem A z etapu 1, z którego kolory pochodzą.
const app = fs.readFileSync(new URL('../app/css/tokens.css', import.meta.url), 'utf8');
const bloki = { dark: /:root\s*\{([^}]*)\}/.exec(app), light: /@media \(prefers-color-scheme: light\)\s*\{\s*:root\s*\{([^}]*)\}/.exec(app) };
for (const [tryb, m] of Object.entries(bloki)) {
  if (!m) { bad++; console.log(`aplikacja ${tryb}: nie znaleziono bloku kolorów w app/css/tokens.css`); continue; }
  sprawdz('aplikacja ' + tryb, m[1]);
  const wzor = etap1['A ' + tryb], a = hexy(m[1]), b = hexy(wzor || ''), roznice = [];
  for (const k of Object.keys(b)) if (a[k] !== b[k]) roznice.push(`${k}: aplikacja ${a[k] || 'brak'}, etap 1 ${b[k]}`);
  const sa = miekki(m[1]), sb = miekki(wzor || '');
  if (!sa || !sb || sa.slice(1).join() !== sb.slice(1).join()) roznice.push('--accent-soft różni się od etapu 1');
  if (roznice.length) { bad += roznice.length; console.log(`aplikacja ${tryb}: kolory inne niż w kierunku A z etapu 1:\n  ` + roznice.join('\n  ')); }
}
console.log(bad ? `Par poniżej progu albo niezgodności: ${bad}` : `Razem: ${n} sprawdzeń w ${zestawy} zestawach (8 z etapu 1 i 2 aplikacji), wszystkie w normie.`);
process.exit(bad ? 1 : 0);
