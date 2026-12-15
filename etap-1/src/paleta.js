/* Paleta marki (kierunek 1B): z dwóch kolorów wybranych w panelu wylicza komplet tokenów
   i pilnuje kontrastu (WCAG 2.x). Używana przez design mapę i prototyp. */
(function (global) {
  'use strict';
  function rgb(hex) { var n = parseInt(hex.replace('#', ''), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
  function hex(c) { return '#' + c.map(function (v) { return ('0' + Math.round(Math.max(0, Math.min(255, v))).toString(16)).slice(-2); }).join('').toUpperCase(); }
  function lum(h) { var c = rgb(h).map(function (v) { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; }
  function kontrast(a, b) { var x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); }
  function mix(a, b, t) { var p = rgb(a), q = rgb(b); return hex([0, 1, 2].map(function (i) { return p[i] + (q[i] - p[i]) * t; })); }
  /* Przesuwa kolor w stronę bieli albo czerni, aż osiągnie zadany kontrast z tłem. */
  function dociagnij(kolor, tlo, min, ku) { var k = kolor, t = 0; while (kontrast(k, tlo) < min && t < 1) { t += .04; k = mix(kolor, ku, t); } return k; }
  function z(akcent, tlo, tryb) {
    var ciemny = tryb !== 'light', ku = ciemny ? '#FFFFFF' : '#000000';
    var surface = mix(tlo, ku, ciemny ? .07 : .04), surface2 = mix(tlo, ku, ciemny ? .12 : .08), cell = mix(tlo, ku, ciemny ? .09 : .09);
    var onAccent = kontrast('#FFFFFF', akcent) >= kontrast('#15121C', akcent) ? '#FFFFFF' : '#15121C';
    var accentText = dociagnij(akcent, surface2, 4.5, ku), fill = dociagnij(akcent, cell, 3, ku);
    var c = rgb(akcent);
    return {
      '--accent': akcent.toUpperCase(), '--on-accent': onAccent, '--accent-text': accentText, '--fill': fill,
      '--accent-soft': 'rgba(' + c.join(', ') + ', ' + (ciemny ? '.22' : '.12') + ')',
      '--bg': tlo.toUpperCase(), '--bg2': mix(tlo, ku, .03), '--surface': surface, '--surface2': surface2, '--line': mix(tlo, ku, ciemny ? .18 : .14), '--cell': cell
    };
  }
  global.Paleta = { z: z, kontrast: kontrast, mix: mix, lum: lum };
})(window);
