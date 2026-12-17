// Test regresji stron etapu 1 (prototyp i design mapa) w przeglądarce bez interfejsu.
// Uruchom po zbudowaniu stron:  node tools/build-etap1.mjs && node tools/test-etap1.cjs
// Sprawdza zachowania, które wyłapała recenzja etapu 1: układ przy długich ciężarach, przebieg wizyty,
// skutki oceny porannej, ochronę zapisu, kod wyboru i paletę marki. Filmów z YouTube nie pobiera.
// Czego ten test nie widzi: stuknięcia, dźwięku, blokady wygaszania i wcięć ekranu prawdziwego iPhone'a.
const { chromium } = require('playwright');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const PROTO = 'file://' + ROOT + '/etap-1/prototyp.html';
const MAPA = 'file://' + ROOT + '/etap-1/design-mapa.html';
const wyniki = [];
let bledyKonsoli = [];
let sekcjaTeraz = '';
const sekcja = (nazwa) => { sekcjaTeraz = nazwa; console.log(nazwa); };
const test = (nazwa, ok, szczegoly) => { wyniki.push({ nazwa, ok: !!ok, szczegoly }); console.log((ok ? '  ok    ' : '  BŁĄD  ') + nazwa + (ok || !szczegoly ? '' : '\n          ' + szczegoly)); };
const lum = (hex) => { const n = parseInt(hex.replace('#', ''), 16); const c = [n >> 16 & 255, n >> 8 & 255, n & 255].map((v) => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; };
const kontrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };

async function kontekst(browser, opts = {}) {
  const ctx = await browser.newContext({ viewport: opts.viewport || { width: 440, height: 956 }, hasTouch: opts.hasTouch !== false, colorScheme: opts.colorScheme || 'dark', reducedMotion: opts.reducedMotion || 'no-preference', locale: 'pl-PL' });
  await ctx.grantPermissions(['clipboard-read', 'clipboard-write']).catch(() => {});
  await ctx.route(/(youtube(-nocookie)?\.com|youtu\.be|ytimg\.com|googlevideo\.com)/, (r) => r.abort());
  const page = await ctx.newPage();
  page.on('console', (m) => { if (m.type() === 'error') bledyKonsoli.push(m.text().slice(0, 200)); });
  page.on('pageerror', (e) => bledyKonsoli.push('wyjątek: ' + String(e && e.stack || e).slice(0, 300)));
  return { ctx, page };
}
// Otwiera prototyp z czystą pamięcią; wcięcia ekranu iPhone'a (62 i 34 px) są wartościami przyjętymi, nie zmierzonymi.
async function proto(page, { query = '', hash = '', wciecia = true, czysto = true } = {}) {
  const url = PROTO + (query ? '?' + query : '') + (hash ? '#' + hash : '');
  await page.goto('about:blank'); await page.goto(url);
  if (czysto) { await page.evaluate(() => { try { localStorage.clear(); } catch (e) {} }); await page.goto('about:blank'); await page.goto(url); }
  await page.waitForFunction(() => window.proto && document.querySelector('#app .scr'));
  if (wciecia) await page.addStyleTag({ content: '#app{--sat:62px !important;--sab:34px !important}' });
  await page.evaluate(async () => { try { await document.fonts.ready; } catch (e) {} window.proto.render(); });
  await page.waitForTimeout(120);
}
const stan = (page) => page.evaluate(() => { const s = window.proto.state, x = s.ses; return { screen: s.screen, dane: s.dane, faza: x && x.faza, i: x && x.i, rest: !!(x && x.rest), sheet: s.sheet && s.sheet.typ, tytul: (document.querySelector('.ex-title h1, .view-po h1, .hero h1') || {}).textContent || '' }; });
const serie = (page) => page.evaluate(() => { const x = window.proto.state.ses; return x ? x.kolej.map((idx) => ({ id: x.lista[idx].id, plan: x.lista[idx].serie, zrobione: (x.log[idx] || []).length })) : []; });
async function ustawCiezar(page, klikniec) { for (let k = 0; k < klikniec; k++) await page.click('.sheet .stepper [data-arg="w:1"]'); await page.click('.sheet .btn-primary[data-act="zamknij"]'); }
// Przechodzi wizytę do końca: zapisuje każdą serię, pomija przerwy, a na końcu dotyka „Zakończ wizytę”.
async function przejdzWizyte(page, { odPoczatku = true } = {}) {
  if (odPoczatku) { await page.click('[data-act="start"]'); await page.click('[data-act="biezniaok"]'); }
  for (let k = 0; k < 120; k++) {
    const s = await page.evaluate(() => { const st = window.proto.state, x = st.ses; return { screen: st.screen, rest: !!(x && x.rest), sheet: st.sheet && st.sheet.typ, koniec: !!document.querySelector('.target [data-act="zakoncz"]'), dalej: !!document.querySelector('.target [data-act="dalej"]') }; });
    if (s.screen === 'po') return true;
    if (s.sheet === 'korekta') { await ustawCiezar(page, 8); continue; }
    if (s.rest) { await page.click('[data-act="pomin"]'); continue; }
    if (s.koniec) { await page.click('.target [data-act="zakoncz"]'); continue; }
    if (s.dalej) { await page.click('.target [data-act="dalej"]'); continue; }
    await page.click('.setbtn');
  }
  return false;
}

(async () => {
  const browser = await chromium.launch();
  let { ctx, page } = await kontekst(browser);

  sekcja('Ekran Dziś');
  for (const dane of ['start', 'przyklad']) {
    await proto(page, { query: 'dane=' + dane });
    const f = await page.evaluate(() => { const b = document.querySelector('.exrow .icon-btn.film'), s = document.querySelector('.scr'); if (!b) return null; const r = b.getBoundingClientRect(), o = s.getBoundingClientRect(); return { dol: Math.round(r.bottom), okno: Math.round(o.bottom) }; });
    test(`film pierwszego ćwiczenia widoczny bez przewijania (${dane})`, f && f.dol <= f.okno, JSON.stringify(f));
  }

  sekcja('Zapis serii: długie ciężary');
  const zle = [];
  for (const v7 of ['D', 'A', 'B', 'C']) for (const v3 of ['C', 'B', 'D']) for (const v18 of ['B', 'A', 'C']) {
    await proto(page, { query: 'pokaz=7', hash: `7${v7}-3${v3}-18${v18}` });
    for (const w of [35, 37.5, 102.5]) {
      await page.evaluate((w) => { window.proto.state.ses.edit.w = w; window.proto.render(); }, w);
      const m = await page.evaluate(() => { const scr = document.querySelector('.scr'), p = [...document.querySelectorAll('.target button, .target .setbtn')].map((e) => e.getBoundingClientRect()); return { sw: scr.scrollWidth, cw: scr.clientWidth, prawa: Math.max(...p.map((r) => r.right)), lewa: Math.min(...p.map((r) => r.left)) }; });
      if (m.sw > m.cw || m.prawa > 440.5 || m.lewa < -.5) zle.push(`7${v7} 3${v3} 18${v18} ${w} kg: szerokość treści ${m.sw}/${m.cw}, prawa krawędź ${Math.round(m.prawa)}`);
    }
  }
  test('ciężary 35, 37,5 i 102,5 kg mieszczą się na ekranie (36 układów × 3 ciężary)', !zle.length, zle.slice(0, 4).join(' | '));

  sekcja('Wizyta od początku do końca');
  await proto(page, { query: '' });
  test('wizyta w dniu pierwszym dochodzi do podsumowania', await przejdzWizyte(page));
  let s = await serie(page), st = await stan(page);
  test('zapisane są wszystkie serie planu (12 z 12)', s.reduce((a, c) => a + c.zrobione, 0) === 12 && s.every((c) => c.zrobione === c.plan), JSON.stringify(s));
  test('podsumowanie mówi „Sesja A zrobiona”', /Sesja A zrobiona/.test(st.tytul), st.tytul);
  await page.click('[data-act="go"][data-arg="regularnosc"]');
  let reg = await page.evaluate(() => ({ kafel: document.querySelector('.tile .big').textContent.trim(), kratka: document.querySelector('.weekstrip .is-today').className, pusto: (document.querySelector('.empty') || {}).textContent || '' }));
  test('po wizycie siatka ma zapaloną dzisiejszą kratkę i licznik 1 z 5', /s-F/.test(reg.kratka) && /^1\s*z 5/.test(reg.kafel) && /Pierwsza kratka zapalona/.test(reg.pusto), JSON.stringify(reg));
  await page.click('.tab[data-arg="dzis"]');
  let dzis = await page.evaluate(() => ({ cta: document.querySelector('.hero-actions .btn-primary').textContent.trim(), akcja: document.querySelector('.hero-actions .btn-primary').dataset.act }));
  test('po skończonej wizycie ekran Dziś nie proponuje nowej wizyty', dzis.akcja === 'go' && /Podsumowanie/.test(dzis.cta), JSON.stringify(dzis));
  await page.click('.hero-actions .btn-primary');
  test('zapis przetrwał powrót do podsumowania', (await serie(page)).reduce((a, c) => a + c.zrobione, 0) === 12);
  await proto(page, { czysto: false });
  test('zapis przetrwał przeładowanie strony', (await serie(page)).reduce((a, c) => a + c.zrobione, 0) === 12);
  await page.evaluate(() => { window.proto.state.screen = 'dzis'; window.proto.render(); });
  await page.click('[data-arg="narzedzia"]'); await page.click('[data-act="wyczysc"]');
  test('„Zacznij wizytę od nowa” wymaga drugiego dotknięcia', (await serie(page)).reduce((a, c) => a + c.zrobione, 0) === 12 && await page.evaluate(() => !!document.querySelector('.opt .warn-t')));
  await page.click('[data-act="wyczysc"]');
  test('drugie dotknięcie usuwa zapis', (await serie(page)).length === 0);

  sekcja('Przerwa przed następną maszyną i „Zajęta?”');
  await proto(page, { query: 'dane=przyklad' });
  await page.click('[data-act="start"]'); await page.click('[data-act="biezniaok"]');
  for (let k = 0; k < 3; k++) { await page.click('.setbtn'); if (k < 2) await page.click('[data-act="pomin"]'); }
  st = await stan(page);
  test('po ostatniej serii ekran należy do następnego ćwiczenia, a przerwa trwa', st.rest && /Wyciskanie/.test(st.tytul), JSON.stringify(st));
  await page.click('[data-act="sheet"][data-arg="zamien"]');
  const arkusz = await page.evaluate(() => document.querySelector('.sheet .sheet-head').textContent);
  test('arkusz „Maszyna zajęta” dotyczy następnego ćwiczenia', /Wyciskanie/.test(arkusz), arkusz);
  await page.click('[data-act="pozniej"]');
  st = await stan(page);
  test('„Zrób później” prowadzi do kolejnego ćwiczenia i nie kończy przerwy', /Ściąganie/.test(st.tytul) && st.rest, JSON.stringify(st));
  test('wizyta dochodzi do końca', await przejdzWizyte(page, { odPoczatku: false }));
  s = await serie(page);
  test('przesunięte ćwiczenie jest na końcu i żadne nie zostało pominięte (16 z 16)', s[s.length - 1].id === 'T01' && s.every((c) => c.zrobione === c.plan) && s.reduce((a, c) => a + c.zrobione, 0) === 16, JSON.stringify(s));

  sekcja('Zapis do notatki');
  await proto(page, { query: 'dane=przyklad' });
  await page.click('[data-act="start"]'); await page.click('[data-act="biezniaok"]');
  await page.click('.setbtn'); await page.click('[data-act="rir"][data-arg="2"]'); await page.click('[data-act="pomin"]');
  await page.click('.numbox[data-arg="w"]');
  const wejscie = await page.evaluate(() => document.querySelector('.sheet-wrap').classList.contains('wchodzi'));
  await page.click('.sheet .stepper [data-arg="w:1"]');
  const ponownie = await page.evaluate(() => document.querySelector('.sheet-wrap').classList.contains('wchodzi'));
  test('arkusz animuje się przy otwarciu, ale nie po każdym dotknięciu w środku', wejscie && !ponownie, JSON.stringify({ wejscie, ponownie }));
  await page.click('.sheet .btn-primary[data-act="zamknij"]'); await page.click('.setbtn'); await page.click('[data-act="rir"][data-arg="1"]'); await page.click('[data-act="pomin"]');
  await page.click('.numbox[data-arg="w"]'); await ustawCiezar(page, 1); await page.click('.setbtn'); await page.click('[data-act="rir"][data-arg="4"]');
  const tekst = await page.evaluate(() => window.proto.zapisTekst());
  test('każda seria ma w zapisie własny ciężar i RIR', /30 kg × 14, RIR 2/.test(tekst) && /32,5 kg × 13, RIR 1/.test(tekst) && /35 kg × 12, RIR 4/.test(tekst), tekst.replace(/\n/g, ' / '));
  await page.click('[data-act="cofnij"]');
  st = await stan(page); s = await serie(page);
  test('cofnięcie w przerwie przejściowej wraca do poprzedniego ćwiczenia', /Spięcia/.test(st.tytul) && s[0].zrobione === 2 && !st.rest, JSON.stringify({ st, s: s[0] }));

  sekcja('Lista sesji i wcześniejsze zakończenie');
  await proto(page, { query: 'dane=przyklad' });
  await page.click('[data-act="start"]'); await page.click('[data-act="biezniaok"]'); await page.click('.setbtn'); await page.click('[data-act="pomin"]');
  await page.click('.prog'); await page.click('.sheet [data-act="skocz"][data-arg="3"]');
  await page.click('.prog');
  const lista = await page.evaluate(() => [...document.querySelectorAll('.sheet .exrow')].map((e) => e.className.replace('exrow', '').trim() + ':' + e.querySelector('small').textContent));
  test('skok na liście nie oznacza pominiętych ćwiczeń jako zrobione', !lista.slice(0, 3).some((x) => /zrobione/.test(x)) && /1 z 3 serii/.test(lista[0]), lista.join(' | '));
  await page.click('.sheet [data-act="zakoncz"]');
  st = await stan(page);
  test('wcześniejsze zakończenie daje „Sesja A: 1 z 16 serii”, nie „zrobiona”', /1 z 16 serii/.test(st.tytul), st.tytul);
  test('kratka dostaje stan „niepełna”', await page.evaluate(() => /s-P/.test(document.querySelector('.lit .cell').className)));

  sekcja('Ocena poranna zmienia plan');
  const plan = () => page.evaluate(() => ({ wiersze: [...document.querySelectorAll('.view-dzis .exlist .exrow small')].map((e) => e.textContent), pasek: (document.querySelector('.status') || {}).textContent || '', tytul: document.querySelector('.hero h1').textContent }));
  const sumaSerii = (p) => p.wiersze.reduce((a, t) => a + Number(/^(\d+)/.exec(t)[1]), 0);
  await proto(page, { query: 'dane=przyklad&pora=rano' });
  await page.click('[data-act="ocena"][data-arg="3"]'); let p = await plan();
  test('ocena w granicach bazy: plan bez zmian (16 serii)', sumaSerii(p) === 16 && /plan bez zmian/.test(p.pasek), p.pasek);
  test('przełącznik objawów zostaje widoczny po wpisaniu oceny', await page.evaluate(() => !!document.querySelector('.flagrow [data-act="flaga"]')));
  await page.click('[data-act="rano"]'); await page.click('[data-act="ocena"][data-arg="5"]'); p = await plan();
  test('baza + 2: o 1 serię mniej w każdym ćwiczeniu i RIR + 1 (10 serii)', sumaSerii(p) === 10 && /RIR 3/.test(p.wiersze[0]) && /o 1 serię mniej/.test(p.pasek), JSON.stringify(p));
  await page.click('[data-act="start"]');
  test('sesja po korekcie ma 10 serii', (await serie(page)).reduce((a, c) => a + c.plan, 0) === 10);
  await proto(page, { query: 'dane=przyklad&pora=rano' });
  await page.click('[data-act="ocena"][data-arg="6"]'); p = await plan();
  test('baza + 3: wersja skrócona (1 ćwiczenie, 1 seria)', sumaSerii(p) === 1 && p.wiersze.length === 1 && /Wersja skrócona/.test(p.tytul), JSON.stringify(p));
  await proto(page, { query: 'dane=przyklad&pora=rano' });
  await page.click('[data-act="ocena"][data-arg="3"]'); await page.click('.flagrow [data-act="flaga"]'); p = await plan();
  test('objawy pogorszenia po wysiłku: wersja skrócona', sumaSerii(p) === 1 && /Objawy pogorszenia/.test(p.pasek), p.pasek);
  test('wersja skrócona dochodzi do „zaliczona” i kreskowanej kratki', await przejdzWizyte(page) && /Wersja skrócona zaliczona/.test((await stan(page)).tytul) && await page.evaluate(() => /s-S/.test(document.querySelector('.lit .cell').className)));
  await proto(page, { query: 'pora=rano' });
  await page.click('[data-act="ocena"][data-arg="7"]'); p = await plan();
  test('dzień pierwszy: bez bazy ocena niczego nie zmienia (12 serii)', sumaSerii(p) === 12 && /baza powstanie/.test(p.pasek), p.pasek);

  sekcja('Wersja skrócona na żądanie');
  await proto(page, { query: 'dane=przyklad' });
  await page.click('[data-act="sheet"][data-arg="skrot"]'); await page.click('[data-act="skrotok"]'); p = await plan();
  test('„Robię wersję skróconą” zmienia plan dnia i zużywa rezerwę', sumaSerii(p) === 1 && await page.evaluate(() => window.proto.state.rezerwa === 1));
  await page.click('[data-act="pelna"]'); p = await plan();
  test('„Jednak pełna wizyta” przywraca plan i rezerwę', sumaSerii(p) === 16 && await page.evaluate(() => window.proto.state.rezerwa === 2));

  sekcja('Zamienniki');
  await proto(page, { query: 'pokaz=17' });
  await page.click('.sheet [data-act="zamienna"][data-arg="T02:maszyna"]');
  let c = await page.evaluate(() => { const x = window.proto.state.ses, c = x.lista[x.kolej[x.i]]; return { id: c.id, serie: c.serie, powt: c.powt, przerwa: c.przerwa, rir: c.rir, cel: document.querySelector('.target-top').textContent }; });
  test('zamiennik T02 ma własny zakres powtórzeń i przerwę (10–15, 90 s), serie i RIR z planu pozycji', c.id === 'T02' && c.powt.join() === '10,15' && c.przerwa === 90 && c.serie === 3 && c.rir === 3, JSON.stringify(c));
  await page.evaluate(() => { const x = window.proto.state.ses; x.i = 5; x.set = 0; x.edit = {}; window.proto.state.sheet = { typ: 'zamien' }; window.proto.render(); });
  await page.click('.sheet [data-act="zamienna"][data-arg="T13:maszyna+T14:maszyna"]');
  s = await serie(page);
  test('zamiennik suwnicy to para T13 + T14 po 1 serii', s.length === 7 && s[5].id === 'T13' && s[6].id === 'T14' && s[5].plan === 1 && s[6].plan === 1, JSON.stringify(s.slice(5)));

  sekcja('Ekran powrotu');
  await proto(page, { query: 'pokaz=19' });
  const pow = await page.evaluate(() => ({ data: window.proto.state.dane, fakty: [...document.querySelectorAll('.back-facts li')].map((e) => e.textContent), tekst: document.querySelector('.view-powrot').textContent }));
  await page.evaluate(() => { window.proto.state.screen = 'regularnosc'; window.proto.render(); });
  const opuszczone = await page.evaluate(() => [...document.querySelectorAll('.weekstrip .cell')].map((e) => /s-M/.test(e.className)));
  test('fakty na ekranie powrotu zgadzają się z siatką (poniedziałek i wtorek opuszczone)', pow.fakty.length === 2 && /Poniedziałek, Sesja A/.test(pow.fakty[0]) && /Wtorek, wizyta L1/.test(pow.fakty[1]) && opuszczone[0] && opuszczone[1] && !opuszczone[2], JSON.stringify({ pow: pow.fakty, opuszczone }));

  sekcja('Kod wyboru i paleta marki');
  for (const kod of ['10D', '2D', '99A-1Z']) { await proto(page, { hash: kod, query: 'pokaz=19' }); }
  test('kod z literą spoza zakresu nie psuje prototypu', !bledyKonsoli.length, bledyKonsoli.slice(0, 2).join(' | '));
  await ctx.close();
  ({ ctx, page } = await kontekst(browser, { colorScheme: 'light' }));
  await proto(page, { hash: '1B-2C-P7C3AED-T09080C-JFFFFFF', query: 'dane=przyklad' });
  const tok = await page.evaluate(() => { const cs = getComputedStyle(document.querySelector('#app')), g = (n) => cs.getPropertyValue(n).trim(); return { tryb: document.querySelector('#app').dataset.mode, bg: g('--bg'), text: g('--text'), text2: g('--text2'), s2: g('--surface2') }; });
  test('paleta marki na telefonie w trybie jasnym: jasne tło i czytelny tekst', tok.tryb === 'light' && kontrast(tok.text, tok.bg) >= 7 && kontrast(tok.text2, tok.s2) >= 4.5, JSON.stringify(tok));
  await ctx.close();

  sekcja('Odcienie akcentu w kierunku A');
  ({ ctx, page } = await kontekst(browser));
  const slabe = [];
  for (const akc of ['E11D48', 'DC2626', 'D7263D', 'F43F5E', 'BE123C', '9F1239', '881337', 'FFD21F']) for (const tryb of ['A', 'B']) {
    await proto(page, { hash: `1A-2${tryb}-P${akc}`, query: 'pokaz=7' });
    const k = await page.evaluate(() => { const cs = getComputedStyle(document.querySelector('#app')), g = (n) => cs.getPropertyValue(n).trim(); return { akcent: g('--accent'), na: g('--on-accent'), tekst: g('--accent-text'), fill: g('--fill'), naFill: g('--on-fill'), obrys: g('--cta-edge'), bg: g('--bg'), karta: g('--surface'), s2: g('--surface2'), cell: g('--cell') }; });
    const cta = k.obrys && k.obrys !== 'transparent' ? k.obrys : k.akcent;
    const pary = [['napis na przycisku', k.na, k.akcent, 4.5], ['znak na wypełnieniu', k.naFill, k.fill, 4.5], ['tekst akcentu na przycisku', k.tekst, k.s2, 4.5], ['tekst akcentu na tle', k.tekst, k.bg, 4.5], ['kratka pełna obok pustej', k.fill, k.cell, 3], ['wypełnienie na tle', k.fill, k.bg, 3], ['przycisk na karcie', cta, k.karta, 3], ['przycisk na tle', cta, k.bg, 3]];
    if (k.akcent.toUpperCase() !== '#' + akc) slabe.push(`#${akc} tryb ${tryb}: akcent w prototypie to ${k.akcent}`);
    pary.forEach(([nazwa, f, g2, min]) => { const r = kontrast(f, g2); if (r < min - .005) slabe.push(`#${akc} tryb ${tryb === 'A' ? 'ciemny' : 'jasny'}: ${nazwa} ${r.toFixed(2)}`); });
  }
  test('każdy z 8 odcieni spełnia progi kontrastu w trybie ciemnym i jasnym (128 par)', !slabe.length, slabe.slice(0, 5).join(' | '));
  // Domyślny akcent to bordo wybrane przez właściciela. Jego tokeny są wpisane w tokens.css na stałe i muszą być tym samym,
  // co wylicza Paleta.akcent, inaczej prototyp bez kodu i podgląd w mapie pokazałyby różne odcienie.
  const rozjazd = [];
  for (const tryb of ['A', 'B']) {
    await proto(page, { hash: `1A-2${tryb}`, query: 'pokaz=7' });
    const r = await page.evaluate(() => {
      const el = document.querySelector('#app'), cs = getComputedStyle(el), g = (n) => cs.getPropertyValue(n).trim();
      const wyl = Paleta.akcent(Makieta.AKCENT_A, { bg: g('--bg'), surface: g('--surface'), surface2: g('--surface2'), cell: g('--cell'), text: g('--text') });
      const norm = (x) => String(x).replace(/\s+/g, '').replace(/0\./g, '.').toUpperCase();
      return { nadpisane: !!el.style.getPropertyValue('--accent'), akcent: Makieta.AKCENT_A, rozne: Object.keys(wyl).filter((k) => norm(wyl[k]) !== norm(g(k))).map((k) => k + ': w pliku ' + g(k) + ', z wyliczenia ' + wyl[k]), obrys: g('--cta-edge') };
    });
    if (r.akcent !== '#9F1239') rozjazd.push('akcent domyślny to ' + r.akcent);
    if (r.nadpisane) rozjazd.push('tryb ' + tryb + ': tokeny nadpisane mimo braku kodu');
    if ((tryb === 'A') !== (r.obrys !== 'transparent')) rozjazd.push('tryb ' + tryb + ': obrys głównego przycisku ' + r.obrys);
    r.rozne.forEach((x) => rozjazd.push('tryb ' + (tryb === 'A' ? 'ciemny' : 'jasny') + ': ' + x));
  }
  test('domyślny akcent to bordo, a jego tokeny zgadzają się z wyliczeniem palety (obrys przycisku tylko w trybie ciemnym)', !rozjazd.length, rozjazd.slice(0, 4).join(' | '));
  await ctx.close();

  sekcja('Ograniczenie ruchu');
  ({ ctx, page } = await kontekst(browser, { reducedMotion: 'reduce' }));
  await proto(page, { query: 'pokaz=11', hash: '13C' });
  await page.waitForTimeout(300);
  const anim = await page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running').length);
  test('przy „Ogranicz ruch” nie biegnie żadna animacja (wariant 13C)', anim === 0, 'animacji: ' + anim);
  await ctx.close();

  sekcja('Cele dotyku');
  ({ ctx, page } = await kontekst(browser));
  const male = [];
  for (const q of ['dane=przyklad', 'pokaz=7', 'pokaz=9', 'pokaz=5', 'pokaz=11', 'pokaz=19', 'pokaz=17', 'pokaz=15']) {
    await proto(page, { query: q });
    const m = await page.evaluate(() => [...document.querySelectorAll('#app button, #app a, #app label[role="button"]')].map((e) => { const r = e.getBoundingClientRect(); return { t: (e.getAttribute('aria-label') || e.textContent).trim().slice(0, 24), w: r.width, h: r.height }; }).filter((r) => r.w > 0 && (r.w < 43.5 || r.h < 43.5)));
    m.forEach((x) => male.push(q + ': ' + x.t + ' ' + Math.round(x.w) + '×' + Math.round(x.h)));
  }
  test('żaden cel dotyku nie jest mniejszy niż 44 × 44 px', !male.length, male.slice(0, 5).join(' | '));
  test('prototyp: brak błędów w konsoli', !bledyKonsoli.length, bledyKonsoli.slice(0, 3).join(' | '));
  await ctx.close();

  sekcja('Design mapa');
  bledyKonsoli = [];
  ({ ctx, page } = await kontekst(browser, { viewport: { width: 1500, height: 1000 }, hasTouch: false }));
  await page.goto(MAPA); await page.evaluate(() => { try { localStorage.clear(); } catch (e) {} }); await page.goto(MAPA + '#2D-10D');
  await page.waitForFunction(() => window.DECYZJE && document.querySelector('#podglad .scr'));
  const ile = await page.evaluate(() => document.querySelectorAll('.panel .var').length);
  for (let k = 0; k < ile; k++) { await page.evaluate((k) => document.querySelectorAll('.panel .var')[k].click(), k); await page.waitForTimeout(25); }
  test(`wszystkie ${ile} wariantów przełącza się bez błędów`, ile === 67 && !bledyKonsoli.length, bledyKonsoli.slice(0, 3).join(' | '));
  await page.evaluate(() => document.querySelector('.panel .var[data-nr="1"][data-k="B"]').click());
  const kod = await page.evaluate(() => ({ kod: document.querySelector('#kod [data-kod]').textContent, link: document.querySelector('#kod [data-proto]').getAttribute('href') }));
  test('kod wyboru przy 1B niesie akcent i oba tła', /P#7C3AED\/#09080C\/#FFFFFF$/.test(kod.kod) && /-P7C3AED-T09080C-JFFFFFF$/.test(kod.link), JSON.stringify(kod));
  await page.evaluate(() => document.querySelector('.panel .var[data-nr="1"][data-k="A"]').click());
  const kodA = await page.evaluate(() => document.querySelector('#kod [data-kod]').textContent);
  const opisA = await page.evaluate(() => ({ roznice: document.querySelector('#kod [data-roznice]').textContent, stan: document.querySelector('#d1 .dec-stan').textContent }));
  await page.evaluate(() => document.querySelector('#d1 .paleta [data-akcent="#E11D48"]').click());
  const kodKarmin = await page.evaluate(() => ({ kod: document.querySelector('#kod [data-kod]').textContent, link: document.querySelector('#kod [data-proto]').getAttribute('href'), roznice: document.querySelector('#kod [data-roznice]').textContent, stan: document.querySelector('#d1 .dec-stan').textContent, akcent: getComputedStyle(document.querySelector('#podglad')).getPropertyValue('--accent').trim() }));
  test('kod wyboru przy 1A niesie odcień akcentu: domyślnie bordo, a inny odcień jest opisany jako porównanie', /P#9F1239$/.test(kodA) && !/akcent/.test(opisA.roznice) && opisA.stan === 'ustalone: A, bordo' && /P#E11D48$/.test(kodKarmin.kod) && /-PE11D48$/.test(kodKarmin.link) && /akcent karmin #E11D48 zamiast bordo/.test(kodKarmin.roznice) && kodKarmin.stan === 'porównujesz: karmin #E11D48 (ustalone: bordo)' && kodKarmin.akcent === '#E11D48', JSON.stringify({ kodA, opisA, kodKarmin }));
  await page.evaluate(() => document.querySelector('[data-rek]').click());
  const wyj = await page.evaluate(() => ({ kod: document.querySelector('#kod [data-kod]').textContent, roznice: document.querySelector('#kod [data-roznice]').textContent, nadpisany: !!document.querySelector('#podglad').style.getPropertyValue('--accent'), ust: Makieta.USTALONE, stany: Object.keys(Makieta.USTALONE).map((n) => document.querySelector('#d' + n + ' .dec-stan').textContent), znaczki: document.querySelectorAll('.panel .ustm').length, licznik: document.querySelector('[data-licznik]').textContent }));
  const ustOk = Object.keys(wyj.ust).every((n) => new RegExp('(^| )' + n + wyj.ust[n] + '( |$)').test(wyj.kod)) && wyj.stany.every((t) => /^ustalone: [A-D]/.test(t)) && wyj.znaczki === Object.keys(wyj.ust).length && wyj.licznik.startsWith('Ustalone: ' + Object.keys(wyj.ust).length + ' z 20');
  // Od 17.12.2026 ustalony jest komplet 20 decyzji; kod wyboru po przywróceniu to dokładnie te ustalenia.
  const KOD_USTALONY = '1A 2C 3C 4A 5D 6C 7D 8B 9C 10A 11D 12A 13B 14B 15B 16C 17B 18B 19A 20B P#9F1239';
  test('„Przywróć ustalenia” wraca do kompletu decyzji właściciela i bordo', wyj.kod === KOD_USTALONY && !wyj.nadpisany && wyj.roznice === 'komplet Twoich ustaleń' && Object.keys(wyj.ust).length === 20 && ustOk, JSON.stringify(wyj));
  // Mapa zapisana przed wyborem bordo trzymała domyślny wtedy karmin. Taki zapis nie może przesłonić wyboru właściciela,
  // ale odcień ustawiony już po zmianie (zapis w wersji 2) ma zostać po odświeżeniu.
  const zZapisu = async (zapis) => { await page.evaluate((z) => localStorage.setItem('etap1-design-mapa-v1', JSON.stringify(z)), zapis); await page.goto('about:blank'); await page.goto(MAPA); await page.waitForFunction(() => window.DECYZJE && document.querySelector('#podglad .scr')); return page.evaluate(() => document.querySelector('#kod [data-kod]').textContent); };
  const poStarym = await zZapisu({ v: { 1: 'A', 7: 'A' }, widziane: { 7: true }, akcentA: '#E11D48' });
  const poNowym = await zZapisu({ wersja: 2, v: { 1: 'A', 7: 'A' }, widziane: { 7: true }, akcentA: '#E11D48' });
  test('zapis mapy sprzed ustaleń nie przesłania ich ani bordo, a odcień z zapisu w wersji 2 zostaje', poStarym === KOD_USTALONY && poNowym === KOD_USTALONY.replace('#9F1239', '#E11D48'), JSON.stringify({ poStarym, poNowym }));
  // Decyzja ustalona po dacie zapisu wraca do ustalonego wariantu (zapis znał tylko ustalenie 1A).
  // Wariant przełączony już po ustaleniu kompletu zostaje jako porównanie i jest tak opisany.
  const przedUstaleniem = await zZapisu({ wersja: 2, ust: { 1: 'A' }, v: { 1: 'A', 2: 'B', 7: 'A' }, widziane: {}, akcentA: '#9F1239' });
  const poUstaleniu = await zZapisu({ wersja: 2, ust: wyj.ust, v: Object.assign({}, wyj.ust, { 2: 'B', 7: 'A' }), widziane: {}, akcentA: '#9F1239' });
  const stan2 = await page.evaluate(() => [document.querySelector('#d2 .dec-stan').textContent, document.querySelector('#d7 .dec-stan').textContent, document.querySelector('#kod [data-roznice]').textContent]);
  test('nowe ustalenie nadpisuje wcześniejszy zapis tej decyzji, a późniejsze porównanie zostaje i jest opisane', przedUstaleniem === KOD_USTALONY && /\b2B\b/.test(poUstaleniu) && /\b7A\b/.test(poUstaleniu) && stan2[0] === 'porównujesz: B (ustalone: C)' && stan2[1] === 'porównujesz: A (ustalone: D)' && stan2[2] === 'zmienione względem ustaleń: 2B, 7A', JSON.stringify({ przedUstaleniem, poUstaleniu, stan2 }));
  await page.evaluate(() => { try { localStorage.clear(); } catch (e) {} }); await page.goto('about:blank'); await page.goto(MAPA + '#2D-10D');
  await page.waitForFunction(() => window.DECYZJE && document.querySelector('#podglad .scr'));
  const tony = await page.evaluate(() => { const w = [...document.querySelectorAll('#d10 .tony tbody tr')].pop(); return w ? w.textContent : ''; });
  test('tabela tonów bierze tekst powrotu z makiety', /Dwa dni od ostatniej wizyty/.test(tony) && /Poniedziałek i wtorek wypadły/.test(tony), tony.slice(0, 160));
  await ctx.close();
  ({ ctx, page } = await kontekst(browser));
  await page.goto(MAPA); await page.evaluate(() => { try { localStorage.clear(); } catch (e) {} }); await page.goto(MAPA + '#1B');
  await page.waitForFunction(() => window.DECYZJE && document.querySelector('#podglad .scr'));
  for (let k = 0; k < 20; k++) { const n = await page.evaluate(() => document.querySelectorAll('#dock .dock-vars button').length); for (let j = 0; j < n; j++) { await page.evaluate((j) => document.querySelectorAll('#dock .dock-vars button')[j].click(), j); await page.waitForTimeout(20); } await page.click('#dock [data-d="1"]'); }
  await page.click('#dock [data-d="opis"]');
  const dok = await page.evaluate(() => { const d = document.querySelector('#dock'); return { sw: d.scrollWidth, cw: d.clientWidth, skala: Number(getComputedStyle(document.documentElement).getPropertyValue('--s')) }; });
  test('dok na telefonie: bez przewijania w poziomie, a opis nie zmniejsza podglądu', dok.sw <= dok.cw && dok.skala > .6, JSON.stringify(dok));
  await page.click('#dock [data-d="pelny"]');
  const pelny = await page.evaluate(() => { const a = document.querySelector('#podglad').getBoundingClientRect(); return { dol: Math.round(a.bottom), szer: Math.round(a.width), okno: innerHeight }; });
  test('pełny ekran mieści się w oknie i ma skalę 1:1', pelny.dol <= pelny.okno && pelny.szer === 440, JSON.stringify(pelny));
  test('design mapa: brak błędów w konsoli', !bledyKonsoli.length, bledyKonsoli.slice(0, 3).join(' | '));
  await ctx.close();

  await browser.close();
  const zleW = wyniki.filter((w) => !w.ok);
  console.log(`\n${wyniki.length - zleW.length} z ${wyniki.length} sprawdzeń w porządku.` + (zleW.length ? ' Nie przeszły: ' + zleW.map((w) => w.nazwa).join('; ') : ''));
  process.exit(zleW.length ? 1 : 0);
})().catch((e) => {
  console.error(`\nTest przerwany w sekcji „${sekcjaTeraz}”, po sprawdzeniu: ${wyniki.length ? wyniki[wyniki.length - 1].nazwa : '(żadnym)'}`);
  console.error(e);
  process.exit(2);
});
