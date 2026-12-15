/* Paleta marki (kierunek 1B): z akcentu i tła wybranych w panelu wylicza komplet tokenów
   i pilnuje kontrastu (WCAG 2.x). Używana przez design mapę i prototyp.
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
  function z(akcent, tlo) {
    var CIEMNY = '#0A090D', bialy = kontrast('#FFFFFF', tlo), czarny = kontrast(CIEMNY, tlo);
    var ciemne = bialy >= czarny;                       /* tło ciemne: jasny tekst */
    var text = ciemne ? '#FFFFFF' : CIEMNY;
    /* Powierzchnie zwykle idą w stronę tekstu (jaśniejsze na ciemnym tle). Przy tle o średniej jasności
       odsuwamy je od tekstu, żeby karty nie odbierały mu kontrastu. */
    var ku = Math.max(bialy, czarny) < 7 ? (ciemne ? '#000000' : '#FFFFFF') : (ciemne ? '#FFFFFF' : '#000000');
    var surface = mix(tlo, ku, ciemne ? .07 : .04), surface2 = mix(tlo, ku, ciemne ? .12 : .08), cell = mix(tlo, ku, .09);
    /* Napis na kolorze: biały albo prawie czarny; przy akcencie o średniej jasności dopiero czysta czerń daje 4,5:1. */
    var na = function (k) { var b = kontrast('#FFFFFF', k), c = kontrast('#15121C', k); return b >= c ? (b >= 4.5 || b >= kontrast('#000000', k) ? '#FFFFFF' : '#000000') : (c >= 4.5 ? '#15121C' : '#000000'); };
    /* Półprzezroczyste tło przycisku filmu słabnie, dopóki tekst w kolorze akcentu nie osiągnie na nim 4,5:1. */
    var a0 = ciemne ? .22 : .12, a, accentText, proby = [1, .7, .45, .2, 0];
    for (var i = 0; i < proby.length; i++) {
      a = Math.round(a0 * proby[i] * 100) / 100;
      var tla = [tlo, surface, surface2, mix(tlo, akcent, a), mix(surface, akcent, a)];
      accentText = dociagnij(akcent, tla, 4.5, text);
      if (najgorszy(accentText, tla) >= 4.5) break;
    }
    var onAccent = na(akcent);
    var fill = dociagnij(akcent, [tlo, surface, surface2, cell], 3, text);
    var onFill = na(fill);
    var second = dociagnij(mix(text, akcent, .1), [tlo, cell], 3, text), odwrotny = ciemne ? '#15121C' : '#FFFFFF';
    var c = rgb(akcent);
    return {
      '--bg': String(tlo).toUpperCase(), '--bg2': mix(tlo, ku, .03), '--surface': surface, '--surface2': surface2, '--line': mix(tlo, text, .16), '--cell': cell,
      '--edge': dociagnij(mix(tlo, text, .42), [tlo, surface, surface2], 3, text),
      '--text': text, '--text2': dociagnij(mix(text, tlo, .25), [tlo, surface, surface2], 4.5, text), '--text3': dociagnij(mix(text, tlo, .4), [tlo, surface], 4.5, text),
      '--accent': String(akcent).toUpperCase(), '--on-accent': onAccent, '--accent-text': accentText, '--accent-soft': 'rgba(' + c.join(', ') + ', ' + a + ')',
      '--fill': fill, '--on-fill': onFill, '--second': second, '--on-second': odwrotny,
      '--setting': text, '--on-setting': odwrotny, '--setting-edge': 'transparent',
      '--warn': dociagnij(ciemne ? '#FFA06E' : '#A8431A', [tlo, surface], 4.5, text),
      '--cta-edge': kontrast(akcent, tlo) < 3 ? text : 'transparent'
    };
  }
  global.Paleta = { z: z, kontrast: kontrast, mix: mix, lum: lum };
})(window);
