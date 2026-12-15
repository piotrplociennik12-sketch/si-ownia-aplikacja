// Składa pliki etapu 1 w samodzielne strony HTML (jeden plik = jedna strona).
// Uruchom: node tools/build-etap1.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
const has = (p) => fs.existsSync(path.join(root, p));
const json = (p) => JSON.parse(read(p));

// Kroje są wbudowane w strony (pliki z etap-1/src/kroje, przygotowane przez tools/kroje.py), więc strony nie pobierają
// niczego z sieci poza filmem z YouTube po dotknięciu. Gdy katalogu z krojami nie ma, strony biorą je z Google Fonts.
const FONTY = 'https://fonts.googleapis.com/css2?family=Barlow:wght@400;600&family=Barlow+Condensed:wght@600&family=IBM+Plex+Mono:wght@600&family=IBM+Plex+Sans:wght@400;600&family=Big+Shoulders+Display:wght@800&family=Instrument+Sans:wght@400;600&display=swap';
const krojeLista = has('etap-1/src/kroje/kroje.json') ? json('etap-1/src/kroje/kroje.json') : null;
const kroje = (rodziny) => !krojeLista ? `@import url("${FONTY}");`
  : krojeLista.filter((k) => !rodziny || rodziny.includes(k.rodzina))
    .map((k) => `@font-face{font-family:"${k.rodzina}";font-style:normal;font-weight:${k.grubosc};font-display:swap;src:url(data:font/woff2;base64,${fs.readFileSync(path.join(root, 'etap-1/src/kroje', k.plik)).toString('base64')}) format("woff2");unicode-range:${k.zakres}}`).join('\n');
const KROJE = kroje();
const css = read('etap-1/src/tokens.css') + '\n' + read('etap-1/src/app.css');
const filmy = has('data/filmy.json') ? json('data/filmy.json') : {};
const dane = `window.PLAN=${JSON.stringify(json('data/plan.json'))};window.KARTY=${JSON.stringify(json('data/cwiczenia.json'))};window.FILMY=${JSON.stringify(filmy)};`;
const app = (has('etap-1/src/paleta.js') ? read('etap-1/src/paleta.js') + '\n' : '') + read('etap-1/src/app.js');

// Wstawiamy przez funkcję, żeby znaki "$" w kodzie nie były traktowane jak wzorce zamiany.
const fill = (tpl, map) => Object.entries(map).reduce((s, [k, v]) => s.split(`/*${k}*/`).join(v), tpl);

const out = [];
const build = (src, dest, extra = {}) => {
  if (!has(src)) return;
  const html = fill(read(src), { KROJE, CSS: css, DANE: dane, APP: app, ...extra });
  fs.writeFileSync(path.join(root, dest), html);
  out.push(`${dest}  ${(html.length / 1024).toFixed(0)} KB`);
};
build('etap-1/src/prototyp.html', 'etap-1/prototyp.html');
if (has('etap-1/src/mapa.html')) {
  build('etap-1/src/mapa.html', 'etap-1/design-mapa.html', {
    MAPACSS: read('etap-1/src/mapa.css'), DECYZJE: read('etap-1/src/decyzje.js') + '\n' + read('etap-1/src/dowody.js'), MAPA: read('etap-1/src/mapa.js'),
  });
}

// Wariant mapy do podglądu w aplikacji Claude: bez osadzania filmu i bez linku do drugiego pliku.
// Powstaje tylko, gdy podano ARTEFAKT_OUT; nie trafia do repozytorium.
if (process.env.ARTEFAKT_OUT && has('etap-1/src/mapa.html')) {
  const meta = '<meta name="claude:search" content="Interaktywna mapa decyzji projektowych dla aplikacji treningowej na telefon. Wybiera się warianty wyglądu i działania, a podgląd makiety zmienia się na żywo; na końcu powstaje kod wyboru do skopiowania. Ciemna strona z ramką telefonu i listą dwudziestu decyzji. Inne nazwy: design mapa, konfigurator wariantów interfejsu.">';
  const html = fill(read('etap-1/src/mapa.html'), { KROJE, CSS: css, DANE: dane + 'window.BEZ_OSADZANIA=true;', APP: app,
    MAPACSS: read('etap-1/src/mapa.css') + '\n[data-proto]{display:none!important}', DECYZJE: read('etap-1/src/decyzje.js') + '\n' + read('etap-1/src/dowody.js'), MAPA: read('etap-1/src/mapa.js') })
    .replace('</title>', '</title>\n' + meta).replace('<meta name="robots" content="noindex">\n', '');
  fs.writeFileSync(process.env.ARTEFAKT_OUT, html);
  out.push(`${process.env.ARTEFAKT_OUT}  ${(html.length / 1024).toFixed(0)} KB (wariant do podglądu w aplikacji Claude)`);
}

// ---------- raport i strona startowa: markdown -> HTML (bez zależności) ----------
const esc = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const inline = (t) => {
  const codes = [];
  let x = esc(t).replace(/`([^`]+)`/g, (_, c) => { codes.push(c); return `\u0000${codes.length - 1}\u0000`; });
  x = x.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+|[^\s)]+\.(?:html|md)[^\s)]*)\)/g, (_, a, u) => `<a href="${u}"${/^https?:/.test(u) ? ' target="_blank" rel="noopener"' : ''}>${a}</a>`)
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>').replace(/(^|[\s(])\*([^*\s][^*]*)\*/g, '$1<em>$2</em>');
  return x.replace(/\u0000(\d+)\u0000/g, (_, i) => `<code>${codes[Number(i)]}</code>`);
};
const slug = (t) => t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ł/g, 'l').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
function md(src, prefix = '') {
  const L = src.replace(/\r/g, '').split('\n'); const o = []; let i = 0;
  const cells = (r) => r.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim());
  while (i < L.length) {
    const l = L[i];
    if (!l.trim()) { i++; continue; }
    let m;
    if ((m = /^(#{1,3})\s+(.*)$/.exec(l))) { const n = m[1].length; o.push(`<h${n} id="${prefix}${slug(m[2])}">${inline(m[2])}</h${n}>`); i++; continue; }
    if (/^---+\s*$/.test(l)) { o.push('<hr>'); i++; continue; }
    if (l.startsWith('```')) { const b = []; i++; while (i < L.length && !L[i].startsWith('```')) b.push(L[i++]); i++; o.push(`<pre><code>${esc(b.join('\n'))}</code></pre>`); continue; }
    if (l.trim().startsWith('|') && i + 1 < L.length && /^\s*\|[\s:|-]+\|\s*$/.test(L[i + 1])) {
      const head = cells(l); i += 2; const rows = [];
      while (i < L.length && L[i].trim().startsWith('|')) rows.push(cells(L[i++]));
      o.push(`<div class="tbl${head.length > 5 ? ' wide' : ''}"><table><thead><tr>${head.map((c) => `<th>${inline(c)}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${inline(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`);
      continue;
    }
    if (/^\s*(-|\d+\.)\s+/.test(l)) {
      const ord = /^\s*\d+\./.test(l); const items = [];
      while (i < L.length && /^\s*(-|\d+\.)\s+/.test(L[i])) { let t = L[i].replace(/^\s*(-|\d+\.)\s+/, ''); i++; while (i < L.length && /^\s{2,}\S/.test(L[i]) && !/^\s*(-|\d+\.)\s+/.test(L[i])) t += ' ' + L[i++].trim(); items.push(`<li>${inline(t)}</li>`); }
      o.push(`<${ord ? 'ol' : 'ul'}>${items.join('')}</${ord ? 'ol' : 'ul'}>`); continue;
    }
    const par = [];
    while (i < L.length && L[i].trim() && !/^(#{1,3}\s|---+\s*$|```|\s*(-|\d+\.)\s+)/.test(L[i]) && !L[i].trim().startsWith('|')) par.push(L[i++].trim());
    o.push(`<p>${inline(par.join(' '))}</p>`);
  }
  return o.join('\n');
}
const strona = (dest, tytul, nav, tresc) => {
  const html = fill(read('etap-1/src/raport.html'), { KROJE: kroje(['Barlow', 'Barlow Condensed']), TYTUL: tytul, NAV: nav, TRESC: tresc });
  fs.writeFileSync(path.join(root, dest), html); out.push(`${dest}  ${(html.length / 1024).toFixed(0)} KB`);
};
const wspolne = (pre) => `<a class="home" href="${pre}index.html">Etap 1</a><a href="${pre}etap-1/design-mapa.html">Design mapa</a><a href="${pre}etap-1/prototyp.html">Prototyp</a><a href="${pre}etap-1/raport.html">Raport</a>`;
const rozdzialy = [['01-podsumowanie.md', 'Podsumowanie'], ['02-bariery-i-architektura.md', 'Bariery i ekrany'], ['03-platforma-ios.md', 'iOS'], ['04-filmy.md', 'Filmy'], ['05-czego-sie-ucze.md', 'Wnioski'], ['06-recenzja.md', 'Recenzja']].filter(([f]) => has('docs/etap-1/' + f));
strona('etap-1/raport.html', 'Raport etapu 1: aplikacja treningowa',
  `<a class="home" href="../index.html">Etap 1</a>` + rozdzialy.map(([f, t]) => `<a href="#r${f.slice(0, 2)}">${t}</a>`).join('') + `<a href="zrodla.html">Pełne źródła</a>`,
  rozdzialy.map(([f]) => `<section id="r${f.slice(0, 2)}">${md(read('docs/etap-1/' + f), `r${f.slice(0, 2)}-`)}</section>`).join('\n'));
const zrodla = [['zrodla-badania.md', 'Badania'], ['zrodla-wzorce-i-platforma.md', 'Wzorce i platforma'], ['zrodla-filmy.md', 'Filmy'], ['zrodla-recenzja.md', 'Recenzja']].filter(([f]) => has('docs/etap-1/' + f));
strona('etap-1/zrodla.html', 'Pełne źródła etapu 1',
  `<a class="home" href="../index.html">Etap 1</a><a href="raport.html">Raport</a>` + zrodla.map(([f, t], n) => `<a href="#z${n}">${t}</a>`).join(''),
  zrodla.map(([f], n) => `<section id="z${n}">${md(read('docs/etap-1/' + f), `z${n}-`)}</section>`).join('\n'));
strona('index.html', 'Aplikacja treningowa: etap 1', wspolne(''), `
<section>
<h1>Aplikacja treningowa, etap 1</h1>
<p class="lead">Zanim powstanie aplikacja, wybierasz, jak ma wyglądać i działać. Tu są trzy rzeczy do obejrzenia.</p>
<div class="cards">
<a class="card main" href="etap-1/design-mapa.html"><b>Design mapa</b><span>20 decyzji, 67 wariantów, podgląd na żywo i kod wyboru do wklejenia w rozmowie.</span></a>
<a class="card" href="etap-1/prototyp.html"><b>Prototyp</b><span>Klikalna wizyta od ekranu Dziś do podsumowania, z kartami wszystkich 22 ćwiczeń. Da się go użyć na pierwszej wizycie.</span></a>
<a class="card" href="etap-1/raport.html"><b>Raport</b><span>Podsumowanie, mapa barier ze źródłami, ekrany i policzone dotknięcia, ograniczenia iOS, filmy, wnioski oraz recenzja z listą poprawek.</span></a>
</div>
<h2>Jak z tego skorzystać</h2>
<ol class="steps">
<li><span>Otwórz design mapę. Na komputerze podgląd jest po lewej, decyzje po prawej. Na telefonie decyzje są w dolnym pasku.</span></li>
<li><span>Przy każdej decyzji wybierz wariant. Na starcie zaznaczone są rekomendacje, więc zmieniasz tylko to, z czym się nie zgadzasz.</span></li>
<li><span>Skopiuj kod wyboru i wklej go w rozmowie. Od tego kodu zaczyna się budowa aplikacji.</span></li>
</ol>
<h2>Prototyp na iPhonie</h2>
<ol class="steps">
<li><span>Otwórz prototyp w Safari.</span></li>
<li><span>Dotknij Udostępnij, potem „Do ekranu początkowego”, potem Dodaj.</span></li>
<li><span>Otwieraj go już tylko z ikony. Zapis serii z ikony i z Safari to dwa osobne zestawy danych.</span></li>
</ol>
<p>Prototyp pamięta trwającą wizytę na tym telefonie, ale nie jest jeszcze aplikacją: nie ma kopii zapasowej ani historii. Po wizycie skopiuj zapis do Notatek przyciskiem na ekranie podsumowania. Zapis ostatniej skończonej wizyty da się też skopiować później, z narzędzi prototypu (ikona w prawym górnym rogu ekranu Dziś).</p>
</section>`);
console.log(out.join('\n'));

