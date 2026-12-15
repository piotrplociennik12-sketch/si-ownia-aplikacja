// Sprawdza kontrast (WCAG 2.x) par kolorów w etap-1/src/tokens.css.
// Uruchom: node tools/kontrast.mjs
import fs from 'node:fs';
const css = fs.readFileSync(new URL('../etap-1/src/tokens.css', import.meta.url), 'utf8');
const lum = (hex) => {
  const n = parseInt(hex.slice(1), 16);
  const c = [n >> 16 & 255, n >> 8 & 255, n & 255].map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; });
  return .2126 * c[0] + .7152 * c[1] + .0722 * c[2];
};
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };
const pairs = [ // [przód, tło, minimum, opis]
  ['--text', '--bg', 4.5, 'tekst na tle'], ['--text', '--surface', 4.5, 'tekst na karcie'], ['--text', '--surface2', 4.5, 'tekst na przycisku'],
  ['--text2', '--bg', 4.5, 'tekst 2 na tle'], ['--text2', '--surface', 4.5, 'tekst 2 na karcie'], ['--text2', '--surface2', 4.5, 'tekst 2 na przycisku'],
  ['--text3', '--bg', 4.5, 'tekst 3 na tle'], ['--text3', '--surface', 4.5, 'tekst 3 na karcie'],
  ['--on-accent', '--accent', 4.5, 'napis na akcencie'], ['--accent-text', '--bg', 4.5, 'tekst akcentu na tle'], ['--accent-text', '--surface', 4.5, 'tekst akcentu na karcie'],
  ['--on-second', '--second', 4.5, 'napis na drugim tonie'], ['--on-setting', '--setting', 4.5, 'napis na ustawieniu'],
  ['--warn', '--bg', 4.5, 'ostrzeżenie na tle'], ['--warn', '--surface', 4.5, 'ostrzeżenie na karcie'],
  ['--edge', '--bg', 3, 'obrys kontrolki na tle'], ['--edge', '--surface', 3, 'obrys kontrolki na karcie'],
  ['--fill', '--bg', 3, 'wypełnienie na tle'], ['--fill', '--cell', 3, 'kratka pełna vs pusta'], ['--second', '--cell', 3, 'kratka dom vs pusta'],
  ['--cta', '--bg', 3, 'główny przycisk (wypełnienie albo obrys) na tle'],
];
let bad = 0;
for (const m of css.matchAll(/\.app\[data-dir="(\w)"\]\[data-mode="(\w+)"\]\s*\{([^}]*)\}/g)) {
  const vars = Object.fromEntries([...m[3].matchAll(/(--[\w-]+):\s*(#[0-9A-Fa-f]{6})/g)].map(x => [x[1], x[2]]));
  vars['--cta'] = vars['--cta-edge'] || vars['--accent'];
  const out = [];
  for (const [f, b, min, name] of pairs) {
    if (!vars[f] || !vars[b]) continue;
    const r = ratio(vars[f], vars[b]);
    if (r < min) { bad++; out.push(`  ZA MAŁO ${r.toFixed(2)} < ${min}  ${name} (${f} ${vars[f]} na ${b} ${vars[b]})`); }
  }
  console.log(`${m[1]} ${m[2]}: ${out.length ? '\n' + out.join('\n') : 'wszystkie pary w normie'}`);
}
process.exit(bad ? 1 : 0);
