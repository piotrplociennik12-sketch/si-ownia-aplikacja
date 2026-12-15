/* Paleta: z kolorów wybranych w panelu design mapy wylicza tokeny i pilnuje kontrastu (WCAG 2.x).
   Używana przez design mapę i prototyp w dwóch sytuacjach:
   - kierunek 1A: akcent(…) dobiera odcienie jednego koloru akcentu do gotowych powierzchni kierunku,
   - kierunek 1B: z(…) wylicza komplet tokenów z akcentu i tła.
   Zasada: kolory tekstu i wskaźników są dociągane do progu względem tła, które faktycznie pod nimi leży,
   więc każda para sprawdzana w panelu jest w normie z konstrukcji, o ile da się ją w ogóle osiągnąć. */
(function (global) {
  'use strict';
  function rgb(hex) { var n = parseInt(String(hex).replace('#', ''), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
  function hex(c) { return '#' + c.map(function (v) { return ('0' + Math.round(Math.max(0, Math.min(255, v))).toString(16)).slice(-2); }).join('').toUpperCase(); }
  function lum(h) { var c = rgb(h).map(function (v) { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; }
  function kontrast(a, b) { var x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); }
  function mix(a, b, t) { var p = rgb(a), q = rgb(b); return hex([0, 1, 2].map(function (i) { return p[i] + (q[i] - p[i]) * t; })); }
  function najgorszy(k, tla) { return Math.min.apply(null, tla.map(function (t) { return kontrast(k, t); })); }
  /* Przesuwa kolor w stronę „ku”, aż osiągnie zadany kontrast z każdym z podanych teł. */
  function dociagnij(kolor, tla, min, ku) { var k = kolor, t = 0; while (najgorszy(k, tla) < min && t < 1) { t = Math.min(1, t + .04); k = mix(kolor, ku, t); } return k; }
  /* Napis na kolorze: biały albo prawie czarny; przy kolorze o średniej jasności dopiero czysta czerń daje 4,5:1. */
  function na(k) { var b = kontrast('#FFFFFF', k), c = kontrast('#15121C', k); return b >= c ? (b >= 4.5 || b >= kontrast('#000000', k) ? '#FFFFFF' : '#000000') : (c >= 4.5 ? '#15121C' : '#000000'); }

  /* Odcienie jednego akcentu dla danych powierzchni: b = { bg, surface, surface2, cell, text }.
     - przycisk główny zostaje w wybranym kolorze; gdy ginie na tle albo na karcie (poniżej 3:1), dostaje obrys w kolorze tekstu,
     - tekst w kolorze akcentu jest rozjaśniany albo przyciemniany do 4,5:1,
     - wypełnienie kratek i łuku timera do 3:1,
     - półprzezroczyste tło przycisku filmu słabnie, dopóki tekst akcentu nie ma na nim 4,5:1. */
  function akcent(akc, b) {
    var ciemne = lum(b.bg) < lum(b.text), a0 = ciemne ? .2 : .12, a, accentText, proby = [1, .7, .45, .2, 0];
    for (var i = 0; i < proby.length; i++) {
      a = Math.round(a0 * proby[i] * 100) / 100;
      var tla = [b.bg, b.surface, b.surface2, mix(b.bg, akc, a), mix(b.surface, akc, a)];
      accentText = dociagnij(akc, tla, 4.5, b.text);
      if (najgorszy(accentText, tla) >= 4.5) break;
    }
    var fill = dociagnij(akc, [b.bg, b.surface, b.surface2, b.cell], 3, b.text), c = rgb(akc);
    return {
      '--accent': String(akc).toUpperCase(), '--on-accent': na(akc), '--accent-text': accentText, '--accent-soft': 'rgba(' + c.join(', ') + ', ' + a + ')',
      '--fill': fill, '--on-fill': na(fill),
      '--cta-edge': najgorszy(akc, [b.bg, b.surface]) < 3 ? b.text : 'transparent'
    };
  }

  /* Komplet tokenów z akcentu i tła (kierunek 1B). */
  function z(akc, tlo) {
    var CIEMNY = '#0A090D', bialy = kontrast('#FFFFFF', tlo), czarny = kontrast(CIEMNY, tlo);
    var ciemne = bialy >= czarny;                       /* tło ciemne: jasny tekst */
    var text = ciemne ? '#FFFFFF' : CIEMNY;
    /* Powierzchnie zwykle idą w stronę tekstu (jaśniejsze na ciemnym tle). Przy tle o średniej jasności
       odsuwamy je od tekstu, żeby karty nie odbierały mu kontrastu. */
    var ku = Math.max(bialy, czarny) < 7 ? (ciemne ? '#000000' : '#FFFFFF') : (ciemne ? '#FFFFFF' : '#000000');
    var surface = mix(tlo, ku, ciemne ? .07 : .04), surface2 = mix(tlo, ku, ciemne ? .12 : .08), cell = mix(tlo, ku, .09);
    var odwrotny = ciemne ? '#15121C' : '#FFFFFF';
    var tok = {
      '--bg': String(tlo).toUpperCase(), '--bg2': mix(tlo, ku, .03), '--surface': surface, '--surface2': surface2, '--line': mix(tlo, text, .16), '--cell': cell,
      '--edge': dociagnij(mix(tlo, text, .42), [tlo, surface, surface2], 3, text),
      '--text': text, '--text2': dociagnij(mix(text, tlo, .25), [tlo, surface, surface2], 4.5, text), '--text3': dociagnij(mix(text, tlo, .4), [tlo, surface], 4.5, text),
      '--second': dociagnij(mix(text, akc, .1), [tlo, cell], 3, text), '--on-second': odwrotny,
      '--setting': text, '--on-setting': odwrotny, '--setting-edge': 'transparent',
      '--warn': dociagnij(ciemne ? '#FFA06E' : '#A8431A', [tlo, surface], 4.5, text)
    };
    var od = akcent(akc, { bg: tlo, surface: surface, surface2: surface2, cell: cell, text: text });
    Object.keys(od).forEach(function (k) { tok[k] = od[k]; });
    return tok;
  }
  global.Paleta = { z: z, akcent: akcent, kontrast: kontrast, mix: mix, lum: lum };
})(window);
