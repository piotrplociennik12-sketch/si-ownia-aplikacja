/* Makieta aplikacji sterowana wariantami decyzji.
   Jeden kod napędza podgląd w design mapie i klikalny prototyp.
   Dane planu (PLAN) i karty ćwiczeń (KARTY) wstrzykuje skrypt budujący z plików data/*.json. */
(function (global) {
  'use strict';

  var PLAN = global.PLAN, KARTY = {}, FILMY = global.FILMY || {};
  (global.KARTY || []).forEach(function (k) { KARTY[k.id] = k; });

  var DNI = ['Pn', 'Wt', 'Śr', 'Cz', 'Pt', 'So', 'Nd'];
  var NAZWY = {
    T01: 'Wyciskanie na maszynie', T02: 'Rozpiętki na maszynie', T03: 'Ściąganie drążka', T04: 'Wiosłowanie siedząc',
    T05: 'Odwrotne rozpiętki', T06: 'Wznosy bokiem', T07: 'Prostowanie ramion na wyciągu', T08: 'Uginanie ramion',
    T09: 'Spięcia brzucha', T10: 'Unoszenie kolan w podporze', T11: 'Pallof press', T12: 'Suwnica',
    T13: 'Prostowanie nóg', T14: 'Uginanie nóg', T15: 'Pompki od podwyższenia', T16: 'Wiosłowanie hantlem',
    T17: 'Prostowanie ramienia nad głową', T18: 'Dead bug', T19: 'Deska bokiem', T20: 'Przysiad z hantlem',
    T21: 'Przyciąganie liny do twarzy', T22: 'Dipy z asystą'
  };
  /* Zamienniki przypisane do konkretnego ćwiczenia (moduł bywa za szeroki: triceps to nie biceps). */
  var ZAMIENNIKI = {
    T09: ['T09:wyciag-kleczac', 'T10:podpor'], T01: ['T02:maszyna', 'T01:talerze-skos', 'T02:brama'], T03: ['T03:talerze'],
    T06: ['T06:wyciag', 'T06:hantle'], T07: ['T22:asysta'], T12: ['T13:maszyna']
  };
  var REKOMENDACJA = { 1: 'A', 2: 'C', 3: 'C', 4: 'A', 5: 'D', 6: 'C', 7: 'D', 8: 'B', 9: 'C', 10: 'A', 11: 'D', 12: 'A', 13: 'B', 14: 'B', 15: 'B', 16: 'C', 17: 'B', 18: 'B', 19: 'A', 20: 'B' };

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
    more: '<path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="3"/>',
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
    pin: '<path d="M12 21s6.5-6 6.5-11a6.5 6.5 0 10-13 0c0 5 6.5 11 6.5 11z"/><circle cx="12" cy="10" r="2.3"/>',
    gear: '<circle cx="12" cy="12" r="3.2"/><path d="M12 3.5v2.6M12 17.9v2.6M3.5 12h2.6M17.9 12h2.6M6 6l1.8 1.8M16.2 16.2L18 18M6 18l1.8-1.8M16.2 7.8L18 6"/>',
    undo: '<path d="M8 8H5V5"/><path d="M5.5 8a8 8 0 111.2 8.5"/>'
  };
  function ic(n, s) { s = s || 24; return '<svg width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICON[n] + '</svg>'; }
  function esc(t) { return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function mmss(sec) { sec = Math.max(0, Math.ceil(sec)); return Math.floor(sec / 60) + ':' + ('0' + sec % 60).slice(-2); }
  function fmtKg(w) { return w == null ? '?' : String(w).replace('.', ','); }
  function przerwaTxt(sec) { return sec >= 120 ? '2 min' : sec + ' s'; }
  function seriePl(n) { return n === 1 ? 'seria' : (n < 5 ? 'serie' : 'serii'); }

  /* ---------- dane przykładowe ---------- */
  var SCEN = {
    start: {
      data: 'Środa, 16 grudnia', etykieta: 'Rozruch, pierwsza wizyta', tydzien: 1, tydzienTxt: 'Rozruch', dodatek: 'oraz zadanie zero: zdjęcia maszyn i ustawienia siedzisk',
      zadanieZero: true, dzienIdx: 2, hist: {}, plan: 5,
      weeks: [{ lab: '0', s: '--T....' }].concat(Array.apply(null, Array(12)).map(function (_, i) { return { lab: String(i + 1), s: '.......' }; })),
      dowody: []
    },
    przyklad: {
      data: 'Poniedziałek, 4 stycznia', etykieta: 'Tydzień 3 planu', tydzien: 3, tydzienTxt: 'Tydzień 3', dodatek: null,
      zadanieZero: false, dzienIdx: 0, plan: 7,
      hist: { T09: { w: 30, r: [14, 13, 12] }, T01: { w: 35, r: [12, 11, 10] }, T03: { w: 40, r: [11, 10, 9] }, T06: { w: 15, r: [14, 13, 12] }, T07: { w: 20, r: [13, 12] }, T12: { w: 80, r: [13, 12] } },
      siedzisko: { T09: '3', T01: '4', T03: '2', T06: '5', T12: '6' }, powroty: { '1:4': true },
      weeks: [{ lab: '0', s: '--FSFWF' }, { lab: '1', s: 'FFPMWFZ' }, { lab: '2', s: 'FWRFWFR' }, { lab: '3', s: 'T......' }].concat(Array.apply(null, Array(9)).map(function (_, i) { return { lab: String(i + 4), s: '.......' }; })),
      dowody: [
        { t: 'Wyciskanie na maszynie', v: '30 → 35 kg', d: '+5 kg od pierwszej wizyty' },
        { t: 'Spięcia brzucha', v: '25 → 30 kg', d: '+5 kg od pierwszej wizyty' },
        { t: 'Tygodnie ukończone', v: '2 z 2', d: 'cel: 10 z 12' }
      ]
    }
  };
  var STANY = { F: 'pełna wizyta', P: 'niepełna wizyta', S: 'wizyta skrócona, zaliczona', W: 'dom albo walking pad', R: 'dzień wolny z planu', Z: 'odpoczynek z reguły, zaliczony', M: 'wizyta opuszczona', T: 'dziś', '.': 'przed nami', '-': 'przed startem' };

  function sesjaDnia(tydzien) {
    var s = PLAN.sesje.filter(function (x) { return x.id === 'CODZ_A'; })[0], w = tydzien - 1;
    return s.pozycje.map(function (p) {
      return { id: p.cwiczenie, wariant: p.wariant, modul: p.modul, serie: p.serie[w], powt: p.powt, rir: p.rir[w], przerwa: p.przerwaSek[1] };
    });
  }
  function wariantNazwa(id, klucz) {
    var w = (PLAN.warianty[id] || []).filter(function (x) { return x.klucz === klucz; })[0];
    return w ? w.nazwa : '';
  }
  function film(id, wariant) {
    var f = (wariant && FILMY[id + ':' + wariant]) || FILMY[id];
    if (f && f.videoId) return { videoId: f.videoId, start: f.start || 0, title: f.title + (f.kanal ? ', ' + f.kanal : '') };
    var k = KARTY[id], m = k && k.media.filter(function (x) { return x.kind === 'youtube' && x.role === 'Film'; })[0];
    return m ? { videoId: m.videoId, start: 0, title: m.label } : null;
  }

  /* ---------- instancja ---------- */
  function mount(root, opts) {
    opts = opts || {};
    var S = {
      v: Object.assign({}, REKOMENDACJA, opts.v || {}),
      pal: opts.pal || null,
      tryb: opts.tryb || 'mapa',
      screen: 'dzis', pora: 'wieczor', dane: opts.dane || 'start',
      ocena: null, flaga: false, minimumZostalo: 2,
      pre: { torba: false, woda: false, sluchawki: false, recznik: false },
      ses: null, sheet: null, toast: null, przeszkoda: null, peek: false, wyszedl: false
    };
    var listeners = [], tickId = null, audio = null, wake = null, toastId = null;
    root.classList.add('app');

    function scen() { return SCEN[S.dane]; }
    function wariantDla(id) {
      var l = (S.ses ? S.ses.lista : cwiczenia()).filter(function (c) { return c.id === id; })[0];
      return l ? l.wariant : null;
    }
    function filmDla(id) { var w = wariantDla(id); return film(id, w === 'maszyna' || w === 'wyciag' || w === 'suwnica' || w === 'podpor' ? null : w); }
    function cwiczenia() { return sesjaDnia(scen().tydzien); }

    /* --- sesja --- */
    function startSesji() {
      var lista = cwiczenia();
      S.ses = { faza: 'bieznia', i: 0, set: 0, kolej: lista.map(function (_, i) { return i; }), lista: lista, log: {}, edit: {}, rest: null, rir: null, t0: Date.now(), siedzisko: Object.assign({}, scen().siedzisko || {}), koniecBiezni: false };
      S.screen = 'sesja'; S.sheet = null;
      blokadaEkranu();
      try { if (S.tryb === 'proto' && navigator.audioSession) navigator.audioSession.type = 'ambient'; } catch (e) {}
    }
    function cur() { var x = S.ses; return x.lista[x.kolej[x.i]]; }
    function wart() {
      var x = S.ses, c = cur(), h = scen().hist[c.id], logi = x.log[c.id] || [], ost = logi[logi.length - 1];
      var w = x.edit.w != null ? x.edit.w : (ost ? ost.w : (h ? h.w : null));
      var r = x.edit.r != null ? x.edit.r : (h && h.r[x.set] != null ? h.r[x.set] : c.powt[0]);
      return { w: w, r: r, jedn: x.edit.jedn || 'kg', ost: h };
    }
    function zapiszSerie() {
      var x = S.ses, c = cur(), w = wart();
      if (w.w == null) { S.sheet = { typ: 'korekta', pole: 'w' }; return; }
      (x.log[c.id] = x.log[c.id] || []).push({ w: w.w, r: w.r, rir: c.rir, jedn: w.jedn });
      x.edit = { w: w.w, jedn: w.jedn }; x.rir = c.rir;
      pingAudio();
      x.set++;
      if (x.set < c.serie) x.rest = { end: Date.now() + c.przerwa * 1000, total: c.przerwa };
      else if (x.i + 1 < x.kolej.length) x.rest = { end: Date.now() + c.przerwa * 1000, total: c.przerwa, dalej: true };
      else { x.rest = null; nastepne(); }
      zapamietaj();
    }
    function nastepne() {
      var x = S.ses, c = cur();
      x.ostatnie = c.id;
      if (x.i + 1 < x.kolej.length) { x.i++; x.set = (x.log[cur().id] || []).length; x.edit = {}; }
      else { x.faza = 'koniec'; S.screen = 'po'; try { if (wake) wake.release(); } catch (e) {} }
    }
    function koniecPrzerwy() {
      var x = S.ses; if (!x || !x.rest) return;
      if (S.tryb === 'mapa') { x.rest.end = Date.now() + x.rest.total * 1000; return; }
      var film = S.sheet && (S.sheet.typ === 'film' || S.sheet.typ === 'karta');
      if (x.rest.dalej && !film) nastepne();
      x.rest = null; x.flash = true; beep();
      if (film) { toast('Koniec przerwy'); var el = document.createElement('div'); el.className = 'toast'; el.setAttribute('role', 'status'); el.textContent = 'Koniec przerwy'; root.appendChild(el); return; }
      render();
      setTimeout(function () { if (S.ses) S.ses.flash = false; }, 3000);
    }
    function zapamietaj() {
      if (S.tryb !== 'proto') return;
      try { localStorage.setItem('etap1-proto-sesja', JSON.stringify({ ts: Date.now(), dane: S.dane, screen: S.screen, ses: S.ses, ocena: S.ocena, pre: S.pre })); } catch (e) {}
    }
    function odtworz() {
      if (S.tryb !== 'proto') return;
      try {
        var z = JSON.parse(localStorage.getItem('etap1-proto-sesja'));
        if (!z || Date.now() - z.ts > 8 * 3600 * 1000) return;
        S.dane = z.dane || S.dane; S.ses = z.ses || null; S.ocena = z.ocena == null ? S.ocena : z.ocena; S.pre = z.pre || S.pre;
        if (z.screen && S.ses) S.screen = z.screen;
      } catch (e) {}
    }
    function blokadaEkranu() {
      try {
        if (S.tryb !== 'proto' || !navigator.wakeLock) return;
        navigator.wakeLock.request('screen').then(function (w) { wake = w; S.wake = true; }, function () { S.wake = false; });
      } catch (e) {}
    }
    function zapisTekst() {
      var x = S.ses, out = [scen().data + ', Sesja A'];
      if (!x) return '';
      x.lista.forEach(function (c) {
        var l = x.log[c.id]; if (!l || !l.length) return;
        out.push(c.id + ' ' + NAZWY[c.id] + ': ' + fmtKg(l[0].w) + (l[0].jedn === 'nr' ? ' (nr otworu)' : ' kg') + ' – ' + l.map(function (s) { return s.r; }).join(', ') + ' – RIR ' + l[l.length - 1].rir + (x.siedzisko[c.id] ? ' – siedzisko ' + x.siedzisko[c.id] : ''));
      });
      return out.join('\n');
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
    function toast(t) { S.toast = t; clearTimeout(toastId); toastId = setTimeout(function () { S.toast = null; var el = root.querySelector('.toast'); if (el) el.remove(); }, 2200); }

    /* ---------- widoki ---------- */
    function vDzis() {
      var sc = scen(), lista = cwiczenia(), v = S.v, h = [];
      var serii = lista.reduce(function (a, c) { return a + c.serie; }, 0);
      h.push('<header class="pagehead"><div class="stack"><span class="t-sub">' + esc(sc.data) + '</span><span class="t-h3">' + esc(sc.etykieta) + '</span></div>' + '<div class="rowx" style="gap:8px">' + (v[12] === 'B' ? '<button class="icon-btn" data-act="go" data-arg="regularnosc" aria-label="Regularność">' + ic('grid') + '</button><button class="icon-btn" data-act="go" data-arg="wiecej" aria-label="Ćwiczenia">' + ic('book') + '</button>' : '') + '<button class="icon-btn" data-act="sheet" data-arg="narzedzia" aria-label="Ustawienia">' + ic('gear') + '</button></div></header>');
      if (v[19] === 'B' && S.powrot) h.push(powrotKarta());
      h.push(S.pora === 'rano' && S.ocena == null ? ocenaBlok() : ocenaStatus());
      var meta = lista.length + ' ćwiczeń, ' + serii + ' ' + seriePl(serii) + ', ok. 65 min';
      var cta = '<button class="btn btn-primary" data-act="start">' + (S.ses && S.ses.faza !== 'koniec' ? 'Wracam do wizyty' : 'Zaczynam wizytę') + '</button>';
      var minimum = v[20] === 'A' ? '<button class="btn-quiet" data-act="sheet" data-arg="minimum">' + ic('low', 20) + '<u>Wersja minimum</u></button>'
        : v[20] === 'B' ? '<button class="btn-quiet" data-act="sheet" data-arg="minimum"><u>Nie mam dziś siły</u></button>' : '';
      var facts = '<dl class="facts"><div><dt>Wyjście</dt><dd class="num">21:50</dd></div><div><dt>Start</dt><dd class="num">22:10</dd></div><div><dt>Koniec ok.</dt><dd class="num">23:15</dd></div></dl>';
      if (v[4] === 'A') {
        h.push('<section class="card hero"><div class="hero-name"><span class="t-label">Dziś</span><h1 class="t-title">Sesja A</h1>' + (sc.dodatek ? '<p class="t-sub">' + esc(sc.dodatek) + '</p>' : '') + '<p class="t-sub">' + meta + '</p></div>' + facts + (S.pora === 'wieczor' ? wyjscie() : '') + '<div class="hero-actions">' + cta + minimum + '</div></section>');
        h.push(listaCw(lista));
      } else if (v[4] === 'B') {
        h.push('<section class="stack" style="gap:14px"><h1 class="t-h2">Plan dnia</h1><ol class="axis">' +
          os('rano', 'Ocena poranna', S.ocena != null ? 'done' : (S.pora === 'rano' ? 'now' : ''), S.ocena != null ? 'Wpisana: ' + S.ocena : 'Jedna liczba od 0 do 10') +
          os('21:30', 'Przygotowanie', S.pora === 'wieczor' && !S.wyszedl ? 'now' : (S.wyszedl ? 'done' : ''), S.pora === 'wieczor' && !S.wyszedl ? wyjscie() : 'Torba, woda, słuchawki', true) +
          os('21:50', 'Wyjście z domu', '', '20 min drogi') +
          os('22:10', 'Sesja A', S.wyszedl ? 'now' : '', (sc.dodatek ? esc(sc.dodatek) + '. ' : '') + meta) +
          os('23:15', 'Koniec', '', 'W domu ok. 23:35') + '</ol><div class="hero-actions">' + cta + minimum + '</div></section>');
        h.push(listaCw(lista));
      } else {
        h.push('<section class="sentence"><p class="big">Dziś Sesja A.<br><span>Wyjście 21:50.</span></p><div class="hero-actions">' + cta + minimum + '</div><button class="peek" data-act="peek">' + ic(S.peek ? 'x' : 'up', 20) + (S.peek ? 'Zwiń plan wizyty' : 'Plan wizyty i filmy') + '</button></section>');
        if (S.peek) h.push(facts + listaCw(lista));
      }
      return '<section class="view view-dzis">' + h.join('') + '</section>';
    }
    function os(t, co, stan, opis, html) {
      return '<li class="' + stan + '"><time class="num">' + t + '</time><i class="node"></i><div class="what"><b>' + co + '</b>' + (html && stan === 'now' ? opis : '<span class="t-sub">' + opis + '</span>') + '</div></li>';
    }
    function listaCw(lista) {
      var rows = ['<li class="exrow"><div class="exrow-main"><span class="exrow-n num">0</span><span class="exrow-t"><b>Bieżnia</b><small>10–15 min, 5–6 km/h, tempo rozmowy</small></span></div></li>'];
      lista.forEach(function (c, i) {
        var wn = wariantNazwa(c.id, c.wariant);
        rows.push('<li class="exrow"><button class="exrow-main" data-act="karta" data-arg="' + c.id + '"><span class="exrow-n num">' + (i + 1) + '</span><span class="exrow-t"><b>' + NAZWY[c.id] + '</b><small>' + c.serie + ' ' + seriePl(c.serie) + ', ' + c.powt[0] + '–' + c.powt[1] + ' powt., RIR ' + c.rir + '</small></span></button>' + filmBtn(c.id, 'lista') + '</li>');
      });
      return '<section class="stack" style="gap:6px"><div class="listhead"><h2 class="t-h3">Plan wizyty</h2><span class="t-cap">film jednym dotknięciem</span></div><ol class="exlist">' + rows.join('') + '</ol></section>';
    }
    function filmBtn(id, gdzie) {
      var f = filmDla(id), lab = 'Film: ' + NAZWY[id];
      if (S.v[8] === 'D' && f) return '<a class="icon-btn film" href="https://youtu.be/' + f.videoId + (f.start ? '?t=' + f.start : '') + '" target="_blank" rel="noopener" aria-label="' + lab + ' w aplikacji YouTube">' + ic('ext', 22) + '</a>';
      return '<button class="icon-btn film" data-act="film" data-arg="' + id + '" aria-label="' + lab + '">' + ic('play', 22) + '</button>';
    }
    function ocenaStatus() {
      if (S.ocena == null) return '<button class="status" data-act="rano"><span class="dot">' + ic('info', 18) + '</span><span>Ocena poranna jeszcze niewpisana. <b>Wpisz</b></span></button>';
      var baza = 3, d = S.ocena - baza, skutek = S.flaga || d >= 3 ? 'wersja skrócona, dzień zaliczony' : d >= 2 ? 'o 1 serię mniej, RIR +1' : 'plan bez zmian';
      return '<button class="status" data-act="rano"><span class="dot num">' + S.ocena + '</span><span>Ocena poranna, baza ' + baza + ': <b>' + skutek + '</b></span></button>';
    }
    function ocenaBlok() {
      var v = S.v[15], b = '';
      if (v === 'A') {
        var val = S.ocenaTmp == null ? 3 : S.ocenaTmp;
        b = '<div class="slider"><div class="slider-track"></div><div class="slider-fill" style="width:' + val * 10 + '%"></div><div class="slider-knob num" style="left:' + val * 10 + '%">' + val + '</div><input type="range" min="0" max="10" step="1" value="' + val + '" aria-label="Ocena poranna" data-inp="ocena"></div><div class="score-ends"><span class="t-cap">0 świetnie</span><span class="t-cap">10 nie da się funkcjonować</span></div><button class="btn btn-second" data-act="ocena" data-arg="' + val + '">Zapisz ocenę ' + val + '</button>';
      } else if (v === 'B') {
        var btns = ''; for (var i = 0; i <= 10; i++) btns += '<button class="num" data-act="ocena" data-arg="' + i + '" aria-pressed="false" aria-label="Ocena ' + i + '">' + i + '</button>';
        b = '<div class="score-grid">' + btns + '</div><div class="score-ends"><span class="t-cap">0 świetnie</span><span class="t-cap">10 nie da się funkcjonować</span></div>';
      } else {
        b = '<div class="usual"><button class="btn btn-second" data-act="ocena" data-arg="3">Jak zwykle (3)</button><button class="btn btn-second" data-act="sheet" data-arg="ocena">Inaczej</button></div>';
      }
      return '<section class="card score"><div class="stack" style="gap:4px"><h2 class="t-h3">Jak się czujesz dziś rano?</h2><p class="t-sub">Ogólne zmęczenie i ból w jednej liczbie.</p></div>' + b + '<button class="toggle" data-act="flaga" aria-pressed="' + S.flaga + '"><span>Mam objawy pogorszenia po wysiłku</span><i class="sw"></i></button></section>';
    }
    function wyjscie() {
      var v = S.v[16], P = S.pre;
      var checks = '<div class="checks">' + [['torba', 'bag', 'Torba'], ['woda', 'drop', 'Woda'], ['sluchawki', 'phones', 'Słuchawki'], ['recznik', 'towel', 'Ręcznik']].map(function (c) {
        return '<button class="check" data-act="pre" data-arg="' + c[0] + '" aria-pressed="' + P[c[0]] + '"><i class="box">' + ic('check', 16) + '</i>' + c[2] + '</button>';
      }).join('') + '</div>';
      var count = '<div class="pre-count"><span class="num">20 min</span><span class="t-sub">do wyjścia o 21:50</span></div>';
      if (v === 'A') return '<div class="pre"><span class="t-label">Przed wyjściem</span>' + checks + '</div>';
      if (v === 'B') return '<div class="pre">' + count + '</div>';
      return '<div class="pre">' + count + checks + '</div>';
    }

    /* --- sesja --- */
    function vSesja() {
      var x = S.ses, v = S.v;
      if (x.faza === 'bieznia') return vBieznia();
      var c = cur(), h = [];
      var zrobione = x.kolej.slice(0, x.i).length;
      if (v[6] === 'A') return '<section class="view view-sesja">' + naglowekSesji(false) + '<div class="sesslist">' + x.kolej.map(function (idx, k) {
        var e = x.lista[idx], done = k < x.i, isCur = k === x.i;
        if (!isCur) return '<div class="sesscard' + (done ? ' done' : '') + '"><div class="sesscard-head"><span class="exrow-n num">' + (k + 1) + '</span><span class="exrow-t grow"><b>' + NAZWY[e.id] + '</b><small>' + (done ? 'zrobione' : e.serie + ' ' + seriePl(e.serie) + ', ' + e.powt[0] + '–' + e.powt[1] + ' powt.') + '</small></span>' + (done ? ic('check', 22) : '') + '</div></div>';
        return '<div class="sesscard cur">' + cwBlok(c, true) + '</div>';
      }).join('') + '</div></section>';
      h.push(naglowekSesji(v[6] === 'C'));
      h.push(cwBlok(c, false));
      if (v[6] === 'B') h.push('<div class="pager"><button class="icon-btn" data-act="poprz" aria-label="Poprzednie ćwiczenie"' + (x.i === 0 ? ' disabled' : '') + '>' + ic('left') + '</button><div class="dots">' + x.kolej.map(function (_, k) { return '<i class="' + (k < x.i ? 'done' : k === x.i ? 'cur' : '') + '"></i>'; }).join('') + '</div><button class="icon-btn" data-act="nast" aria-label="Następne ćwiczenie">' + ic('right') + '</button></div>');
      return '<section class="view view-sesja' + (x.flash ? ' flash' : '') + '">' + h.join('') + '</section>';
    }
    function naglowekSesji(zPaskiem) {
      var x = S.ses, bars = x.kolej.map(function (_, k) { return '<i class="' + (k < x.i ? 'done' : k === x.i ? 'cur' : '') + '"></i>'; }).join('');
      var srodek = zPaskiem ? '<button class="prog" data-act="sheet" data-arg="lista" aria-label="Lista ćwiczeń sesji"><span class="prog-bars">' + bars + '</span><small>Ćwiczenie ' + (x.i + 1) + ' z ' + x.kolej.length + ', dotknij, aby zobaczyć listę</small></button>'
        : '<div class="prog"><small>Sesja A, ćwiczenie ' + (x.i + 1) + ' z ' + x.kolej.length + '</small></div>';
      return '<header class="sess-head"><button class="icon-btn" data-act="wyjdz" aria-label="Wróć do ekranu Dziś">' + ic('x') + '</button>' + srodek + '</header>';
    }
    function vBieznia() {
      var sc = scen();
      return '<section class="view view-sesja">' + naglowekSesji(false).replace(/Sesja A, ćwiczenie \d+ z \d+/, 'Sesja A, rozgrzewka') + '<div class="ex-title"><h1 class="t-h2">Bieżnia</h1><p class="t-sub">10–15 min, 5–6 km/h. Tempo, przy którym możesz swobodnie rozmawiać.</p></div>' +
        '<div class="timer"><div class="ring"><svg viewBox="0 0 100 100"><circle class="track" cx="50" cy="50" r="44"/><circle class="arc" cx="50" cy="50" r="44" stroke-dasharray="276.5" stroke-dashoffset="276.5" data-arc="up"/></svg><div class="ring-in"><span class="tval num" data-tval="up">0:00</span><span class="tsub">cel: 10–15 min</span></div></div></div>' +
        (sc.zadanieZero ? '<div class="hint first">' + ic('cam') + '<span>Zadanie zero: po bieżni obejdź strefę maszyn. Przy każdym ćwiczeniu przypomnę o zdjęciu maszyny i numerze otworu siedziska.</span></div>' : '') +
        '<div class="hint">' + ic('warn') + '<span>Na koniec zwolnij do marszu na 1–2 min, zamiast schodzić od razu. Świszczący oddech, kaszel albo ucisk w klatce: przerwij i zgłoś to lekarzowi.</span></div>' +
        '<button class="btn btn-primary" data-act="biezniaok">Bieżnia zrobiona</button></section>';
    }
    function cwBlok(c, wLiscie) {
      var x = S.ses, v = S.v, w = wart(), logi = x.log[c.id] || [], h = [], f = filmDla(c.id), wn = wariantNazwa(c.id, c.wariant);
      var k = KARTY[c.id], pierwszy = scen().zadanieZero && !x.siedzisko[c.id];
      if (v[8] === 'A') h.push(player(c.id, false));
      if (v[8] === 'C') h.push('<button class="player loop" data-act="film" data-arg="' + c.id + '" aria-label="Film: ' + NAZWY[c.id] + '"><span class="player-poster"><span class="t-h3">' + NAZWY[c.id] + '</span><small>podgląd w pętli, symulacja. Dotknij, aby otworzyć film</small></span><i class="bar"></i></button>');
      h.push('<div class="ex-title"><h1 class="t-h2">' + NAZWY[c.id] + '</h1><p class="t-sub">' + (wn ? wn + ', ' : '') + k.muscles.join(', ').toLowerCase() + '</p></div>');
      var chips = [];
      if (v[8] === 'B') chips.push('<button class="chip chip-film" data-act="film" data-arg="' + c.id + '">' + ic('play', 18) + 'Film</button>');
      if (v[8] === 'D' && f) chips.push('<a class="chip chip-film" href="https://youtu.be/' + f.videoId + '" target="_blank" rel="noopener">' + ic('ext', 18) + 'Film w YouTube</a>');
      chips.push('<button class="chip chip-setting' + (x.siedzisko[c.id] ? '' : ' todo') + '" data-act="sheet" data-arg="siedzisko"><i class="badge">' + ic('seat', 16) + '</i>' + (x.siedzisko[c.id] ? 'Siedzisko ' + esc(x.siedzisko[c.id]) : 'Ustaw siedzisko') + '</button>');
      chips.push('<button class="chip" data-act="sheet" data-arg="zamien">' + ic('swap', 18) + (v[17] === 'A' ? 'Zamień' : 'Zajęta?') + '</button>');
      if (v[8] !== 'B') chips.push('<button class="chip" data-act="karta" data-arg="' + c.id + '">' + ic('info', 18) + 'Technika</button>');
      h.push('<div class="chips">' + chips.join('') + '</div>');
      if (pierwszy) h.push('<div class="hint first">' + ic('cam') + '<span>Pierwszy raz na tej maszynie: zrób zdjęcie razem z tabliczką i zapisz numer otworu siedziska.</span></div>');
      h.push('<div class="sets">' + Array.apply(null, Array(c.serie)).map(function (_, i) {
        var l = logi[i]; return '<span class="setpill' + (l ? ' done' : i === x.set ? ' cur' : '') + '">' + (l ? ic('check', 14) + fmtKg(l.w) + ' × ' + l.r : 'seria ' + (i + 1)) + '</span>';
      }).join('') + '</div>');
      if (x.rest && v[9] === 'C') h.push(timerRing(c));
      else h.push(kontrolkaSerii(c, w));
      if (x.ostatnie === 'T12' && !logi.length && c.id !== 'T12') h.push('<div class="hint">' + ic('warn') + '<span>Wstań powoli: najpierw usiądź na 3–5 s.</span></div>');
      if (c.id === 'T12') h.push('<div class="hint">' + ic('warn') + '<span>Po serii wstawaj powoli; po suwnicy zawroty są najbardziej prawdopodobne.</span></div>');
      if (!wLiscie || true) h.push('<ol class="cues">' + k.steps.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ol>');
      return h.join('');
    }
    function kontrolkaSerii(c, w) {
      var x = S.ses, v = S.v[7], jedn = w.jedn === 'nr' ? 'nr' : 'kg';
      if (x.set >= c.serie) { var nx = x.lista[x.kolej[x.i + 1]]; return '<div class="target"><p class="t-h3">Wszystkie serie zrobione.</p><button class="btn btn-primary" data-act="pomin">' + (nx ? 'Dalej: ' + NAZWY[nx.id] : 'Zakończ sesję') + '</button></div>'; }
      var ost = w.ost ? 'Ostatnio: ' + fmtKg(w.ost.w) + ' kg × ' + w.ost.r.slice(0, c.serie).join(', ') : 'Pierwszy raz: dobierz ciężar, przy którym ' + c.powt[0] + '–' + c.powt[1] + ' powtórzeń zostawia zapas ' + c.rir + '.';
      var top = '<div class="target-top"><span class="t-label">Seria ' + (x.set + 1) + ' z ' + c.serie + ', cel ' + c.powt[0] + '–' + c.powt[1] + ' powt., RIR ' + c.rir + '</span></div>';
      var wBox = '<button class="numbox' + (w.w == null ? ' empty' : '') + '" data-act="korekta" data-arg="w" aria-label="Ciężar, dotknij, aby zmienić"><span class="lab">' + (jedn === 'nr' ? 'numer otworu' : 'ciężar') + '</span><span class="val num">' + fmtKg(w.w) + (jedn === 'kg' ? '<small>kg</small>' : '') + '</span></button>';
      var rBox = '<button class="numbox" data-act="korekta" data-arg="r" aria-label="Powtórzenia, dotknij, aby zmienić"><span class="lab">powtórzenia</span><span class="val num">' + w.r + '</span></button>';
      var przycisk = function (txt) { return przyciskSerii(txt + '<small>przerwa ' + przerwaTxt(c.przerwa) + ' ruszy sama</small>'); };
      var body;
      if (v === 'A') body = '<div class="nums">' + wBox + '<span class="times num">×</span>' + rBox + '</div>' + przycisk('Zrobione');
      else if (v === 'B') body = '<div class="steprow"><span class="t-label">' + (jedn === 'nr' ? 'Numer otworu' : 'Ciężar') + '</span>' + stepper('w', fmtKg(w.w), jedn === 'kg' ? 'kg' : '') + '</div><div class="steprow"><span class="t-label">Powtórzenia</span>' + stepper('r', w.r, '') + '</div>' + przycisk('Zapisz serię ' + (x.set + 1));
      else if (v === 'C') body = '<div class="wheels"><div class="wheel" data-kolo="w" aria-label="Ciężar w kilogramach">' + kolo(w.w == null ? 20 : w.w, 2.5, 'kg') + '</div><div class="wheel" data-kolo="r" aria-label="Powtórzenia">' + kolo(w.r, 1, '') + '</div></div>' + przycisk('Zapisz serię ' + (x.set + 1));
      else body = '<div class="nums" style="grid-template-columns:auto 1fr;gap:16px">' + wBox + '<div class="steprow"><span class="t-label" style="text-align:center">powtórzenia</span>' + stepper('r', w.r, '') + '</div></div>' + przycisk('Zrobione');
      return '<div class="target">' + top + body + '<p class="t-cap">' + ost + '</p></div>';
    }
    function stepper(pole, val, jedn) {
      return '<div class="stepper"><button data-act="krok" data-arg="' + pole + ':-1" aria-label="Mniej">' + ic('minus') + '</button><span class="val num">' + val + (jedn ? '<small>' + jedn + '</small>' : '') + '</span><button data-act="krok" data-arg="' + pole + ':1" aria-label="Więcej">' + ic('plus') + '</button></div>';
    }
    function kolo(val, krok, jedn) {
      var out = ''; for (var i = -6; i <= 6; i++) { var n = val + i * krok; if (n < 0) continue; out += '<div class="num' + (i === 0 ? ' sel' : '') + '" data-n="' + n + '">' + fmtKg(n) + '</div>'; }
      return out;
    }
    function potem() {
      var x = S.ses, c = cur();
      if (x.set < c.serie) return 'potem seria ' + (x.set + 1) + ' z ' + c.serie;
      var n = x.lista[x.kolej[x.i + 1]]; return n ? 'potem: ' + NAZWY[n.id] : 'koniec sesji';
    }
    function cofnijBtn() { return '<button class="btn-quiet" data-act="cofnij">' + ic('undo', 18) + '<u>Cofnij zapis serii</u></button>'; }
    function rirBlok() {
      var x = S.ses, c = cur();
      return '<div class="rir"><span class="t-label">Ile zostało w zapasie?</span><div class="rir-opts">' + [1, 2, 3, 4, 5].map(function (n) { return '<button class="num" data-act="rir" data-arg="' + n + '" aria-pressed="' + (x.rir === n) + '" aria-label="RIR ' + n + (n === 5 ? ' lub więcej' : '') + '">' + n + (n === 5 ? '+' : '') + '</button>'; }).join('') + '</div></div>';
    }
    function timerRing(c) {
      var x = S.ses;
      return '<div class="timer"><div class="ring"><svg viewBox="0 0 100 100"><circle class="track" cx="50" cy="50" r="44"/><circle class="arc" cx="50" cy="50" r="44" stroke-dasharray="276.5" stroke-dashoffset="0" data-arc="down"/></svg><div class="ring-in"><span class="tval num" data-tval="down">' + mmss(x.rest.total) + '</span><span class="tsub">' + potem() + '</span></div></div>' + rirBlok() + '<div class="timer-actions"><button class="btn btn-second" data-act="plus15">+15 s</button><button class="btn btn-second" data-act="pomin">' + ic('skip', 20) + (x.rest.dalej ? 'Dalej' : 'Pomiń') + '</button></div>' + cofnijBtn() + '</div>';
    }
    function timerPelny() {
      var x = S.ses, c = cur(), w = wart();
      return '<div class="timer-full"><span class="t-label">Przerwa</span><span class="tval num" data-tval="down">' + mmss(x.rest.total) + '</span><div class="next"><p class="t-h3">' + potem().replace(/^p/, 'P') + '</p><p class="t-sub">' + (x.rest.dalej ? 'Masz czas, żeby przejść do następnej maszyny' : NAZWY[c.id] + ', ' + fmtKg(w.w) + ' kg, cel ' + c.powt[0] + '–' + c.powt[1]) + '</p></div>' + rirBlok() + '<div class="timer-actions"><button class="btn btn-second" data-act="plus15">+15 s</button><button class="btn btn-second" data-act="pomin">' + ic('skip', 20) + (x.rest.dalej ? 'Dalej' : 'Pomiń') + '</button></div>' + cofnijBtn() + '</div>';
    }
    function timerPasek() {
      var x = S.ses;
      return '<div class="timer-bar"><i class="fillbar" data-bar="down" style="width:100%"></i>' + ic('timer') + '<span class="tval num" data-tval="down">' + mmss(x.rest.total) + '</span><span class="t-sub grow">przerwa</span><button class="chip" data-act="plus15">+15 s</button><button class="chip" data-act="pomin">Pomiń</button></div>';
    }
    function player(id, auto) {
      var f = filmDla(id);
      if (!f) return '<div class="photo-slot">' + ic('play') + '<span>Film do tego ćwiczenia jest w trakcie doboru. Poniżej punkty kluczowe.</span></div>';
      if (global.BEZ_OSADZANIA) return '<div class="photo-slot">' + ic('play') + '<span>W tym podglądzie film się nie osadza. W wersji na GitHub Pages rusza tu sam, bez dźwięku.</span></div>';
      if (auto && navigator.onLine !== false) return '<div class="player">' + ramka(f.videoId, f.start, true) + '</div>';
      if (auto) return '<div class="photo-slot">' + ic('info') + '<span>Brak połączenia, więc film się nie wczyta. Punkty kluczowe są poniżej.</span></div>';
      return '<div class="player" data-player="' + f.videoId + '" data-start="' + (f.start || 0) + '"><button class="player-poster" data-act="odtworz" aria-label="Odtwórz film: ' + NAZWY[id] + '"><span class="play">' + ic('play', 30) + '</span><small>' + esc(f.title || NAZWY[id]) + '</small></button></div>';
    }

    function ramka(id, start, cicho) {
      return '<iframe src="https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1&playsinline=1&rel=0' + (cicho ? '&mute=1' : '') + '&start=' + (start || 0) + '" title="Film z techniką" referrerpolicy="strict-origin-when-cross-origin" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>';
    }

    /* --- regularność --- */
    function plaskie() { var out = []; scen().weeks.forEach(function (w) { w.s.split('').forEach(function (s) { out.push(s); }); }); return out; }
    function passa() {
      var d = plaskie().filter(function (s) { return s !== '-' && s !== '.' && s !== 'T' && s !== 'R'; }), v = S.v[14];
      var zal = function (s) { return s !== 'M'; }, n = 0, i;
      if (v === 'A') { for (i = d.length - 1; i >= 0 && zal(d[i]); i--) n++; return { n: n, jedn: n === 1 ? 'dzień' : 'dni', opis: 'Dni z rzędu. Pierwszy opuszczony dzień zeruje licznik.' }; }
      if (v === 'B') { for (i = d.length - 1; i >= 0; i--) { if (zal(d[i])) n++; else if (i > 0 && !zal(d[i - 1])) break; } return { n: n, jedn: n === 1 ? 'wizyta' : 'wizyt', opis: 'Jedno potknięcie nie przerywa. Przerywają dopiero dwa opuszczone dni z rzędu.' }; }
      if (v === 'C') {
        var tyg = scen().weeks.filter(function (w) { return w.s.indexOf('.') < 0 && w.s.indexOf('T') < 0; });
        for (i = tyg.length - 1; i >= 0; i--) { var z = tyg[i].s.split('').filter(function (s) { return 'FPSWZ'.indexOf(s) >= 0; }).length, pl = tyg[i].s.split('').filter(function (s) { return s !== '-' && s !== 'R'; }).length; if (z >= Math.min(5, pl)) n++; else break; }
        return { n: n, jedn: n === 1 ? 'tydzień' : 'tyg.', opis: 'Tygodnie ukończone z rzędu. Pojedyncze dni nie zerują licznika.' };
      }
      n = d.filter(zal).length; return { n: n, jedn: 'łącznie', opis: 'Wszystkie zaliczone dni od startu. Ten licznik nigdy nie maleje.' };
    }
    function komorka(s, extra, powrot) { var c = s === '.' ? 'fut' : s === '-' ? 'pre' : s; return '<i class="cell s-' + c + (extra || '') + (powrot ? ' ret' : '') + '" role="img" aria-label="' + STANY[s] + (powrot ? ', powrót po przerwie' : '') + '"></i>'; }
    function czyPowrot(tydz, dzien) { var p = scen().powroty; return !!(p && p[tydz + ':' + dzien]); }
    function siatka() {
      var w = scen().weeks, v = S.v[5], h = '', biez = 0;
      w.forEach(function (x, i) { if (x.s.indexOf('T') >= 0) biez = i; });
      if (v === 'A') {
        h = '<div class="g-gh" style="--cols:' + w.length + '">';
        h += '<span></span>' + w.map(function (x) { return '<span class="wk">' + x.lab + '</span>'; }).join('');
        for (var d = 0; d < 7; d++) h += '<span class="lab">' + DNI[d] + '</span>' + w.map(function (x, wi) { return komorka(x.s[d], '', czyPowrot(wi, d)); }).join('');
        return h + '</div>';
      }
      if (v === 'B') {
        var okno = w.slice(Math.max(0, biez - 2), Math.max(0, biez - 2) + 5), nr = 14 + Math.max(0, biez - 2) * 7;
        h = '<div class="g-month">' + DNI.map(function (x) { return '<span class="lab">' + x + '</span>'; }).join('');
        okno.forEach(function (x) { x.s.split('').forEach(function (s) { var dzien = ((nr - 1) % 31) + 1; nr++; h += '<i class="cell s-' + (s === '.' ? 'fut' : s === '-' ? 'pre' : s) + '" role="img" aria-label="' + dzien + ', ' + STANY[s] + '">' + dzien + '</i>'; }); });
        return h + '</div>';
      }
      if (v === 'C') {
        var R = 16, C = 2 * Math.PI * R, tyd = w[biez];
        h = '<div class="g-rings">' + tyd.s.split('').map(function (s, i) {
          var ile = s === 'F' ? 1 : s === 'P' ? .7 : s === 'S' ? .5 : s === 'W' ? 1 : s === 'Z' ? 1 : 0;
          return '<div class="rg' + (s === 'T' ? ' today' : '') + '"><svg viewBox="0 0 40 40" role="img" aria-label="' + DNI[i] + ', ' + STANY[s] + '"><circle class="track" cx="20" cy="20" r="' + R + '"/>' + (ile ? '<circle class="arc' + (s === 'W' ? ' w' : '') + '" cx="20" cy="20" r="' + R + '" stroke-dasharray="' + C.toFixed(1) + '" stroke-dashoffset="' + (C * (1 - ile)).toFixed(1) + '" transform="rotate(-90 20 20)"/>' : '') + '</svg>' + DNI[i] + '</div>';
        }).join('') + '</div><div class="pastweeks">' + w.slice(0, biez).reverse().map(function (x) { return '<div class="pw"><span class="wk">' + x.lab + '</span>' + x.s.split('').map(function (s) { return komorka(s); }).join('') + '</div>'; }).join('') + '</div>';
        return h;
      }
      h = '<div class="g-stack"><span></span>' + DNI.map(function (x) { return '<span class="lab">' + x + '</span>'; }).join('') + '<span></span>';
      w.forEach(function (x, i) { h += '<span class="wk' + (i === biez ? ' cur' : '') + '">' + x.lab + '</span>' + x.s.split('').map(function (s, di) { return komorka(s, '', czyPowrot(i, di)); }).join('') + '<i class="pin' + (i === biez ? ' cur' : '') + '"></i>'; });
      return h + '</div>';
    }
    function vRegularnosc() {
      var sc = scen(), p = passa(), tyd = sc.weeks.filter(function (x) { return x.s.indexOf('T') >= 0; })[0];
      var zrob = tyd.s.split('').filter(function (s) { return 'FPSWZ'.indexOf(s) >= 0; }).length;
      var ukon = S.dane === 'przyklad' ? 2 : 0;
      var h = '<header class="pagehead"><h1 class="t-title">Regularność</h1>' + (S.v[12] === 'B' ? '<button class="icon-btn" data-act="go" data-arg="dzis" aria-label="Wróć do ekranu Dziś">' + ic('x') + '</button>' : (S.dane === 'przyklad' ? '<span class="demo-tag">dane przykładowe</span>' : '')) + '</header>';
      h += '<div class="tiles"><div class="tile"><span class="t-label">' + sc.tydzienTxt + '</span><span class="big num">' + zrob + '<small> z ' + sc.plan + '</small></span><span class="t-cap">' + (sc.plan === 7 ? 'wizyt, próg dobrego tygodnia: 5' : 'wizyt do niedzieli') + '</span></div><div class="tile"><span class="t-label">Passa</span><span class="big num">' + p.n + '<small> ' + p.jedn + '</small></span><span class="t-cap">' + (S.v[14] === 'D' ? 'bez zerowania' : S.v[14] === 'C' ? 'liczona tygodniami' : S.v[14] === 'B' ? 'znosi jedno potknięcie' : 'dni z rzędu') + '</span></div></div>';
      h += '<div class="weekstrip">' + tyd.s.split('').map(function (s, i) { return '<div class="wday' + (s === 'T' ? ' today' : '') + '">' + komorka(s) + DNI[i] + '</div>'; }).join('') + '</div>';
      h += '<section class="gridwrap"><div class="listhead"><h2 class="t-h3">12 tygodni</h2><span class="t-cap">ukończone: ' + ukon + ', cel: 10 z 12</span></div>' + siatka() + '<div class="legend">' + [['F', 'pełna'], ['P', 'niepełna'], ['S', 'skrócona'], ['W', 'dom, walking pad'], ['R', 'wolne z planu'], ['Z', 'odpoczynek z reguły'], ['M', 'opuszczona']].map(function (l) { return '<span>' + komorka(l[0]) + l[1] + '</span>'; }).join('') + '<span>' + komorka('F', '', true) + 'powrót po przerwie</span></div><p class="t-cap">' + p.opis + ' Rezerwa na ten tydzień: ' + S.minimumZostalo + ' z 2 dni w wersji minimum.</p></section>';
      h += '<section class="stack" style="gap:4px"><h2 class="t-h3">Dowody postępu</h2>' + (sc.dowody.length ? '<div class="proofs">' + sc.dowody.map(function (d) { return '<div class="proof"><span>' + d.t + '</span><span class="v num">' + d.v + '</span><small>' + d.d + '</small></div>'; }).join('') + '</div>' : '<p class="empty">Pierwsza kratka zapali się po dzisiejszej wizycie. Dowody postępu pojawią się, gdy to samo ćwiczenie zrobisz drugi raz.</p>') + '</section>';
      return '<section class="view">' + h + '</section>';
    }

    /* --- po wizycie --- */
    function vPo() {
      var v = S.v[11], x = S.ses, sc = scen(), h = '';
      var wszystkie = x ? x.lista.reduce(function (a, c) { return a + c.serie; }, 0) : 12;
      var zrob = x ? Object.keys(x.log).reduce(function (a, k) { return a + x.log[k].length; }, 0) : 12;
      if (S.tryb === 'mapa' && !zrob) zrob = wszystkie;
      var min = x && S.tryb === 'proto' ? Math.max(1, Math.round((Date.now() - x.t0) / 60000)) : 64;
      var nums = '<div class="po-nums"><div><span class="num">' + zrob + '</span><small>z ' + wszystkie + ' serii</small></div><div><span class="num">' + min + '</span><small>minut</small></div><div><span class="num">' + (x ? x.lista.length : 6) + '</span><small>ćwiczeń</small></div></div>';
      var kratka = '<div class="lit"><span class="burst"><i class="cell s-F pop"></i></span><div class="stack" style="gap:4px"><span class="t-h3">Kratka zapalona</span><span class="t-sub">' + (S.dane === 'przyklad' ? 'To 1. wizyta w tygodniu 3.' : 'To pierwsza kratka w siatce.') + '</span></div></div>';
      var dowod = S.dane === 'przyklad' ? '<div class="proofline"><span class="t-label">Dowód postępu</span><span class="v num">+1 powt.</span><span class="t-sub">w wyciskaniu względem ostatniej sesji: 35 kg × 12, 12, 11</span></div>' : '<div class="proofline"><span class="t-label">Punkt odniesienia zapisany</span><span class="v num">' + zrob + ' ' + seriePl(zrob) + '</span><span class="t-sub">Od następnej Sesji A zobaczysz tu różnicę względem dziś.</span></div>';
      if (S.wrocil) dowod = '<div class="proofline"><span class="t-label">Powrót po przerwie</span><span class="v num">2 dni</span><span class="t-sub">przerwy zakończone dzisiejszą wizytą. Ta kratka dostaje znacznik powrotu.</span></div>';
      h = '<div class="stack" style="gap:8px"><span class="t-label">' + esc(sc.data) + '</span><h1 class="t-title">Sesja A zrobiona</h1></div>';
      if (v === 'A') h += nums;
      else if (v === 'B') h += kratka;
      else if (v === 'C') h += dowod;
      else h += kratka + dowod;
      h += '<div class="hint">' + ic('warn') + '<span>Wstań powoli i wypij wodę. Jutro rano wpisz ocenę poranną.</span></div>';
      h += '<div class="stack" style="gap:6px"><button class="btn btn-primary" data-act="go" data-arg="regularnosc">Zobacz regularność</button>' + (S.tryb === 'proto' ? '<button class="btn-quiet" data-act="kopiuj"><u>Kopiuj zapis sesji do notatki</u></button>' : '') + '</div>';
      return '<section class="view view-po">' + h + '</section>';
    }

    /* --- powrót --- */
    var TON = {
      A: { cel: 'Cel się nie zmienił: sylwetka do zdjęć i modelingu w ok. 6 miesięcy.', fakt: 'Dwa dni od ostatniej wizyty.', dalej: 'Najbliższa wizyta jest dziś: Sesja A wraca z poniedziałku.', btn: 'Wracam do najbliższej wizyty' },
      B: { cel: 'Chciałeś sylwetki do zdjęć i modelingu. To dalej jest w zasięgu.', fakt: 'Poniedziałek i wtorek wypadły. Zdarza się, plan to przewiduje.', dalej: 'Nic nie nadrabiasz. Dziś po prostu robisz Sesję A.', btn: 'Wracam, dziś Sesja A' },
      C: { cel: 'Cel: zdjęcia i modeling, ok. 6 mies.', fakt: '2 dni przerwy.', dalej: 'Dziś: Sesja A.', btn: 'Wracam' }
    };
    function powrotTresc() {
      var t = TON[S.v[10]];
      return '<p class="back-goal">' + t.cel + '</p><div class="stack" style="gap:10px"><p class="t-h3">' + t.fakt + '</p><ul class="back-facts"><li>Poniedziałek, Sesja A<span>nie odbyła się</span></li><li>Wtorek, wizyta L1<span>nie odbyła się</span></li></ul><p class="t-sub">' + t.dalej + '</p></div>';
    }
    function vPowrot() {
      var t = TON[S.v[10]], prz = '';
      if (S.v[19] === 'B') return vDzis();
      if (S.v[19] === 'C') prz = '<div class="stack" style="gap:10px"><span class="t-label">Co przeszkodziło? Nie musisz odpowiadać.</span><div class="obst">' + ['pora', 'dojazd', 'zmęczenie', 'coś innego'].map(function (p) { return '<button data-act="przeszkoda" data-arg="' + p + '" aria-pressed="' + (S.przeszkoda === p) + '">' + p + '</button>'; }).join('') + '</div></div>';
      return '<section class="view view-powrot">' + powrotTresc() + prz + '<button class="btn btn-primary" data-act="wracam">' + t.btn + '</button></section>';
    }
    function powrotKarta() {
      var t = TON[S.v[10]];
      return '<section class="card stack" style="gap:12px"><p class="t-h3">' + t.fakt + ' ' + t.cel + '</p><p class="t-sub">' + t.dalej + '</p><button class="btn btn-second" data-act="wracam">' + t.btn + '</button></section>';
    }

    /* --- pozostałe karty prototypu --- */
    function vWiecej() {
      var h = '<header class="pagehead"><h1 class="t-title">Ćwiczenia</h1>' + (S.v[12] === 'B' ? '<button class="icon-btn" data-act="go" data-arg="dzis" aria-label="Wróć do ekranu Dziś">' + ic('x') + '</button>' : '') + '</header>';
      h += '<ol class="exlist">' + Object.keys(NAZWY).map(function (id) { return '<li class="exrow"><button class="exrow-main" data-act="karta" data-arg="' + id + '" style="grid-template-columns:44px 1fr"><span class="exrow-n num" style="font-size:16px">' + id + '</span><span class="exrow-t"><b>' + NAZWY[id] + '</b><small>' + KARTY[id].muscles.join(', ').toLowerCase() + '</small></span></button>' + filmBtn(id) + '</li>'; }).join('') + '</ol>';
      return '<section class="view">' + h + '</section>';
    }
    function vPostep() {
      return '<section class="view"><header class="pagehead"><h1 class="t-title">Postęp</h1></header><p class="empty">Poza zakresem prototypu. W aplikacji znajdą się tu wykresy: ocena poranna z linią bazy, masa ciała, obwód talii oraz ciężar i powtórzenia w T01, T03, T04 i T09.</p></section>';
    }

    /* --- arkusze --- */
    function arkusz() {
      var a = S.sheet, h = '', x = S.ses;
      if (!a) return '';
      if (a.typ === 'film' || a.typ === 'karta') {
        var id = a.id, k = KARTY[id], f = filmDla(id), zF = a.typ === 'film' || S.v[8] === 'A';
        h = '<div class="sheet-head"><div class="stack" style="gap:2px"><h2 class="t-h2">' + NAZWY[id] + '</h2><span class="t-sub">' + k.muscles.join(', ').toLowerCase() + '</span></div><button class="icon-btn" data-act="zamknij" aria-label="Zamknij">' + ic('x') + '</button></div>';
        if (zF) h += player(id, a.auto);
        if (zF && f) h += '<a class="btn btn-second" href="https://youtu.be/' + f.videoId + (f.start ? '?t=' + f.start : '') + '" target="_blank" rel="noopener">' + ic('ext', 20) + 'Otwórz w aplikacji YouTube</a>';
        h += '<ol class="cues">' + k.steps.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ol>';
        h += '<div class="photo-slot">' + ic('cam') + '<span>Tu pojawi się zdjęcie Twojej maszyny z zadania zero i numer otworu siedziska.</span></div>';
        if (a.typ === 'karta') {
          h += '<div class="kv"><span class="t-label">Ustawienie</span><p>' + esc(k.setup) + '</p></div><div class="kv"><span class="t-label">Dobrze, jeśli</span><p>' + esc(k.goodIf) + '</p></div><div class="kv"><span class="t-label">Błąd i korekta</span><ul class="errs">' + k.errors.map(function (e) { return '<li><b>' + esc(e.error) + '</b><span>' + esc(e.fix) + '</span></li>'; }).join('') + '</ul></div>';
          k.notes.forEach(function (n) { h += '<div class="kv"><span class="t-label">' + esc(n.label) + '</span><p>' + esc(n.text) + '</p></div>'; });
        } else h += '<button class="btn-quiet" data-act="karta" data-arg="' + id + '"><u>Pełna karta: ustawienie, błędy i korekty</u></button>';
      } else if (a.typ === 'zamien') {
        var c = cur(), zam = ZAMIENNIKI[c.id] || [], v = S.v[17];
        var opcja = function (z, first) { var p = z.split(':'); return '<button class="opt' + (first ? ' first' : '') + '" data-act="zamienna" data-arg="' + z + '"><span class="grow"><b>' + NAZWY[p[0]] + '</b><small>' + wariantNazwa(p[0], p[1]) + ', ten sam moduł ' + c.modul + '</small></span>' + ic('swap') + '</button>'; };
        h = '<div class="sheet-head"><div class="stack" style="gap:2px"><h2 class="t-h2">' + (v === 'A' ? 'Zamień ćwiczenie' : 'Maszyna zajęta') + '</h2><span class="t-sub">' + NAZWY[c.id] + '</span></div><button class="icon-btn" data-act="zamknij" aria-label="Zamknij">' + ic('x') + '</button></div><div class="opts">';
        if (v === 'B') h += '<button class="opt first" data-act="pozniej"><span class="grow"><b>Zrób później</b><small>Przesuwa to ćwiczenie na koniec sesji. Nic nie przepada.</small></span>' + ic('right') + '</button>';
        if (v === 'C') h += (zam[0] ? opcja(zam[0], true) : '') + '<button class="btn-quiet" data-act="toast" data-arg="W aplikacji: pełna lista odpowiedników"><u>Pokaż inne odpowiedniki</u></button>';
        else h += zam.map(function (z, i) { return opcja(z, v === 'A' && i === 0); }).join('');
        h += '</div>';
      } else if (a.typ === 'lista') {
        h = '<div class="sheet-head"><h2 class="t-h2">Sesja A</h2><button class="icon-btn" data-act="zamknij" aria-label="Zamknij">' + ic('x') + '</button></div><ol class="exlist">' + x.kolej.map(function (idx, kk) { var e = x.lista[idx]; return '<li class="exrow' + (kk < x.i ? ' done' : kk === x.i ? ' cur' : '') + '"><button class="exrow-main" data-act="skocz" data-arg="' + kk + '"><span class="exrow-n num">' + (kk + 1) + '</span><span class="exrow-t"><b>' + NAZWY[e.id] + '</b><small>' + (kk < x.i ? 'zrobione' : kk === x.i ? 'teraz' : e.serie + ' ' + seriePl(e.serie) + ', ' + e.powt[0] + '–' + e.powt[1] + ' powt.') + '</small></span></button>' + filmBtn(e.id) + '</li>'; }).join('') + '</ol>';
      } else if (a.typ === 'minimum') {
        var zost = S.minimumZostalo;
        h = '<div class="sheet-head"><h2 class="t-h2">Wersja minimum</h2><button class="icon-btn" data-act="zamknij" aria-label="Zamknij">' + ic('x') + '</button></div><p>Bieżnia 15–20 min i 1 seria spięć brzucha. Dzień jest zaliczony, a Sesja A wraca do kolejki na piątek.</p><p class="t-sub">Rezerwa na ten tydzień: ' + zost + ' z 2. Rezerwa jest na dni, w których inaczej nie byłoby wizyty.</p><button class="btn btn-primary" data-act="minimumok"' + (zost ? '' : ' disabled') + '>Robię wersję minimum</button><button class="btn btn-second" data-act="start">Jednak pełna wizyta</button>';
      } else if (a.typ === 'korekta') {
        var w = wart(), pole = a.pole, jest = pole === 'w';
        h = '<div class="sheet-head"><h2 class="t-h2">' + (jest ? 'Ciężar' : 'Powtórzenia') + '</h2><button class="icon-btn" data-act="zamknij" aria-label="Zamknij">' + ic('x') + '</button></div>';
        if (jest) h += '<div class="usual"><button class="btn btn-second" data-act="jedn" data-arg="kg" aria-pressed="' + (w.jedn !== 'nr') + '"' + (w.jedn !== 'nr' ? ' style="box-shadow:inset 0 0 0 2px var(--accent-text)"' : '') + '>kilogramy</button><button class="btn btn-second" data-act="jedn" data-arg="nr" aria-pressed="' + (w.jedn === 'nr') + '"' + (w.jedn === 'nr' ? ' style="box-shadow:inset 0 0 0 2px var(--accent-text)"' : '') + '>numer otworu</button></div>';
        h += stepper(pole, jest ? fmtKg(w.w == null ? 0 : w.w) : w.r, jest && w.jedn !== 'nr' ? 'kg' : '');
        if (jest && w.jedn !== 'nr') h += '<div class="usual"><button class="btn btn-second" data-act="krok" data-arg="w:-2">−5 kg</button><button class="btn btn-second" data-act="krok" data-arg="w:2">+5 kg</button></div>';
        h += '<button class="btn btn-primary" data-act="zamknij">Gotowe</button>';
      } else if (a.typ === 'siedzisko') {
        var cc = cur(), val = x.siedzisko[cc.id] || '';
        h = '<div class="sheet-head"><div class="stack" style="gap:2px"><h2 class="t-h2">Ustawienie maszyny</h2><span class="t-sub">' + NAZWY[cc.id] + '</span></div><button class="icon-btn" data-act="zamknij" aria-label="Zamknij">' + ic('x') + '</button></div><p class="t-sub">Elementy do regulacji na maszynach są zwykle żółte. Zapisz numer otworu, przy którym ' + esc(KARTY[cc.id].setup.split('.')[0]) + '.</p><div class="score-grid">' + [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(function (n) { return '<button class="num" data-act="siedz" data-arg="' + n + '" aria-pressed="' + (String(n) === String(val)) + '">' + n + '</button>'; }).join('') + '</div><div class="photo-slot">' + ic('cam') + '<span>Zdjęcie maszyny zrób dziś aparatem telefonu. W aplikacji przypniesz je do ćwiczenia.</span></div>';
      } else if (a.typ === 'narzedzia') {
        h = '<div class="sheet-head"><h2 class="t-h2">' + (S.tryb === 'proto' ? 'Narzędzia prototypu' : 'Ustawienia') + '</h2><button class="icon-btn" data-act="zamknij" aria-label="Zamknij">' + ic('x') + '</button></div>';
        if (S.tryb === 'proto') h += '<div class="opts"><button class="opt" data-act="dane"><span class="grow"><b>Dane: ' + (S.dane === 'start' ? 'dzień pierwszy' : 'przykład z tygodnia 3') + '</b><small>Przełącz, żeby zobaczyć wypełnioną siatkę i gotowe ciężary</small></span>' + ic('swap') + '</button><button class="opt" data-act="porarano"><span class="grow"><b>Pora: ' + (S.pora === 'rano' ? 'rano' : 'wieczór') + '</b><small>Rano pojawia się ocena poranna</small></span>' + ic('swap') + '</button><button class="opt" data-act="symuluj"><span class="grow"><b>Symuluj dwa opuszczone dni</b><small>Pokazuje ekran powrotu</small></span>' + ic('right') + '</button><button class="opt" data-act="kopiuj"><span class="grow"><b>Kopiuj zapis sesji</b><small>Tekst gotowy do wklejenia w Notatki</small></span>' + ic('right') + '</button><button class="opt" data-act="wyczysc"><span class="grow"><b>Zacznij wizytę od nowa</b><small>Usuwa zapis dzisiejszej sesji z tego telefonu</small></span>' + ic('x') + '</button></div><p class="t-cap">' + (S.wake === true ? 'Ekran pozostaje włączony w trakcie wizyty.' : S.wake === false ? 'Telefon nie pozwolił utrzymać włączonego ekranu, więc może on zgasnąć.' : 'Blokada wygaszania ekranu włącza się po rozpoczęciu wizyty.') + '</p>';
        else h += '<p class="t-sub">W aplikacji znajdą się tu: wariant planu i data startu, godzina wyjścia, kopia zapasowa oraz stałe zasady bezpieczeństwa.</p>';
      } else if (a.typ === 'ocena') {
        var b = ''; for (var i = 0; i <= 10; i++) b += '<button class="num" data-act="ocena" data-arg="' + i + '">' + i + '</button>';
        h = '<div class="sheet-head"><h2 class="t-h2">Ocena poranna</h2><button class="icon-btn" data-act="zamknij" aria-label="Zamknij">' + ic('x') + '</button></div><div class="score-grid">' + b + '</div><div class="score-ends"><span class="t-cap">0 świetnie</span><span class="t-cap">10 nie da się funkcjonować</span></div>';
      }
      return '<div class="sheet-wrap"><div class="scrim" data-act="zamknij"></div><div class="sheet' + (S.screen === 'sesja' ? ' sheet-session' : '') + '" role="dialog" aria-modal="true"><i class="sheet-grab"></i>' + h + '</div></div>';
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
    function atrybuty() {
      var v = S.v;
      root.dataset.dir = v[1]; root.dataset.mode = v[2] === 'B' ? 'light' : v[2] === 'C' ? (global.matchMedia && global.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark') : 'dark';
      root.dataset.type = v[3]; root.dataset.motion = v[13]; root.dataset.scale = v[18];
      ['--accent', '--bg', '--on-accent', '--accent-text', '--accent-soft', '--fill', '--bg2', '--surface', '--surface2', '--line', '--cell'].forEach(function (p) { root.style.removeProperty(p); });
      if (v[1] === 'B' && S.pal) Object.keys(S.pal).forEach(function (p) { root.style.setProperty(p, S.pal[p]); });
    }
    function render() {
      atrybuty();
      var scr = root.querySelector('.scr'), top = scr ? scr.scrollTop : 0, ten = scr ? scr.dataset.screen : null;
      var body = S.screen === 'dzis' ? vDzis() : S.screen === 'sesja' ? vSesja() : S.screen === 'regularnosc' ? vRegularnosc() : S.screen === 'po' ? vPo() : S.screen === 'powrot' ? vPowrot() : S.screen === 'postep' ? vPostep() : vWiecej();
      var x = S.ses, nak = '';
      if (S.screen === 'sesja' && x && x.rest && x.faza === 'cw') nak = S.v[9] === 'A' ? timerPelny() : S.v[9] === 'B' ? timerPasek() : '';
      root.innerHTML = '<div class="scr" data-screen="' + S.screen + '">' + body + '</div>' + (S.v[9] === 'B' ? nak : '') + pasek() + (S.v[9] === 'A' ? nak : '') + arkusz() + (S.toast ? '<div class="toast" role="status">' + esc(S.toast) + '</div>' : '');
      var n = root.querySelector('.scr'); if (n && ten === S.screen) n.scrollTop = top;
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
      tick();
      if (S.ses) zapamietaj();
      listeners.forEach(function (f) { f(S); });
    }
    function tick() {
      var x = S.ses; if (!x) return;
      if (x.faza === 'bieznia' && S.screen === 'sesja') {
        var el = (Date.now() - x.t0) / 1000, t = root.querySelector('[data-tval="up"]'), a = root.querySelector('[data-arc="up"]');
        if (S.tryb === 'mapa') el = 7 * 60 + 24;
        if (t) t.textContent = mmss(el); if (a) a.style.strokeDashoffset = String(276.5 * (1 - Math.min(1, el / 900)));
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
    var AKCJE = {
      go: function (a) { S.screen = a; S.sheet = null; },
      start: function () { if (!S.ses || S.ses.faza === 'koniec') startSesji(); else { S.screen = 'sesja'; S.sheet = null; } pingAudio(); },
      wyjdz: function () { S.screen = 'dzis'; },
      biezniaok: function () { S.ses.faza = 'cw'; S.ses.ostatnie = null; toast('Zwolnij do marszu na 1–2 min'); },
      seria: function () { zapiszSerie(); },
      krok: function (a) {
        var p = a.split(':'), x = S.ses, w = wart(), d = Number(p[1]);
        if (p[0] === 'w') { var krok = w.jedn === 'nr' ? 1 : 2.5; x.edit.w = Math.max(0, (w.w == null ? 0 : w.w) + d * krok); }
        else x.edit.r = Math.max(1, w.r + d);
      },
      korekta: function (a) { S.sheet = { typ: 'korekta', pole: a }; },
      jedn: function (a) { S.ses.edit.jedn = a; },
      rir: function (a) { var x = S.ses, c = cur(), l = x.log[c.id]; x.rir = Number(a); if (l && l.length) l[l.length - 1].rir = x.rir; zapamietaj(); },
      plus15: function () { var r = S.ses.rest; if (r) { r.end += 15000; r.total += 15; } },
      cofnij: function () { var x = S.ses, c = cur(), l = x.log[c.id]; if (!l || !l.length) return; var o = l.pop(); x.set = l.length; x.rest = null; x.edit = { w: o.w, r: o.r, jedn: o.jedn }; zapamietaj(); toast('Cofnięto zapis serii'); },
      pomin: function () { var x = S.ses; if (!x) return; if (x.rest && x.rest.dalej || (!x.rest && x.set >= cur().serie)) nastepne(); x.rest = null; },
      poprz: function () { var x = S.ses; if (x.i > 0) { x.i--; x.set = (x.log[cur().id] || []).length; x.edit = {}; x.rest = null; } },
      nast: function () { var x = S.ses; if (x.i + 1 < x.kolej.length) { x.i++; x.set = (x.log[cur().id] || []).length; x.edit = {}; x.rest = null; } },
      skocz: function (a) { var x = S.ses; x.i = Number(a); x.set = (x.log[cur().id] || []).length; x.edit = {}; x.rest = null; S.sheet = null; },
      film: function (a) { S.sheet = S.v[8] === 'A' ? { typ: 'karta', id: a, auto: true } : { typ: 'film', id: a, auto: true }; },
      karta: function (a) { S.sheet = { typ: 'karta', id: a }; },
      sheet: function (a) { S.sheet = { typ: a }; },
      zamknij: function () { S.sheet = null; },
      zamienna: function (a) { var p = a.split(':'), x = S.ses, c = cur(); c.id = p[0]; c.wariant = p[1]; x.edit = {}; x.set = (x.log[c.id] || []).length; S.sheet = null; toast('Zamieniono na: ' + NAZWY[p[0]]); },
      pozniej: function () { var x = S.ses, idx = x.kolej.splice(x.i, 1)[0]; x.kolej.push(idx); x.set = (x.log[cur().id] || []).length; x.edit = {}; S.sheet = null; toast('Przesunięte na koniec sesji'); },
      siedz: function (a) { S.ses.siedzisko[cur().id] = a; S.sheet = null; zapamietaj(); },
      ocena: function (a) { S.ocena = Number(a); S.sheet = null; S.ocenaTmp = null; },
      flaga: function () { S.flaga = !S.flaga; },
      rano: function () { S.pora = 'rano'; S.ocena = null; },
      pre: function (a) { S.pre[a] = !S.pre[a]; },
      peek: function () { S.peek = !S.peek; },
      minimumok: function () { S.minimumZostalo = Math.max(0, S.minimumZostalo - 1); S.sheet = null; toast('Wersja minimum: bieżnia 15–20 min i 1 seria'); },
      przeszkoda: function (a) { S.przeszkoda = S.przeszkoda === a ? null : a; },
      wracam: function () { S.powrot = false; S.wrocil = true; if (S.pora === 'wieczor' && S.v[19] !== 'B') { startSesji(); pingAudio(); } else S.screen = 'dzis'; },
      dane: function () { S.dane = S.dane === 'start' ? 'przyklad' : 'start'; S.ses = null; S.sheet = null; S.screen = 'dzis'; zapamietaj(); },
      wyczysc: function () { S.ses = null; S.sheet = null; S.screen = 'dzis'; try { localStorage.removeItem('etap1-proto-sesja'); } catch (e) {} toast('Zapis dzisiejszej sesji usunięty'); },
      symuluj: function () { S.powrot = true; S.screen = 'powrot'; },
      porarano: function () { S.pora = S.pora === 'rano' ? 'wieczor' : 'rano'; if (S.pora === 'rano') S.ocena = null; S.screen = 'dzis'; },
      toast: function (a) { toast(a); },
      kopiuj: function () {
        var t = zapisTekst() || 'Brak zapisanych serii.';
        var ok = function () { toast('Skopiowano zapis sesji'); render(); };
        try { navigator.clipboard.writeText(t).then(ok, function () { toast('Nie udało się skopiować'); render(); }); } catch (e) { toast('Nie udało się skopiować'); }
      },
      odtworz: function (a, el) {
        var p = el.closest('.player'); if (!p) return 'stop';
        p.innerHTML = ramka(p.dataset.player, p.dataset.start, false);
        return 'stop';
      }
    };
    root.addEventListener('click', function (ev) {
      var el = ev.target.closest('[data-act]'); if (!el || !root.contains(el)) return;
      if (el.disabled) return;
      if (el.classList.contains('hapl')) return;            /* akcję wykona zdarzenie change przełącznika */
      var f = AKCJE[el.dataset.act]; if (!f) return;
      var wynik = f(el.dataset.arg, el);
      if (wynik !== 'stop') render();
    });
    root.addEventListener('change', function (ev) {
      if (!ev.target.classList || !ev.target.classList.contains('hapi')) return;
      var el = ev.target.closest('[data-act]'), f = el && AKCJE[el.dataset.act];
      if (f && f(el.dataset.arg, el) !== 'stop') render();
    });
    root.addEventListener('keydown', function (ev) {
      if ((ev.key === 'Enter' || ev.key === ' ') && ev.target.classList && ev.target.classList.contains('hapl')) { ev.preventDefault(); var f = AKCJE[ev.target.dataset.act]; if (f && f(ev.target.dataset.arg, ev.target) !== 'stop') render(); }
    });
    root.addEventListener('input', function (ev) {
      if (ev.target.dataset.inp === 'ocena') { S.ocenaTmp = Number(ev.target.value); render(); }
    });
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'visible') { tick(); if (S.ses && S.ses.faza !== 'koniec') blokadaEkranu(); }
    });

    /* ---------- API dla design mapy ---------- */
    function pokaz(nr) {
      var sesja = function (rest) { S.dane = 'przyklad'; startSesji(); S.ses.faza = 'cw'; S.ses.i = 1; S.ses.set = 0; if (rest) { S.ses.log.T01 = [{ w: 35, r: 12, rir: 3 }]; S.ses.set = 1; S.ses.edit = { w: 35 }; S.ses.rir = 3; S.ses.rest = { end: Date.now() + 96000, total: 120 }; } };
      S.sheet = null; S.powrot = false;
      if (nr === 4 || nr === 12 || nr === 20) { S.screen = 'dzis'; S.pora = 'wieczor'; S.ses = null; if (S.ocena == null) S.ocena = 3; if (nr === 20 && S.v[20] !== 'C') S.sheet = null; }
      else if (nr === 15) { S.screen = 'dzis'; S.pora = 'rano'; S.ocena = null; S.ses = null; }
      else if (nr === 16) { S.screen = 'dzis'; S.pora = 'wieczor'; S.ses = null; if (S.ocena == null) S.ocena = 3; }
      else if (nr === 5 || nr === 14) { S.dane = 'przyklad'; S.screen = 'regularnosc'; }
      else if (nr === 6 || nr === 7 || nr === 18) sesja(false);
      else if (nr === 8) { sesja(false); if (S.v[8] === 'B') S.sheet = { typ: 'film', id: 'T01' }; }
      else if (nr === 9) sesja(true);
      else if (nr === 17) { sesja(false); S.sheet = { typ: 'zamien' }; }
      else if (nr === 10 || nr === 19) { S.dane = 'przyklad'; S.powrot = true; S.screen = S.v[19] === 'B' ? 'dzis' : 'powrot'; S.ses = null; if (S.ocena == null) S.ocena = 3; }
      else if (nr === 11 || nr === 13) { S.dane = 'przyklad'; if (!S.ses) sesja(false); S.ses.rest = null; S.screen = 'po'; }
      render();
    }
    var api = {
      state: S,
      set: function (nr, w) { S.v[nr] = w; render(); },
      setAll: function (v) { S.v = Object.assign({}, REKOMENDACJA, v); render(); },
      paleta: function (p) { S.pal = p; render(); },
      pokaz: pokaz,
      ekran: function (e) { S.sheet = null; if (e === 'sesja') { if (!S.ses) { startSesji(); S.ses.faza = 'cw'; } S.screen = 'sesja'; } else if (e === 'powrot') { S.powrot = true; S.screen = S.v[19] === 'B' ? 'dzis' : 'powrot'; } else if (e === 'po') { if (!S.ses) { startSesji(); S.ses.faza = 'cw'; } S.screen = 'po'; } else S.screen = e; render(); },
      dane: function (d) { S.dane = d; S.ses = null; if (S.screen === 'sesja' || S.screen === 'po') S.screen = 'dzis'; render(); },
      onChange: function (f) { listeners.push(f); },
      render: render,
      destroy: function () { clearInterval(tickId); }
    };
    if (opts.pora) S.pora = opts.pora;
    if (S.pora === 'wieczor' && S.tryb === 'mapa') S.ocena = 3;
    if (!opts.bezOdtwarzania) odtworz();
    render();
    return api;
  }

  global.Makieta = { mount: mount, REKOMENDACJA: REKOMENDACJA, NAZWY: NAZWY };
})(window);
