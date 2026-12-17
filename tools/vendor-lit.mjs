// Wgrywa do repozytorium bibliotekę szablonów lit-html w przypiętej wersji (bez kroku budowania).
// Uruchom tylko przy zmianie wersji:  node tools/vendor-lit.mjs
// Pobiera paczkę z rejestru npm, kopiuje kilka plików potrzebnych aplikacji i licencję.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const WERSJA = '3.3.3';
const PLIKI = ['lit-html.js', 'directive.js', 'directive-helpers.js', 'directives/repeat.js', 'directives/class-map.js', 'directives/style-map.js',
  'directives/live.js', 'directives/if-defined.js', 'directives/keyed.js', 'directives/unsafe-html.js', 'directives/unsafe-svg.js', 'LICENSE'];
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const cel = path.join(root, 'app/vendor/lit-html');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'lit-'));
execFileSync('npm', ['pack', `lit-html@${WERSJA}`, '--silent'], { cwd: tmp, stdio: ['ignore', 'pipe', 'inherit'] });
execFileSync('tar', ['-xzf', `lit-html-${WERSJA}.tgz`], { cwd: tmp });
for (const p of PLIKI) {
  const z = path.join(tmp, 'package', p), d = path.join(cel, p);
  fs.mkdirSync(path.dirname(d), { recursive: true });
  // Mapy źródeł nie są kopiowane, więc usuwamy odwołania do nich, żeby przeglądarka nie szukała brakujących plików.
  const tresc = p.endsWith('.js') ? fs.readFileSync(z, 'utf8').replace(/\n\/\/# sourceMappingURL=.*\s*$/, '\n') : fs.readFileSync(z);
  fs.writeFileSync(d, tresc);
  // Opisy typów (.d.ts) służą tylko do sprawdzania kodu aplikacji (npm run typy); do telefonu nie trafiają.
  const typy = z.replace(/\.js$/, '.d.ts');
  if (p.endsWith('.js') && fs.existsSync(typy)) fs.writeFileSync(d.replace(/\.js$/, '.d.ts'), fs.readFileSync(typy, 'utf8').replace(/\n\/\/# sourceMappingURL=.*\s*$/, '\n'));
}
fs.writeFileSync(path.join(cel, 'WERSJA.md'), `# lit-html ${WERSJA}\n\nŹródło: paczka \`lit-html@${WERSJA}\` z rejestru npm (https://github.com/lit/lit), licencja BSD-3-Clause w pliku LICENSE.\nPliki skopiowane bez zmian poza usunięciem odwołań do map źródeł. Aktualizacja: zmień wersję w \`tools/vendor-lit.mjs\` i uruchom skrypt.\n`);
// Każdy import w skopiowanych plikach musi wskazywać plik, który też został skopiowany.
const braki = [];
for (const p of PLIKI.filter((x) => x.endsWith('.js'))) {
  const t = fs.readFileSync(path.join(cel, p), 'utf8');
  for (const m of t.matchAll(/from\s*["']([^"']+)["']/g)) { const cel2 = path.join(path.dirname(path.join(cel, p)), m[1]); if (!fs.existsSync(cel2)) braki.push(`${p} -> ${m[1]}`); }
}
if (braki.length) { console.error('Brakujące pliki:', braki.join(', ')); process.exit(1); }
console.log(`lit-html ${WERSJA}: ${PLIKI.length} plików w app/vendor/lit-html`);
