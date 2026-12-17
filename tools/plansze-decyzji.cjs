// Plansze decyzji: jedna decyzja = jeden obraz z wariantami obok siebie, opisem, za i przeciw oraz rekomendacją.
// Służą do podejmowania decyzji w rozmowie, bez przeklikiwania design mapy.
// Uruchom po zbudowaniu stron:
//   node tools/plansze-decyzji.cjs <katalog wyjściowy> [--tryb=dark|light] [--tylko=3,4] [--wszystkie] [--skala=1.5] [--pdf=nazwa.pdf]
// Domyślnie powstają plansze tylko dla decyzji jeszcze nieustalonych (Makieta.USTALONE), w trybie ciemnym,
// czyli tak, jak aplikacja wygląda wieczorem. Makieta jest w stanie wyjściowym: rekomendacje i ustalenia właściciela.
// Wynik: 00-zestawienie.png (wszystkie decyzje i rekomendacje na jednej stronie), decyzja-NN.png, a z --pdf także jeden plik PDF.
const { chromium } = require('playwright');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.resolve(__dirname, '..');
const arg = (n, d) => { const a = process.argv.find((x) => x.startsWith('--' + n + '=')); return a ? a.split('=')[1] : d; };
const OUT = process.argv[2] && !process.argv[2].startsWith('--') ? path.resolve(process.argv[2]) : null;
if (!OUT) { console.error('Podaj katalog wyjściowy, np. node tools/plansze-decyzji.cjs /tmp/plansze'); process.exit(2); }
const TRYB = arg('tryb', 'dark'), SKALA = Number(arg('skala', '1.5')), TYLKO = arg('tylko', '') ? arg('tylko', '').split(',').map(Number) : null;
const WSZYSTKIE = process.argv.includes('--wszystkie'), PDF = arg('pdf', '');
fs.mkdirSync(OUT, { recursive: true });

const piasek = { window: {} }; vm.createContext(piasek); vm.runInContext(fs.readFileSync(path.join(ROOT, 'etap-1/src/decyzje.js'), 'utf8'), piasek);
const PROTO = 'file://' + path.join(ROOT, 'etap-1/prototyp.html');
// Ekran, na którym najlepiej widać różnicę. Domyślnie ten, który design mapa pokazuje dla danej decyzji.
const EKRAN = { 3: 7 };   // typografia: ekran ćwiczenia, bo tam są duże cyfry, nagłówek i tekst techniki naraz
const UWAGI = {
  3: 'Plansza pokazuje ekran ćwiczenia, bo tam widać naraz nagłówek, duże cyfry i tekst techniki. Wariant A jest tu przybliżeniem: krój systemowy Apple (SF Pro) widać tylko na iPhonie, iPadzie albo Macu, więc A oceń w design mapie na swoim urządzeniu.',
  8: 'W wariancie C podgląd w pętli jest na planszy symulacją; w aplikacji byłby to fragment filmu.',
  13: 'Na obrazie nie widać ruchu ani stuknięcia. Różnicę zobaczysz w design mapie: decyzja 13, ekran „Po wizycie”.',
  18: 'Na ekranie sesji warianty B i C wyglądają tak samo; C powiększa dodatkowo ekrany Dziś i Regularność.',
};
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const CSS = `*{box-sizing:border-box}
body{margin:0;background:#1b2026;color:#f2f0ea;font:17px/1.42 system-ui,"DejaVu Sans",sans-serif}
.pl{padding:40px 40px 34px;background:#1b2026}
h1{font-size:38px;line-height:1.15;margin:0 0 4px;font-weight:700}
h2{font-size:22px;margin:28px 0 10px;font-weight:700}
.pyt{font-size:22px;color:#c3cad3;margin:0 0 22px}
.rz{display:grid;gap:36px}
.w img{display:block;width:440px;border-radius:30px;box-shadow:0 0 0 2px #3a424d}
.w.rek img{box-shadow:0 0 0 4px #f2f0ea}
.et{display:flex;align-items:center;gap:12px;margin:0 0 12px;height:64px}
.k{flex:none;width:44px;height:44px;border-radius:50%;display:grid;place-items:center;font-weight:700;font-size:22px;background:#2b333d}
.rek .k{background:#f2f0ea;color:#14181d}
.n{font-size:23px;font-weight:700;line-height:1.15}
.zn{margin-left:auto;flex:none;font-size:15px;font-weight:700;color:#14181d;background:#f2f0ea;border-radius:999px;padding:5px 12px;white-space:nowrap}
.op{margin:14px 0 8px}
.zp{margin:0 0 6px;font-size:15.5px;color:#c9d0d8}
.zp b{color:#f2f0ea}
.dl{margin:26px 0 0;padding:16px 20px;border-radius:16px;background:#262d36;font-size:18px}
.uw{margin:12px 0 0;font-size:16px;color:#c3cad3}
table{border-collapse:collapse;width:100%;font-size:15.5px}
th,td{text-align:left;vertical-align:top;padding:9px 14px 9px 0;border-top:1.5px solid #323a45}
thead th{color:#c3cad3;font-weight:600;border-top:0}
.tony tbody th{font-weight:600;width:19%}.tony td{width:27%}
.zest{width:1472px}.zest table{font-size:17px}.zest td,.zest th{padding:8px 16px 8px 0}
.zest .gr th{font-size:15px;color:#c3cad3;font-weight:600;padding-top:20px;border-top:0}
.zest .nr{width:44px;font-weight:700}.zest .rk{font-weight:700;white-space:nowrap}.zest .in{color:#c9d0d8}
.zest .lead{font-size:20px;color:#c3cad3;margin:0 0 6px;max-width:60em}`;

(async () => {
  const b = await chromium.launch(); const bledy = [];
  const ctx = await b.newContext({ viewport: { width: 440, height: 956 }, hasTouch: true, colorScheme: TRYB, deviceScaleFactor: 2, locale: 'pl-PL' });
  await ctx.route(/(youtube(-nocookie)?\.com|youtu\.be|ytimg\.com|googlevideo\.com)/, (r) => r.abort());   // filmów nie pobieramy
  const page = await ctx.newPage();
  page.on('console', (m) => { if (m.type() === 'error') bledy.push(m.text().slice(0, 160)); }); page.on('pageerror', (e) => bledy.push('wyjątek: ' + String(e).slice(0, 200)));
  const otworz = async (query, hash) => {
    await page.goto('about:blank'); await page.goto(PROTO + '?' + query + (hash ? '#' + hash : ''));
    await page.waitForFunction(() => window.proto && document.querySelector('#app .scr'));
    await page.addStyleTag({ content: '#app{--sat:62px !important;--sab:34px !important}' });   // przyjęte wcięcia ekranu iPhone'a
    await page.evaluate(async () => { try { await document.fonts.ready; } catch (e) {} window.proto.render(); }); await page.waitForTimeout(350);
  };
  await otworz('pokaz=4&dane=przyklad');
  const { ust, tony } = await page.evaluate(() => ({ ust: Makieta.USTALONE, tony: Makieta.tonyPowrotu() }));
  const WSZ = piasek.window.DECYZJE;
  const D = WSZ.filter((d) => (TYLKO ? TYLKO.includes(d.nr) : WSZYSTKIE || !ust[d.nr]));
  if (!D.length) { console.log('Wszystkie decyzje są ustalone, więc nie ma plansz do zrobienia. Dodaj --wszystkie albo --tylko=3,4, żeby zrobić plansze mimo to.'); await b.close(); process.exit(0); }
  const png = {}, jpg = {};
  for (const d of D) for (const w of d.warianty) {
    await otworz('pokaz=' + (EKRAN[d.nr] || d.nr) + '&dane=przyklad', d.nr + w.k);
    png[d.nr + w.k] = 'data:image/png;base64,' + (await page.screenshot()).toString('base64');
    if (PDF) jpg[d.nr + w.k] = 'data:image/jpeg;base64,' + (await page.screenshot({ type: 'jpeg', quality: 88 })).toString('base64');
  }
  await ctx.close();

  const szer = (d) => d.warianty.length * 476 + 44;
  const tabelaTonow = (d) => {
    if (!d.tony) return '';
    const wiersze = d.tony.map((t) => (t.zMakiety ? { kiedy: t.kiedy, A: [tony.A.cel, tony.A.fakt, tony.A.dalej].join(' '), B: [tony.B.cel, tony.B.fakt, tony.B.dalej].join(' '), C: [tony.C.cel, tony.C.fakt, tony.C.dalej].join(' ') } : t));
    return '<h2>Te same komunikaty w trzech tonach</h2><table class="tony"><thead><tr><th>Sytuacja</th><th>A</th><th>B</th><th>C</th></tr></thead><tbody>' + wiersze.map((t) => `<tr><th>${esc(t.kiedy)}</th><td>${esc(t.A)}</td><td>${esc(t.B)}</td><td>${esc(t.C)}</td></tr>`).join('') + '</tbody></table>';
  };
  const plansza = (d, obrazy) => `<section class="pl" style="width:${szer(d)}px">
<h1>Decyzja ${d.nr}. ${esc(d.tytul)}</h1>
<p class="pyt">${esc(d.pyt)}</p>
<div class="rz" style="grid-template-columns:repeat(${d.warianty.length},440px)">${d.warianty.map((w) => `<div class="w${w.k === d.rek ? ' rek' : ''}"><div class="et"><span class="k">${w.k}</span><span class="n">${esc(w.nazwa)}</span>${w.k === d.rek || ust[d.nr] === w.k ? '<span class="zn">' + (w.k === d.rek ? '★ rekomendacja' : '') + (ust[d.nr] === w.k ? (w.k === d.rek ? ', ' : '') + '✓ ustalone' : '') + '</span>' : ''}</div><img src="${obrazy[d.nr + w.k]}" alt=""><p class="op">${esc(w.opis)}</p><p class="zp"><b>Za:</b> ${esc(w.za)}</p><p class="zp"><b>Przeciw:</b> ${esc(w.przeciw)}</p></div>`).join('')}</div>
${tabelaTonow(d)}
<p class="dl"><b>Rekomenduję ${d.rek}.</b> ${esc(d.dlaczego)}</p>
${UWAGI[d.nr] ? `<p class="uw">${esc(UWAGI[d.nr])}</p>` : ''}
</section>`;
  // Zestawienie: wszystkie pokazywane decyzje w kolejności mapy, z rekomendacją i pozostałymi wariantami.
  const nazwa = (d, k) => d.warianty.filter((w) => w.k === k)[0].nazwa;
  const ustalone = Object.keys(ust).map(Number).sort((x, y) => x - y).map((n) => { const d = WSZ.filter((x) => x.nr === n)[0]; return `${n}${ust[n]} ${nazwa(d, ust[n])}${n === 1 && ust[1] === 'A' ? ' z akcentem bordo' : ''}`; }).join(', ');
  let grupa = '';
  const zestawienie = `<section class="pl zest">
<h1>${D.some((d) => !ust[d.nr]) ? 'Decyzje do podjęcia: ' + D.filter((d) => !ust[d.nr]).length + ' z ' + WSZ.length : 'Decyzje: ' + D.length + ' z ' + WSZ.length + ', wszystkie ustalone'}</h1>
<p class="lead">Już ustalone: ${esc(ustalone)}. Na kolejnych planszach każda decyzja ma warianty obok siebie, w Twoim wyglądzie i w trybie ${TRYB === 'dark' ? 'ciemnym, czyli tak jak wieczorem' : 'jasnym'}.</p>
<p class="lead">Odpowiedź w rozmowie: „rekomendacje wszędzie” albo „rekomendacje wszędzie poza: 7A, 14C”.</p>
<table><thead><tr><th>Nr</th><th>Decyzja</th><th>Rekomendacja</th><th>Pozostałe warianty</th></tr></thead><tbody>${D.map((d) => (d.grupa !== grupa ? `<tr class="gr"><th colspan="4">${esc(grupa = d.grupa)}</th></tr>` : '') + `<tr><td class="nr">${d.nr}</td><td>${esc(d.tytul)}</td><td class="rk">${d.rek}. ${esc(nazwa(d, d.rek))}</td><td class="in">${d.warianty.filter((w) => w.k !== d.rek).map((w) => w.k + '. ' + esc(w.nazwa)).join(' &nbsp;·&nbsp; ')}</td></tr>`).join('')}</tbody></table>
</section>`;

  const html = (tresc, dodatkoweCss) => `<!doctype html><html lang="pl"><meta charset="utf-8"><style>${CSS}${dodatkoweCss || ''}</style><body>${tresc}</body></html>`;
  const zapisz = async (tresc, szerokosc, plik) => {
    const p = await b.newPage({ viewport: { width: szerokosc, height: 900 }, deviceScaleFactor: SKALA });
    await p.setContent(html(tresc)); await p.waitForTimeout(250);
    await (await p.$('section')).screenshot({ path: plik }); await p.close();
    console.log(plik + '  ' + Math.round(fs.statSync(plik).size / 1024) + ' KB');
  };
  await zapisz(zestawienie, 1472, path.join(OUT, '00-zestawienie.png'));
  for (const d of D) await zapisz(plansza(d, png), szer(d), path.join(OUT, `decyzja-${String(d.nr).padStart(2, '0')}.png`));

  if (PDF) {
    // Jeden plik: każda plansza na własnej stronie o rozmiarze planszy (strony nazwane w CSS), tekst zostaje tekstem.
    const p = await b.newPage({ viewport: { width: 1992, height: 1200 } });
    await p.setContent(html(zestawienie + D.map((d) => plansza(d, jpg)).join(''), 'section{break-after:page}'));
    await p.waitForTimeout(400);
    const wym = await p.evaluate(() => [...document.querySelectorAll('section')].map((s, i) => { s.classList.add('s' + i); const r = s.getBoundingClientRect(); return [Math.ceil(r.width), Math.ceil(r.height) + 1]; }));
    await p.addStyleTag({ content: wym.map((w, i) => `@page p${i}{size:${w[0]}px ${w[1]}px;margin:0}.s${i}{page:p${i}}`).join('') });
    const plik = path.join(OUT, PDF);
    await p.pdf({ path: plik, preferCSSPageSize: true, printBackground: true }); await p.close();
    console.log(plik + '  ' + (fs.statSync(plik).size / 1048576).toFixed(1) + ' MB, stron: ' + wym.length);
  }
  await b.close();
  console.log(`Plansz: ${D.length}, tryb ${TRYB === 'dark' ? 'ciemny' : 'jasny'}, ustalone pominięte: ${TYLKO || WSZYSTKIE ? 'nie' : Object.keys(ust).join(', ')}.` + (bledy.length ? ' Błędy w konsoli: ' + bledy.slice(0, 3).join(' | ') : ''));
  process.exit(bledy.length ? 1 : 0);
})();
