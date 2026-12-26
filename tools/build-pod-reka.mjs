#!/usr/bin/env node
// Składa plik „Pod ręką”: jedną stronę HTML, w której właściciel ma wszystko, do czego ma się odnieść
// (stan, decyzje z gotową odpowiedzią, kroki do wykonania, adresy i dostępy). Treść jest w pod-reka/tresc.mjs.
//
// Uruchomienie: node tools/build-pod-reka.mjs <katalog>      → zapisuje <katalog>/index.html
//               node tools/build-pod-reka.mjs --sprawdz      → tylko sprawdza treść
// Wynik wgrywa się jako prywatny artefakt właściciela (identyfikator w docs/etap-2/POSTEP.md). Strona jest samowystarczalna:
// style, skrypt i kroje są w środku, nic nie ładuje się z zewnątrz.

import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO = join(dirname(fileURLToPath(import.meta.url)), '..');
const czytaj = (p) => readFileSync(join(REPO, p), 'utf8');
/** Zamienia znaki specjalne HTML w zwykłym tekście. Pola opisane w tresc.mjs jako „HTML” idą bez zmiany. */
const e = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const cel = process.argv[2];
if (!cel) { console.error('Podaj katalog wyjściowy albo --sprawdz.'); process.exit(2); }

/** Zrzut ekranu wpisany do strony (pliki JPEG z pod-reka/obrazy/, robi je tools/zrzuty-pod-reka.mjs). Strona zostaje
 *  samowystarczalna: obraz jest w niej w całości, nic nie ładuje się z zewnątrz. Brak pliku to błąd treści. */
const brakujace = [];
function obraz(plik, alt, podpis) {
  const sciezka = join(REPO, 'pod-reka/obrazy', plik);
  if (!existsSync(sciezka)) { brakujace.push(plik); return ''; }
  return `<figure class="zrzut"><img src="data:image/jpeg;base64,${readFileSync(sciezka).toString('base64')}" alt="${e(alt)}" loading="lazy">${podpis ? `<figcaption>${podpis}</figcaption>` : ''}</figure>`;
}
const kontekst = {
  plan: { ...JSON.parse(czytaj('data/plan.json')), dom: JSON.parse(czytaj('data/plan-dom.json')) },
  filmy: JSON.parse(czytaj('data/filmy.json')),
  plan516: JSON.parse(czytaj('data/plan-5-16.json')),
  cwiczenia: JSON.parse(czytaj('data/cwiczenia.json')),
  wersja: JSON.parse(czytaj('app/wersja.json')),
  e, obraz,
};
const { default: tresc } = await import(new URL('../pod-reka/tresc.mjs', import.meta.url).href);
const t = tresc(kontekst);

// ---------- sprawdzenie treści ----------
const bledy = [], idy = new Set();
const blad = (m) => bledy.push(m);
for (const plik of brakujace) blad('Brak zrzutu ekranu pod-reka/obrazy/' + plik + ' (zrób: node tools/zrzuty-pod-reka.mjs)');
const pozycje = t.odpowiedz.grupy.flatMap((g) => g.pozycje);
for (const p of pozycje) {
  if (!/^[a-z0-9-]+$/.test(p.id || '')) blad('Pozycja bez poprawnego identyfikatora: ' + JSON.stringify(p.tytul));
  if (idy.has(p.id)) blad('Powtórzony identyfikator: ' + p.id);
  idy.add(p.id);
  if (!p.tytul || !p.skrot) blad(p.id + ': brak tytułu albo skrótu do tekstu odpowiedzi');
  if (p.rodzaj === 'decyzja') {
    if (!(p.opcje && p.opcje.length >= 2)) blad(p.id + ': decyzja potrzebuje co najmniej dwóch opcji');
    if ((p.opcje || []).filter((o) => o.rekomendacja).length !== 1) blad(p.id + ': dokładnie jedna opcja ma być rekomendacją');
    if (!p.dlaczego || !p.bezOdpowiedzi) blad(p.id + ': decyzja potrzebuje uzasadnienia rekomendacji i opisu, co będzie bez odpowiedzi');
    if (new Set((p.opcje || []).map((o) => o.k)).size !== (p.opcje || []).length) blad(p.id + ': litery opcji się powtarzają');
  } else if (p.rodzaj !== 'tekst' && p.rodzaj !== 'sprawdzenie') blad(p.id + ': nieznany rodzaj ' + p.rodzaj);
}
for (const a of t.adresy.flatMap((g) => g.pozycje)) if (!/^https:\/\//.test(a.adres)) blad('Adres bez https: ' + a.nazwa);
if (!(t.skrot && t.skrot.length >= 2 && t.skrot.length <= 5)) blad('Skrót ma mieć od 2 do 5 zdań');

// ---------- składanie strony ----------
const numer = { decyzja: 0, tekst: 0, sprawdzenie: 0 }, LITERA = { decyzja: 'D', tekst: 'I', sprawdzenie: 'R' };
function pozycja(p) {
  const nr = LITERA[p.rodzaj] + (++numer[p.rodzaj]);
  const atr = `data-poz data-id="${p.id}" data-nr="${nr}" data-rodzaj="${p.rodzaj}" data-skrot="${e(p.skrot)}"${p.opcjonalne ? ' data-opcjonalne' : ''}`;
  if (p.rodzaj === 'sprawdzenie') {
    return `<div class="spr" ${atr}>
      <div class="co"><b>${nr}. ${e(p.tytul)}</b>${p.jak ? `<span class="maly">${p.jak}</span>` : ''}</div>
      <div class="trzy" role="radiogroup" aria-label="${e(p.tytul)}">
        <label><input type="radio" name="${p.id}" id="${p.id}-ok" value="ok">działa</label>
        <label><input type="radio" name="${p.id}" id="${p.id}-zle" value="zle">nie działa</label>
        <label><input type="radio" name="${p.id}" id="${p.id}-brak" value="brak" checked>nie wiem</label>
      </div></div>`;
  }
  if (p.rodzaj === 'tekst') {
    const pole = p.wielowierszowe ? `<textarea id="${p.id}-pole" rows="3" placeholder="${e(p.podpowiedz || '')}"></textarea>`
      : `<input type="text" id="${p.id}-pole" placeholder="${e(p.podpowiedz || '')}" autocomplete="off" autocapitalize="off">`;
    return `<section class="poz" ${atr}>
      <div class="poz-glowa"><span class="nr">${nr}</span><h3><label for="${p.id}-pole">${e(p.tytul)}</label></h3></div>
      ${p.opis ? `<div class="opis">${p.opis}</div>` : ''}
      <div class="pole">${pole}</div>
      ${p.jak ? `<p class="przypis"><b>Gdzie to znaleźć.</b> ${p.jak}</p>` : ''}
      ${p.poCo ? `<p class="przypis"><b>Po co.</b> ${p.poCo}</p>` : ''}
    </section>`;
  }
  return `<section class="poz" ${atr}>
    <div class="poz-glowa"><span class="nr">${nr}</span><h3>${e(p.tytul)}</h3></div>
    <div class="opis">${p.opis}</div>
    <div class="opcje" role="radiogroup" aria-label="${e(p.tytul)}">
      ${p.opcje.map((o) => `<label class="opcja"><input type="radio" name="${p.id}" id="${p.id}-${o.k}" value="${o.k}"${o.rekomendacja ? ' data-rek' : ''}>
        <span><b>${o.k}. ${e(o.nazwa)}${o.rekomendacja ? ` <span class="rek">${e(p.etykietaRekomendacji || 'rekomendacja')}</span>` : ''}</b>${o.opis ? `<span class="o">${o.opis}</span>` : ''}</span></label>`).join('\n      ')}
    </div>
    <p class="przypis"><b>Dlaczego tak.</b> ${p.dlaczego}</p>
    <p class="przypis"><b>Jeśli nie odpowiesz.</b> ${p.bezOdpowiedzi}</p>
  </section>`;
}
function grupa(g) {
  const srodek = `${g.wstep ? `<p class="maly">${g.wstep}</p>` : ''}${g.przyciski || ''}${g.pozycje.map(pozycja).join('\n')}`;
  if (g.zwinieta) return `<details class="zwin"><summary>${e(g.tytul)} <span class="maly">(${g.licznik || ''})</span></summary><div class="srodek">${srodek}</div></details>`;
  return (g.tytul ? `<h3>${e(g.tytul)}</h3>` : '') + srodek;
}

let nrAdresu = 0;
const adres = (a) => { const id = 'adres-' + (++nrAdresu); return `<div class="adres"><span class="n">${e(a.nazwa)}</span><a class="u" id="${id}" href="${e(a.adres)}">${e(a.adres)}</a><button class="btn maly" type="button" data-kopiuj="${id}">Kopiuj</button>${a.opis ? `<span class="d">${a.opis}</span>` : ''}</div>`; };

// Kroje: te same pliki co w aplikacji, wpisane do strony.
const kroje = czytaj('app/css/kroje.css').replace(/url\("\.\.\/kroje\/([^"]+)"\)/g, (_, plik) =>
  `url("data:font/woff2;base64,${readFileSync(join(REPO, 'app/kroje', plik)).toString('base64')}")`);

const dzialy = [
  { id: 'odpowiedz', tytul: 'Odpowiedz', html: `<p class="wstep">${t.odpowiedz.wstep}</p><div class="stos">
      <div class="rzad">${pozycje.some((p) => p.rodzaj === 'decyzja') ? '<button class="btn maly" type="button" data-rekomendacje>Zaznacz rekomendacje</button>' : ''}<button class="btn maly" type="button" data-wyczysc>Wyczyść odpowiedzi</button></div>
      ${t.odpowiedz.grupy.map(grupa).join('\n')}
      <div class="gotowa"><h3><label for="gotowa-odpowiedz">Gotowa odpowiedź</label></h3>
        <textarea id="gotowa-odpowiedz" readonly spellcheck="false"></textarea>
        <div class="rzad"><button class="btn glowny" type="button" data-kopiuj-odpowiedz>Kopiuj odpowiedź</button><span class="stan-kopii" data-stan-kopii role="status"></span></div>
        <p class="maly">Wklej ten tekst w rozmowie z Claude. Zaznaczenia zapisują się na tym urządzeniu, więc możesz wrócić do pliku później.</p>
      </div></div>` },
  { id: 'kroki', tytul: 'Do zrobienia', html: `<p class="wstep">${t.kroki.wstep}</p><div class="stos">${t.kroki.pozycje.map((k) => `<div class="krok"><h3>${e(k.tytul)}</h3>${k.kiedy ? `<span class="kiedy">${k.kiedy}</span>` : ''}<ol>${k.kroki.map((x) => `<li>${x}</li>`).join('')}</ol>${k.poCo ? `<p class="przypis"><b>Po co.</b> ${k.poCo}</p>` : ''}</div>`).join('\n')}</div>` },
  ...t.sekcje.map((s) => ({ id: s.id, tytul: s.tytul, html: `<div class="tresc">${s.html}</div>` })),
  { id: 'adresy', tytul: 'Adresy', html: `<p class="wstep">${t.adresyWstep}</p><div class="stos">${t.adresy.map((g) => `<div><h3>${e(g.tytul)}</h3><div class="karta">${g.pozycje.map(adres).join('')}</div></div>`).join('\n')}</div>` },
  { id: 'dostepy', tytul: 'Hasła i dostępy', html: `<div class="tresc">${t.dostepy}</div>` },
  { id: 'wydania', tytul: 'Historia wydań', html: `<div class="tresc"><ul>${t.wydania.map((w) => `<li><b>${e(w.kiedy)}.</b> ${w.co}</li>`).join('')}</ul></div>` },
];
for (const d of dzialy) if (!/^[a-z-]+$/.test(d.id) || /^(settings|sidebar|customize|upgrade|downloads)$|^comment-/.test(d.id)) blad('Niedozwolona kotwica działu: ' + d.id);

const strona = `<!DOCTYPE html>
<html lang="pl" data-wydanie="${e(t.wydanie)}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${e(t.tytulStrony)}</title>
<meta name="claude:search" content="${e(t.opisDoWyszukiwania)}">
<meta name="color-scheme" content="dark light">
<style>
${kroje}
${czytaj('pod-reka/styl.css')}
</style>
</head>
<body>
<div class="wrap">
  <header class="glowa">
    <span class="skad">${e(t.nadtytul)}</span>
    <h1>${e(t.tytul)}</h1>
    <span class="stan">${e(t.stanNa)}</span>
  </header>
  <div class="skrot"><ol>${t.skrot.map((z) => `<li>${z}</li>`).join('')}</ol></div>
  <nav aria-label="Spis treści"><ul class="spis">${dzialy.map((d) => `<li><a href="#${d.id}">${e(d.tytul)}</a></li>`).join('')}</ul></nav>
  ${dzialy.map((d) => `<section class="dzial" id="${d.id}"><h2>${e(d.tytul)}</h2>${d.html}</section>`).join('\n  ')}
  <p class="stopka">${t.stopka}</p>
</div>
<div class="pasek"><div><span class="ile">Odpowiedzi: <b data-ile>0 z 0</b></span><button class="btn glowny maly" type="button" data-kopiuj-odpowiedz>Kopiuj odpowiedź</button></div></div>
<script>
${czytaj('pod-reka/skrypt.js')}
</script>
</body>
</html>
`;

// Plik ma zawierać tylko to, co wolno pokazać właścicielowi; adres e-mail i słowa-wypełniacze oznaczają błąd w treści.
// Kroje i zrzuty wpisane do strony (data:…;base64) nie są tekstem: ciąg liter mógłby przypadkiem dać fałszywy alarm.
const tekstStrony = strona.replace(/data:[a-z0-9/+.-]+;base64,[A-Za-z0-9+/=]+/g, '');
if (/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[a-z]{2,}/.test(tekstStrony)) blad('W treści jest adres e-mail');
if (/DO USTALENIA|TODO|lorem ipsum/i.test(tekstStrony)) blad('W treści został wypełniacz (DO USTALENIA / TODO)');
if (/undefined|\[object Object\]/.test(tekstStrony.replace(/<script>[\s\S]*<\/script>/, ''))) blad('W treści jest „undefined” albo obiekt zamiast tekstu');

if (bledy.length) { console.error('Plik „Pod ręką” ma błędy w treści:\n  ' + bledy.join('\n  ')); process.exit(1); }
if (cel === '--sprawdz') { console.log('Treść pliku „Pod ręką” jest poprawna: wydanie ' + t.wydanie + ', pozycji do odpowiedzi: ' + pozycje.length + '.'); process.exit(0); }
mkdirSync(cel, { recursive: true });
writeFileSync(join(cel, 'index.html'), strona);
console.log('Plik „Pod ręką”: wydanie ' + t.wydanie + ', ' + pozycje.length + ' pozycji do odpowiedzi, ' + Math.round(strona.length / 1024) + ' KB → ' + join(cel, 'index.html'));
