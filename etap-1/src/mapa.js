/* Design mapa: panel decyzji, dok na telefonie, panel palety i kod wyboru. */
(function () {
  'use strict';
  var D = window.DECYZJE, GRUPY = window.GRUPY, REK = Makieta.REKOMENDACJA;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var KLUCZ = 'etap1-design-mapa-v1';
  var EKRANY = [['dzis', 'Dziś'], ['sesja', 'Ćwiczenie'], ['regularnosc', 'Regularność'], ['po', 'Po wizycie'], ['powrot', 'Powrót']];
  var DANE = [['przyklad', 'Dane przykładowe'], ['start', 'Dzień pierwszy']];
  var stan = { v: Object.assign({}, REK), widziane: {}, pal: { akcent: '#7C3AED', tloDark: '#09080C', tloLight: '#FFFFFF' }, i: 0, opis: false };

  try { var z = JSON.parse(localStorage.getItem(KLUCZ)); if (z && z.v) { Object.assign(stan.v, z.v); stan.widziane = z.widziane || {}; Object.assign(stan.pal, z.pal || {}); } } catch (e) {}
  (function zHasha() {
    decodeURIComponent(location.hash.slice(1)).split(/[-\s]+/).forEach(function (c) {
      var m = /^(\d{1,2})([A-D])$/.exec(c); if (m && REK[m[1]]) stan.v[m[1]] = m[2];
      var p = /^P([0-9A-Fa-f]{6})$/.exec(c); if (p) stan.pal.akcent = '#' + p[1].toUpperCase();
      var tl = /^T([0-9A-Fa-f]{6})$/.exec(c); if (tl) stan.pal.tloDark = '#' + tl[1].toUpperCase();
    });
  })();

  var podglad = $('#podglad'), api = Makieta.mount(podglad, { tryb: 'mapa', v: stan.v, dane: 'przyklad' });
  var mql = window.matchMedia('(prefers-color-scheme: light)'), wask = window.matchMedia('(max-width: 899px)');

  function tryb() { return stan.v[2] === 'B' ? 'light' : stan.v[2] === 'C' ? (mql.matches ? 'light' : 'dark') : 'dark'; }
  function tlo() { return tryb() === 'light' ? stan.pal.tloLight : stan.pal.tloDark; }
  function zapisz() { try { localStorage.setItem(KLUCZ, JSON.stringify({ v: stan.v, widziane: stan.widziane, pal: stan.pal })); } catch (e) {} }
  function paleta() { api.paleta(stan.v[1] === 'B' ? Paleta.z(stan.pal.akcent, tlo(), tryb()) : null); }
  function numery() { return D.map(function (d) { return d.nr; }).sort(function (a, b) { return a - b; }); }
  function kod(sep) {
    sep = sep || ' ';
    var t = numery().map(function (n) { return n + stan.v[n]; }).join(sep);
    if (stan.v[1] === 'B') t += sep + (sep === ' ' ? 'P' + stan.pal.akcent + '/' + tlo() : 'P' + stan.pal.akcent.slice(1) + '-T' + stan.pal.tloDark.slice(1));
    return t;
  }
  function roznice() { return numery().filter(function (n) { return stan.v[n] !== REK[n]; }); }
  function decyzja(nr) { return D.filter(function (d) { return d.nr === Number(nr); })[0]; }

  /* ---------- HTML ---------- */
  function paletaHTML() {
    return '<div class="paleta" hidden><div class="pal-row"><label class="pal-pole">Akcent<span class="pal-in"><input type="color" data-pal="akcent" aria-label="Kolor akcentu"><input type="text" data-palt="akcent" maxlength="7" aria-label="Kod koloru akcentu" autocomplete="off" spellcheck="false"></span></label><label class="pal-pole">Tło<span class="pal-in"><input type="color" data-pal="tlo" aria-label="Kolor tła"><input type="text" data-palt="tlo" maxlength="7" aria-label="Kod koloru tła" autocomplete="off" spellcheck="false"></span></label></div>' +
      '<div class="pal-pre" role="group" aria-label="Gotowe odcienie fioletu">' + ['#7C3AED', '#8B5CF6', '#6D28D9', '#A855F7', '#5B21B6', '#9333EA', '#4F46E5'].map(function (c) { return '<button style="background:' + c + '" data-akcent="' + c + '" aria-label="Akcent ' + c + '"></button>'; }).join('') + '</div><dl class="pal-wyn"></dl></div>';
  }
  function tonyHTML(d) {
    return '<div class="tony-wrap"><table class="tony"><thead><tr><th>Sytuacja</th><th>A</th><th>B</th><th>C</th></tr></thead><tbody>' + d.tony.map(function (t) { return '<tr><th>' + t.kiedy + '</th><td>' + t.A + '</td><td>' + t.B + '</td><td>' + t.C + '</td></tr>'; }).join('') + '</tbody></table></div>';
  }
  function trescHTML(d) {
    return (d.nr === 1 ? paletaHTML() : '') +
      '<details' + (stan.opis && wask.matches ? ' open' : '') + '><summary>Za i przeciw</summary><dl class="zp">' + d.warianty.map(function (x) { return '<dt>' + x.k + '</dt><dd><span><b>Za:</b> ' + x.za + '</span><span><b>Przeciw:</b> ' + x.przeciw + '</span></dd>'; }).join('') + '</dl>' + (d.tony ? tonyHTML(d) : '') + '</details>' +
      '<p class="dec-why"><b>Rekomenduję ' + d.rek + '.</b> ' + d.dlaczego + '</p>' + (d.uwaga ? '<p class="dec-note">' + d.uwaga + '</p>' : '') +
      '<p class="dec-src">Podstawa: ' + d.sila.toLowerCase() + '.' + (d.zrodla.length ? ' Źródła: ' + d.zrodla.map(function (s) { return '<a href="' + s.u + '" target="_blank" rel="noopener">' + s.t + '</a>'; }).join(', ') + '.' : '') + '</p>';
  }
  function kartaHTML(d) {
    return '<article class="dec" id="d' + d.nr + '" data-nr="' + d.nr + '"><div class="dec-head"><span class="dec-nr">' + d.nr + '</span><div><h3>' + d.tytul + '</h3><p>' + d.pyt + '</p></div><span class="dec-stan"></span></div>' +
      '<div class="vars" role="radiogroup" aria-label="' + d.tytul + '">' + d.warianty.map(function (x) {
        return '<button class="var" role="radio" aria-checked="false" data-nr="' + d.nr + '" data-k="' + x.k + '"><span class="var-k">' + x.k + '</span><span class="var-t"><b>' + x.nazwa + '</b>' + (x.k === d.rek ? '<span class="rekm">★ rekomendacja</span>' : '') + '<small>' + x.opis + '</small></span></button>';
      }).join('') + '</div>' + trescHTML(d) + '</article>';
  }
  function kodHTML() {
    return '<label><span>Kod wyboru</span><span data-roznice></span></label><output data-kod aria-live="polite"></output><button class="mbtn primary" data-kopiuj>Kopiuj</button><a class="mbtn" data-proto target="_blank" rel="noopener">Prototyp z tym wyborem</a>';
  }
  function rysujPanel() {
    var h = '<div class="zamknij-liste"><button class="mbtn" data-zamknij>Wróć do podglądu</button></div>' +
      '<header class="panel-head"><h1>Design mapa</h1><p>Dwadzieścia decyzji o wyglądzie i działaniu aplikacji. Wybierz wariant, a podgląd zmieni się od razu. Na starcie zaznaczone są moje rekomendacje.</p><p>Na końcu skopiuj kod wyboru i wklej mi go w rozmowie. Podgląd jest klikalny: możesz w nim zapisać serię, otworzyć film albo zmienić kartę.</p>' +
      '<div class="head-actions"><button class="mbtn" data-rek>Przywróć rekomendacje</button><span class="licznik" data-licznik></span></div><div class="kod kod-m" style="position:static;border:0;padding:12px 0 0;background:none">' + kodHTML() + '</div></header>';
    GRUPY.forEach(function (g) {
      h += '<h2 class="grupa-t">' + g + '</h2>' + D.filter(function (d) { return d.grupa === g; }).map(kartaHTML).join('');
    });
    $('#panel').innerHTML = h;
    $('#kod').innerHTML = kodHTML();
  }
  function rysujDock() {
    var d = D[stan.i], w = stan.v[d.nr];
    $('#dock').innerHTML = '<div class="dock-nav"><button data-d="-1" aria-label="Poprzednia decyzja">‹</button><button class="dock-t" data-d="lista"><span>' + d.nr + '. ' + d.tytul + '</span><small>' + (stan.i + 1) + ' z ' + D.length + ', dotknij po listę i kod</small></button><button data-d="1" aria-label="Następna decyzja">›</button></div>' +
      '<div class="dock-vars" role="radiogroup" aria-label="' + d.tytul + '">' + d.warianty.map(function (x) { return '<button role="radio" aria-checked="' + (x.k === w) + '"' + (x.k === d.rek ? ' class="rek"' : '') + ' data-nr="' + d.nr + '" data-k="' + x.k + '"><b>' + x.k + '</b>' + x.krotko + '</button>'; }).join('') + '</div>' +
      '<div class="dock-akcje"><button class="mbtn" data-d="opis">' + (stan.opis ? 'Zwiń opis' : 'Za i przeciw') + '</button><button class="mbtn" data-d="pelny">Pełny ekran</button><button class="mbtn primary" data-d="lista">Kod wyboru</button></div>' +
      '<div class="dock-opis"' + (stan.opis ? '' : ' hidden') + '><div class="dec" data-nr="' + d.nr + '"><p style="margin:6px 0 0"><b>' + w + '. ' + d.warianty.filter(function (x) { return x.k === w; })[0].nazwa + '.</b> ' + d.warianty.filter(function (x) { return x.k === w; })[0].opis + '</p>' + trescHTML(d) + '</div></div>';
    odswiezPalete();
    requestAnimationFrame(skala);
  }
  function seg() {
    $$('[data-seg="ekran"]').forEach(function (s) { s.innerHTML = EKRANY.map(function (e) { return '<button data-ekran="' + e[0] + '" aria-pressed="false">' + e[1] + '</button>'; }).join(''); });
    $$('[data-seg="dane"]').forEach(function (s) { s.innerHTML = DANE.map(function (e) { return '<button data-dane="' + e[0] + '" aria-pressed="false">' + e[1] + '</button>'; }).join(''); });
  }

  /* ---------- odświeżanie ---------- */
  function odswiezPalete() {
    var t = tryb(), bg = tlo(), tok = Paleta.z(stan.pal.akcent, bg, t), tekst = t === 'light' ? '#0A090D' : '#FFFFFF';
    var fmt = function (r) { return r.toFixed(1).replace('.', ',') + ' : 1'; };
    var wiersze = [
      ['Napis na głównym przycisku', Paleta.kontrast(tok['--on-accent'], tok['--accent']), 4.5],
      ['Tekst w kolorze akcentu' + (tok['--accent-text'] !== tok['--accent'] ? ', dociągnięty do ' + tok['--accent-text'] : ''), Paleta.kontrast(tok['--accent-text'], tok['--surface2']), 4.5],
      ['Kratka pełna obok pustej' + (tok['--fill'] !== tok['--accent'] ? ', dociągnięta do ' + tok['--fill'] : ''), Paleta.kontrast(tok['--fill'], tok['--cell']), 3],
      ['Zwykły tekst na tle', Paleta.kontrast(tekst, bg), 4.5]
    ];
    $$('.paleta').forEach(function (p) {
      p.hidden = stan.v[1] !== 'B';
      $('[data-pal="akcent"]', p).value = stan.pal.akcent; $('[data-pal="tlo"]', p).value = bg;
      var a = $('[data-palt="akcent"]', p), b = $('[data-palt="tlo"]', p);
      if (document.activeElement !== a) a.value = stan.pal.akcent; if (document.activeElement !== b) b.value = bg;
      $('.pal-wyn', p).innerHTML = wiersze.map(function (w) { var ok = w[1] >= w[2]; return '<div class="' + (ok ? 'dobrze' : 'zle') + '"><dt>' + w[0] + '</dt><dd>' + fmt(w[1]) + (ok ? ', w normie' : ', za mało, potrzeba ' + String(w[2]).replace('.', ',') + ' : 1') + '</dd></div>'; }).join('');
    });
  }
  function odswiez() {
    $$('.var, .dock-vars button').forEach(function (b) { b.setAttribute('aria-checked', String(stan.v[b.dataset.nr] === b.dataset.k)); });
    $$('.panel .dec').forEach(function (c) {
      var nr = c.dataset.nr, d = decyzja(nr), s = $('.dec-stan', c);
      c.classList.toggle('akt', D[stan.i].nr === Number(nr));
      s.textContent = stan.v[nr] !== d.rek ? 'Twój wybór: ' + stan.v[nr] : stan.widziane[nr] ? 'przejrzane' : '';
      s.classList.toggle('ok', stan.v[nr] !== d.rek);
    });
    var r = roznice(), k = kod(' ');
    $$('[data-kod]').forEach(function (o) { o.textContent = k; });
    $$('[data-roznice]').forEach(function (o) { o.textContent = r.length ? 'zmienione względem rekomendacji: ' + r.map(function (n) { return n + stan.v[n]; }).join(', ') : 'same rekomendacje'; });
    $$('[data-proto]').forEach(function (a) { a.href = 'prototyp.html#' + kod('-'); });
    $$('[data-licznik]').forEach(function (o) { o.textContent = 'Przejrzane: ' + Object.keys(stan.widziane).length + ' z ' + D.length; });
    odswiezPalete();
    zapisz();
  }
  function odswiezSeg(S) {
    var e = S.screen === 'powrot' || S.powrot ? 'powrot' : S.screen;
    $$('[data-ekran]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.ekran === e)); });
    $$('[data-dane]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.dane === S.dane)); });
  }
  function skala() {
    var st = $('.stage'), s, rect = st.getBoundingClientRect();
    if (document.body.classList.contains('pelny')) s = 1;
    else if (wask.matches) { var g = $('.ekrany-m').offsetHeight; s = Math.min((rect.width - 16) / 440, (rect.height - g - 22) / 956); }
    else { var b = $('.stage-bar').offsetHeight; s = Math.min(1, (rect.height - b - 50) / 980, (rect.width - 32) / 464); }
    document.documentElement.style.setProperty('--s', String(Math.max(.3, s)));
    document.documentElement.style.setProperty('--dock', (wask.matches && !document.body.classList.contains('pelny') ? $('#dock').offsetHeight : 0) + 'px');
  }

  /* ---------- akcje ---------- */
  function wybierz(nr, k) {
    stan.v[nr] = k; stan.widziane[nr] = true; stan.i = D.indexOf(decyzja(nr));
    api.state.v[nr] = k; paleta(); api.pokaz(Number(nr));
    if (wask.matches) rysujDock();
    odswiez();
  }
  function pokaz(nr) { stan.i = D.indexOf(decyzja(nr)); stan.widziane[nr] = true; api.pokaz(Number(nr)); odswiez(); }
  function kopiuj() {
    var t = kod(' '), ok = function () { var n = document.createElement('div'); n.className = 'kopia-ok'; n.setAttribute('role', 'status'); n.textContent = 'Skopiowano kod wyboru'; document.body.appendChild(n); setTimeout(function () { n.remove(); }, 1800); };
    try { navigator.clipboard.writeText(t).then(ok, zaznacz); } catch (e) { zaznacz(); }
    function zaznacz() { var o = $('[data-kod]'), r = document.createRange(); r.selectNodeContents(o); var s = getSelection(); s.removeAllRanges(); s.addRange(r); }
  }
  document.addEventListener('click', function (ev) {
    var t = ev.target, b;
    if ((b = t.closest('.var, .dock-vars button'))) return wybierz(b.dataset.nr, b.dataset.k);
    if ((b = t.closest('[data-ekran]'))) { api.ekran(b.dataset.ekran); return; }
    if ((b = t.closest('[data-dane]'))) { api.dane(b.dataset.dane); return; }
    if (t.closest('[data-kopiuj]')) return kopiuj();
    if (t.closest('[data-rek]')) { stan.v = Object.assign({}, REK); api.setAll(stan.v); paleta(); if (wask.matches) rysujDock(); return odswiez(); }
    if (t.closest('[data-zamknij]')) { document.body.classList.remove('lista'); return; }
    if ((b = t.closest('[data-akcent]'))) { stan.pal.akcent = b.dataset.akcent; paleta(); return odswiez(); }
    if ((b = t.closest('[data-d]'))) {
      var a = b.dataset.d;
      if (a === 'lista') { document.body.classList.add('lista'); $('#panel').scrollTop = 0; }
      else if (a === 'opis') { stan.opis = !stan.opis; rysujDock(); odswiez(); }
      else if (a === 'pelny') { document.body.classList.add('pelny'); skala(); }
      else { stan.i = (stan.i + Number(a) + D.length) % D.length; stan.widziane[D[stan.i].nr] = true; api.pokaz(D[stan.i].nr); rysujDock(); odswiez(); }
      return;
    }
    if (t.closest('#pelny-wroc')) { document.body.classList.remove('pelny'); skala(); return; }
    if ((b = t.closest('.panel .dec')) && !t.closest('a, input, summary, .paleta')) { pokaz(b.dataset.nr); if (wask.matches) { document.body.classList.remove('lista'); rysujDock(); } }
  });
  document.addEventListener('toggle', function (ev) { var c = ev.target.closest && ev.target.closest('.dec'); if (c && ev.target.open) { stan.widziane[c.dataset.nr] = true; odswiez(); } }, true);
  document.addEventListener('input', function (ev) {
    var t = ev.target, pole = t.dataset.pal || t.dataset.palt; if (!pole) return;
    var val = t.value.trim(); if (!/^#[0-9A-Fa-f]{6}$/.test(val)) return;
    val = val.toUpperCase();
    if (pole === 'akcent') stan.pal.akcent = val; else if (tryb() === 'light') stan.pal.tloLight = val; else stan.pal.tloDark = val;
    paleta(); odswiez();
  });
  api.onChange(odswiezSeg);
  mql.addEventListener('change', function () { paleta(); api.render(); odswiez(); });
  wask.addEventListener('change', function () { document.body.classList.remove('lista', 'pelny'); rysujDock(); skala(); });
  window.addEventListener('resize', skala);
  if (window.ResizeObserver) new ResizeObserver(skala).observe($('#dock'));

  seg(); rysujPanel(); rysujDock(); paleta(); api.pokaz(D[stan.i].nr); odswiez(); skala();
  document.fonts && document.fonts.ready && document.fonts.ready.then(skala);
})();
