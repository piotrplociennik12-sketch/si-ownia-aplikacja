// Zachowanie pliku „Pod ręką”: zbiera zaznaczone odpowiedzi w jeden tekst do skopiowania i pamięta je na tym urządzeniu.
// Zwykły skrypt bez zależności; trafia do środka strony przy budowaniu (tools/build-pod-reka.mjs).
//
// Każda pozycja do odpowiedzi to element [data-poz] z atrybutami:
//   data-id      stały identyfikator (klucz zapisu; nowe znaczenie pytania = nowy identyfikator),
//   data-nr      numer do rozmowy (D1, I1, R3…),
//   data-rodzaj  decyzja | tekst | sprawdzenie,
//   data-skrot   kilka słów, które trafiają do tekstu odpowiedzi obok numeru.
(function () {
  'use strict';
  var KLUCZ = 'silownia-pod-reka';
  var hot = window.claude && window.claude.hot;
  var stan = { o: {} };
  var wydanie = document.documentElement.getAttribute('data-wydanie') || '';

  function $(s, el) { return (el || document).querySelector(s); }
  function $$(s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); }
  function wczytaj() { try { var t = localStorage.getItem(KLUCZ); return t ? JSON.parse(t) : null; } catch (e) { return null; } }
  function zapisz() { try { localStorage.setItem(KLUCZ, JSON.stringify(stan)); } catch (e) { /* bez pamięci też działa */ } }

  function pozycje() { return $$('[data-poz]'); }
  function rodzaj(p) { return p.getAttribute('data-rodzaj'); }
  function id(p) { return p.getAttribute('data-id'); }

  /** Wartość pozycji odczytana z ekranu: litera opcji, wpisany tekst albo ok / zle; pusty napis, gdy brak odpowiedzi. */
  function zEkranu(p) {
    if (rodzaj(p) === 'tekst') { var pole = $('input[type="text"], textarea', p); return pole ? pole.value.trim() : ''; }
    var z = $('input[type="radio"]:checked', p);
    return z && z.value !== 'brak' ? z.value : '';
  }
  function naEkran(p, w) {
    if (rodzaj(p) === 'tekst') { var pole = $('input[type="text"], textarea', p); if (pole) pole.value = w || ''; return; }
    $$('input[type="radio"]', p).forEach(function (r) { r.checked = w ? r.value === w : r.value === 'brak'; });
  }

  /** Zakres kolejnych numerów w skrócie: 1, 2, 3, 5 → „1–3, 5”. */
  function zakresy(numery) {
    var wynik = [], i = 0;
    while (i < numery.length) {
      var j = i;
      while (j + 1 < numery.length && numery[j + 1] === numery[j] + 1) j++;
      wynik.push(j > i ? numery[i] + '–' + numery[j] : String(numery[i]));
      i = j + 1;
    }
    return wynik.join(', ');
  }

  function tekstOdpowiedzi() {
    var linie = ['Odpowiedź do pliku „Pod ręką”, wydanie ' + wydanie], bez = [], ok = [], zle = [], sprBez = [];
    pozycje().forEach(function (p) {
      var w = stan.o[id(p)] || '', nr = p.getAttribute('data-nr'), r = rodzaj(p);
      if (r === 'sprawdzenie') {
        var n = Number(nr.replace(/\D/g, ''));
        if (w === 'ok') ok.push(n); else if (w === 'zle') zle.push(n); else sprBez.push(n);
        return;
      }
      if (!w) { if (p.getAttribute('data-opcjonalne') === null) bez.push(nr); return; }
      linie.push(nr + ' (' + p.getAttribute('data-skrot') + '): ' + w);
    });
    if (ok.length || zle.length) {
      linie.push('Raport z telefonu: działa ' + (ok.length ? zakresy(ok) : 'brak') + '; nie działa ' + (zle.length ? zakresy(zle) : 'brak')
        + (sprBez.length ? '; bez odpowiedzi ' + zakresy(sprBez) : ''));
    }
    if (bez.length) linie.push('Bez odpowiedzi: ' + bez.join(', '));
    return linie.join('\n');
  }

  function odswiez() {
    var wymagane = pozycje().filter(function (p) { return rodzaj(p) !== 'sprawdzenie' && p.getAttribute('data-opcjonalne') === null; });
    var zrobione = wymagane.filter(function (p) { return !!stan.o[id(p)]; }).length;
    pozycje().forEach(function (p) { p.classList.toggle('brak', rodzaj(p) !== 'sprawdzenie' && p.getAttribute('data-opcjonalne') === null && !stan.o[id(p)]); });
    var pole = $('#gotowa-odpowiedz'); if (pole) pole.value = tekstOdpowiedzi();
    // Gdy żadna pozycja nie jest obowiązkowa, „0 z 0” nic nie mówi: pasek pisze wprost, że nic nie czeka.
    $$('[data-ile]').forEach(function (el) { el.textContent = wymagane.length ? zrobione + ' z ' + wymagane.length : 'nic nie czeka'; });
    var spr = pozycje().filter(function (p) { return rodzaj(p) === 'sprawdzenie'; });
    $$('[data-ile-spr]').forEach(function (el) { el.textContent = spr.filter(function (p) { return !!stan.o[id(p)]; }).length + ' z ' + spr.length; });
  }

  function zmiana() {
    pozycje().forEach(function (p) { var w = zEkranu(p); if (w) stan.o[id(p)] = w; else delete stan.o[id(p)]; });
    zapisz(); odswiez();
  }

  function komunikat(tekst) { $$('[data-stan-kopii]').forEach(function (el) { el.textContent = tekst; }); }
  function kopiuj(tekst, recznie) {
    try { navigator.clipboard.writeText(tekst).then(function () { komunikat('Skopiowano. Wklej w rozmowie.'); }, recznie); } catch (e) { recznie(); }
  }

  function start(dane) {
    var zapis = dane && dane.o ? dane : (wczytaj() || { o: {} });
    stan = { o: {} };
    // Zostają tylko odpowiedzi do pozycji, które są w tym wydaniu pliku.
    pozycje().forEach(function (p) { var w = zapis.o && zapis.o[id(p)]; if (typeof w === 'string' && w) { stan.o[id(p)] = w; naEkran(p, w); } });
    zmiana();
    if (hot && hot.snapshot) hot.snapshot(function () { return stan; });

    document.addEventListener('input', zmiana);
    document.addEventListener('change', zmiana);

    $$('[data-kopiuj-odpowiedz]').forEach(function (b) {
      b.addEventListener('click', function () {
        var pole = $('#gotowa-odpowiedz');
        kopiuj(pole.value, function () { pole.focus(); pole.select(); komunikat('Tekst jest zaznaczony: skopiuj go ręcznie.'); });
      });
    });
    $$('[data-rekomendacje]').forEach(function (b) {
      b.addEventListener('click', function () {
        pozycje().forEach(function (p) {
          if (rodzaj(p) !== 'decyzja' || stan.o[id(p)]) return;
          var r = $('input[data-rek]', p); if (r) r.checked = true;
        });
        zmiana(); komunikat('Zaznaczyłem rekomendacje tam, gdzie nie było odpowiedzi.');
      });
    });
    $$('[data-wyczysc]').forEach(function (b) {
      b.addEventListener('click', function () { pozycje().forEach(function (p) { naEkran(p, ''); }); zmiana(); komunikat('Odpowiedzi wyczyszczone.'); });
    });
    $$('[data-wszystko-dziala]').forEach(function (b) {
      b.addEventListener('click', function () {
        pozycje().forEach(function (p) { if (rodzaj(p) === 'sprawdzenie' && !stan.o[id(p)]) naEkran(p, 'ok'); });
        zmiana();
      });
    });
    // Kopiowanie adresów i szablonów: przycisk wskazuje element z tekstem.
    $$('[data-kopiuj]').forEach(function (b) {
      b.addEventListener('click', function () {
        var cel = document.getElementById(b.getAttribute('data-kopiuj')); if (!cel) return;
        var stary = b.textContent;
        // Gdy schowek odmawia, tekst zostaje zaznaczony do skopiowania ręcznie; zwinięty blok trzeba najpierw rozwinąć.
        var recznie = function () { try { var zw = cel.closest('details'); if (zw) zw.open = true; var z = window.getSelection(); z.removeAllRanges(); var r = document.createRange(); r.selectNodeContents(cel); z.addRange(r); } catch (e) { /* brak zaznaczania */ } b.textContent = 'Zaznaczone'; };
        try { navigator.clipboard.writeText(cel.textContent).then(function () { b.textContent = 'Skopiowano'; setTimeout(function () { b.textContent = stary; }, 1800); }, recznie); } catch (e) { recznie(); }
      });
    });
  }

  if (hot && hot.ready) hot.ready(start); else start((hot && hot.data) || null);
})();
