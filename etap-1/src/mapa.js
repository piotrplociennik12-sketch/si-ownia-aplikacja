/* Design mapa: panel decyzji, dok na telefonie, panel palety i kod wyboru. */
(function () {
  'use strict';
  /* UST: decyzje już podjęte przez właściciela; WYJ: stan wyjściowy, czyli rekomendacje z nałożonymi ustaleniami. */
  var D = window.DECYZJE, GRUPY = window.GRUPY, UST = Makieta.USTALONE, WYJ = Makieta.WYJSCIOWE;
  var KOMPLET = Object.keys(UST).length === D.length;   /* wszystkie decyzje podjęte: mapa służy już tylko do porównań */
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var KLUCZ = 'etap1-design-mapa-v1';
  var EKRANY = [['dzis', 'Dziś'], ['sesja', 'Ćwiczenie'], ['regularnosc', 'Regularność'], ['po', 'Po wizycie'], ['powrot', 'Powrót']];
  var DANE = [['przyklad', 'Dane przykładowe'], ['start', 'Dzień pierwszy']];
  var HEX = /^#[0-9A-Fa-f]{6}$/;
  /* Odcienie: w kierunku A pierwsze jest bordo wybrane przez właściciela, dalej czerwienie do porównania (od burgunda po jasny
     karmin) i poprzedni żółty; w kierunku B fiolety. */
  var ODCIENIE = {
    A: [['#9F1239', 'Bordo'], ['#881337', 'Burgund'], ['#BE123C', 'Malina'], ['#E11D48', 'Karmin'], ['#D7263D', 'Amarant'], ['#DC2626', 'Czerwień'], ['#F43F5E', 'Jasny karmin'], ['#FFD21F', 'Żółty, poprzedni']],
    B: [['#7C3AED', 'Fiolet'], ['#8B5CF6', 'Jasny fiolet'], ['#6D28D9', 'Ciemny fiolet'], ['#A855F7', 'Purpura'], ['#5B21B6', 'Głęboki fiolet'], ['#9333EA', 'Ametyst'], ['#4F46E5', 'Indygo']]
  };
  var stan = { v: Object.assign({}, WYJ), widziane: {}, pal: { akcent: '#7C3AED', tloDark: '#09080C', tloLight: '#FFFFFF' }, akcentA: Makieta.AKCENT_A, i: 0, opis: false };

  /* Wczytanie zapisanego wyboru i kodu z adresu. Litery spoza zakresu decyzji są pomijane. Odcień akcentu jest czytany tylko
     z zapisu w wersji 2: starszy zapis trzymał domyślny wtedy karmin i przesłoniłby bordo wybrane 16.12.2026.
     Decyzja ustalona po dacie zapisu wraca do ustalonego wariantu; zapis pamięta, które ustalenia już widział. */
  try {
    var z = JSON.parse(localStorage.getItem(KLUCZ));
    if (z && z.v) { Object.assign(stan.v, Makieta.czyste(z.v)); stan.widziane = z.widziane || {}; ['akcent', 'tloDark', 'tloLight'].forEach(function (k) { if (z.pal && HEX.test(z.pal[k])) stan.pal[k] = z.pal[k].toUpperCase(); }); if (z.wersja >= 2 && HEX.test(z.akcentA)) stan.akcentA = z.akcentA.toUpperCase();
      Object.keys(UST).forEach(function (n) { if (!z.ust || z.ust[n] !== UST[n]) stan.v[n] = UST[n]; }); }
  } catch (e) {}
  (function zHasha() {
    var v = {}, akc = null;
    decodeURIComponent(location.hash.slice(1)).split(/[-\s]+/).forEach(function (c) {
      var m = /^(\d{1,2})([A-D])$/.exec(c); if (m) v[m[1]] = m[2];
      var p = /^P([0-9A-Fa-f]{6})$/.exec(c); if (p) akc = '#' + p[1].toUpperCase();
      var tl = /^T([0-9A-Fa-f]{6})$/.exec(c); if (tl) stan.pal.tloDark = '#' + tl[1].toUpperCase();
      var j = /^J([0-9A-Fa-f]{6})$/.exec(c); if (j) stan.pal.tloLight = '#' + j[1].toUpperCase();
    });
    Object.assign(stan.v, Makieta.czyste(v));
    /* Litera P niesie akcent kierunku, który jest w kodzie: w 1B akcent marki, w 1A odcień czerwieni. */
    if (akc) { if (stan.v[1] === 'B') stan.pal.akcent = akc; else stan.akcentA = akc; }
  })();

  /* Tabela tonów (decyzja 10): wiersz o powrocie pochodzi z tych samych tekstów, które pokazuje makieta. */
  (function () {
    var d = D.filter(function (x) { return x.nr === 10; })[0], t = Makieta.tonyPowrotu();
    if (d && d.tony) d.tony.forEach(function (w) { if (w.zMakiety) ['A', 'B', 'C'].forEach(function (k) { w[k] = [t[k].cel, t[k].fakt, t[k].dalej].join(' '); }); });
  })();

  var podglad = $('#podglad'), api = Makieta.mount(podglad, { tryb: 'mapa', v: stan.v, dane: 'przyklad' });
  var mql = window.matchMedia('(prefers-color-scheme: light)'), wask = window.matchMedia('(max-width: 899px)');

  function tryb() { return api.trybKoloru(); }
  function tlo() { return tryb() === 'light' ? stan.pal.tloLight : stan.pal.tloDark; }
  function zapisz() { try { localStorage.setItem(KLUCZ, JSON.stringify({ wersja: 2, ust: UST, v: stan.v, widziane: stan.widziane, pal: stan.pal, akcentA: stan.akcentA })); } catch (e) {} }
  function paleta() { api.state.akcentA = stan.v[1] === 'A' ? stan.akcentA : null; api.paleta(stan.v[1] === 'B' ? stan.pal : null); }
  function numery() { return D.map(function (d) { return d.nr; }).sort(function (a, b) { return a - b; }); }
  /* Kod wyboru: decyzje i kolory. Przy kierunku 1A akcent (P), przy 1B akcent oraz oba tła (P/ciemne/jasne). */
  function kod(sep) {
    sep = sep || ' ';
    var t = numery().map(function (n) { return n + stan.v[n]; }).join(sep), p = stan.pal;
    if (stan.v[1] === 'B') t += sep + (sep === ' ' ? 'P' + p.akcent + '/' + p.tloDark + '/' + p.tloLight : 'P' + p.akcent.slice(1) + '-T' + p.tloDark.slice(1) + '-J' + p.tloLight.slice(1));
    if (stan.v[1] === 'A') t += sep + 'P' + (sep === ' ' ? stan.akcentA : stan.akcentA.slice(1));
    return t;
  }
  function roznice() { return numery().filter(function (n) { return stan.v[n] !== WYJ[n]; }); }
  /* Krótki opis ustaleń do nagłówka, np. „1A z akcentem bordo, 2C”. */
  function ustaloneTekst() { return Object.keys(UST).map(Number).sort(function (a, b) { return a - b; }).map(function (n) { return n + UST[n] + (n === 1 && UST[1] === 'A' ? ' z akcentem bordo' : ''); }).join(', '); }
  function nazwaOdcienia() { var o = ODCIENIE.A.filter(function (x) { return x[0] === stan.akcentA; })[0]; return o ? o[1].toLowerCase() + ' ' + stan.akcentA : stan.akcentA; }
  function decyzja(nr) { return D.filter(function (d) { return d.nr === Number(nr); })[0]; }

  /* ---------- HTML ---------- */
  function paletaHTML() {
    return '<div class="paleta" hidden><div class="pal-row"><label class="pal-pole"><span data-akc-lab>Akcent</span><span class="pal-in"><input type="color" data-pal="akcent" aria-label="Kolor akcentu"><input type="text" data-palt="akcent" maxlength="7" aria-label="Kod koloru akcentu" autocomplete="off" spellcheck="false"></span></label><label class="pal-pole" data-pole-tlo><span data-tlo-lab>Tło</span><span class="pal-in"><input type="color" data-pal="tlo" aria-label="Kolor tła"><input type="text" data-palt="tlo" maxlength="7" aria-label="Kod koloru tła" autocomplete="off" spellcheck="false"></span></label></div>' +
      '<div class="pal-pre" role="group" aria-label="Gotowe odcienie"></div><p class="pal-wyb" data-wybrany></p><dl class="pal-wyn"></dl><p class="pal-uw"></p></div>';
  }
  function tonyHTML(d) {
    return '<div class="tony-wrap"><table class="tony"><thead><tr><th>Sytuacja</th><th>A</th><th>B</th><th>C</th></tr></thead><tbody>' + d.tony.map(function (t) { return '<tr><th>' + t.kiedy + '</th><td>' + t.A + '</td><td>' + t.B + '</td><td>' + t.C + '</td></tr>'; }).join('') + '</tbody></table></div>';
  }
  function trescHTML(d) {
    return (d.nr === 1 ? paletaHTML() : '') +
      '<details' + (stan.opis && wask.matches ? ' open' : '') + '><summary>Za i przeciw</summary><dl class="zp">' + d.warianty.map(function (x) { return '<dt>' + x.k + '</dt><dd><span><b>Za:</b> ' + x.za + '</span><span><b>Przeciw:</b> ' + x.przeciw + '</span></dd>'; }).join('') + '</dl>' + (d.tony ? tonyHTML(d) : '') + '</details>' +
      '<p class="dec-why"><b>Rekomenduję ' + d.rek + '.</b> ' + d.dlaczego + '</p>' + (d.uwaga ? '<p class="dec-note">' + d.uwaga + '</p>' : '') +
      '<p class="dec-src">Podstawa: ' + d.sila.charAt(0).toLowerCase() + d.sila.slice(1) + '.' + (d.zrodla.length ? ' Źródła: ' + d.zrodla.map(function (s) { return '<a href="' + s.u + '" target="_blank" rel="noopener">' + s.t + '</a>'; }).join(', ') + '.' : '') + '</p>';
  }
  function kartaHTML(d) {
    return '<article class="dec" id="d' + d.nr + '" data-nr="' + d.nr + '"><div class="dec-head"><span class="dec-nr">' + d.nr + '</span><div><h3>' + d.tytul + '</h3><p>' + d.pyt + '</p></div><span class="dec-stan"></span></div>' +
      '<div class="vars" role="radiogroup" aria-label="' + d.tytul + '">' + d.warianty.map(function (x) {
        return '<button class="var" role="radio" aria-checked="false" data-nr="' + d.nr + '" data-k="' + x.k + '"><span class="var-k">' + x.k + '</span><span class="var-t"><b>' + x.nazwa + '</b>' + (x.k === d.rek ? '<span class="rekm">★ rekomendacja</span>' : '') + (UST[d.nr] === x.k ? '<span class="ustm">✓ ustalone</span>' : '') + '<small>' + x.opis + '</small></span></button>';
      }).join('') + '</div>' + trescHTML(d) + '</article>';
  }
  function kodHTML() {
    return '<label><span>Kod wyboru</span><span data-roznice></span></label><output data-kod aria-live="polite"></output><button class="mbtn primary" data-kopiuj>Kopiuj</button><a class="mbtn" data-proto target="_blank" rel="noopener">Prototyp z tym wyborem</a>';
  }
  function rysujPanel() {
    var h = '<div class="zamknij-liste"><button class="mbtn" data-zamknij>Wróć do podglądu</button></div>' +
      '<header class="panel-head"><h1>Design mapa</h1><p>Dwadzieścia decyzji o wyglądzie i działaniu aplikacji. Wybierz wariant, a podgląd zmieni się od razu. ' + (KOMPLET ? '<b>Wszystkie ' + D.length + ' decyzji jest ustalonych</b>, a kod wyboru poniżej opisuje aplikację, którą budujemy. Mapa zostaje do porównań: przełączenie wariantu zmienia tylko podgląd, nie ustalenia.</p><p>Jeśli chcesz zmienić ustalenie, napisz mi to w rozmowie. Podgląd jest klikalny: możesz w nim zapisać serię, otworzyć film albo zmienić kartę.</p>' : 'Ustalone przez Ciebie: <b>' + Object.keys(UST).length + ' z ' + D.length + '</b> (' + ustaloneTekst() + '). W pozostałych na starcie zaznaczone są moje rekomendacje.</p><p>Na końcu skopiuj kod wyboru i wklej mi go w rozmowie. Podgląd jest klikalny: możesz w nim zapisać serię, otworzyć film albo zmienić kartę.</p>') +
      '<div class="head-actions"><button class="mbtn" data-rek>' + (KOMPLET ? 'Przywróć ustalenia' : 'Przywróć stan wyjściowy') + '</button><span class="licznik" data-licznik></span></div><div class="kod kod-m">' + kodHTML() + '</div></header>';
    GRUPY.forEach(function (g) {
      h += '<h2 class="grupa-t">' + g + '</h2>' + D.filter(function (d) { return d.grupa === g; }).map(kartaHTML).join('');
    });
    $('#panel').innerHTML = h;
    $('#kod').innerHTML = kodHTML();
  }
  function rysujDock() {
    var d = D[stan.i], w = stan.v[d.nr], wyb = d.warianty.filter(function (x) { return x.k === w; })[0];
    $('#dock').innerHTML = '<div class="dock-nav"><button data-d="-1" aria-label="Poprzednia decyzja">‹</button><button class="dock-t" data-d="lista"><span>' + d.nr + '. ' + d.tytul + '</span><small>' + (stan.i + 1) + ' z ' + D.length + ', dotknij po listę i kod</small></button><button data-d="1" aria-label="Następna decyzja">›</button></div>' +
      '<div class="dock-vars" role="radiogroup" aria-label="' + d.tytul + '">' + d.warianty.map(function (x) { return '<button role="radio" aria-checked="' + (x.k === w) + '"' + (x.k === d.rek || UST[d.nr] === x.k ? ' class="' + (x.k === d.rek ? 'rek' : '') + (UST[d.nr] === x.k ? ' ust' : '') + '"' : '') + ' data-nr="' + d.nr + '" data-k="' + x.k + '"><b>' + x.k + '</b>' + x.krotko + '</button>'; }).join('') + '</div>' +
      /* Odcienie akcentu od razu w doku, żeby przy ich zmianie było widać cały podgląd (pełny panel z kontrastem jest w opisie). */
      (d.nr === 1 && ODCIENIE[w] && !stan.opis ? '<div class="pal-pre dock-pre" role="group" aria-label="Odcień akcentu">' + ODCIENIE[w].map(function (o) { return '<button style="background:' + o[0] + '" data-akcent="' + o[0] + '" aria-pressed="false" aria-label="' + o[1] + ' ' + o[0] + '" title="' + o[1] + '"></button>'; }).join('') + '</div>' : '') +
      '<div class="dock-akcje"><button class="mbtn" data-d="opis" aria-expanded="' + stan.opis + '">' + (stan.opis ? 'Zwiń opis' : 'Za i przeciw') + '</button><button class="mbtn" data-d="pelny">Pełny ekran 1:1</button><button class="mbtn primary" data-d="lista">Kod wyboru</button></div>' +
      '<div class="dock-opis"' + (stan.opis ? '' : ' hidden') + '><div class="dec" data-nr="' + d.nr + '"><p class="dock-wyb"><b>' + w + '. ' + wyb.nazwa + '.</b> ' + wyb.opis + '</p>' + trescHTML(d) + '</div></div>';
    odswiezPalete();
    requestAnimationFrame(skala);
  }
  function seg() {
    $$('[data-seg="ekran"]').forEach(function (s) { s.innerHTML = EKRANY.map(function (e) { return '<button data-ekran="' + e[0] + '" aria-pressed="false">' + e[1] + '</button>'; }).join(''); });
    $$('[data-seg="dane"]').forEach(function (s) { s.innerHTML = DANE.map(function (e) { return '<button data-dane="' + e[0] + '" aria-pressed="false">' + e[1] + '</button>'; }).join(''); });
  }

  /* ---------- odświeżanie ---------- */
  function odswiezPalete() {
    var kier = stan.v[1], t = tryb(), K = Paleta.kontrast, bg, tok, akc, wiersze, uwaga;
    var fmt = function (r) { return r.toFixed(1).replace('.', ',') + ' : 1'; };
    /* „rozjaśniony do #…” albo „przyciemniony do #…”, gdy odcień różni się od wybranego koloru; końcówka: 'y' tekst, 'a' kratka */
    var zm = function (nowy, wzor, konc) { return nowy === wzor ? '' : ', ' + (Paleta.lum(nowy) > Paleta.lum(wzor) ? 'rozjaśnion' : 'przyciemnion') + konc + ' do ' + nowy; };
    if (kier === 'A') {
      /* Kierunek A: powierzchnie są stałe (czytane z podglądu), zmienia się tylko odcień akcentu. */
      var cs = getComputedStyle(podglad), g = function (n) { return cs.getPropertyValue(n).trim(); };
      var b = { bg: g('--bg'), surface: g('--surface'), surface2: g('--surface2'), cell: g('--cell'), text: g('--text') };
      akc = stan.akcentA; bg = b.bg; tok = Paleta.akcent(akc, b);
      var obrys = tok['--cta-edge'] !== 'transparent';
      wiersze = [
        ['Napis na głównym przycisku', K(tok['--on-accent'], akc), 4.5],
        ['Główny przycisk na karcie' + (obrys ? ': sam kolor ma ' + fmt(K(akc, b.surface)) + ', dlatego dostaje jasny obrys' : ''), K(obrys ? tok['--cta-edge'] : akc, b.surface), 3],
        ['Tekst w kolorze akcentu' + zm(tok['--accent-text'], tok['--accent'], 'y'), K(tok['--accent-text'], b.surface2), 4.5],
        ['Kratka pełna obok pustej' + zm(tok['--fill'], tok['--accent'], 'a'), K(tok['--fill'], b.cell), 3]
      ];
      uwaga = 'Bordo to Twój wybór z 16 grudnia. W trybie jasnym jest wszędzie takie jak na próbce. Na granatowej czerni trybu ciemnego jest za ciemne (2,5 : 1 do tła, a kontrolka potrzebuje 3 : 1), dlatego główny przycisk ma tam jasny obrys, a kratki, paski i tekst dostają jaśniejszą czerwień tej samej barwy. Pozostałe odcienie zostają do porównania; rekomendowałem karmin, który w trybie ciemnym obywa się bez tych poprawek. Ostrzeżenia są bursztynowe, żeby nie myliły się z czerwienią.';
    } else if (kier === 'B') {
      akc = stan.pal.akcent; bg = tlo(); tok = Paleta.z(akc, bg, t);
      wiersze = [
        ['Napis na głównym przycisku', K(tok['--on-accent'], tok['--accent']), 4.5],
        ['Zwykły tekst na tle', K(tok['--text'], bg), 4.5],
        ['Tekst pomocniczy na przycisku', K(tok['--text2'], tok['--surface2']), 4.5],
        ['Tekst trzeciego rzędu na karcie', K(tok['--text3'], tok['--surface']), 4.5],
        ['Tekst w kolorze akcentu' + zm(tok['--accent-text'], tok['--accent'], 'y'), K(tok['--accent-text'], tok['--surface2']), 4.5],
        ['Kratka pełna obok pustej' + zm(tok['--fill'], tok['--accent'], 'a'), K(tok['--fill'], tok['--cell']), 3],
        ['Główny przycisk na tle' + (tok['--cta-edge'] !== 'transparent' ? ', z obrysem' : ''), K(tok['--cta-edge'] !== 'transparent' ? tok['--cta-edge'] : tok['--accent'], bg), 3]
      ];
      uwaga = 'Tło ustawiasz osobno dla trybu ciemnego i jasnego; panel pokazuje ten, który jest teraz w podglądzie. Kolory tekstu i wskaźników aplikacja dobiera sama tak, żeby mieściły się w normie.';
    }
    $$('.dock-pre button').forEach(function (x) { x.setAttribute('aria-pressed', String(x.dataset.akcent === akc)); });
    $$('.paleta').forEach(function (p) {
      p.hidden = !wiersze;
      if (!wiersze) return;
      var lista = ODCIENIE[kier], wybrany = lista.filter(function (o) { return o[0] === akc; })[0];
      $('[data-pole-tlo]', p).hidden = kier !== 'B';
      $('[data-akc-lab]', p).textContent = kier === 'A' ? 'Odcień akcentu' : 'Akcent';
      $('[data-pal="akcent"]', p).value = akc;
      var a = $('[data-palt="akcent"]', p); if (document.activeElement !== a) a.value = akc;
      if (kier === 'B') {
        $('[data-pal="tlo"]', p).value = bg;
        $('[data-tlo-lab]', p).textContent = t === 'light' ? 'Tło w trybie jasnym' : 'Tło w trybie ciemnym';
        var c = $('[data-palt="tlo"]', p); if (document.activeElement !== c) c.value = bg;
      }
      $('.pal-pre', p).innerHTML = lista.map(function (o) { return '<button style="background:' + o[0] + '" data-akcent="' + o[0] + '" aria-pressed="' + (o[0] === akc) + '" aria-label="' + o[1] + ' ' + o[0] + '" title="' + o[1] + '"></button>'; }).join('');
      $('[data-wybrany]', p).innerHTML = 'Wybrany odcień: <b>' + (wybrany ? wybrany[1] : 'własny') + '</b> ' + akc + (t === 'light' ? ' (podgląd w trybie jasnym)' : ' (podgląd w trybie ciemnym)');
      $('.pal-wyn', p).innerHTML = wiersze.map(function (w) { var ok = w[1] >= w[2]; return '<div class="' + (ok ? 'dobrze' : 'zle') + '"><dt>' + w[0] + '</dt><dd>' + fmt(w[1]) + (ok ? ', w normie' : ', za mało, potrzeba ' + String(w[2]).replace('.', ',') + ' : 1') + '</dd></div>'; }).join('');
      $('.pal-uw', p).textContent = uwaga;
    });
  }
  function odswiez() {
    $$('.var, .dock-vars button').forEach(function (b) { b.setAttribute('aria-checked', String(stan.v[b.dataset.nr] === b.dataset.k)); });
    $$('.panel .dec').forEach(function (c) {
      var nr = c.dataset.nr, d = decyzja(nr), s = $('.dec-stan', c);
      c.classList.toggle('akt', D[stan.i].nr === Number(nr));
      /* Decyzja ustalona: „ustalone: C”. Inny wariant albo inny odcień to tylko porównanie i tak jest opisany. */
      var u = UST[nr], inny = Number(nr) === 1 && stan.v[1] === 'A' && stan.akcentA !== Makieta.AKCENT_A, bordo = Number(nr) === 1 && u === 'A' ? ', bordo' : '';
      s.textContent = u ? (stan.v[nr] !== u ? 'porównujesz: ' + stan.v[nr] + ' (ustalone: ' + u + bordo + ')' : inny ? 'porównujesz: ' + nazwaOdcienia() + ' (ustalone: bordo)' : 'ustalone: ' + u + bordo)
        : stan.v[nr] !== d.rek ? 'Twój wybór: ' + stan.v[nr] : stan.widziane[nr] ? 'przejrzane' : '';
      s.classList.toggle('ok', !!u || stan.v[nr] !== d.rek);
    });
    var r = roznice().map(function (n) { return n + stan.v[n]; }), k = kod(' ');
    /* Akcent: bordo jest ustalone; inny odcień w kodzie to porównanie i trzeba to widzieć przed skopiowaniem. */
    var wzgl = KOMPLET ? 'zmienione względem ustaleń: ' : 'zmienione względem stanu wyjściowego: ';
    var akc = stan.v[1] !== 'A' || stan.akcentA === Makieta.AKCENT_A ? '' : (r.length ? ', ' : wzgl) + 'akcent ' + nazwaOdcienia() + ' zamiast bordo';
    $$('[data-kod]').forEach(function (o) { o.textContent = k; });
    $$('[data-roznice]').forEach(function (o) { o.textContent = r.length || akc ? (r.length ? wzgl + r.join(', ') : '') + akc : KOMPLET ? 'komplet Twoich ustaleń' : 'stan wyjściowy: Twoje ustalenia i moje rekomendacje'; });
    $$('[data-proto]').forEach(function (a) { a.href = 'prototyp.html#' + kod('-'); });
    $$('[data-licznik]').forEach(function (o) { o.textContent = 'Ustalone: ' + Object.keys(UST).length + ' z ' + D.length + ', przejrzane: ' + Object.keys(stan.widziane).length; });
    odswiezPalete();
    zapisz();
  }
  function odswiezSeg(S) {
    var e = S.dane === 'powrot' && (S.screen === 'powrot' || S.powrot) ? 'powrot' : S.screen;
    $$('[data-ekran]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.ekran === e)); });
    $$('[data-dane]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.dane === (S.dane === 'powrot' ? 'przyklad' : S.dane))); });
  }
  /* Skala podglądu. W pełnym ekranie zawsze 1:1; poza nim tyle, ile mieści okno. Wynik jest pokazany przy podglądzie,
     bo decyzje o wielkości pisma i przycisków trzeba oceniać w rzeczywistym rozmiarze. */
  /* Wysokość doku bez rozwiniętego opisu: opis nakłada się na dół podglądu, zamiast go zmniejszać. */
  function bazaDoku() {
    var d = $('#dock'), cs = getComputedStyle(d), h = parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom), n = 0;
    ['.dock-nav', '.dock-vars', '.dock-pre', '.dock-akcje'].forEach(function (q) { var e = $(q, d); if (e) { h += e.offsetHeight; n++; } });
    return Math.round(h + Math.max(0, n - 1) * 8);
  }
  function skala() {
    var st = $('.stage'), s, rect = st.getBoundingClientRect(), pelny = document.body.classList.contains('pelny'), dok = wask.matches && !pelny ? bazaDoku() : 0;
    if (pelny) s = 1;
    else if (wask.matches) { var g = $('.ekrany-m').offsetHeight; s = Math.min((rect.width - 16) / 440, (window.innerHeight - dok - rect.top - g - 22) / 956); }
    else {
      /* Na szerokim ekranie przełączniki stoją pod telefonem albo, w niskim oknie, obok niego (decyduje o tym CSS). */
      var bar = $('.stage-bar'), obok = getComputedStyle(st).flexDirection === 'row';
      s = obok ? Math.min(1, (rect.height - 28) / 980, (rect.width - 28 - bar.offsetWidth - 18) / 464) : Math.min(1, (rect.height - bar.offsetHeight - 50) / 980, (rect.width - 32) / 464);
    }
    s = Math.max(.3, s);
    document.documentElement.style.setProperty('--s', String(s));
    document.documentElement.style.setProperty('--dock', dok + 'px');
    var pct = Math.round(s * 100);
    $$('[data-skala]').forEach(function (o) { o.textContent = pelny ? 'Podgląd w rzeczywistym rozmiarze' : 'Podgląd w skali ' + Math.min(100, pct) + '%'; o.classList.toggle('mala', !pelny && pct < 99); });
    $$('[data-pelny-txt]').forEach(function (o) { o.textContent = pelny ? 'Dopasuj do okna' : 'Pokaż 1:1'; var p = o.closest('button'); p.hidden = !pelny && pct >= 99; p.setAttribute('aria-label', pelny ? 'Dopasuj podgląd do okna' : 'Pokaż podgląd w rzeczywistym rozmiarze'); });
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
  function pelny(wl) { document.body.classList.toggle('pelny', wl); skala(); api.render(); }
  document.addEventListener('click', function (ev) {
    var t = ev.target, b;
    if ((b = t.closest('.var, .dock-vars button'))) return wybierz(b.dataset.nr, b.dataset.k);
    if ((b = t.closest('[data-ekran]'))) { api.ekran(b.dataset.ekran); return; }
    if ((b = t.closest('[data-dane]'))) { api.dane(b.dataset.dane); return; }
    if (t.closest('[data-kopiuj]')) return kopiuj();
    if (t.closest('[data-rek]')) { stan.v = Object.assign({}, WYJ); stan.akcentA = Makieta.AKCENT_A; api.setAll(stan.v); paleta(); if (wask.matches) rysujDock(); return odswiez(); }
    if (t.closest('[data-zamknij]')) { document.body.classList.remove('lista'); return; }
    if ((b = t.closest('[data-akcent]'))) { if (stan.v[1] === 'A') stan.akcentA = b.dataset.akcent; else stan.pal.akcent = b.dataset.akcent; paleta(); return odswiez(); }
    if (t.closest('[data-pelny]')) return pelny(!document.body.classList.contains('pelny'));
    if ((b = t.closest('[data-d]'))) {
      var a = b.dataset.d;
      if (a === 'lista') { document.body.classList.add('lista'); $('#panel').scrollTop = 0; }
      else if (a === 'opis') { stan.opis = !stan.opis; rysujDock(); odswiez(); }
      else if (a === 'pelny') pelny(true);
      else { stan.i = (stan.i + Number(a) + D.length) % D.length; stan.widziane[D[stan.i].nr] = true; api.pokaz(D[stan.i].nr); rysujDock(); odswiez(); }
      return;
    }
    if ((b = t.closest('.panel .dec')) && !t.closest('a, input, summary, .paleta')) { pokaz(b.dataset.nr); if (wask.matches) { document.body.classList.remove('lista'); rysujDock(); } }
  });
  document.addEventListener('toggle', function (ev) { var c = ev.target.closest && ev.target.closest('.dec'); if (c && ev.target.open) { stan.widziane[c.dataset.nr] = true; odswiez(); } }, true);
  document.addEventListener('input', function (ev) {
    var t = ev.target, pole = t.dataset.pal || t.dataset.palt; if (!pole) return;
    var val = t.value.trim(); if (!HEX.test(val)) return;
    val = val.toUpperCase();
    if (pole === 'akcent') { if (stan.v[1] === 'A') stan.akcentA = val; else stan.pal.akcent = val; } else if (tryb() === 'light') stan.pal.tloLight = val; else stan.pal.tloDark = val;
    paleta(); odswiez();
  });
  api.onChange(odswiezSeg);
  mql.addEventListener('change', function () { odswiez(); });
  wask.addEventListener('change', function () { document.body.classList.remove('lista', 'pelny'); rysujDock(); skala(); });
  window.addEventListener('resize', skala);
  if (window.ResizeObserver) new ResizeObserver(skala).observe($('#dock'));

  seg(); rysujPanel(); rysujDock(); paleta(); api.pokaz(D[stan.i].nr); odswiez(); skala();
  document.fonts && document.fonts.ready && document.fonts.ready.then(skala);
})();
