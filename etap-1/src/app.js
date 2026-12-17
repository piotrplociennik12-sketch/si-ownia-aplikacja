/* Makieta aplikacji sterowana wariantami decyzji.
   Jeden kod napędza podgląd w design mapie i klikalny prototyp.
   Dane planu (PLAN), karty ćwiczeń (KARTY) i filmy (FILMY) wstrzykuje skrypt budujący z plików data/*.json. */
(function (global) {
  'use strict';

  var PLAN = global.PLAN, KARTY = {}, FILMY = global.FILMY || {};
  (global.KARTY || []).forEach(function (k) { KARTY[k.id] = k; });
  var SESJA = PLAN.sesje.filter(function (x) { return x.id === 'CODZ_A'; })[0];

  var DNI = ['Pn', 'Wt', 'Śr', 'Cz', 'Pt', 'So', 'Nd'];
  var DNI_PELNE = ['Poniedziałek', 'Wtorek', 'Środa', 'Czwartek', 'Piątek', 'Sobota', 'Niedziela'];
  var DNI_NA = ['poniedziałek', 'wtorek', 'środę', 'czwartek', 'piątek', 'sobotę', 'niedzielę'];
  var DNI_Z = ['poniedziałku', 'wtorku', 'środy', 'czwartku', 'piątku', 'soboty', 'niedzieli'];
  var DNI_KLUCZ = ['pon', 'wt', 'sr', 'czw', 'pt', 'sob', 'nd'];
  var MIES = ['Styczeń', 'Luty', 'Marzec', 'Kwiecień', 'Maj', 'Czerwiec', 'Lipiec', 'Sierpień', 'Wrzesień', 'Październik', 'Listopad', 'Grudzień'];
  var MIES_D = ['stycznia', 'lutego', 'marca', 'kwietnia', 'maja', 'czerwca', 'lipca', 'sierpnia', 'września', 'października', 'listopada', 'grudnia'];
  var SERIA = ['seria', 'serie', 'serii'], MINUTA = ['minuta', 'minuty', 'minut'], DZIEN = ['dzień', 'dni', 'dni'], CWICZ = ['ćwiczenie', 'ćwiczenia', 'ćwiczeń'], TYDZ = ['tydzień', 'tygodnie', 'tygodni'];

  var NAZWY = {
    T01: 'Wyciskanie na maszynie', T02: 'Rozpiętki na maszynie', T03: 'Ściąganie drążka', T04: 'Wiosłowanie siedząc',
    T05: 'Odwrotne rozpiętki', T06: 'Wznosy bokiem', T07: 'Prostowanie ramion na wyciągu', T08: 'Uginanie ramion',
    T09: 'Spięcia brzucha', T10: 'Unoszenie kolan w podporze', T11: 'Pallof press', T12: 'Suwnica',
    T13: 'Prostowanie nóg', T14: 'Uginanie nóg', T15: 'Pompki od podwyższenia', T16: 'Wiosłowanie hantlem',
    T17: 'Prostowanie ramienia nad głową', T18: 'Dead bug', T19: 'Deska bokiem', T20: 'Przysiad z hantlem',
    T21: 'Przyciąganie liny do twarzy', T22: 'Dipy z asystą'
  };
  /* Nazwy wariantów, w których skrót z listy powyżej wprowadzałby w błąd (np. „Rozpiętki na maszynie” na bramie). */
  var NAZWY_WAR = {
    'T02:brama': 'Rozpiętki na bramie', 'T01:talerze-skos': 'Wyciskanie na maszynie na talerze', 'T03:talerze': 'Ściąganie na maszynie na talerze',
    'T09:wyciag-kleczac': 'Spięcia brzucha na wyciągu', 'T06:wyciag': 'Wznosy bokiem na wyciągu', 'T06:hantle': 'Wznosy bokiem z hantlami'
  };
  /* Moduł M5 łączy dwie funkcje, więc zamiennik musi mieć tę samą (triceps nie zamienia się w biceps). */
  var FUNKCJA = { T07: 'triceps', T22: 'triceps', T17: 'triceps', T08: 'biceps' };
  /* Ćwiczenia bez dokładanego ciężaru. W aplikacji to pole trafi do danych ćwiczenia; tu wystarcza prototypowi. */
  var BEZ_OBC = { T10: true, T15: true, T18: true, T19: true };
  var REKOMENDACJA = { 1: 'A', 2: 'C', 3: 'C', 4: 'A', 5: 'D', 6: 'C', 7: 'D', 8: 'B', 9: 'C', 10: 'A', 11: 'D', 12: 'A', 13: 'B', 14: 'B', 15: 'B', 16: 'C', 17: 'B', 18: 'B', 19: 'A', 20: 'B' };
  /* Decyzje już podjęte przez właściciela (dziennik: docs/DECYZJE.md). Stan wyjściowy makiety, mapy i prototypu to rekomendacje
     z nałożonymi ustaleniami. Od 17.12.2026 ustalony jest komplet: 1A z akcentem bordo i 2C to własne wybory właściciela,
     decyzje 3–20 przyjął zgodnie z rekomendacjami po obejrzeniu plansz. Zmiana ustalenia wymaga wpisu tutaj i w dzienniku. */
  var USTALONE = { 1: 'A', 2: 'C', 3: 'C', 4: 'A', 5: 'D', 6: 'C', 7: 'D', 8: 'B', 9: 'C', 10: 'A', 11: 'D', 12: 'A', 13: 'B', 14: 'B', 15: 'B', 16: 'C', 17: 'B', 18: 'B', 19: 'A', 20: 'B' };
  var WYJSCIOWE = Object.assign({}, REKOMENDACJA, USTALONE);
  /* Akcent kierunku 1A zapisany w tokens.css: bordo, wybór właściciela z 16.12.2026. Inny odcień przychodzi z panelu design mapy
     albo z kodu wyboru i służy tylko do porównania. */
  var AKCENT_A = '#9F1239';
  /* Litery wariantów, które makieta faktycznie obsługuje. Kod wyboru z inną literą jest pomijany. */
  var LITERY = { 1: 'ABCD', 2: 'ABC', 3: 'ABCD', 4: 'ABC', 5: 'ABCD', 6: 'ABC', 7: 'ABCD', 8: 'ABCD', 9: 'ABC', 10: 'ABC', 11: 'ABCD', 12: 'ABC', 13: 'ABC', 14: 'ABCD', 15: 'ABC', 16: 'ABC', 17: 'ABC', 18: 'ABC', 19: 'ABC', 20: 'ABC' };
  function czyste(v) { var o = {}; Object.keys(v || {}).forEach(function (k) { if (LITERY[k] && LITERY[k].indexOf(v[k]) >= 0) o[k] = v[k]; }); return o; }

  var ICON = {
    play: '<path d="M8 5.5v13l11-6.5z" fill="currentColor" stroke="none"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>', check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    right: '<path d="M9 5l7 7-7 7"/>', left: '<path d="M15 5l-7 7 7 7"/>', up: '<path d="M5 15l7-7 7 7"/>',
    plus: '<path d="M12 5v14M5 12h14"/>', minus: '<path d="M5 12h14"/>',
    list: '<path d="M9 6h11M9 12h11M9 18h11"/><path d="M4.5 6h.01M4.5 12h.01M4.5 18h.01" stroke-width="2.6"/>',
    swap: '<path d="M6 8h12l-3-3M18 16H6l3 3"/>',
    today: '<rect x="4" y="5" width="16" height="15" rx="3"/><path d="M8 3v4M16 3v4M4 10h16"/>',
    grid: '<rect x="4" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5" fill="currentColor"/>',
    chart: '<path d="M4 20h16M7.5 16v-5M12 16V6M16.5 16V9"/>',
    book: '<path d="M5 5.5A1.5 1.5 0 016.5 4H19v14H6.5A1.5 1.5 0 005 19.5v-14zM5 19.5A1.5 1.5 0 006.5 21H19"/>',
    bag: '<path d="M6 8.5h12l1 11.5H5l1-11.5z"/><path d="M9 8.5V7a3 3 0 016 0v1.5"/>',
    drop: '<path d="M12 3.5s6 6 6 10.5a6 6 0 01-12 0c0-4.5 6-10.5 6-10.5z"/>',
    phones: '<path d="M4 14v-2a8 8 0 0116 0v2"/><rect x="3" y="14" width="4.5" height="6.5" rx="1.6"/><rect x="16.5" y="14" width="4.5" height="6.5" rx="1.6"/>',
    towel: '<rect x="6" y="4" width="12" height="16" rx="2"/><path d="M6 15.5h12"/>',
    seat: '<path d="M5 7h7M17 7h2M5 17h2M12 17h7"/><circle cx="14.5" cy="7" r="2.2"/><circle cx="9.5" cy="17" r="2.2"/>',
    cam: '<path d="M4 8.5h3l1.8-2.5h6.4L17 8.5h3V19H4z"/><circle cx="12" cy="13.5" r="3.4"/>',
    warn: '<path d="M12 4l9 15.5H3L12 4z"/><path d="M12 10v4.5M12 17.4h.01"/>',
    info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5M12 8h.01"/>',
    timer: '<circle cx="12" cy="13.5" r="7"/><path d="M12 10v3.5l2.3 1.8M9.5 3.5h5"/>',
    ext: '<path d="M14 5h5v5M19 5l-8 8M11 7H6v11h11v-5"/>',
    low: '<rect x="3" y="8" width="16" height="9" rx="2.5"/><path d="M21.2 11v3M6.5 11v3"/>',
    skip: '<path d="M6 5.5l9 6.5-9 6.5z"/><path d="M18.5 5.5v13"/>',
    gear: '<circle cx="12" cy="12" r="3.2"/><path d="M12 3.5v2.6M12 17.9v2.6M3.5 12h2.6M17.9 12h2.6M6 6l1.8 1.8M16.2 16.2L18 18M6 18l1.8-1.8M16.2 7.8L18 6"/>',
    undo: '<path d="M8 8H5V5"/><path d="M5.5 8a8 8 0 111.2 8.5"/>'
  };
  function ic(n, s) { s = s || 24; return '<svg width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICON[n] + '</svg>'; }
  function esc(t) { return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function mmss(sec) { sec = Math.max(0, Math.ceil(sec)); return Math.floor(sec / 60) + ':' + ('0' + sec % 60).slice(-2); }
  function fmtKg(w) { return w == null ? '?' : String(w).replace('.', ','); }
  function przerwaTxt(sec) { return sec >= 120 ? '2 min' : sec + ' s'; }
  /* Odmiana przy liczebniku: f = [1, 2–4, 5 i więcej], np. seria / serie / serii. */
  function odm(n, f) { n = Math.abs(n); var d = n % 10, s = n % 100; return n === 1 ? f[0] : (d >= 2 && d <= 4 && !(s >= 12 && s <= 14) ? f[1] : f[2]); }
  function ile(n, f) { return n + ' ' + odm(n, f); }
  function wielka(t) { t = String(t || ''); return t.charAt(0).toUpperCase() + t.slice(1); }
  function mala(t) { t = String(t || ''); return t.charAt(0).toLowerCase() + t.slice(1); }
  function dataZ(s) { var p = s.split('-'); return Date.UTC(+p[0], p[1] - 1, +p[2]); }
  function nazwa(c) { return NAZWY_WAR[c.id + ':' + c.wariant] || NAZWY[c.id]; }
  function wariantNazwa(id, klucz) {
    var w = (PLAN.warianty[id] || []).filter(function (x) { return x.klucz === klucz; })[0];
    return w ? w.nazwa : '';
  }
  function cel(c) { return c.czas ? c.czas[0] + '–' + c.czas[1] + ' s' : (c.powt[0] === c.powt[1] ? c.powt[0] : c.powt[0] + '–' + c.powt[1]) + ' powt.'; }
  function suma(lista) { return lista.reduce(function (a, c) { return a + c.serie; }, 0); }

  /* ---------- dane przykładowe ---------- */
  /* Każdy scenariusz ma prawdziwe daty: pon0 to poniedziałek wiersza 0 (rozruch), dzis to dzień makiety.
     Litery w „weeks”: F pełna, P niepełna, S skrócona, W dom albo walking pad, R wolne z planu, Z odpoczynek z reguły,
     M opuszczona, T dziś przed wizytą, kropka przed nami, kreska przed startem. */
  function puste(od, n) { return Array.apply(null, Array(n)).map(function (_, i) { return { lab: String(od + i), s: '.......' }; }); }
  var HIST = { T09: { w: 30, r: [14, 13, 12] }, T01: { w: 35, r: [12, 11, 10] }, T03: { w: 40, r: [11, 10, 9] }, T06: { w: 15, r: [14, 13, 12] }, T07: { w: 20, r: [13, 12] }, T12: { w: 80, r: [13, 12] } };
  var SCEN = {
    start: {
      pon0: '2026-12-14', dzis: '2026-12-16', etykieta: 'Rozruch, pierwsza wizyta', poziom: 1, tydzienTxt: 'Rozruch', dodatek: 'oraz zadanie zero: zdjęcia i ustawienia maszyn',
      zadanieZero: true, hist: {}, baza: null, plan: 5, ustaw: {}, powroty: {},
      weeks: [{ lab: '0', s: '--T....' }].concat(puste(1, 12)), dowody: []
    },
    przyklad: {
      pon0: '2026-12-14', dzis: '2027-01-04', etykieta: 'Tydzień 3 planu', poziom: 3, tydzienTxt: 'Tydzień 3', dodatek: null,
      zadanieZero: false, hist: HIST, baza: 3, plan: 7, ustaw: { T09: '3', T01: '4', T03: '2', T06: '5', T12: '6' }, powroty: { '1:4': true },
      weeks: [{ lab: '0', s: '--FSFWF' }, { lab: '1', s: 'FFPMWFZ' }, { lab: '2', s: 'FWFFWFS' }, { lab: '3', s: 'T......' }].concat(puste(4, 9)),
      dowody: [
        { t: 'Wyciskanie na maszynie', v: '30 → 35 kg', d: '+5 kg od pierwszej wizyty' },
        { t: 'Spięcia brzucha', v: '25 → 30 kg', d: '+5 kg od pierwszej wizyty' }
      ]
    }
  };
  /* Scenariusz powrotu: te same dane, dwa dni później, z dwiema opuszczonymi wizytami. Ekran powrotu czyta fakty stąd. */
  SCEN.powrot = Object.assign({}, SCEN.przyklad, { dzis: '2027-01-06', weeks: SCEN.przyklad.weeks.map(function (t, i) { return i === 3 ? { lab: t.lab, s: 'MMT....' } : t; }) });
  Object.keys(SCEN).forEach(function (k) {
    var s = SCEN[k], n = Math.round((dataZ(s.dzis) - dataZ(s.pon0)) / 864e5), d = new Date(dataZ(s.dzis));
    s.dzienIdx = n % 7; s.tydzIdx = Math.floor(n / 7);
    s.data = DNI_PELNE[s.dzienIdx] + ', ' + d.getUTCDate() + ' ' + MIES_D[d.getUTCMonth()];
  });
  var STANY = { F: 'pełna wizyta', P: 'niepełna wizyta', S: 'wersja skrócona, dzień zaliczony', W: 'dom albo walking pad', R: 'dzień wolny z planu', Z: 'odpoczynek z reguły, zaliczony', M: 'wizyta opuszczona', T: 'dziś, przed wizytą', '.': 'przed nami', '-': 'przed startem' };
  var ZALICZONE = 'FPSWZ';

  function sesjaDnia(poziom) {
    var t = poziom - 1;
    return SESJA.pozycje.map(function (p) {
      return { id: p.cwiczenie, wariant: p.wariant, modul: p.modul, serie: p.serie[t], powt: p.powt, rir: p.rir[t], przerwa: p.przerwaSek[1], naStrone: !!p.naStrone, czas: p.czasSek || null, bezObc: !!BEZ_OBC[p.cwiczenie] };
    });
  }
  /* Wiersz ćwiczenia w planie: stąd zamiennik bierze swój zakres powtórzeń i przerwę. */
  function wiersz(id) {
    var out = null;
    PLAN.sesje.forEach(function (s) { if (s.wariant !== 'codzienny') return; (s.pozycje || []).forEach(function (p) { if (!out && p.cwiczenie === id) out = p; }); });
    return out;
  }
  function film(id, wariant) {
    var f = (wariant && FILMY[id + ':' + wariant]) || FILMY[id];
    if (f && f.videoId) return { videoId: f.videoId, start: f.start || 0, title: f.title + (f.kanal ? ', ' + f.kanal : '') };
    var k = KARTY[id], m = k && k.media.filter(function (x) { return x.kind === 'youtube' && x.role === 'Film'; })[0];
    return m ? { videoId: m.videoId, start: 0, title: m.label } : null;
  }
  function nastepnyCiezki(dzienIdx) {
    var dni = PLAN.harmonogramy.codzienny.dni;
    for (var k = 1; k <= 7; k++) { var d = (dzienIdx + k) % 7; if (dni[DNI_KLUCZ[d]] === 'ciezka') return d; }
    return 0;
  }
  function plaskieZ(weeks) { var out = []; weeks.forEach(function (w) { w.s.split('').forEach(function (s) { out.push(s); }); }); return out; }
  /* Opuszczone dni bezpośrednio przed dzisiejszym, czytane z tych samych danych co siatka. */
  function przerwaZ(sc, fl) {
    var n = sc.tydzIdx * 7 + sc.dzienIdx, out = [], tab = PLAN.harmonogramy.codzienny.tabela[Math.min(sc.poziom, 4) - 1];
    for (var k = n - 1; k >= 0 && fl[k] === 'M'; k--) out.unshift(k);
    return out.map(function (k) { var d = k % 7, co = String(tab[DNI_KLUCZ[d]]).split(/[,+]/)[0].trim(); return { d: d, co: /^L/.test(co) ? 'wizyta ' + co : 'Sesja ' + co }; });
  }
  /* Trzy tony tego samego komunikatu powrotu (decyzja 10). Jedno źródło dla makiety i tabeli w design mapie. */
  function tonyZ(p) {
    var n = p.length, slow = ['Brak przerwy', 'Jeden dzień', 'Dwa dni', 'Trzy dni', 'Cztery dni'][n] || n + ' dni';
    var dni = p.map(function (x, i) { return i ? DNI_PELNE[x.d].toLowerCase() : DNI_PELNE[x.d]; });
    var lista = dni.length > 1 ? dni.slice(0, -1).join(', ') + ' i ' + dni[dni.length - 1] : (dni[0] || 'Dzień');
    var ciezka = p.filter(function (x) { return /^Sesja/.test(x.co); })[0];
    return {
      A: { cel: 'Cel się nie zmienił: sylwetka do zdjęć i modelingu w ok. 6 miesięcy.', fakt: slow + ' od ostatniej wizyty.', dalej: 'Najbliższa wizyta jest dziś: Sesja A' + (ciezka ? ' wraca z ' + DNI_Z[ciezka.d] : '') + '.', btn: 'Wracam do najbliższej wizyty' },
      B: { cel: 'Chciałeś sylwetki do zdjęć i modelingu. To dalej jest w zasięgu.', fakt: lista + (n === 1 ? ' wypadł.' : ' wypadły.') + ' Zdarza się, plan to przewiduje.', dalej: 'Nic nie nadrabiasz. Dziś po prostu robisz Sesję A.', btn: 'Wracam, dziś Sesja A' },
      C: { cel: 'Cel: zdjęcia i modeling, ok. 6 mies.', fakt: ile(n, DZIEN) + ' przerwy.', dalej: 'Dziś: Sesja A.', btn: 'Wracam' }
    };
  }

  /* ---------- instancja ---------- */
  function mount(root, opts) {
    opts = opts || {};
    var S = {
      v: Object.assign({}, WYJSCIOWE, czyste(opts.v)),
      pal: opts.pal || null,                       /* paleta marki (1B): { akcent, tloDark, tloLight } albo null */
      akcentA: opts.akcentA || null,               /* inny odcień akcentu w kierunku 1A albo null (wtedy bordo z tokens.css) */
      tryb: opts.tryb || 'mapa',
      screen: 'dzis', pora: 'wieczor', dane: SCEN[opts.dane] ? opts.dane : 'start',
      ocena: null, ocenaEdycja: false, flaga: false, rezerwa: 2, skrot: false,
      pre: { torba: false, woda: false, sluchawki: false, recznik: false },
      ses: null, sheet: null, toast: null, przeszkoda: null, peek: false, powrot: false, wrocil: false, potw: null
    };
    var KLUCZ_SES = 'etap1-proto-sesja-v2', KLUCZ_OST = 'etap1-proto-ostatni';
    var listeners = [], tickId = null, audio = null, wake = null, toastId = null, flashId = null, palKlucze = [], arkuszByl = null, przerwaByla = false, toastByl = null;
    var mq = global.matchMedia ? global.matchMedia('(prefers-color-scheme: light)') : null;
    root.classList.add('app');

    function scen() { return SCEN[S.dane] || SCEN.start; }

    /* --- plan dnia: ocena poranna i wersja skrócona faktycznie zmieniają listę --- */
    function korekta() {
      var r = PLAN.reguly.ocenaPoranna, b = scen().baza;
      if (S.flaga) return 'skrot';
      if (S.ocena == null) return 'brak';
      if (b == null) return 'bezbazy';
      var d = S.ocena - b;
      return d >= r.progSkrocenia ? 'skrot' : d >= r.progRedukcji ? 'mniej' : 'plan';
    }
    function planDnia() {
      var pelna = sesjaDnia(scen().poziom), k = korekta(), tryb = S.skrot || k === 'skrot' ? 'skrot' : k === 'mniej' ? 'mniej' : 'pelna', lista = pelna;
      if (tryb === 'skrot') { var b = pelna.filter(function (c) { return c.modul === 'M6'; })[0] || pelna[0]; lista = [Object.assign({}, b, { serie: 1 })]; }
      if (tryb === 'mniej') lista = pelna.map(function (c) { return Object.assign({}, c, { serie: Math.max(1, c.serie - 1), rir: c.rir + 1 }); });
      return { tryb: tryb, lista: lista, pelna: pelna, bieznia: tryb === 'skrot' ? [15, 20] : SESJA.rozgrzewka.minuty, zReguly: k === 'skrot' };
    }
    /* Szacunek czasu wizyty w minutach: środek przedziału z planu, pomniejszony o zdjęte serie (przerwa i ok. 45 s pracy).
       W aplikacji zastąpi go średnia z własnych wizyt. */
    function czasWizyty(pd) {
      var srodek = (SESJA.czasMin[0] + SESJA.czasMin[1]) / 2, sek = 0;
      if (pd.tryb === 'skrot') return 25;
      if (pd.tryb === 'mniej') { pd.pelna.forEach(function (c, i) { sek += (c.serie - pd.lista[i].serie) * (c.przerwa + 45); }); return Math.round((srodek - sek / 60) / 5) * 5; }
      return srodek;
    }
    function godz(min) { var m = 22 * 60 + 10 + min; return Math.floor(m / 60) % 24 + ':' + ('0' + m % 60).slice(-2); }
    function doWyjscia() {
      if (S.tryb !== 'proto') return { v: '20 min', t: 'do wyjścia o 21:50' };
      var d = new Date(), m = 21 * 60 + 50 - (d.getHours() * 60 + d.getMinutes());
      if (m > 90) return { v: '21:50', t: 'wyjście z domu, za ' + Math.floor(m / 60) + ' h ' + m % 60 + ' min' };
      if (m > 0) return { v: m + ' min', t: 'do wyjścia o 21:50' };
      return { v: '21:50', t: m > -30 ? 'czas wychodzić' : 'planowa godzina wyjścia' };
    }

    /* --- sesja: zapis trzymany per pozycja planu, każda seria pamięta swoje ćwiczenie --- */
    function startSesji() {
      var pd = planDnia();
      S.ses = { faza: 'bieznia', i: 0, set: 0, kolej: pd.lista.map(function (_, i) { return i; }), lista: pd.lista, log: {}, edit: {}, rest: null, rir: null, ost: null, t0: Date.now(), tKoniec: null, biezniaMin: null, ustaw: Object.assign({}, scen().ustaw || {}), tryb: pd.tryb, naZadanie: pd.tryb === 'skrot' && !pd.zReguly, bieznia: pd.bieznia, dane: S.dane, flash: false };
      S.screen = 'sesja'; S.sheet = null;
      blokadaEkranu();
      try { if (S.tryb === 'proto' && navigator.audioSession) navigator.audioSession.type = 'ambient'; } catch (e) {}
    }
    function logi(idx) { var x = S.ses; return (x && x.log[idx]) || []; }
    function curIdx() { return S.ses.kolej[S.ses.i]; }
    function cur() { return S.ses.lista[curIdx()]; }
    function zrobione(idx) { return logi(idx).length >= S.ses.lista[idx].serie; }
    function planowe(c) { return !c.plan || (c.plan.id === c.id && c.plan.wariant === c.wariant); }
    function kluczUst(c) { return planowe(c) ? c.id : c.id + ':' + c.wariant; }
    function serieRazem() { var x = S.ses; return { zr: x.kolej.reduce(function (a, i) { return a + logi(i).length; }, 0), ws: x.kolej.reduce(function (a, i) { return a + x.lista[i].serie; }, 0) }; }
    /* Pozycja w kolejce następnego niezrobionego ćwiczenia (szuka od bieżącego w przód, potem od początku) albo -1. */
    function nastepnyK() {
      var x = S.ses, n = x.kolej.length;
      for (var k = 1; k <= n; k++) { var p = (x.i + k) % n; if (!zrobione(x.kolej[p])) return p; }
      return -1;
    }
    function idzDo(k) { var x = S.ses; x.i = k; x.set = logi(curIdx()).length; x.edit = {}; }
    function wart() {
      var x = S.ses, c = cur(), swoje = logi(curIdx()).filter(function (s) { return s.id === c.id && s.wariant === c.wariant; }), ost = swoje[swoje.length - 1];
      var h = planowe(c) ? scen().hist[c.id] : null;
      var w = c.bezObc ? 0 : (x.edit.w != null ? x.edit.w : (ost ? ost.w : (h ? h.w : null)));
      var r = x.edit.r != null ? x.edit.r : (h && h.r[x.set] != null ? h.r[x.set] : (c.czas ? c.czas[0] : c.powt[0]));
      return { w: w, r: r, jedn: c.bezObc ? 'bw' : (x.edit.jedn || (ost && ost.jedn) || 'kg'), ost: h };
    }
    function zapiszSerie() {
      var x = S.ses, idx = curIdx(), c = cur(), w = wart();
      if (x.set >= c.serie) return;
      if (w.w == null) { S.sheet = { typ: 'korekta', pole: 'w' }; return; }
      (x.log[idx] = x.log[idx] || []).push({ id: c.id, wariant: c.wariant, w: w.w, r: w.r, rir: c.rir, jedn: w.jedn, czas: !!c.czas });
      x.ost = { idx: idx, n: x.log[idx].length - 1 };
      x.edit = { w: w.w, jedn: w.jedn }; x.rir = c.rir; x.set = x.log[idx].length;
      pingAudio();
      if (x.set < c.serie) x.rest = { end: Date.now() + c.przerwa * 1000, total: c.przerwa };
      else {
        /* Ostatnia seria ćwiczenia: ekran od razu należy do następnego, a przerwa trwa. Dzięki temu „Zajęta?”, film i
           ustawienie dotyczą maszyny, do której właśnie idziesz. */
        var k = nastepnyK();
        if (k >= 0) { idzDo(k); x.rest = { end: Date.now() + c.przerwa * 1000, total: c.przerwa, przejscie: true }; toast('Dalej: ' + nazwa(cur())); }
        else x.rest = null;
      }
      zapamietaj();
    }
    function zakoncz() {
      var x = S.ses; if (!x) return;
      x.faza = 'koniec'; x.rest = null; x.tKoniec = Date.now(); S.screen = 'po'; S.sheet = null;
      try { if (wake) wake.release(); } catch (e) {}
      if (S.tryb === 'proto') { try { localStorage.setItem(KLUCZ_OST, JSON.stringify({ ts: Date.now(), tekst: zapisTekst() })); } catch (e) {} }
      zapamietaj();
    }
    function koniecPrzerwy() {
      var x = S.ses; if (!x || !x.rest) return;
      if (S.tryb === 'mapa') { x.rest.end = Date.now() + x.rest.total * 1000; return; }
      x.rest = null; x.flash = true; beep();
      clearTimeout(flashId);
      flashId = setTimeout(function () { if (S.ses) S.ses.flash = false; var el = root.querySelector('.view-sesja'); if (el) el.classList.remove('flash'); }, 3000);
      toast('Koniec przerwy');
      /* Przy otwartym filmie ekranu nie przerysowujemy, bo odtwarzacz zacząłby od nowa. */
      if (S.sheet && (S.sheet.typ === 'film' || S.sheet.typ === 'karta')) { var t = document.createElement('div'); t.className = 'toast wchodzi'; t.setAttribute('role', 'status'); t.textContent = 'Koniec przerwy'; root.appendChild(t); zapamietaj(); return; }
      render();
    }
    function zapamietaj() {
      if (S.tryb !== 'proto') return;
      try { localStorage.setItem(KLUCZ_SES, JSON.stringify({ ts: Date.now(), dane: S.dane, screen: S.screen, ses: S.ses, ocena: S.ocena, flaga: S.flaga, pre: S.pre, skrot: S.skrot, rezerwa: S.rezerwa, wrocil: S.wrocil })); } catch (e) {}
    }
    function odtworz() {
      if (S.tryb !== 'proto') return;
      try {
        var z = JSON.parse(localStorage.getItem(KLUCZ_SES));
        if (!z || Date.now() - z.ts > 8 * 3600 * 1000) return;
        if (SCEN[z.dane]) S.dane = z.dane;
        S.ses = z.ses || null; S.ocena = z.ocena == null ? S.ocena : z.ocena; S.flaga = !!z.flaga; S.pre = z.pre || S.pre; S.skrot = !!z.skrot; S.wrocil = !!z.wrocil;
        if (z.rezerwa != null) S.rezerwa = z.rezerwa;
        if (z.screen && S.ses) S.screen = z.screen;
      } catch (e) {}
    }
    function blokadaEkranu() {
      try {
        if (S.tryb !== 'proto' || !navigator.wakeLock) return;
        navigator.wakeLock.request('screen').then(function (w) { wake = w; S.wake = true; }, function () { S.wake = false; });
      } catch (e) {}
    }
    function seriaTxt(s) {
      if (s.jedn === 'bw') return s.czas ? s.r + ' s' : s.r + ' powt.';
      return (s.jedn === 'nr' ? 'otwór nr ' + fmtKg(s.w) : fmtKg(s.w) + ' kg') + ' × ' + s.r;
    }
    /* Zapis wizyty jako tekst do Notatek: jedna linia na serię, z ciężarem, powtórzeniami i RIR każdej serii. */
    function zapisTekst() {
      var x = S.ses, sc = scen(); if (!x) return '';
      var r = serieRazem(); if (!r.zr) return '';
      var out = [sc.data + ': ' + (x.tryb === 'skrot' ? 'wersja skrócona zamiast Sesji A' : 'Sesja A') + ' (' + mala(sc.tydzienTxt) + ', poziom ' + sc.poziom + ' planu)'];
      if (x.biezniaMin != null) out.push('Bieżnia: ' + x.biezniaMin + ' min');
      x.kolej.forEach(function (idx) {
        var c = x.lista[idx], grupy = [];
        logi(idx).forEach(function (s) { var g = grupy[grupy.length - 1]; if (!g || g.id !== s.id || g.wariant !== s.wariant) grupy.push(g = { id: s.id, wariant: s.wariant, serie: [] }); g.serie.push(s); });
        grupy.forEach(function (g) {
          var zamiast = c.plan && (c.plan.id !== g.id || c.plan.wariant !== g.wariant), u = x.ustaw[zamiast ? g.id + ':' + g.wariant : g.id], wn = wariantNazwa(g.id, g.wariant);
          out.push(g.id + ' ' + nazwa(g) + (wn ? ', ' + wn : '') + (u ? ', ustawienie ' + u : '') + (zamiast ? ' (zamiast: ' + NAZWY[c.plan.id] + ')' : ''));
          g.serie.forEach(function (s, i) { out.push('  ' + (i + 1) + '. ' + seriaTxt(s) + (s.rir != null ? ', RIR ' + s.rir : '')); });
        });
      });
      out.push('Razem: ' + r.zr + ' z ' + r.ws + ' serii' + (x.tKoniec ? ', ' + ile(Math.max(1, Math.round((x.tKoniec - x.t0) / 60000)), MINUTA) : ''));
      return out.join('\n');
    }
    function ostatniZapis() { try { return JSON.parse(localStorage.getItem(KLUCZ_OST)); } catch (e) { return null; } }

    /* --- zamienniki: lista z modułu planu; zamiennik bierze swój zakres powtórzeń i przerwę z własnego wiersza planu,
           a liczbę serii i RIR z pozycji, którą zastępuje (para T13 + T14 wchodzi ze swoimi seriami) --- */
    function zamienniki(c) {
      var p = c.plan || c, m = PLAN.moduly.filter(function (x) { return x.id === c.modul; })[0], out = [];
      if (!m || c.dodane) return out;                    /* drugie ćwiczenie z pary nie ma własnych zamienników */
      if (m.zamiennikRazem) out.push(m.zamiennikSilownia.slice());
      else m.zamiennikSilownia.forEach(function (z) { var id = z.split(':')[0]; if (!FUNKCJA[p.id] || FUNKCJA[id] === FUNKCJA[p.id]) out.push([z]); });
      return out.filter(function (o) { return o[0] !== c.id + ':' + c.wariant; });
    }
    function pozycjaZ(c, z, razem) {
      var p = z.split(':'), b = c.plan || c, w = wiersz(p[0]), t = scen().poziom - 1;
      var n = { id: p[0], wariant: p[1], modul: c.modul, serie: b.serie, rir: b.rir, powt: b.powt, przerwa: b.przerwa, naStrone: false, czas: null, bezObc: !!BEZ_OBC[p[0]], plan: c.plan || { id: c.id, wariant: c.wariant, serie: c.serie, rir: c.rir, powt: c.powt, przerwa: c.przerwa, naStrone: c.naStrone, czas: c.czas, bezObc: c.bezObc } };
      if (w) {
        if (w.powt) n.powt = w.powt;
        n.czas = w.czasSek || null; n.naStrone = !!w.naStrone; n.przerwa = w.przerwaSek[1];
        if (razem) { n.serie = w.serie[t]; n.rir = w.rir ? w.rir[t] : b.rir; }
      }
      if (n.czas) n.rir = null;
      return n;
    }
    function opisZ(n) { return ile(n.serie, SERIA) + (n.naStrone ? ' na stronę' : '') + ', ' + cel(n); }
    function zamien(arg) {
      var x = S.ses, idx = curIdx(), c = cur(), opcje = arg.split('+'), i;
      if (arg === 'plan') {
        if (!c.plan) return;
        if (c.para != null && !logi(c.para).length) x.kolej = x.kolej.filter(function (k) { return k !== c.para; });
        x.lista[idx] = Object.assign({ modul: c.modul }, c.plan);
        x.i = x.kolej.indexOf(idx);
      } else {
        var n = pozycjaZ(c, opcje[0], opcje.length > 1);
        x.lista[idx] = n;
        for (i = 1; i < opcje.length; i++) { var d = pozycjaZ(c, opcje[i], true); d.plan = n.plan; d.dodane = true; x.lista.push(d); n.para = x.lista.length - 1; x.kolej.splice(x.i + i, 0, x.lista.length - 1); }
      }
      x.set = logi(idx).length; x.edit = {}; S.sheet = null;
      toast(arg === 'plan' ? 'Wracasz do planu: ' + nazwa(cur()) : 'Zamieniono na: ' + opcje.map(function (z) { var p = z.split(':'); return nazwa({ id: p[0], wariant: p[1] }); }).join(' i '));
    }

    /* --- sygnały: dźwięk i stuknięcie (tam, gdzie iOS pozwala) --- */
    function pingAudio() {
      if (S.tryb !== 'proto') return;
      try { var AC = global.AudioContext || global.webkitAudioContext; if (!audio && AC) audio = new AC(); if (audio && audio.state === 'suspended') audio.resume(); } catch (e) {}
    }
    function beep() {
      if (!audio) return;
      try {
        [0, .22].forEach(function (d) {
          var o = audio.createOscillator(), g = audio.createGain();
          o.frequency.value = 880; o.connect(g); g.connect(audio.destination);
          g.gain.setValueAtTime(.0001, audio.currentTime + d); g.gain.exponentialRampToValueAtTime(.25, audio.currentTime + d + .02); g.gain.exponentialRampToValueAtTime(.0001, audio.currentTime + d + .16);
          o.start(audio.currentTime + d); o.stop(audio.currentTime + d + .18);
        });
      } catch (e) {}
    }
    /* Stuknięcie na iOS da się wywołać tylko prawdziwym dotknięciem etykiety powiązanej z przełącznikiem
       (input z atrybutem switch). Dlatego główny przycisk serii jest taką etykietą, gdy decyzja 13 to B albo C. */
    function przyciskSerii(tresc) {
      if (S.v[13] === 'A') return '<button class="btn btn-primary setbtn" data-act="seria">' + tresc + '</button>';
      return '<label class="btn btn-primary setbtn hapl" data-act="seria" role="button" tabindex="0"><input type="checkbox" switch class="hapi" tabindex="-1" aria-hidden="true">' + tresc + '</label>';
    }
    function toast(t) { S.toast = t; clearTimeout(toastId); toastId = setTimeout(function () { S.toast = null; root.querySelectorAll('.toast').forEach(function (el) { el.remove(); }); }, 2200); }

    /* ---------- widoki ---------- */
    function wynikDnia() {
      var x = S.ses; if (!x || x.faza !== 'koniec' || x.dane !== S.dane) return null;
      var r = serieRazem();
      return r.zr < r.ws ? 'P' : (x.tryb === 'skrot' ? 'S' : 'F');
    }
    function wynikTytul(w) { var r = serieRazem(); return w === 'S' ? 'Wersja skrócona zaliczona' : w === 'P' ? 'Sesja A: ' + r.zr + ' z ' + r.ws + ' serii' : 'Sesja A zrobiona'; }
    function vDzis() {
      var sc = scen(), pd = planDnia(), lista = pd.lista, v = S.v, h = [], x = S.ses && S.ses.dane === S.dane ? S.ses : null;
      var skonczona = x && x.faza === 'koniec', wToku = x && x.faza !== 'koniec', serii = suma(lista), min = czasWizyty(pd), w = wynikDnia();
      h.push('<header class="pagehead"><div class="stack"><span class="t-sub">' + esc(sc.data) + '</span><span class="t-h3">' + esc(sc.etykieta) + '</span></div>' + '<div class="rowx" style="gap:8px">' + (v[12] === 'B' ? '<button class="icon-btn" data-act="go" data-arg="regularnosc" aria-label="Regularność">' + ic('grid') + '</button><button class="icon-btn" data-act="go" data-arg="wiecej" aria-label="Ćwiczenia">' + ic('book') + '</button>' : '') + '<button class="icon-btn" data-act="sheet" data-arg="narzedzia" aria-label="' + (S.tryb === 'proto' ? 'Narzędzia prototypu' : 'Ustawienia') + '">' + ic('gear') + '</button></div></header>');
      if (v[19] === 'B' && S.powrot) h.push(powrotKarta());
      h.push(ocena());
      var tytul = skonczona ? wynikTytul(w) : (pd.tryb === 'skrot' ? 'Wersja skrócona' : 'Sesja A');
      var meta, cta, pod = '', r;
      if (skonczona) {
        r = serieRazem(); meta = r.zr + ' z ' + r.ws + ' serii, ' + ile(Math.max(1, Math.round((x.tKoniec - x.t0) / 60000)), MINUTA) + '. Zapis jest na tym telefonie.';
        cta = '<button class="btn btn-primary" data-act="go" data-arg="po">Podsumowanie wizyty</button>';
        if (S.tryb === 'proto') pod = '<button class="btn-quiet" data-act="kopiuj"><u>Kopiuj zapis do notatki</u></button>';
      } else {
        meta = pd.tryb === 'skrot' ? 'Zamiast Sesji A: bieżnia 15–20 min i 1 seria, ' + mala(nazwa(lista[0])) + '. Ok. ' + min + ' min.'
          : ile(lista.length, CWICZ) + ', ' + ile(serii, SERIA) + (pd.tryb === 'mniej' ? ' (o 1 mniej w każdym)' : '') + ', ok. ' + min + ' min';
        cta = '<button class="btn btn-primary" data-act="start">' + (wToku ? 'Wracam do wizyty' : 'Zaczynam wizytę') + '</button>';
        if (wToku) pod = '';
        else if (S.skrot) pod = '<button class="btn-quiet" data-act="pelna"><u>Jednak pełna wizyta</u></button>';
        else if (pd.tryb !== 'skrot') pod = v[20] === 'A' ? '<button class="btn-quiet" data-act="sheet" data-arg="skrot">' + ic('low', 20) + '<u>Wersja skrócona</u></button>'
          : v[20] === 'B' ? '<button class="btn-quiet" data-act="sheet" data-arg="skrot"><u>Nie mam dziś siły</u></button>' : '';
      }
      var przed = S.pora === 'wieczor' && !skonczona && !wToku;
      if (v[4] === 'A') {
        h.push('<section class="card hero"><div class="hero-name"><h1 class="t-title">' + tytul + '</h1>' + (sc.dodatek && !skonczona && pd.tryb !== 'skrot' ? '<p class="t-sub">' + esc(sc.dodatek) + '</p>' : '') + '<p class="t-sub">' + meta + '</p></div>' + (skonczona ? '' : przed ? wyjscieKarta(min) : czasy(min)) + '<div class="hero-actions">' + cta + pod + '</div></section>');
        h.push(listaCw(lista, pd));
      } else if (v[4] === 'B') {
        h.push('<section class="stack" style="gap:14px"><h1 class="t-h2">Plan dnia</h1><ol class="axis">' +
          os('rano', 'Ocena poranna', S.ocena != null ? 'done' : (S.pora === 'rano' ? 'now' : ''), S.ocena != null ? 'Wpisana: ' + S.ocena : 'Jedna liczba od 0 do 10') +
          os('21:30', 'Przygotowanie', przed ? 'now' : (skonczona || wToku ? 'done' : ''), przed ? wyjscie() : 'Torba, woda, słuchawki, ręcznik', true) +
          os('21:50', 'Wyjście z domu', skonczona || wToku ? 'done' : '', '20 min drogi') +
          os('22:10', tytul, wToku ? 'now' : (skonczona ? 'done' : ''), (sc.dodatek && !skonczona && pd.tryb !== 'skrot' ? esc(sc.dodatek) + '. ' : '') + meta) +
          os(godz(min), 'Koniec', '', 'W domu ok. ' + godz(min + 20)) + '</ol><div class="hero-actions">' + cta + pod + '</div></section>');
        h.push(listaCw(lista, pd));
      } else {
        h.push('<section class="sentence"><p class="big">' + (skonczona ? tytul + '.' : 'Dziś ' + (pd.tryb === 'skrot' ? 'wersja skrócona' : 'Sesja A') + '.<br><span>Wyjście 21:50.</span>') + '</p><div class="hero-actions">' + cta + pod + '</div><button class="peek" data-act="peek" aria-expanded="' + S.peek + '">' + ic(S.peek ? 'x' : 'up', 20) + (S.peek ? 'Zwiń plan wizyty' : 'Plan wizyty i filmy') + '</button></section>');
        if (S.peek) h.push(czasy(min) + listaCw(lista, pd));
      }
      return '<section class="view view-dzis">' + h.join('') + '</section>';
    }
    function os(t, co, stan, opis, html) {
      return '<li class="' + stan + '"><time class="num">' + t + '</time><i class="node"></i><div class="what"><b>' + co + '</b>' + (html && stan === 'now' ? opis : '<span class="t-sub">' + opis + '</span>') + '</div></li>';
    }
    function listaCw(lista, pd) {
      var rows = lista.map(function (c, i) {
        return '<li class="exrow"><button class="exrow-main" data-act="karta" data-arg="' + c.id + '"><span class="exrow-n num">' + (i + 1) + '</span><span class="exrow-t"><b>' + nazwa(c) + '</b><small>' + ile(c.serie, SERIA) + ', ' + cel(c) + (c.rir != null ? ', RIR ' + c.rir : '') + '</small></span></button>' + filmBtn(c.id, c.wariant) + '</li>';
      });
      return '<section class="stack" style="gap:6px"><div class="listhead"><h2 class="t-h3">Plan wizyty</h2><span class="t-cap">film jednym dotknięciem</span></div><p class="t-sub">Najpierw bieżnia ' + pd.bieznia[0] + '–' + pd.bieznia[1] + ' min, 5–6 km/h, tempo rozmowy.</p><ol class="exlist">' + rows.join('') + '</ol></section>';
    }
    function filmBtn(id, wariant) {
      var f = film(id, wariant), lab = 'Film: ' + NAZWY[id], arg = id + (wariant ? ':' + wariant : '');
      if (S.v[8] === 'D' && f) return '<a class="icon-btn film" href="https://youtu.be/' + f.videoId + (f.start ? '?t=' + f.start : '') + '" target="_blank" rel="noopener" aria-label="' + lab + ' w aplikacji YouTube">' + ic('ext', 22) + '</a>';
      return '<button class="icon-btn film" data-act="film" data-arg="' + arg + '" aria-label="' + lab + '">' + ic('play', 22) + '</button>';
    }
    function flagaPrzelacznik() { return '<button class="toggle" data-act="flaga" aria-pressed="' + S.flaga + '"><span>Mam objawy pogorszenia po wysiłku</span><i class="sw"></i></button>'; }
    function ocena() {
      if (S.ocenaEdycja || (S.pora === 'rano' && S.ocena == null)) return ocenaBlok();
      return S.pora === 'rano' ? '<div class="stack" style="gap:6px">' + ocenaStatus() + '<div class="flagrow">' + flagaPrzelacznik() + '</div></div>' : ocenaStatus();
    }
    function ocenaStatus() {
      var k = korekta(), b = scen().baza, t;
      if (S.ocena == null && !S.flaga) return '<button class="status" data-act="rano"><span class="dot">' + ic('info', 18) + '</span><span>Ocena poranna jeszcze niewpisana. <b>Wpisz</b></span></button>';
      var pocz = S.ocena == null ? 'Bez oceny porannej' : 'Ocena poranna ' + S.ocena + (b != null ? ', baza ' + b : '');
      if (k === 'skrot') t = (S.flaga ? 'Objawy pogorszenia po wysiłku' : pocz) + ': <b>wersja skrócona, dzień zaliczony</b>';
      else if (k === 'mniej') t = pocz + ': <b>o 1 serię mniej w każdym ćwiczeniu, RIR +1</b>';
      else if (k === 'bezbazy') t = pocz + ' zapisana. <b>Plan bez zmian</b>: baza powstanie z pierwszych ' + PLAN.reguly.ocenaPoranna.bazaZIluOcen + ' ocen';
      else t = pocz + ': <b>plan bez zmian</b>';
      return '<button class="status" data-act="rano" aria-label="Zmień ocenę poranną"><span class="dot num">' + (S.ocena == null ? ic('warn', 18) : S.ocena) + '</span><span>' + t + '</span></button>';
    }
    function ocenaBlok() {
      var v = S.v[15], b = '', i;
      if (v === 'A') {
        var val = S.ocenaTmp == null ? (S.ocena == null ? 3 : S.ocena) : S.ocenaTmp;
        b = '<div class="slider"><div class="slider-track"></div><div class="slider-fill" style="width:' + val * 10 + '%"></div><div class="slider-knob num" style="left:' + val * 10 + '%">' + val + '</div><input type="range" min="0" max="10" step="1" value="' + val + '" aria-label="Ocena poranna" data-inp="ocena"></div><div class="score-ends"><span class="t-cap">0 świetnie</span><span class="t-cap">10 nie da się funkcjonować</span></div><button class="btn btn-second" data-act="ocena" data-arg="' + val + '">Zapisz ocenę ' + val + '</button>';
      } else if (v === 'B') {
        for (i = 0; i <= 10; i++) b += '<button class="num" data-act="ocena" data-arg="' + i + '" aria-pressed="' + (S.ocena === i) + '" aria-label="Ocena ' + i + '">' + i + '</button>';
        b = '<div class="score-grid">' + b + '</div><div class="score-ends"><span class="t-cap">0 świetnie</span><span class="t-cap">10 nie da się funkcjonować</span></div>';
      } else {
        b = '<div class="usual"><button class="btn btn-second" data-act="ocena" data-arg="3">Jak zwykle (3)</button><button class="btn btn-second" data-act="sheet" data-arg="ocena">Inaczej</button></div>';
      }
      return '<section class="card score"><div class="stack" style="gap:4px"><h2 class="t-h3">Jak się czujesz dziś rano?</h2><p class="t-sub">Ogólne zmęczenie i ból w jednej liczbie.</p></div>' + b + flagaPrzelacznik() + (S.ocena != null ? '<button class="btn-quiet" data-act="ocenaok"><u>Gotowe</u></button>' : '') + '</section>';
    }
    function czasy(min) { return '<dl class="facts"><div><dt>Wyjście</dt><dd class="num">21:50</dd></div><div><dt>Start</dt><dd class="num">22:10</dd></div><div><dt>Koniec ok.</dt><dd class="num">' + godz(min) + '</dd></div></dl>'; }
    function listaTorby() {
      return '<div class="checks">' + [['torba', 'bag', 'Torba'], ['woda', 'drop', 'Woda'], ['sluchawki', 'phones', 'Słuchawki'], ['recznik', 'towel', 'Ręcznik']].map(function (c) {
        return '<button class="check" data-act="pre" data-arg="' + c[0] + '" aria-pressed="' + S.pre[c[0]] + '">' + ic(S.pre[c[0]] ? 'check' : c[1], 22) + '<span>' + c[2] + '</span></button>';
      }).join('') + '</div>';
    }
    function licznik() { var w = doWyjscia(); return '<div class="pre-count"><span class="num" data-wyj="v" data-fit>' + w.v + '</span><span class="t-sub" data-wyj="t">' + w.t + '</span></div>'; }
    /* Przygotowanie do wyjścia na osi dnia (4B). */
    function wyjscie() {
      var v = S.v[16];
      if (v === 'A') return '<div class="pre">' + listaTorby() + '</div>';
      if (v === 'B') return '<div class="pre">' + licznik() + '</div>';
      return '<div class="pre">' + licznik() + listaTorby() + '</div>';
    }
    /* To samo na karcie wizyty (4A): odliczanie i godziny w jednym wierszu, żeby film pierwszego ćwiczenia był widoczny bez przewijania. */
    function wyjscieKarta(min) {
      var v = S.v[16];
      if (v === 'A') return czasy(min) + listaTorby();
      return '<div class="leave">' + licznik() + '<dl class="facts two"><div><dt>Start</dt><dd class="num">22:10</dd></div><div><dt>Koniec ok.</dt><dd class="num">' + godz(min) + '</dd></div></dl></div>' + (v === 'C' ? listaTorby() : '');
    }

    /* --- sesja --- */
    function stanK(k) { var x = S.ses; return zrobione(x.kolej[k]) ? 'done' : (k === x.i ? 'cur' : ''); }
    function vSesja() {
      var x = S.ses, v = S.v;
      if (x.faza === 'bieznia') return vBieznia();
      var c = cur(), h = [];
      if (v[6] === 'A') return '<section class="view view-sesja' + (x.flash ? ' flash' : '') + '">' + naglowekSesji(false) + '<div class="sesslist">' + x.kolej.map(function (idx, k) {
        var e = x.lista[idx], done = zrobione(idx), n = logi(idx).length;
        if (k === x.i) return '<div class="sesscard cur">' + cwBlok(c) + '</div>';
        return '<button class="sesscard' + (done ? ' done' : '') + '" data-act="skocz" data-arg="' + k + '"><span class="sesscard-head"><span class="exrow-n num">' + (k + 1) + '</span><span class="exrow-t grow"><b>' + nazwa(e) + '</b><small>' + (done ? 'zrobione' : (n ? n + ' z ' + e.serie + ' serii' : ile(e.serie, SERIA) + ', ' + cel(e))) + '</small></span>' + (done ? ic('check', 22) : '') + '</span></button>';
      }).join('') + '</div></section>';
      h.push(naglowekSesji(v[6] === 'C'));
      h.push(cwBlok(c));
      if (v[6] === 'B') h.push('<div class="pager"><button class="icon-btn" data-act="poprz" aria-label="Poprzednie ćwiczenie"' + (x.i === 0 ? ' disabled' : '') + '>' + ic('left') + '</button><div class="dots">' + x.kolej.map(function (_, k) { return '<i class="' + stanK(k) + '"></i>'; }).join('') + '</div><button class="icon-btn" data-act="nast" aria-label="Następne ćwiczenie"' + (x.i + 1 >= x.kolej.length ? ' disabled' : '') + '>' + ic('right') + '</button></div>');
      return '<section class="view view-sesja' + (x.flash ? ' flash' : '') + '">' + h.join('') + '</section>';
    }
    function naglowekSesji(zPaskiem) {
      var x = S.ses, bars = x.kolej.map(function (_, k) { return '<i class="' + stanK(k) + '"></i>'; }).join(''), gdzie = 'Ćwiczenie ' + (x.i + 1) + ' z ' + x.kolej.length;
      var nazwaS = x.tryb === 'skrot' ? 'Wersja skrócona' : 'Sesja A';
      var srodek = zPaskiem ? '<button class="prog" data-act="sheet" data-arg="lista" aria-label="' + gdzie + '. Pokaż listę ćwiczeń"><span class="prog-bars">' + bars + '</span><small>' + gdzie + ', dotknij, aby zobaczyć listę</small></button>'
        : '<div class="prog"><small>' + nazwaS + ', ' + (x.faza === 'bieznia' ? 'rozgrzewka' : mala(gdzie)) + '</small></div>';
      return '<header class="sess-head"><button class="icon-btn" data-act="wyjdz" aria-label="Wróć do ekranu Dziś">' + ic('x') + '</button>' + srodek + '</header>';
    }
    function vBieznia() {
      var sc = scen(), x = S.ses, b = x.bieznia;
      return '<section class="view view-sesja">' + naglowekSesji(false) + '<div class="ex-title"><h1 class="t-h2">Bieżnia</h1><p class="t-sub">' + b[0] + '–' + b[1] + ' min, 5–6 km/h. Tempo, przy którym możesz swobodnie rozmawiać.</p></div>' +
        '<div class="timer"><div class="ring"><svg viewBox="0 0 100 100"><circle class="track" cx="50" cy="50" r="44"/><circle class="arc" cx="50" cy="50" r="44" stroke-dasharray="276.5" stroke-dashoffset="276.5" data-arc="up"/></svg><div class="ring-in"><span class="tval num" data-tval="up" data-fit>0:00</span><span class="tsub">cel: ' + b[0] + '–' + b[1] + ' min</span></div></div></div>' +
        (sc.zadanieZero ? '<div class="hint first">' + ic('cam') + '<span>Zadanie zero: po bieżni obejdź strefę maszyn. Przy każdym ćwiczeniu przypomnę o zdjęciu maszyny i zapisaniu ustawienia.</span></div>' : '') +
        '<div class="hint">' + ic('warn') + '<span>Na koniec zwolnij do marszu na 1–2 min, zamiast schodzić od razu. Świszczący oddech, kaszel albo ucisk w klatce: przerwij i zgłoś to lekarzowi.</span></div>' +
        '<button class="btn btn-primary" data-act="biezniaok">Bieżnia zrobiona</button></section>';
    }
    function wolno(c) { var po = PLAN.bezpieczenstwo.wolneWstawanie.po; return po.indexOf(c.id) >= 0 || po.indexOf(c.id + ':' + c.wariant) >= 0; }
    function cwBlok(c) {
      var x = S.ses, v = S.v, idx = curIdx(), w = wart(), l = logi(idx), h = [], f = film(c.id, c.wariant), wn = wariantNazwa(c.id, c.wariant), arg = c.id + ':' + c.wariant;
      var k = KARTY[c.id], u = x.ustaw[kluczUst(c)], pierwszy = scen().zadanieZero && !u && !c.bezObc, poprz = x.ost && x.ost.idx !== idx ? x.lista[x.ost.idx] : null;
      if (v[8] === 'A') h.push(player(c.id, c.wariant, false));
      if (v[8] === 'C') h.push('<button class="player loop" data-act="film" data-arg="' + arg + '" aria-label="Film: ' + nazwa(c) + '"><span class="player-poster"><span class="t-h3">' + nazwa(c) + '</span><small>podgląd w pętli, symulacja. Dotknij, aby otworzyć film</small></span><i class="bar"></i></button>');
      h.push('<div class="ex-title"><h1 class="t-h2">' + nazwa(c) + '</h1><p class="t-sub">' + (wn ? wn + ', ' : '') + k.muscles.join(', ').toLowerCase() + (planowe(c) ? '' : '. Zamiast: ' + mala(NAZWY[c.plan.id])) + '</p></div>');
      var chips = [];
      if (v[8] === 'B') chips.push('<button class="chip chip-film" data-act="film" data-arg="' + arg + '">' + ic('play', 18) + 'Film</button>');
      if (v[8] === 'D' && f) chips.push('<a class="chip chip-film" href="https://youtu.be/' + f.videoId + (f.start ? '?t=' + f.start : '') + '" target="_blank" rel="noopener">' + ic('ext', 18) + 'Film w YouTube</a>');
      if (!c.bezObc) chips.push('<button class="chip chip-setting' + (u ? '' : ' todo') + '" data-act="sheet" data-arg="ustaw"><i class="badge">' + ic('seat', 16) + '</i>' + (u ? 'Ustawienie ' + esc(u) : 'Zapisz ustawienie') + '</button>');
      chips.push('<button class="chip" data-act="sheet" data-arg="zamien">' + ic('swap', 18) + (v[17] === 'A' ? 'Zamień' : 'Zajęta?') + '</button>');
      if (v[8] !== 'B') chips.push('<button class="chip" data-act="karta" data-arg="' + arg + '">' + ic('info', 18) + 'Technika</button>');
      h.push('<div class="chips">' + chips.join('') + '</div>');
      if (pierwszy) h.push('<div class="hint first">' + ic('cam') + '<span>Pierwszy raz na tej maszynie: zrób zdjęcie razem z tabliczką i zapisz ustawienie (numer otworu).</span></div>');
      h.push('<div class="sets">' + Array.apply(null, Array(c.serie)).map(function (_, i) {
        var s = l[i]; return '<span class="setpill' + (s ? ' done' : i === x.set ? ' cur' : '') + '">' + (s ? ic('check', 14) + (s.jedn === 'bw' ? (s.czas ? s.r + ' s' : '× ' + s.r) : (s.jedn === 'nr' ? 'nr ' : '') + fmtKg(s.w) + ' × ' + s.r) : 'seria ' + (i + 1)) + '</span>';
      }).join('') + '</div>');
      if (x.rest && v[9] === 'C') h.push(timerRing());
      else {
        h.push(kontrolkaSerii(c, w));
        if (x.rest && v[9] === 'B' && x.set < c.serie) h.push('<div class="pod-seria">' + rirBlok() + cofnijBtn() + '</div>');
      }
      if (poprz && wolno(poprz) && !l.length) h.push('<div class="hint">' + ic('warn') + '<span>Wstań powoli: najpierw usiądź na 3–5 s.</span></div>');
      if (wolno(c)) h.push('<div class="hint">' + ic('warn') + '<span>' + (c.id === 'T12' ? 'Po serii wstawaj powoli; po suwnicy zawroty są najbardziej prawdopodobne.' : 'Po serii wstawaj powoli: najpierw usiądź na 3–5 s.') + '</span></div>');
      h.push('<ol class="cues">' + k.steps.map(function (s) { return '<li>' + esc(wielka(s)) + '</li>'; }).join('') + '</ol>');
      return h.join('');
    }
    function kontrolkaSerii(c, w) {
      var x = S.ses, v = S.v[7], jedn = w.jedn, idx = curIdx();
      if (x.set >= c.serie) {
        var k = nastepnyK(), nx = k >= 0 ? x.lista[x.kolej[k]] : null;
        return '<div class="target"><p class="t-h3">' + (nx ? 'To ćwiczenie jest zrobione.' : 'Wszystkie serie zrobione.') + '</p>' + (x.ost && x.ost.idx === idx ? rirBlok() : '') + '<button class="btn btn-primary" data-act="' + (nx ? 'dalej' : 'zakoncz') + '">' + (nx ? 'Dalej: ' + nazwa(nx) : 'Zakończ wizytę') + '</button>' + (x.ost && x.ost.idx === idx ? cofnijBtn() : '') + '</div>';
      }
      var ost = w.ost ? 'Ostatnio: ' + fmtKg(w.ost.w) + ' kg × ' + w.ost.r.slice(0, c.serie).join(', ')
        : c.bezObc ? (c.czas ? 'Bez ciężaru: zapisujesz sekundy utrzymania.' : 'Bez dokładanego ciężaru: zapisujesz powtórzenia.')
        : 'Pierwszy raz: dobierz ciężar, przy którym ' + (c.powt[0] === c.powt[1] ? c.powt[0] : c.powt[0] + '–' + c.powt[1]) + ' powtórzeń zostawia zapas ' + c.rir + '.';
      var top = '<div class="target-top"><span class="t-label">Seria ' + (x.set + 1) + ' z ' + c.serie + (c.naStrone ? ' na stronę' : '') + ', cel ' + cel(c) + (c.rir != null ? ', RIR ' + c.rir : '') + '</span></div>';
      var przycisk = function (txt) { return przyciskSerii(txt + '<small>przerwa ' + przerwaTxt(c.przerwa) + ' ruszy sama</small>'); };
      var rLab = c.czas ? 'sekundy' : 'powtórzenia', body;
      if (c.bezObc) body = '<div class="steprow"><span class="t-label">' + wielka(rLab) + '</span>' + stepper('r', w.r, c.czas ? 's' : '') + '</div>' + przycisk('Zrobione');
      else {
        var wTxt = fmtKg(w.w) + (jedn === 'kg' ? ' kg' : '');
        var wBox = '<button class="numbox' + (w.w == null ? ' brak' : '') + '" data-act="korekta" data-arg="w" aria-label="' + (jedn === 'nr' ? 'Numer otworu' : 'Ciężar') + ': ' + (w.w == null ? 'brak' : wTxt) + '. Dotknij, aby zmienić"><span class="lab">' + (jedn === 'nr' ? 'numer otworu' : 'ciężar') + '</span><span class="val num" data-fit>' + fmtKg(w.w) + (jedn === 'kg' ? '<small>kg</small>' : '') + '</span></button>';
        var rBox = '<button class="numbox" data-act="korekta" data-arg="r" aria-label="Powtórzenia: ' + w.r + '. Dotknij, aby zmienić"><span class="lab">powtórzenia</span><span class="val num" data-fit>' + w.r + '</span></button>';
        if (v === 'A') body = '<div class="nums">' + wBox + '<span class="times num">×</span>' + rBox + '</div>' + przycisk('Zrobione');
        else if (v === 'B') body = '<div class="steprow"><span class="t-label">' + (jedn === 'nr' ? 'Numer otworu' : 'Ciężar') + '</span>' + stepper('w', fmtKg(w.w), jedn === 'kg' ? 'kg' : '') + '</div><div class="steprow"><span class="t-label">Powtórzenia</span>' + stepper('r', w.r, '') + '</div>' + przycisk('Zapisz serię ' + (x.set + 1));
        else if (v === 'C') body = '<div class="wheels"><div class="wheel" role="group" tabindex="0" data-kolo="w" aria-label="Ciężar w kilogramach, przewiń, aby zmienić">' + kolo(w.w == null ? 20 : w.w, jedn === 'nr' ? 1 : 2.5) + '</div><div class="wheel" role="group" tabindex="0" data-kolo="r" aria-label="Powtórzenia, przewiń, aby zmienić">' + kolo(w.r, 1) + '</div></div>' + przycisk('Zapisz serię ' + (x.set + 1));
        else body = '<div class="nums hyb">' + wBox + '<div class="steprow"><span class="t-label">powtórzenia</span>' + stepper('r', w.r, '') + '</div></div>' + przycisk('Zrobione');
      }
      return '<div class="target">' + top + body + '<p class="t-cap">' + ost + '</p></div>';
    }
    function stepper(pole, val, jedn) {
      return '<div class="stepper"><button data-act="krok" data-arg="' + pole + ':-1" aria-label="Mniej">' + ic('minus') + '</button><span class="val num" data-fit>' + val + (jedn ? '<small>' + jedn + '</small>' : '') + '</span><button data-act="krok" data-arg="' + pole + ':1" aria-label="Więcej">' + ic('plus') + '</button></div>';
    }
    function kolo(val, krok) {
      var out = ''; for (var i = -6; i <= 6; i++) { var n = val + i * krok; if (n < 0) continue; out += '<div class="num' + (i === 0 ? ' sel' : '') + '" data-n="' + n + '">' + fmtKg(n) + '</div>'; }
      return out;
    }
    function potem() { var x = S.ses, c = cur(); return x.set < c.serie ? 'potem seria ' + (x.set + 1) + ' z ' + c.serie : 'potem koniec'; }
    function cofnijBtn() { return '<button class="btn-quiet" data-act="cofnij">' + ic('undo', 18) + '<u>Cofnij zapis serii</u></button>'; }
    /* RIR dotyczy ostatnio zapisanej serii; w przerwie przed następną maszyną jest to seria poprzedniego ćwiczenia. */
    function rirBlok() {
      var x = S.ses, o = x.ost; if (!o) return '';
      var s = logi(o.idx)[o.n]; if (!s || s.rir == null) return '';
      var inne = o.idx !== curIdx();
      return '<div class="rir"><span class="t-label">Ile zostało w zapasie?' + (inne ? ' Ostatnia seria: ' + mala(nazwa(s)) + '.' : '') + '</span><div class="rir-opts">' + [1, 2, 3, 4, 5].map(function (n) { return '<button class="num" data-act="rir" data-arg="' + n + '" aria-pressed="' + (s.rir === n) + '" aria-label="RIR ' + n + (n === 5 ? ' lub więcej' : '') + '">' + n + (n === 5 ? '+' : '') + '</button>'; }).join('') + '</div></div>';
    }
    function timerRing() {
      var x = S.ses;
      return '<div class="timer"><div class="ring"><svg viewBox="0 0 100 100"><circle class="track" cx="50" cy="50" r="44"/><circle class="arc" cx="50" cy="50" r="44" stroke-dasharray="276.5" stroke-dashoffset="0" data-arc="down"/></svg><div class="ring-in"><span class="tval num" data-tval="down" data-fit>' + mmss(x.rest.total) + '</span><span class="tsub">' + potem() + '</span></div></div>' + rirBlok() + '<div class="timer-actions"><button class="btn btn-second" data-act="plus15">+15 s</button><button class="btn btn-second" data-act="pomin">' + ic('skip', 20) + 'Pomiń</button></div>' + cofnijBtn() + '</div>';
    }
    function timerPelny() {
      var x = S.ses, c = cur(), w = wart();
      var co = x.rest.przejscie ? 'Następne: ' + nazwa(c) + '. Masz czas, żeby przejść do maszyny.' : nazwa(c) + (c.bezObc ? '' : ', ' + fmtKg(w.w) + (w.jedn === 'kg' ? ' kg' : '')) + ', cel ' + cel(c);
      return '<div class="timer-full"><span class="t-label">Przerwa</span><span class="tval num" data-tval="down" data-fit>' + mmss(x.rest.total) + '</span><div class="next"><p class="t-h3">' + wielka(potem()) + '</p><p class="t-sub">' + co + '</p></div>' + rirBlok() + '<div class="timer-actions"><button class="btn btn-second" data-act="plus15">+15 s</button><button class="btn btn-second" data-act="pomin">' + ic('skip', 20) + 'Pomiń</button></div>' + cofnijBtn() + '</div>';
    }
    function timerPasek() {
      var x = S.ses;
      return '<div class="timer-bar"><i class="fillbar" data-bar="down" style="width:100%"></i>' + ic('timer') + '<span class="tval num" data-tval="down">' + mmss(x.rest.total) + '</span><span class="t-sub grow">przerwa</span><button class="chip" data-act="plus15">+15 s</button><button class="chip" data-act="pomin">Pomiń</button></div>';
    }
    function player(id, wariant, auto) {
      var f = film(id, wariant);
      if (!f) return '<div class="photo-slot">' + ic('play') + '<span>Film do tego ćwiczenia jest w trakcie doboru. Poniżej punkty kluczowe.</span></div>';
      if (global.BEZ_OSADZANIA) return '<div class="photo-slot">' + ic('play') + '<span>W tym podglądzie film się nie osadza. W wersji na GitHub Pages rusza tu sam, bez dźwięku.</span></div>';
      if (auto && navigator.onLine !== false) return '<div class="player">' + ramka(f.videoId, f.start, true) + '</div>';
      if (auto) return '<div class="photo-slot">' + ic('info') + '<span>Brak połączenia, więc film się nie wczyta. Punkty kluczowe są poniżej.</span></div>';
      return '<div class="player" data-player="' + f.videoId + '" data-start="' + (f.start || 0) + '"><button class="player-poster" data-act="odtworz" aria-label="Odtwórz film: ' + NAZWY[id] + '"><span class="play">' + ic('play', 30) + '</span><small>' + esc(f.title || NAZWY[id]) + '</small></button></div>';
    }
    function ramka(id, start, cicho) {
      return '<iframe src="https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1&playsinline=1&rel=0' + (cicho ? '&mute=1' : '') + '&start=' + (start || 0) + '" title="Film z techniką" referrerpolicy="strict-origin-when-cross-origin" allow="autoplay; encrypted-media; picture-in-picture; fullscreen"></iframe>';
    }

    /* --- regularność: siatka, liczniki i ekran powrotu czytają te same tygodnie --- */
    function tygodnie() {
      var sc = scen(), w = wynikDnia();
      return sc.weeks.map(function (t, i) { return i === sc.tydzIdx && w ? { lab: t.lab, s: t.s.substr(0, sc.dzienIdx) + w + t.s.substr(sc.dzienIdx + 1) } : t; });
    }
    function plaskie() { return plaskieZ(tygodnie()); }
    function zal(s) { return ZALICZONE.indexOf(s) >= 0; }
    function ileZal(t) { return t.s.split('').filter(zal).length; }
    /* Tygodnie planu (bez rozruchu), które już minęły i mają co najmniej 5 zaliczonych dni. */
    function ukonczone() { var sc = scen(), w = tygodnie(), min = 0, ok = 0; w.forEach(function (t, i) { if (i < 1 || i >= sc.tydzIdx) return; min++; if (ileZal(t) >= 5) ok++; }); return { ok: ok, min: min }; }
    function passa() {
      var d = plaskie().filter(function (s) { return s !== '-' && s !== '.' && s !== 'T' && s !== 'R'; }), v = S.v[14], n = 0, i;
      var dobry = function (s) { return s !== 'M'; };
      if (v === 'A') { for (i = d.length - 1; i >= 0 && dobry(d[i]); i--) n++; return { n: n, jedn: odm(n, DZIEN), opis: 'Dni z rzędu. Pierwszy opuszczony dzień zeruje licznik.' }; }
      if (v === 'B') { for (i = d.length - 1; i >= 0; i--) { if (dobry(d[i])) n++; else if (i > 0 && !dobry(d[i - 1])) break; } return { n: n, jedn: odm(n, DZIEN), opis: 'Liczy zaliczone dni. Jedno potknięcie nie przerywa; przerywają dopiero dwa opuszczone dni z rzędu.' }; }
      if (v === 'C') {
        var sc = scen(), w = tygodnie();
        for (i = sc.tydzIdx - 1; i >= 1; i--) { if (ileZal(w[i]) >= 5) n++; else break; }
        return { n: n, jedn: n === 1 ? 'tydzień' : 'tyg.', opis: 'Tygodnie ukończone z rzędu, bez rozruchu. Pojedyncze dni nie zerują licznika.' };
      }
      n = d.filter(dobry).length; return { n: n, jedn: 'łącznie', opis: 'Wszystkie zaliczone dni od startu. Ten licznik nigdy nie maleje.' };
    }
    function czyPowrot(t, d) { var sc = scen(); return !!(sc.powroty && sc.powroty[t + ':' + d]) || (S.dane === 'powrot' && t === sc.tydzIdx && d === sc.dzienIdx && !!wynikDnia()); }
    function czyDzis(t, d) { var sc = scen(); return t === sc.tydzIdx && d === sc.dzienIdx; }
    function komorka(s, powrot, dzis) {
      var c = s === '.' ? 'fut' : s === '-' ? 'pre' : s;
      return '<i class="cell s-' + c + (powrot ? ' ret' : '') + (dzis ? ' is-today' : '') + '" role="img" aria-label="' + (dzis && s !== 'T' ? 'dziś, ' : '') + STANY[s] + (powrot ? ', powrót po przerwie' : '') + '"></i>';
    }
    function siatka() {
      var sc = scen(), w = tygodnie(), v = S.v[5], h = '', biez = sc.tydzIdx;
      if (v === 'A') {
        h = '<div class="g-gh" style="--cols:' + w.length + '"><span></span>' + w.map(function (x) { return '<span class="wk">' + x.lab + '</span>'; }).join('');
        for (var d = 0; d < 7; d++) h += '<span class="lab">' + DNI[d] + '</span>' + w.map(function (x, wi) { return komorka(x.s[d], czyPowrot(wi, d), czyDzis(wi, d)); }).join('');
        return h + '</div>';
      }
      if (v === 'B') {
        var d0 = dataZ(sc.pon0), dz = new Date(dataZ(sc.dzis)), rok = dz.getUTCFullYear(), mi = dz.getUTCMonth(), fl = plaskieZ(w);
        var przes = (new Date(Date.UTC(rok, mi, 1)).getUTCDay() + 6) % 7, ileDni = new Date(Date.UTC(rok, mi + 1, 0)).getUTCDate();
        h = '<p class="g-month-t">' + MIES[mi] + ' ' + rok + '</p><div class="g-month">' + DNI.map(function (x) { return '<span class="lab">' + x + '</span>'; }).join('');
        for (var p = 0; p < przes; p++) h += '<span></span>';
        for (var dzien = 1; dzien <= ileDni; dzien++) {
          var n = Math.round((Date.UTC(rok, mi, dzien) - d0) / 864e5), s = n < 0 ? '-' : (fl[n] || '.'), t = Math.floor(n / 7), dd = ((n % 7) + 7) % 7;
          h += '<div class="mday' + (n >= 0 && czyDzis(t, dd) ? ' today' : '') + '"><span>' + dzien + '</span>' + komorka(s, n >= 0 && czyPowrot(t, dd), n >= 0 && czyDzis(t, dd)) + '</div>';
        }
        return h + '</div>';
      }
      if (v === 'C') {
        var R = 16, C = 2 * Math.PI * R, tyd = w[biez];
        h = '<div class="g-rings">' + tyd.s.split('').map(function (s, i) {
          var ileP = s === 'F' ? 1 : s === 'P' ? .5 : s === 'S' ? .75 : s === 'W' ? 1 : s === 'Z' ? 1 : 0;
          return '<div class="rg' + (czyDzis(biez, i) ? ' today' : '') + '"><svg viewBox="0 0 40 40" role="img" aria-label="' + DNI[i] + ', ' + STANY[s] + '"><circle class="track" cx="20" cy="20" r="' + R + '"/>' + (ileP ? '<circle class="arc' + (s === 'W' ? ' w' : '') + '" cx="20" cy="20" r="' + R + '" stroke-dasharray="' + C.toFixed(1) + '" stroke-dashoffset="' + (C * (1 - ileP)).toFixed(1) + '" transform="rotate(-90 20 20)"/>' : '') + '</svg>' + DNI[i] + '</div>';
        }).join('') + '</div><div class="pastweeks">' + w.slice(0, biez).map(function (x, i) { return { x: x, i: i }; }).reverse().map(function (o) { return '<div class="pw"><span class="wk">' + o.x.lab + '</span>' + o.x.s.split('').map(function (s, di) { return komorka(s, czyPowrot(o.i, di), false); }).join('') + '</div>'; }).join('') + '</div>';
        return h;
      }
      h = '<div class="g-stack"><span></span>' + DNI.map(function (x) { return '<span class="lab">' + x + '</span>'; }).join('') + '<span></span>';
      w.forEach(function (x, i) { h += '<span class="wk' + (i === biez ? ' cur' : '') + '">' + x.lab + '</span>' + x.s.split('').map(function (s, di) { return komorka(s, czyPowrot(i, di), czyDzis(i, di)); }).join('') + '<i class="pin' + (i === biez ? ' cur' : '') + '"></i>'; });
      return h + '</div>';
    }
    function vRegularnosc() {
      var sc = scen(), p = passa(), w = tygodnie(), tyd = w[sc.tydzIdx], zrob = ileZal(tyd), uk = ukonczone(), wynik = wynikDnia();
      var dow = sc.dowody.concat(uk.min ? [{ t: 'Tygodnie ukończone', v: uk.ok + ' z ' + uk.min, d: 'cel: 10 z 12' }] : []);
      var h = '<header class="pagehead"><h1 class="t-title">Regularność</h1>' + (S.v[12] === 'B' ? '<button class="icon-btn" data-act="go" data-arg="dzis" aria-label="Wróć do ekranu Dziś">' + ic('x') + '</button>' : (S.dane !== 'start' ? '<span class="demo-tag">dane przykładowe</span>' : '')) + '</header>';
      h += '<div class="tiles"><div class="tile"><span class="t-label">' + sc.tydzienTxt + '</span><span class="big num">' + zrob + '<small> z ' + sc.plan + '</small></span><span class="t-cap">' + (sc.plan === 7 ? 'wizyt, próg dobrego tygodnia: 5' : 'wizyt do niedzieli') + '</span></div><div class="tile"><span class="t-label">Passa</span><span class="big num">' + p.n + '<small> ' + p.jedn + '</small></span><span class="t-cap">' + (S.v[14] === 'D' ? 'bez zerowania' : S.v[14] === 'C' ? 'liczona tygodniami' : S.v[14] === 'B' ? 'znosi jedno potknięcie' : 'dni z rzędu') + '</span></div></div>';
      h += '<div class="weekstrip">' + tyd.s.split('').map(function (s, i) { var dzis = czyDzis(sc.tydzIdx, i); return '<div class="wday' + (dzis ? ' today' : '') + '">' + komorka(s, czyPowrot(sc.tydzIdx, i), dzis) + DNI[i] + '</div>'; }).join('') + '</div>';
      h += '<section class="gridwrap"><div class="listhead"><h2 class="t-h3">12 tygodni planu</h2><span class="t-cap">ukończone: ' + uk.ok + ', cel: 10 z 12</span></div>' + siatka() + '<div class="legend">' + [['F', 'pełna'], ['P', 'niepełna'], ['S', 'skrócona'], ['W', 'dom, walking pad'], ['Z', 'odpoczynek z reguły'], ['M', 'opuszczona'], ['R', 'wolne z planu (wariant podstawowy)']].map(function (l) { return '<span>' + komorka(l[0]) + l[1] + '</span>'; }).join('') + '<span>' + komorka('F', true) + 'powrót po przerwie</span></div><p class="t-cap">' + p.opis + ' Wiersz 0 to rozruch przed tygodniem 1. Rezerwa na ten tydzień: ' + S.rezerwa + ' z 2 dni w wersji skróconej na żądanie.</p></section>';
      h += '<section class="stack" style="gap:4px"><h2 class="t-h3">Dowody postępu</h2>' + (dow.length ? '<div class="proofs">' + dow.map(function (d) { return '<div class="proof"><span>' + d.t + '</span><span class="v num">' + d.v + '</span><small>' + d.d + '</small></div>'; }).join('') + '</div>' : '<p class="empty">' + (wynik ? 'Pierwsza kratka zapalona.' : 'Pierwsza kratka zapali się po dzisiejszej wizycie.') + ' Dowody postępu pojawią się, gdy to samo ćwiczenie zrobisz drugi raz.</p>') + '</section>';
      return '<section class="view">' + h + '</section>';
    }

    /* --- po wizycie --- */
    /* Dowód postępu liczony z zapisu tej wizyty względem ostatniej sesji: najpierw wyższy ciężar, potem więcej powtórzeń. */
    function dowodPostepu() {
      var x = S.ses, hist = scen().hist, naj = null;
      x.kolej.forEach(function (idx) {
        var c = x.lista[idx], o = hist[c.id], l = logi(idx).filter(function (s) { return s.id === c.id && s.jedn === 'kg'; });
        if (!o || !l.length || !planowe(c)) return;
        var w = Math.max.apply(null, l.map(function (s) { return s.w; })), dw = w - o.w, dr = 0, n = Math.min(l.length, o.r.length);
        for (var i = 0; i < n; i++) dr += l[i].r - o.r[i];
        var k = dw > 0 ? { waga: 2, ile: dw, v: '+' + fmtKg(dw) + ' kg', sub: nazwa(c) + ': ' + fmtKg(w) + ' kg, ostatnio ' + fmtKg(o.w) + ' kg' }
          : dw === 0 && dr > 0 ? { waga: 1, ile: dr, v: '+' + dr + ' powt.', sub: nazwa(c) + ', ' + fmtKg(w) + ' kg: ' + l.slice(0, n).map(function (s) { return s.r; }).join(', ') + ' (ostatnio ' + o.r.slice(0, n).join(', ') + ')' } : null;
        if (k && (!naj || k.waga > naj.waga || (k.waga === naj.waga && k.ile > naj.ile))) naj = k;
      });
      return naj;
    }
    function vPo() {
      var v = S.v[11], x = S.ses, sc = scen(), r = serieRazem(), w = wynikDnia() || 'F', h, tyd = tygodnie()[sc.tydzIdx];
      var min = Math.max(1, Math.round(((x.tKoniec || Date.now()) - x.t0) / 60000)), ilecw = x.kolej.filter(function (i) { return logi(i).length; }).length, p = przerwaZ(sc, plaskieZ(sc.weeks)).length;
      var nums = '<div class="po-nums"><div><span class="num">' + r.zr + '</span><small>z ' + r.ws + ' serii</small></div><div><span class="num">' + min + '</span><small>' + odm(min, MINUTA) + '</small></div><div><span class="num">' + ilecw + '</span><small>' + odm(ilecw, CWICZ) + '</small></div></div>';
      var gdzie = S.dane === 'start' ? 'To pierwsza kratka w siatce.' : 'To ' + ileZal(tyd) + '. zaliczony dzień w tygodniu ' + sc.tydzIdx + '.';
      var kratka = '<div class="lit"><span class="burst"><i class="cell s-' + w + (p ? ' ret' : '') + ' pop"></i></span><div class="stack" style="gap:4px"><span class="t-h3">' + (w === 'P' ? 'Kratka zapalona w połowie' : 'Kratka zapalona') + '</span><span class="t-sub">' + gdzie + (w === 'P' ? ' Niepełna wizyta też się liczy.' : '') + '</span></div></div>';
      var d = dowodPostepu(), dowod;
      /* Kolejność: powrót po przerwie jest ważniejszy niż wszystko inne; po wersji skróconej zamiast dowodu jest stan rezerwy. */
      if (p) dowod = '<div class="proofline"><span class="t-label">Powrót po przerwie</span><span class="v num">' + ile(p, DZIEN) + '</span><span class="t-sub">przerwy zakończone dzisiejszą wizytą. Ta kratka dostaje znacznik powrotu.</span></div>';
      else if (w === 'S') dowod = x.naZadanie ? '<div class="proofline"><span class="t-label">Rezerwa na ten tydzień</span><span class="v num">' + S.rezerwa + ' z 2 dni</span><span class="t-sub">Wersja skrócona na żądanie jest na dni, w których inaczej nie byłoby wizyty.</span></div>' : '';
      else if (d) dowod = '<div class="proofline"><span class="t-label">Dowód postępu</span><span class="v num">' + d.v + '</span><span class="t-sub">' + d.sub + '</span></div>';
      else dowod = '<div class="proofline"><span class="t-label">Punkt odniesienia zapisany</span><span class="v num">' + ile(r.zr, SERIA) + '</span><span class="t-sub">' + (Object.keys(sc.hist).length ? 'Tyle samo co ostatnio. Dowód pojawi się, gdy dojdzie powtórzenie albo ciężar.' : 'Od następnej Sesji A zobaczysz tu różnicę względem dziś.') + '</span></div>';
      h = '<div class="stack" style="gap:8px"><span class="t-label">' + esc(sc.data) + '</span><h1 class="t-title">' + wynikTytul(w) + '</h1>' + (w === 'S' ? '<p class="t-sub">Sesja A wraca do kolejki na ' + DNI_NA[nastepnyCiezki(sc.dzienIdx)] + '.</p>' : '') + '</div>';
      if (v === 'A') h += nums;
      else if (v === 'B') h += kratka;
      else if (v === 'C') h += dowod;
      else h += kratka + dowod;
      h += '<div class="hint">' + ic('warn') + '<span>Wstań powoli i wypij wodę. Jutro rano wpisz ocenę poranną.</span></div>';
      h += '<div class="stack" style="gap:6px"><button class="btn btn-primary" data-act="go" data-arg="regularnosc">Zobacz regularność</button>' + (w === 'P' ? '<button class="btn btn-second" data-act="wznow">Wróć do wizyty</button>' : '') + (S.tryb === 'proto' ? '<button class="btn-quiet" data-act="kopiuj"><u>Kopiuj zapis wizyty do notatki</u></button>' : '') + (S.v[12] === 'B' ? '' : '<button class="btn-quiet" data-act="go" data-arg="dzis"><u>Wróć do ekranu Dziś</u></button>') + '</div>';
      return '<section class="view view-po">' + h + '</section>';
    }

    /* --- powrót --- */
    function przerwa() { return przerwaZ(scen(), plaskieZ(scen().weeks)); }
    function powrotTresc() {
      var t = tonyZ(przerwa())[S.v[10]];
      return '<p class="back-goal">' + t.cel + '</p><div class="stack" style="gap:10px"><p class="t-h3">' + t.fakt + '</p><ul class="back-facts">' + przerwa().map(function (x) { return '<li>' + DNI_PELNE[x.d] + ', ' + x.co + '<span>nie odbyła się</span></li>'; }).join('') + '</ul><p class="t-sub">' + t.dalej + '</p></div>';
    }
    function vPowrot() {
      var t = tonyZ(przerwa())[S.v[10]], prz = '';
      if (S.v[19] === 'B') return vDzis();
      if (S.v[19] === 'C') prz = '<div class="stack" style="gap:10px"><span class="t-label">Co przeszkodziło? Nie musisz odpowiadać.</span><div class="obst">' + ['pora', 'dojazd', 'zmęczenie', 'coś innego'].map(function (p) { return '<button data-act="przeszkoda" data-arg="' + p + '" aria-pressed="' + (S.przeszkoda === p) + '">' + p + '</button>'; }).join('') + '</div></div>';
      return '<section class="view view-powrot">' + powrotTresc() + prz + '<button class="btn btn-primary" data-act="wracam">' + t.btn + '</button></section>';
    }
    function powrotKarta() {
      var t = tonyZ(przerwa())[S.v[10]];
      return '<section class="card stack" style="gap:12px"><p class="t-h3">' + t.fakt + ' ' + t.cel + '</p><p class="t-sub">' + t.dalej + '</p><button class="btn btn-second" data-act="wracam">' + t.btn + '</button></section>';
    }

    /* --- pozostałe karty prototypu --- */
    function vWiecej() {
      var h = '<header class="pagehead"><h1 class="t-title">Ćwiczenia</h1>' + (S.v[12] === 'B' ? '<button class="icon-btn" data-act="go" data-arg="dzis" aria-label="Wróć do ekranu Dziś">' + ic('x') + '</button>' : '') + '</header>';
      h += '<ol class="exlist">' + Object.keys(NAZWY).map(function (id) { return '<li class="exrow"><button class="exrow-main lib" data-act="karta" data-arg="' + id + '"><span class="exrow-n num">' + id + '</span><span class="exrow-t"><b>' + NAZWY[id] + '</b><small>' + KARTY[id].muscles.join(', ').toLowerCase() + '</small></span></button>' + filmBtn(id) + '</li>'; }).join('') + '</ol>';
      return '<section class="view">' + h + '</section>';
    }
    function vPostep() {
      return '<section class="view"><header class="pagehead"><h1 class="t-title">Postęp</h1></header><p class="empty">Poza zakresem prototypu. W aplikacji znajdą się tu wykresy: ocena poranna z linią bazy, masa ciała, obwód talii oraz ciężar i powtórzenia w T01, T03, T04 i T09.</p></section>';
    }

    /* --- arkusze --- */
    function glowa(tytul, pod) {
      return '<div class="sheet-head"><div class="stack" style="gap:2px"><h2 class="t-h2" id="sheet-t">' + tytul + '</h2>' + (pod ? '<span class="t-sub">' + pod + '</span>' : '') + '</div><button class="icon-btn" data-act="zamknij" aria-label="Zamknij">' + ic('x') + '</button></div>';
    }
    function potw(klucz, tekst, ostrz) { return S.potw === klucz ? '<small class="warn-t">' + ostrz + '</small>' : '<small>' + tekst + '</small>'; }
    function arkusz() {
      var a = S.sheet, h = '', x = S.ses, i;
      if (!a) return '';
      if (a.typ === 'film' || a.typ === 'karta') {
        var id = a.id, k = KARTY[id], f = film(id, a.wariant), zF = a.typ === 'film' || S.v[8] === 'A';
        h = glowa(nazwa({ id: id, wariant: a.wariant }), k.muscles.join(', ').toLowerCase());
        if (zF) h += player(id, a.wariant, a.auto);
        if (zF && f) h += '<a class="btn btn-second" href="https://youtu.be/' + f.videoId + (f.start ? '?t=' + f.start : '') + '" target="_blank" rel="noopener">' + ic('ext', 20) + 'Otwórz w aplikacji YouTube</a>';
        h += '<ol class="cues">' + k.steps.map(function (s) { return '<li>' + esc(wielka(s)) + '</li>'; }).join('') + '</ol>';
        h += '<div class="photo-slot">' + ic('cam') + '<span>Tu pojawi się zdjęcie Twojej maszyny z zadania zero i zapisane ustawienie.</span></div>';
        if (a.typ === 'karta') {
          h += '<div class="kv"><span class="t-label">Ustawienie</span><p>' + esc(wielka(k.setup)) + '</p></div><div class="kv"><span class="t-label">Dobrze, jeśli</span><p>' + esc(wielka(k.goodIf)) + '</p></div><div class="kv"><span class="t-label">Błąd i korekta</span><ul class="errs">' + k.errors.map(function (e) { return '<li><b>' + esc(wielka(e.error)) + '</b><span>' + esc(wielka(e.fix)) + '</span></li>'; }).join('') + '</ul></div>';
          k.notes.forEach(function (n) { h += '<div class="kv"><span class="t-label">' + esc(n.label) + '</span><p>' + esc(n.text) + '</p></div>'; });
        } else h += '<button class="btn-quiet" data-act="karta" data-arg="' + id + (a.wariant ? ':' + a.wariant : '') + '"><u>Pełna karta: ustawienie, błędy i korekty</u></button>';
      } else if (a.typ === 'zamien') {
        var c = cur(), zam = zamienniki(c), v = S.v[17], ostatnie = nastepnyK() < 0 || (x.kolej.filter(function (kk) { return !zrobione(kk); }).length < 2);
        var opcja = function (o, first) {
          var poz = o.map(function (z) { return pozycjaZ(c, z, o.length > 1); });
          return '<button class="opt' + (first ? ' first' : '') + '" data-act="zamienna" data-arg="' + o.join('+') + '"><span class="grow"><b>' + poz.map(nazwa).join(' i ') + '</b><small>' + (o.length > 1 ? 'para z planu, każde: ' + opisZ(poz[0]) : (wariantNazwa(poz[0].id, poz[0].wariant) + ', ' + opisZ(poz[0]))) + '</small></span>' + ic('swap') + '</button>';
        };
        h = glowa(v === 'A' ? 'Zamień ćwiczenie' : 'Maszyna zajęta', nazwa(c)) + '<div class="opts">';
        if (v === 'B') h += '<button class="opt first" data-act="pozniej"' + (ostatnie ? ' disabled' : '') + '><span class="grow"><b>Zrób później</b><small>' + (ostatnie ? 'To ostatnie ćwiczenie wizyty, więc nie ma czego przesuwać.' : 'Przesuwa to ćwiczenie na koniec wizyty. Nic nie przepada.') + '</small></span>' + ic('right') + '</button>';
        if (v === 'C') h += (zam[0] ? opcja(zam[0], true) : '') + (zam.length > 1 ? '<button class="btn-quiet" data-act="toast" data-arg="W aplikacji: pełna lista odpowiedników"><u>Pokaż inne odpowiedniki (' + (zam.length - 1) + ')</u></button>' : '');
        else h += zam.map(function (o, n) { return opcja(o, v === 'A' && n === 0); }).join('');
        if (!zam.length) h += '<p class="t-sub">Plan nie podaje innego odpowiednika dla tego ćwiczenia.</p>';
        if (!planowe(c) && !c.dodane) h += '<button class="opt" data-act="zamienna" data-arg="plan"><span class="grow"><b>Wróć do planu: ' + NAZWY[c.plan.id] + '</b><small>Cofa zamianę. Zapisane serie zostają.</small></span>' + ic('undo') + '</button>';
        h += '</div><p class="t-cap">Zamiennik przejmuje liczbę serii i RIR z planu tej pozycji, a zakres powtórzeń i przerwę ma własne.</p>';
      } else if (a.typ === 'lista') {
        var r = serieRazem();
        h = glowa(x.tryb === 'skrot' ? 'Wersja skrócona' : 'Sesja A', r.zr + ' z ' + r.ws + ' serii') + '<ol class="exlist">' + x.kolej.map(function (idx, kk) {
          var e = x.lista[idx], st = stanK(kk), n = logi(idx).length;
          return '<li class="exrow ' + st + '"><button class="exrow-main" data-act="skocz" data-arg="' + kk + '"><span class="exrow-n num">' + (kk + 1) + '</span><span class="exrow-t"><b>' + nazwa(e) + '</b><small>' + (st === 'done' ? 'zrobione' : (kk === x.i ? 'teraz, ' : '') + (n ? n + ' z ' + e.serie + ' serii' : ile(e.serie, SERIA) + ', ' + cel(e))) + '</small></span></button>' + filmBtn(e.id, e.wariant) + '</li>';
        }).join('') + '</ol>';
        if (r.zr && r.zr < r.ws) h += '<button class="btn btn-second" data-act="zakoncz">Zakończ wizytę teraz</button><p class="t-cap">Zostało ' + ile(r.ws - r.zr, SERIA) + '. Kratka dostanie stan „niepełna”, a do wizyty można wrócić z podsumowania.</p>';
      } else if (a.typ === 'skrot') {
        var pd = planDnia(), b = pd.pelna.filter(function (cc) { return cc.modul === 'M6'; })[0] || pd.pelna[0];
        h = glowa('Wersja skrócona') + '<p>Bieżnia 15–20 min i 1 seria: ' + mala(nazwa(b)) + '. Dzień jest zaliczony, a Sesja A wraca do kolejki na ' + DNI_NA[nastepnyCiezki(scen().dzienIdx)] + '.</p><p class="t-sub">Rezerwa na ten tydzień: ' + S.rezerwa + ' z 2 dni. Jest na dni, w których inaczej nie byłoby wizyty.</p><button class="btn btn-primary" data-act="skrotok"' + (S.rezerwa ? '' : ' disabled') + '>Robię wersję skróconą</button><button class="btn btn-second" data-act="zamknij">Jednak pełna wizyta</button>';
      } else if (a.typ === 'korekta') {
        var w = wart(), pole = a.pole, jest = pole === 'w', cc2 = cur();
        h = glowa(jest ? (w.jedn === 'nr' ? 'Numer otworu' : 'Ciężar') : (cc2.czas ? 'Sekundy' : 'Powtórzenia'));
        if (jest) h += '<div class="usual"><button class="btn btn-second' + (w.jedn !== 'nr' ? ' on' : '') + '" data-act="jedn" data-arg="kg" aria-pressed="' + (w.jedn !== 'nr') + '">kilogramy</button><button class="btn btn-second' + (w.jedn === 'nr' ? ' on' : '') + '" data-act="jedn" data-arg="nr" aria-pressed="' + (w.jedn === 'nr') + '">numer otworu</button></div>';
        h += stepper(pole, jest ? fmtKg(w.w == null ? 0 : w.w) : w.r, jest ? (w.jedn !== 'nr' ? 'kg' : '') : (cc2.czas ? 's' : ''));
        if (jest && w.jedn !== 'nr') h += '<div class="usual"><button class="btn btn-second" data-act="krok" data-arg="w:-2">−5 kg</button><button class="btn btn-second" data-act="krok" data-arg="w:2">+5 kg</button></div>';
        h += '<button class="btn btn-primary" data-act="zamknij">Gotowe</button>';
      } else if (a.typ === 'ustaw') {
        var cu = cur(), val = x.ustaw[kluczUst(cu)] || '', b2 = '';
        for (i = 1; i <= 12; i++) b2 += '<button class="num" data-act="ustawok" data-arg="' + i + '" aria-pressed="' + (String(i) === String(val)) + '">' + i + '</button>';
        h = glowa('Ustawienie maszyny', nazwa(cu)) + '<div class="kv"><span class="t-label">Jak ustawić</span><p>' + esc(wielka(KARTY[cu.id].setup)) + '</p></div><p class="t-sub">Elementy do regulacji są na wielu maszynach żółte. Zapisz numer otworu albo pozycji, przy której to ustawienie Ci pasuje.</p><div class="score-grid">' + b2 + '</div><div class="photo-slot">' + ic('cam') + '<span>Zdjęcie maszyny zrób dziś aparatem telefonu. W aplikacji przypniesz je do ćwiczenia.</span></div>';
      } else if (a.typ === 'narzedzia') {
        h = glowa(S.tryb === 'proto' ? 'Narzędzia prototypu' : 'Ustawienia');
        if (S.tryb === 'proto') {
          var mam = x ? serieRazem().zr : 0, ost = ostatniZapis(), strata = 'Dotknij jeszcze raz, aby potwierdzić. Zapis tej wizyty (' + ile(mam, SERIA) + ') zniknie.';
          h += '<div class="opts"><button class="opt" data-act="dane"><span class="grow"><b>Dane: ' + (S.dane === 'start' ? 'dzień pierwszy' : S.dane === 'powrot' ? 'powrót po dwóch dniach' : 'przykład z tygodnia 3') + '</b>' + potw('dane', 'Przełącz, żeby zobaczyć wypełnioną siatkę i gotowe ciężary', strata) + '</span>' + ic('swap') + '</button>' +
            '<button class="opt" data-act="porarano"><span class="grow"><b>Pora: ' + (S.pora === 'rano' ? 'rano' : 'wieczór') + '</b><small>Rano pojawia się ocena poranna</small></span>' + ic('swap') + '</button>' +
            '<button class="opt" data-act="symuluj"><span class="grow"><b>Symuluj dwa opuszczone dni</b>' + potw('symuluj', 'Pokazuje ekran powrotu na danych przykładowych', strata) + '</span>' + ic('right') + '</button>' +
            '<button class="opt" data-act="kopiuj"><span class="grow"><b>Kopiuj zapis wizyty</b><small>' + (mam ? 'Bieżąca wizyta: ' + ile(mam, SERIA) + '. Tekst do wklejenia w Notatki' : ost ? 'Ostatnia skończona wizyta, zapisana ' + new Date(ost.ts).toLocaleString('pl-PL', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }) : 'Jeszcze nie ma zapisanych serii') + '</small></span>' + ic('right') + '</button>' +
            '<button class="opt" data-act="wyczysc"' + (x ? '' : ' disabled') + '><span class="grow"><b>Zacznij wizytę od nowa</b>' + potw('wyczysc', x ? 'Usuwa zapis dzisiejszej wizyty z tego telefonu' : 'Nie ma rozpoczętej wizyty', strata) + '</span>' + ic('x') + '</button></div>' +
            '<p class="t-cap">' + (S.wake === true ? 'Ekran pozostaje włączony w trakcie wizyty.' : S.wake === false ? 'Telefon nie pozwolił utrzymać włączonego ekranu, więc może on zgasnąć.' : 'Blokada wygaszania ekranu włącza się po rozpoczęciu wizyty.') + '</p>';
        } else h += '<p class="t-sub">W aplikacji znajdą się tu: wariant planu i data startu, godzina wyjścia, kopia zapasowa oraz stałe zasady bezpieczeństwa.</p>';
      } else if (a.typ === 'ocena') {
        var bb = ''; for (i = 0; i <= 10; i++) bb += '<button class="num" data-act="ocena" data-arg="' + i + '" aria-pressed="' + (S.ocena === i) + '">' + i + '</button>';
        h = glowa('Ocena poranna') + '<div class="score-grid">' + bb + '</div><div class="score-ends"><span class="t-cap">0 świetnie</span><span class="t-cap">10 nie da się funkcjonować</span></div>';
      }
      return '<div class="sheet-wrap"><div class="scrim" data-act="zamknij"></div><div class="sheet' + (S.screen === 'sesja' ? ' sheet-session' : '') + '" role="dialog" aria-modal="true" aria-labelledby="sheet-t" tabindex="-1"><i class="sheet-grab"></i>' + h + '</div></div>';
    }
    function pasek() {
      var v = S.v[12];
      if (S.screen === 'sesja' || S.screen === 'po' || (S.screen === 'powrot' && S.v[19] !== 'B')) return '<div class="nav-none"></div>';
      if (v === 'B') return '<div class="nav-none"></div>';
      var karty = v === 'A' ? [['dzis', 'today', 'Dziś'], ['regularnosc', 'grid', 'Regularność'], ['postep', 'chart', 'Postęp'], ['wiecej', 'book', 'Ćwiczenia']] : [['dzis', 'today', 'Dziś'], ['regularnosc', 'grid', 'Regularność'], ['wiecej', 'book', 'Ćwiczenia']];
      var akt = S.screen === 'powrot' ? 'dzis' : S.screen;
      return '<nav class="tabbar" aria-label="Główna nawigacja">' + karty.map(function (k) { return '<button class="tab" data-act="go" data-arg="' + k[0] + '"' + (akt === k[0] ? ' aria-current="page"' : '') + '><span class="tab-ic">' + ic(k[1], 26) + '</span>' + k[2] + '</button>'; }).join('') + '</nav>';
    }

    /* ---------- render ---------- */
    function trybKoloru() { var v = S.v[2]; return v === 'B' ? 'light' : v === 'C' ? (mq && mq.matches ? 'light' : 'dark') : 'dark'; }
    function atrybuty() {
      var v = S.v, tryb = trybKoloru();
      root.dataset.dir = v[1]; root.dataset.mode = tryb; root.dataset.type = v[3]; root.dataset.motion = v[13]; root.dataset.scale = v[18];
      palKlucze.forEach(function (p) { root.style.removeProperty(p); }); palKlucze = [];
      var tok = null;
      /* Paleta marki liczona zawsze dla trybu, który faktycznie widać, z tłem przypisanym do tego trybu. */
      if (v[1] === 'B' && S.pal && global.Paleta) tok = global.Paleta.z(S.pal.akcent, tryb === 'light' ? S.pal.tloLight : S.pal.tloDark, tryb);
      /* Kierunek A z własnym odcieniem akcentu: powierzchnie zostają z tokens.css, a odcienie akcentu
         (napis na przycisku, tekst, wypełnienia, obrys) są dobierane do nich tak, żeby mieściły się w normie. */
      if (v[1] === 'A' && S.akcentA && S.akcentA !== AKCENT_A && global.Paleta) {
        var cs = getComputedStyle(root), g = function (n) { return cs.getPropertyValue(n).trim(); };
        tok = global.Paleta.akcent(S.akcentA, { bg: g('--bg'), surface: g('--surface'), surface2: g('--surface2'), cell: g('--cell'), text: g('--text') });
      }
      if (tok) Object.keys(tok).forEach(function (p) { root.style.setProperty(p, tok[p]); palKlucze.push(p); });
    }
    /* Duże liczby (ciężar, powtórzenia, timer) zmniejszają się, gdy nie mieszczą się w swoim polu,
       np. 102,5 kg albo krój zastępczy. Nic nie wychodzi poza ekran. */
    function dopasuj() {
      root.querySelectorAll('[data-fit]').forEach(function (el) {
        el.style.fontSize = '';
        var max = el.clientWidth, need = el.scrollWidth;
        if (max > 0 && need > max + .5) { var fs = parseFloat(getComputedStyle(el).fontSize); el.style.fontSize = Math.max(fs * .4, fs * max / need * .98) + 'px'; }
      });
    }
    function render() {
      atrybuty();
      var scr = root.querySelector('.scr'), top = scr ? scr.scrollTop : 0, ten = scr ? scr.dataset.screen : null;
      var body = S.screen === 'dzis' ? vDzis() : S.screen === 'sesja' ? vSesja() : S.screen === 'regularnosc' ? vRegularnosc() : S.screen === 'po' ? vPo() : S.screen === 'powrot' ? vPowrot() : S.screen === 'postep' ? vPostep() : vWiecej();
      var x = S.ses, nak = '';
      if (S.screen === 'sesja' && x && x.rest && x.faza === 'cw') nak = S.v[9] === 'A' ? timerPelny() : S.v[9] === 'B' ? timerPasek() : '';
      root.innerHTML = '<div class="scr" data-screen="' + S.screen + '">' + body + '</div>' + (S.v[9] === 'B' ? nak : '') + pasek() + (S.v[9] === 'A' ? nak : '') + arkusz() + (S.toast ? '<div class="toast" role="status">' + esc(S.toast) + '</div>' : '');
      var n = root.querySelector('.scr'); if (n && ten === S.screen) n.scrollTop = top;
      /* Animacja wejścia tylko wtedy, gdy arkusz, pełny timer albo komunikat właśnie się pojawił.
         Ponowne narysowanie ekranu (np. po dotknięciu „+” w arkuszu) nie może jej powtarzać. */
      var klucz = S.sheet ? S.sheet.typ + ':' + (S.sheet.id || S.sheet.pole || '') : null, nowyArkusz = !!klucz && klucz !== arkuszByl;
      var sw = root.querySelector('.sheet-wrap'), tf = root.querySelector('.timer-full'), to = root.querySelector('.toast');
      if (sw && nowyArkusz) sw.classList.add('wchodzi');
      if (tf && !przerwaByla) tf.classList.add('wchodzi');
      if (to && S.toast !== toastByl) to.classList.add('wchodzi');
      arkuszByl = klucz; przerwaByla = !!tf; toastByl = S.toast;
      root.querySelectorAll('.wheel').forEach(function (w) {
        var s = w.querySelector('.sel'); if (s) w.scrollTop = s.offsetTop - w.offsetTop - (w.clientHeight - s.offsetHeight) / 2;
        var tm; w.addEventListener('scroll', function () {
          clearTimeout(tm); tm = setTimeout(function () {
            var mid = w.scrollTop + w.clientHeight / 2, best = null, bd = 1e9;
            w.querySelectorAll('div').forEach(function (d) { var c = d.offsetTop - w.offsetTop + d.offsetHeight / 2, dd = Math.abs(c - mid); if (dd < bd) { bd = dd; best = d; } });
            if (!best || !S.ses) return;
            w.querySelectorAll('.sel').forEach(function (d) { d.classList.remove('sel'); }); best.classList.add('sel');
            S.ses.edit[w.dataset.kolo] = Number(best.dataset.n);
          }, 140);
        }, { passive: true });
      });
      dopasuj();
      tick();
      /* Fokus wchodzi do arkusza tylko w prototypie; w design mapie zostaje przy liście decyzji. */
      if (nowyArkusz && S.tryb === 'proto') { var sh = root.querySelector('.sheet'); if (sh) try { sh.focus({ preventScroll: true }); } catch (e) {} }
      if (!S.sheet) S.potw = null;
      if (S.tryb === 'proto') { var bg = getComputedStyle(root).getPropertyValue('--bg').trim(); if (bg) document.querySelectorAll('meta[name="theme-color"]').forEach(function (m) { m.setAttribute('content', bg); }); }
      if (S.ses) zapamietaj();
      listeners.forEach(function (f) { f(S); });
    }
    function tick() {
      if (S.tryb === 'proto' && S.screen === 'dzis') {
        var wy = doWyjscia(), a1 = root.querySelector('[data-wyj="v"]'), a2 = root.querySelector('[data-wyj="t"]');
        if (a1 && a1.textContent !== wy.v) { a1.textContent = wy.v; dopasuj(); }
        if (a2 && a2.textContent !== wy.t) a2.textContent = wy.t;
      }
      var x = S.ses; if (!x) return;
      if (x.faza === 'bieznia' && S.screen === 'sesja') {
        var el = (Date.now() - x.t0) / 1000, t = root.querySelector('[data-tval="up"]'), a = root.querySelector('[data-arc="up"]');
        if (S.tryb === 'mapa') el = 7 * 60 + 24;
        if (t) t.textContent = mmss(el); if (a) a.style.strokeDashoffset = String(276.5 * (1 - Math.min(1, el / (x.bieznia[1] * 60))));
      }
      if (x.rest) {
        var left = (x.rest.end - Date.now()) / 1000;
        if (left <= 0) { koniecPrzerwy(); left = x.rest ? x.rest.total : 0; if (!x.rest) return; }
        root.querySelectorAll('[data-tval="down"]').forEach(function (e) { e.textContent = mmss(left); });
        var arc = root.querySelector('[data-arc="down"]'); if (arc) arc.style.strokeDashoffset = String(276.5 * (1 - left / x.rest.total));
        var bar = root.querySelector('[data-bar="down"]'); if (bar) bar.style.width = (100 * left / x.rest.total) + '%';
      }
    }
    tickId = setInterval(tick, 250);

    /* ---------- zdarzenia ---------- */
    /* Działania, które kasują zapis wizyty, wymagają drugiego dotknięcia w tym samym arkuszu. */
    function pewne(klucz) {
      var mam = S.ses ? serieRazem().zr : 0;
      if (!mam || S.potw === klucz) { S.potw = null; return true; }
      S.potw = klucz; return false;
    }
    function symulujWizyte() {
      startSesji();
      var x = S.ses, h = scen().hist;
      x.kolej.forEach(function (idx) {
        var c = x.lista[idx], o = h[c.id] || { w: 20, r: [] }; x.log[idx] = [];
        for (var i = 0; i < c.serie; i++) x.log[idx].push({ id: c.id, wariant: c.wariant, w: o.w, r: (o.r[i] != null ? o.r[i] : c.powt[0]) + (c.id === 'T01' && i > 0 ? 1 : 0), rir: c.rir, jedn: 'kg', czas: false });
      });
      x.faza = 'koniec'; x.i = x.kolej.length - 1; x.set = cur().serie; x.t0 = Date.now() - 64 * 60000; x.tKoniec = Date.now(); x.biezniaMin = 12;
    }
    var AKCJE = {
      go: function (a) { S.screen = a; S.sheet = null; },
      start: function () {
        var x = S.ses && S.ses.dane === S.dane ? S.ses : null;
        if (x && x.faza === 'koniec') { S.screen = 'po'; S.sheet = null; return; }
        if (!x) startSesji(); else { S.screen = 'sesja'; S.sheet = null; }
        pingAudio();
      },
      wyjdz: function () { S.screen = 'dzis'; },
      biezniaok: function () { var x = S.ses; x.faza = 'cw'; x.biezniaMin = S.tryb === 'proto' ? Math.max(1, Math.round((Date.now() - x.t0) / 60000)) : 12; toast('Zwolnij do marszu na 1–2 min'); },
      seria: function () { zapiszSerie(); },
      krok: function (a) {
        var p = a.split(':'), x = S.ses, w = wart(), d = Number(p[1]), c = cur();
        if (p[0] === 'w') { var krok = w.jedn === 'nr' ? 1 : 2.5; x.edit.w = Math.max(0, (w.w == null ? 0 : w.w) + d * krok); }
        else x.edit.r = Math.max(c.czas ? 5 : 1, w.r + d * (c.czas ? 5 : 1));
      },
      korekta: function (a) { S.sheet = { typ: 'korekta', pole: a }; },
      jedn: function (a) { S.ses.edit.jedn = a; },
      rir: function (a) { var x = S.ses, o = x.ost, l = o && x.log[o.idx]; x.rir = Number(a); if (l && l[o.n]) l[o.n].rir = x.rir; zapamietaj(); },
      plus15: function () { var r = S.ses.rest; if (r) { r.end += 15000; r.total += 15; } },
      cofnij: function () {
        var x = S.ses, o = x.ost, l = o && x.log[o.idx]; if (!l || !l.length) return;
        var s = l.pop(); x.i = x.kolej.indexOf(o.idx); x.set = l.length; x.rest = null; x.edit = { w: s.jedn === 'bw' ? null : s.w, r: s.r, jedn: s.jedn === 'bw' ? null : s.jedn };
        x.ost = l.length ? { idx: o.idx, n: l.length - 1 } : null; zapamietaj(); toast('Cofnięto zapis serii');
      },
      pomin: function () { var x = S.ses; if (x) x.rest = null; },
      dalej: function () { var k = nastepnyK(); if (k >= 0) { idzDo(k); S.ses.rest = null; } },
      zakoncz: function () { zakoncz(); },
      wznow: function () { var x = S.ses; if (!x) return; x.faza = 'cw'; x.tKoniec = null; var k = zrobione(curIdx()) ? nastepnyK() : x.i; if (k >= 0) idzDo(k); S.screen = 'sesja'; blokadaEkranu(); },
      poprz: function () { var x = S.ses; if (x.i > 0) { idzDo(x.i - 1); x.rest = null; } },
      nast: function () { var x = S.ses; if (x.i + 1 < x.kolej.length) { idzDo(x.i + 1); x.rest = null; } },
      skocz: function (a) { idzDo(Number(a)); S.ses.rest = null; S.sheet = null; },
      film: function (a) { var p = a.split(':'); S.sheet = { typ: S.v[8] === 'A' ? 'karta' : 'film', id: p[0], wariant: p[1] || null, auto: true }; },
      karta: function (a) { var p = a.split(':'); S.sheet = { typ: 'karta', id: p[0], wariant: p[1] || null }; },
      sheet: function (a) { S.sheet = { typ: a }; S.potw = null; },
      zamknij: function () { S.sheet = null; },
      zamienna: function (a) { zamien(a); },
      pozniej: function () {
        /* Bieżące ćwiczenie idzie na koniec kolejki; ekran przechodzi do pierwszego niezrobionego innego ćwiczenia.
           Trwająca przerwa biegnie dalej. */
        var x = S.ses, idx = curIdx(), n = x.kolej.length, znal = -1;
        x.kolej.splice(x.i, 1); x.kolej.push(idx);
        for (var k = 0; k < n; k++) { var p = (x.i + k) % n; if (x.kolej[p] !== idx && !zrobione(x.kolej[p])) { znal = p; break; } }
        x.i = znal >= 0 ? znal : x.kolej.indexOf(idx);
        x.set = logi(curIdx()).length; x.edit = {}; S.sheet = null; toast('Przesunięte na koniec wizyty. Teraz: ' + nazwa(cur()));
      },
      ustawok: function (a) { var x = S.ses; x.ustaw[kluczUst(cur())] = a; S.sheet = null; zapamietaj(); },
      ocena: function (a) { S.ocena = Number(a); S.sheet = null; S.ocenaTmp = null; S.ocenaEdycja = false; },
      ocenaok: function () { S.ocenaEdycja = false; },
      flaga: function () { S.flaga = !S.flaga; },
      rano: function () { S.ocenaEdycja = true; },
      pre: function (a) { S.pre[a] = !S.pre[a]; },
      peek: function () { S.peek = !S.peek; },
      skrotok: function () { if (!S.rezerwa) return; S.rezerwa--; S.skrot = true; S.sheet = null; toast('Dziś wersja skrócona: bieżnia 15–20 min i 1 seria'); },
      pelna: function () { if (S.skrot) { S.skrot = false; S.rezerwa = Math.min(2, S.rezerwa + 1); toast('Wraca pełna Sesja A'); } },
      przeszkoda: function (a) { S.przeszkoda = S.przeszkoda === a ? null : a; },
      wracam: function () {
        var x = S.ses && S.ses.dane === S.dane ? S.ses : null;
        S.powrot = false; S.wrocil = true;
        if (S.pora === 'wieczor' && S.v[19] !== 'B') { if (x && x.faza === 'koniec') S.screen = 'po'; else if (x) S.screen = 'sesja'; else startSesji(); pingAudio(); } else S.screen = 'dzis';
      },
      dane: function () { if (!pewne('dane')) return; S.dane = S.dane === 'start' ? 'przyklad' : 'start'; S.ses = null; S.sheet = null; S.screen = 'dzis'; S.powrot = false; S.wrocil = false; S.skrot = false; zapamietaj(); },
      wyczysc: function () { if (!S.ses || !pewne('wyczysc')) return; S.ses = null; S.sheet = null; S.screen = 'dzis'; try { localStorage.removeItem(KLUCZ_SES); } catch (e) {} toast('Zapis dzisiejszej wizyty usunięty'); },
      symuluj: function () { if (!pewne('symuluj')) return; S.dane = 'powrot'; S.ses = null; S.powrot = true; S.wrocil = false; S.skrot = false; S.sheet = null; S.screen = S.v[19] === 'B' ? 'dzis' : 'powrot'; },
      porarano: function () { S.pora = S.pora === 'rano' ? 'wieczor' : 'rano'; if (S.pora === 'rano') { S.ocena = null; S.flaga = false; } S.ocenaEdycja = false; S.sheet = null; S.screen = 'dzis'; },
      toast: function (a) { toast(a); },
      kopiuj: function () {
        var o = ostatniZapis(), t = zapisTekst() || (o && o.tekst) || '';
        if (!t) { toast('Jeszcze nie ma zapisanych serii'); return; }
        var ok = function () { toast('Skopiowano zapis wizyty'); render(); }, zle = function () { toast('Nie udało się skopiować'); render(); };
        try { navigator.clipboard.writeText(t).then(ok, zle); } catch (e) { toast('Nie udało się skopiować'); }
      },
      odtworz: function (a, el) {
        var p = el.closest('.player'); if (!p) return 'stop';
        p.innerHTML = ramka(p.dataset.player, p.dataset.start, false);
        return 'stop';
      }
    };
    function wykonaj(el) { var f = AKCJE[el.dataset.act]; if (f && f(el.dataset.arg, el) !== 'stop') render(); }
    root.addEventListener('click', function (ev) {
      var el = ev.target.closest('[data-act]'); if (!el || !root.contains(el)) return;
      if (el.disabled) return;
      if (el.classList.contains('hapl')) return;            /* akcję wykona zdarzenie change przełącznika */
      wykonaj(el);
    });
    root.addEventListener('change', function (ev) {
      if (!ev.target.classList || !ev.target.classList.contains('hapi')) return;
      var el = ev.target.closest('[data-act]'); if (el) wykonaj(el);
    });
    root.addEventListener('keydown', function (ev) {
      if ((ev.key === 'Enter' || ev.key === ' ') && ev.target.classList && ev.target.classList.contains('hapl')) { ev.preventDefault(); wykonaj(ev.target); }
    });
    document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape' && S.sheet) { S.sheet = null; render(); } });
    root.addEventListener('input', function (ev) {
      if (ev.target.dataset.inp === 'ocena') { S.ocenaTmp = Number(ev.target.value); render(); }
    });
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'visible') { tick(); if (S.ses && S.ses.faza !== 'koniec') blokadaEkranu(); }
    });
    if (mq) { var naZmiane = function () { render(); }; if (mq.addEventListener) mq.addEventListener('change', naZmiane); else if (mq.addListener) mq.addListener(naZmiane); }
    global.addEventListener('resize', dopasuj);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(dopasuj);

    /* ---------- API dla design mapy ---------- */
    function zPowrotu() { if (S.dane === 'powrot') { S.dane = 'przyklad'; S.ses = null; } S.powrot = false; S.wrocil = false; }
    function pokaz(nr) {
      /* Podgląd ćwiczenia: drugie ćwiczenie sesji, pierwsze już zrobione; opcjonalnie w trakcie przerwy po pierwszej serii. */
      var sesja = function (rest) {
        S.dane = 'przyklad'; S.ocena = 3; S.flaga = false; S.skrot = false; startSesji();
        var x = S.ses, h = scen().hist.T09; x.faza = 'cw'; x.biezniaMin = 12;
        x.log[0] = h.r.map(function (r) { return { id: 'T09', wariant: 'maszyna', w: h.w, r: r, rir: 2, jedn: 'kg', czas: false }; });
        idzDo(1);
        if (rest) { x.log[1] = [{ id: 'T01', wariant: 'maszyna', w: 35, r: 12, rir: 3, jedn: 'kg', czas: false }]; x.ost = { idx: 1, n: 0 }; x.set = 1; x.edit = { w: 35 }; x.rir = 3; x.rest = { end: Date.now() + 96000, total: 120 }; }
      };
      S.sheet = null; S.ocenaEdycja = false; zPowrotu();
      if (nr === 4 || nr === 12 || nr === 16 || nr === 20) { S.screen = 'dzis'; S.pora = 'wieczor'; S.ses = null; S.flaga = false; S.skrot = false; S.ocena = 3; }
      else if (nr === 15) { S.screen = 'dzis'; S.pora = 'rano'; S.ocena = null; S.flaga = false; S.skrot = false; S.ses = null; }
      else if (nr === 5 || nr === 14) { S.dane = 'przyklad'; S.ses = null; S.screen = 'regularnosc'; }
      else if (nr === 6 || nr === 7 || nr === 18) sesja(false);
      else if (nr === 8) { sesja(false); if (S.v[8] === 'B') S.sheet = { typ: 'film', id: 'T01', wariant: 'maszyna' }; }
      else if (nr === 9) sesja(true);
      else if (nr === 17) { sesja(false); S.sheet = { typ: 'zamien' }; }
      else if (nr === 10 || nr === 19) { S.dane = 'powrot'; S.powrot = true; S.pora = 'wieczor'; S.screen = S.v[19] === 'B' ? 'dzis' : 'powrot'; S.ses = null; S.flaga = false; S.skrot = false; S.ocena = 3; }
      else if (nr === 11 || nr === 13) { S.dane = 'przyklad'; S.ocena = 3; S.flaga = false; S.skrot = false; symulujWizyte(); S.screen = 'po'; }
      render();
    }
    var api = {
      state: S,
      set: function (nr, w) { if (LITERY[nr] && LITERY[nr].indexOf(w) >= 0) S.v[nr] = w; render(); },
      setAll: function (v) { S.v = Object.assign({}, WYJSCIOWE, czyste(v)); render(); },
      paleta: function (p) { S.pal = p; render(); },
      akcentA: function (h) { S.akcentA = h || null; render(); },
      pokaz: pokaz,
      ekran: function (e) {
        S.sheet = null; S.ocenaEdycja = false;
        if (e === 'powrot') { if (S.dane !== 'powrot') S.ses = null; S.dane = 'powrot'; S.powrot = true; S.wrocil = false; S.screen = S.v[19] === 'B' ? 'dzis' : 'powrot'; }
        else {
          zPowrotu();
          if (e === 'sesja') { if (!S.ses || S.ses.faza === 'koniec') { startSesji(); S.ses.faza = 'cw'; } S.screen = 'sesja'; }
          else if (e === 'po') { if (!S.ses || S.ses.faza !== 'koniec') symulujWizyte(); S.screen = 'po'; }
          else { if (e === 'dzis' && S.tryb === 'mapa' && S.ses && S.ses.faza === 'koniec') S.ses = null; S.screen = e; }
        }
        render();
      },
      dane: function (d) { S.dane = SCEN[d] ? d : 'start'; S.ses = null; S.powrot = false; S.wrocil = false; S.skrot = false; if (S.screen === 'sesja' || S.screen === 'po' || S.screen === 'powrot') S.screen = 'dzis'; render(); },
      onChange: function (f) { listeners.push(f); },
      render: render,
      trybKoloru: trybKoloru,
      zapisTekst: zapisTekst,
      destroy: function () { clearInterval(tickId); }
    };
    if (opts.pora) S.pora = opts.pora;
    if (S.pora === 'wieczor' && S.tryb === 'mapa') S.ocena = 3;
    if (!opts.bezOdtwarzania) odtworz();
    render();
    return api;
  }

  global.Makieta = {
    mount: mount, REKOMENDACJA: REKOMENDACJA, USTALONE: USTALONE, WYJSCIOWE: WYJSCIOWE, LITERY: LITERY, NAZWY: NAZWY, czyste: czyste, AKCENT_A: AKCENT_A,
    /* Komunikaty powrotu w trzech tonach, policzone z danych scenariusza powrotu (dla tabeli w design mapie). */
    tonyPowrotu: function () { return tonyZ(przerwaZ(SCEN.powrot, plaskieZ(SCEN.powrot.weeks))); }
  };
})(window);
