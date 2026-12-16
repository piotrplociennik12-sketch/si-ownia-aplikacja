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
  /* Przesuwa kolor w stronę „ku”, aż osiągnie zadany kontrast z każdym z podanych teł. Dla szarości i tonów pomocniczych. */
  function dociagnij(kolor, tla, min, ku) { var k = kolor, t = 0; while (najgorszy(k, tla) < min && t < 1) { t = Math.min(1, t + .04); k = mix(kolor, ku, t); } return k; }

  /* Odcienie akcentu są rozjaśniane albo przyciemniane w przestrzeni OKLCH: zmienia się jasność, a barwa i nasycenie zostają
     (nasycenie maleje tylko tyle, ile wymaga zakres ekranu). Mieszanie z bielą dawało z bordo przygaszony róż; tak wychodzi
     jaśniejsza czerwień tej samej barwy. Wzory: Björn Ottosson, „A perceptual color space for image processing” (OKLab), grudzień 2020;
     tę samą przestrzeń opisuje specyfikacja W3C CSS Color 4 (funkcje oklab i oklch). Zgodność pilnuje tools/test-paleta.cjs. */
  function lin(v) { v /= 255; return v <= .04045 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }
  function gam(v) { v = Math.max(0, Math.min(1, v)); return (v <= .0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - .055) * 255; }
  function oklch(h) {
    var c = rgb(h).map(lin);
    var l = Math.cbrt(.4122214708 * c[0] + .5363325363 * c[1] + .0514459929 * c[2]), m = Math.cbrt(.2119034982 * c[0] + .6806995451 * c[1] + .1073969566 * c[2]), s = Math.cbrt(.0883024619 * c[0] + .2817188376 * c[1] + .6299787005 * c[2]);
    var a = 1.9779984951 * l - 2.428592205 * m + .4505937099 * s, b = .0259040371 * l + .7827717662 * m - .808675766 * s;
    return [.2104542553 * l + .793617785 * m - .0040720468 * s, Math.sqrt(a * a + b * b), Math.atan2(b, a)];
  }
  function zOklab(L, a, b) {
    var l = Math.pow(L + .3963377774 * a + .2158037573 * b, 3), m = Math.pow(L - .1055613458 * a - .0638541728 * b, 3), s = Math.pow(L - .0894841775 * a - 1.291485548 * b, 3);
    return [4.0767416621 * l - 3.3077115913 * m + .2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - .3413193965 * s, -.0041960863 * l - .7034186147 * m + 1.707614701 * s];
  }
  function zOklch(L, C, h) {
    for (var i = 0, c = C, v; i < 80; i++, c *= .96) { v = zOklab(L, c * Math.cos(h), c * Math.sin(h)); if (v.every(function (x) { return x >= -1e-4 && x <= 1.0001; })) return hex(v.map(gam)); }
    return hex(zOklab(L, 0, 0).map(gam));
  }
  /* Zmienia jasność koloru w stronę jasności „ku” (kolor tekstu: jasny na ciemnym tle, ciemny na jasnym), aż kolor
     osiągnie zadany kontrast z każdym z podanych teł. Barwa zostaje ta sama. */
  function odcien(kolor, tla, min, ku) {
    if (najgorszy(kolor, tla) >= min) return String(kolor).toUpperCase();
    var p = oklch(kolor), krok = lum(ku) >= lum(kolor) ? .004 : -.004, L = p[0], k = kolor;
    while (najgorszy(k, tla) < min && (krok > 0 ? L < 1 : L > 0)) { L = Math.max(0, Math.min(1, L + krok)); k = zOklch(L, p[1], p[2]); }
    return k;
  }
  /* Napis na kolorze: biały albo prawie czarny; przy kolorze o średniej jasności dopiero czysta czerń daje 4,5:1. */
  function na(k) { var b = kontrast('#FFFFFF', k), c = kontrast('#15121C', k); return b >= c ? (b >= 4.5 || b >= kontrast('#000000', k) ? '#FFFFFF' : '#000000') : (c >= 4.5 ? '#15121C' : '#000000'); }

  /* Odcienie jednego akcentu dla danych powierzchni: b = { bg, surface, surface2, cell, text }.
     - przycisk główny zostaje w wybranym kolorze; gdy ginie na tle albo na karcie (poniżej 3:1), dostaje obrys w kolorze tekstu,
     - tekst w kolorze akcentu jest rozjaśniany albo przyciemniany do 4,5:1 (ta sama barwa, inna jasność),
     - wypełnienie kratek i łuku timera do 3:1,
     - półprzezroczyste tło przycisku filmu słabnie, dopóki tekst akcentu nie ma na nim 4,5:1. */
  function akcent(akc, b) {
    var ciemne = lum(b.bg) < lum(b.text), a0 = ciemne ? .2 : .12, a, accentText, proby = [1, .7, .45, .2, 0];
    for (var i = 0; i < proby.length; i++) {
      a = Math.round(a0 * proby[i] * 100) / 100;
      var tla = [b.bg, b.surface, b.surface2, mix(b.bg, akc, a), mix(b.surface, akc, a)];
      accentText = odcien(akc, tla, 4.5, b.text);
      if (najgorszy(accentText, tla) >= 4.5) break;
    }
    var fill = odcien(akc, [b.bg, b.surface, b.surface2, b.cell], 3, b.text), c = rgb(akc);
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
  global.Paleta = { z: z, akcent: akcent, kontrast: kontrast, mix: mix, lum: lum, oklch: oklch, zOklch: zOklch };
})(window);
