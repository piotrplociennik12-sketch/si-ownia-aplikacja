// Arkusze wysuwane od dołu: film i karta ćwiczenia (8B), „Zajęta?” (17B), lista ćwiczeń wizyty, wpisanie ciężaru,
// ustawienie maszyny ze zdjęciem (zadanie zero), potwierdzenie usunięcia wizyty i plan na dziś (osobny plik).
import { html, nothing } from '../../vendor/lit-html/lit-html.js';
import { stan, zamknijArkusz, otworzArkusz, ustawUi, teraz } from '../stan.js';
import * as W from '../wizyta.js';
import * as M from '../maszyny.js';
import { ile, odm, SERIA, liczba, wielka, mala } from '../logika/tekst.js';
import { nazwa, nazwaWariantu, NAZWY, maMaszyne, klucz, krokiWariantu, notatkiWariantu, zNazwami } from '../logika/nazwy.js';
import { opcjeDomowe, pozycjaZamiennikaDomowego, bezpieczenstwoDomowe, daSieZapamietac } from '../logika/dom14.js';
import { zamienniki, pozycjaZamiennika, planowa } from '../logika/zamienniki.js';
import { ikona } from './ikony.js';
import { cel, opisPozycji, film, adresYouTube, przyciskFilmu, maszyna, zdjecieUrl, glowaArkusza } from './wspolne.js';
import { arkuszPlanu } from './arkusz-planu.js';
import { arkuszWsteczny } from './arkusz-wsteczny.js';
import { arkuszWolne } from './arkusz-wolne.js';
import { arkuszPoziomu } from './arkusz-poziom.js';
import { arkuszPrzywroc } from './arkusz-przywroc.js';
import { arkuszCheckinu, arkuszHistorii, arkuszTekstu } from './arkusz-checkin.js';
import { arkuszPrzegladu } from './arkusz-przeglad.js';
import { wariantySlotu, pozycjaWariantu } from '../logika/plan516.js';
import { ustawienie } from '../baza/magazyn.js';

const glowa = glowaArkusza;

// ---------- film i karta ćwiczenia ----------
function ramka(f) {
  // Film rusza sam i bez dźwięku, żeby nie przerywać muzyki ze słuchawek. Dźwięk włącza się w odtwarzaczu.
  const src = 'https://www.youtube-nocookie.com/embed/' + f.videoId + '?autoplay=1&playsinline=1&rel=0&mute=1&start=' + (f.start || 0);
  return html`<iframe src=${src} title="Film z techniką" referrerpolicy="strict-origin-when-cross-origin" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>`;
}
export function odtwarzacz(id, wariant, auto) {
  const f = film(id, wariant);
  if (!f) return html`<div class="photo-slot">${ikona('play')}<span>Do tego ćwiczenia nie ma jeszcze filmu. Punkty kluczowe są poniżej.</span></div>`;
  if (stan.podglad) return html`<div class="photo-slot">${ikona('play')}<span>W tym podglądzie film się nie osadza. W aplikacji z ikony rusza w tym miejscu sam, bez dźwięku.</span></div>`;
  if (navigator.onLine === false) return html`<div class="photo-slot">${ikona('info')}<span>Brak połączenia, więc film się nie wczyta. Punkty kluczowe są poniżej.</span></div>`;
  if (auto || stan.ui.film === id + ':' + wariant) return html`<div class="player">${ramka(f)}</div>`;
  return html`<div class="player"><button class="player-poster" aria-label=${'Odtwórz film: ' + NAZWY[id]} @click=${() => ustawUi({ film: id + ':' + wariant })}><span class="play">${ikona('play', 30)}</span><small>${f.title || NAZWY[id]}</small></button></div>`;
}
export function linkYouTube(id, wariant) {
  const f = film(id, wariant);
  return f ? html`<a class="btn btn-second" href=${adresYouTube(f)} target="_blank" rel="noopener">${ikona('ext', 20)}Otwórz w aplikacji YouTube</a>` : nothing;
}
/** Zdjęcie maszyny i zapisane ustawienie albo zachęta, żeby je zapisać. */
export function blokMaszyny(id, wariant) {
  if (!maMaszyne({ id, wariant })) return nothing;
  const m = maszyna(id, wariant), url = m && m.zdjecie ? zdjecieUrl(id + ':' + wariant) : null, otworz = () => otworzArkusz({ typ: 'ustaw', id, wariant, powrot: stan.arkusz });
  if (!m || (!m.zdjecie && !m.ustawienie && !m.uwagi)) return html`<button class="photo-slot" @click=${otworz}>${ikona('cam')}<span>Zapisz ustawienie i zdjęcie swojej maszyny. Następnym razem będą tutaj.</span></button>`;
  return html`<div class="stack" style="gap:8px">
    ${url ? html`<img class="photo" src=${url} alt=${'Zdjęcie maszyny: ' + nazwa({ id, wariant })}>` : nothing}
    <button class="photo-slot" @click=${otworz}>${ikona('seat')}<span><b style="color:var(--text)">${m.ustawienie ? 'Ustawienie ' + m.ustawienie : 'Ustawienie niezapisane'}</b>${m.uwagi ? html`<br>${m.uwagi}` : nothing}${m.zdjecie ? nothing : html`<br>Bez zdjęcia`}</span></button>
  </div>`;
}
/** Opis techniki z karty planu: ustawienie, „dobrze, jeśli”, błędy z korektą i uwagi (dla podanego wariantu). */
export function pelnaKarta(k, wariant = null) {
  return html`<div class="kv"><span class="t-label">Ustawienie</span><p>${wielka(k.setup)}</p></div>
    <div class="kv"><span class="t-label">Dobrze, jeśli</span><p>${wielka(k.goodIf)}</p></div>
    <div class="kv"><span class="t-label">Błąd i korekta</span><ul class="errs">${k.errors.map((e) => html`<li><b>${wielka(e.error)}</b><span>${wielka(e.fix)}</span></li>`)}</ul></div>
    ${notatkiWariantu(k, wariant).map((n) => html`<div class="kv"><span class="t-label">${n.label}</span><p>${wielka(zNazwami(n.text))}</p></div>`)}
    ${bezpieczenstwoKarty(k.id, wariant)}`;
}
/** Komunikaty bezpieczeństwa z dokumentu wersji domowych dla wariantu robionego na sprzęcie domowym. */
function bezpieczenstwoKarty(id, wariant) {
  const b = wariant && stan.plan.dom ? bezpieczenstwoDomowe(stan.plan, id, wariant) : null, zdania = b ? [b.cwiczenie, ...b.sprzet.map((s) => s.tekst)].filter(Boolean) : [];
  return zdania.length ? html`<div class="kv"><span class="t-label">Bezpieczeństwo (sprzęt domowy)</span><p>${zdania.join(' ')}</p></div>` : nothing;
}
function arkuszFilmu(a) {
  const k = stan.karty[a.id], zFilmem = a.typ === 'film';
  if (!k) return null;
  return html`${glowa(nazwa(a), k.muscles.join(', ').toLowerCase())}
    ${zFilmem ? html`${odtwarzacz(a.id, a.wariant, a.auto)}${linkYouTube(a.id, a.wariant)}` : nothing}
    <ol class="cues">${krokiWariantu(k, a.wariant).map((s) => html`<li>${wielka(s)}</li>`)}</ol>
    ${blokMaszyny(a.id, a.wariant)}
    ${zFilmem ? html`<button class="btn-quiet" @click=${() => otworzArkusz({ typ: 'karta', id: a.id, wariant: a.wariant, zFilmu: true })}><u>Pełna karta: ustawienie, błędy i korekty</u></button>`
      : html`${pelnaKarta(k, a.wariant)}<button class="btn btn-second" @click=${() => otworzArkusz({ typ: 'film', id: a.id, wariant: a.wariant, auto: true })}>${ikona('play', 20)}Film z techniką</button>`}`;
}

// ---------- „Zajęta?” ----------
/** Plan 5–16: zamiast zamienników z modułu są warianty tego samego slotu. Zamiana działa na dziś; przełącznik na dole
 *  robi z bieżącego wariantu stały wybór dla tej sesji (plan każe trzymać wariant w obrębie bloku). */
function arkuszWariantow(w, c) {
  const p516 = stan.plan516, tu = klucz(c), wDomu = w.miejsce === 'dom';
  const niezrobione = w.kolej.filter((i) => !W.zrobiona(w, i)).length, ostatnie = niezrobione < 2;
  const zapamietany = ustawienie(W.kluczWariantu(w, c), null) === tu, slot = p516.slots[c.slot];
  const opcja = (v) => {
    const k = v.id + ':' + v.wariant, n = k === tu ? null : pozycjaWariantu(p516, stan.plan, w.sesja516, { blok: w.blok, tb: w.tydzienBloku }, w.miejsce, c, k, { tryb: w.tryb });
    if (!n) return nothing;
    const opis = [nazwaWariantu(stan.plan, v.id, v.wariant), opisPozycji(n), v.miejsce === 'dom' && !wDomu ? 'wariant domowy' : ''].filter(Boolean).join(', ');
    return html`<button class="opt" @click=${() => W.zamienWariant(k)}><span class="grow"><b>${nazwa(v)}</b><small>${opis}</small></span>${ikona('swap')}</button>`;
  };
  return html`${glowa(wDomu ? 'Inny wariant' : 'Maszyna zajęta', nazwa(c))}
    <div class="opts">
      <button class="opt first" ?disabled=${ostatnie} @click=${() => W.zrobPozniej()}><span class="grow"><b>Zrób później</b><small>${ostatnie ? 'To ostatnie ćwiczenie wizyty, więc nie ma czego przesuwać.' : 'Przesuwa to ćwiczenie na koniec wizyty. Nic nie przepada.'}</small></span>${ikona('right')}</button>
      ${wariantySlotu(p516, c.slot, w.miejsce).map(opcja)}
    </div>
    <button class="toggle zwykly" aria-pressed=${zapamietany} @click=${() => W.zapamietajWariant(!zapamietany)}><span>Zapamiętaj ten wariant dla tej sesji${wDomu ? ' w domu' : ''}</span><i class="sw"></i></button>
    <p class="t-cap">Warianty z tego samego slotu planu (${slot.nazwa.toLowerCase()}): ta sama liczba serii i RIR. Zamiana działa dziś; zapamiętany wariant wraca przy następnej takiej sesji, bo plan każe trzymać jeden wariant w obrębie bloku.</p>
    ${c.uwagaSesji ? html`<p class="t-cap">Uwaga z planu: ${c.uwagaSesji.replace(/T\d\d/g, (id) => (NAZWY[id] ? mala(NAZWY[id]) : id))}.</p>` : nothing}
    ${slot.doUstalenia ? html`<p class="t-cap">Do ustalenia w planie: ${slot.doUstalenia.join('; ')}.</p>` : nothing}`;
}
/** Plan 1–4 w domu: wersja domowa pozycji i jej zamiennik z dokumentu autora planu. Zamiana działa na dziś; przełącznik
 *  na dole robi z bieżącego ćwiczenia stały wybór dla tej pozycji sesji (np. negatywy, dopóki podciąganie nie wychodzi). */
function arkuszDomowy(w, c) {
  const tu = klucz(c), o = { tryb: w.tryb, skroconaL: W.skroconaLekka(w) }, lista = opcjeDomowe(stan.plan, c, o);
  const niezrobione = w.kolej.filter((i) => !W.zrobiona(w, i)).length, ostatnie = niezrobione < 2;
  // Zapamiętać da się tylko opcję z wiersza planu; zapis, którego wiersz nie zna (dead bug z wersji skróconej), nie działa
  // i nie daje przełącznika.
  const zWiersza = opcjeDomowe(stan.plan, c).map((x) => x.id + ':' + x.wariant), doZapamietania = daSieZapamietac(stan.plan, c);
  const zapisany = ustawienie(W.kluczDomowy(c), null), zapis = zWiersza.includes(zapisany) ? zapisany : null;
  const zapamietany = zapis === tu, zPlanu = lista.length > 0 && lista[0].id + ':' + lista[0].wariant === tu;
  const opcja = (x, i) => {
    const k = x.id + ':' + x.wariant, n = k === tu ? null : pozycjaZamiennikaDomowego(stan.plan, c, k, w.poziom, o);
    if (!n) return nothing;
    const opis = [i === 0 ? 'wersja z planu' : '', nazwaWariantu(stan.plan, x.id, x.wariant), opisPozycji(n), x.uwaga ? zNazwami(x.uwaga) : ''].filter(Boolean).join(', ');
    return html`<button class="opt" @click=${() => W.zamienDomowy(k)}><span class="grow"><b>${nazwa(x)}</b><small>${opis}</small></span>${ikona(i === 0 ? 'undo' : 'swap')}</button>`;
  };
  return html`${glowa('Zamień ćwiczenie', nazwa(c))}
    <div class="opts">
      <button class="opt first" ?disabled=${ostatnie} @click=${() => W.zrobPozniej()}><span class="grow"><b>Zrób później</b><small>${ostatnie ? 'To ostatnie ćwiczenie wizyty, więc nie ma czego przesuwać.' : 'Przesuwa to ćwiczenie na koniec wizyty. Nic nie przepada.'}</small></span>${ikona('right')}</button>
      ${lista.map(opcja)}
    </div>
    ${!doZapamietania || (zPlanu && !zapis) ? nothing : html`<button class="toggle zwykly" aria-pressed=${zapamietany} @click=${() => W.zapamietajDomowy(!zapamietany)}><span>${zPlanu ? 'Od następnej takiej sesji znów wersja z planu' : 'Zapamiętaj to ćwiczenie dla tej sesji w domu'}</span><i class="sw"></i></button>`}
    <p class="t-cap">${zPlanu ? 'To jest wersja z planu domowego. Zamiennik ma tę samą liczbę serii i przerwę; zamiana działa dziś, a zapamiętany zamiennik wraca przy następnej takiej sesji.'
      : !doZapamietania ? nazwa(c) + ' jest zamiennikiem tylko w wersji skróconej wizyty lekkiej: działa dziś, a następnym razem wraca wersja z planu.'
        : 'To jest zamiennik z planu domowego: ta sama liczba serii i przerwa. Bez zapamiętania następnym razem wraca wersja z planu.'}</p>`;
}
function arkuszZamiany(w) {
  const c = W.biezaca(w), wariantPlanu = W.ustawieniaPlanu().wariant;
  if (c.slot && stan.plan516 && w.sesja516) return arkuszWariantow(w, c);
  if (c.dom && stan.plan.dom) return arkuszDomowy(w, c);
  const zam = zamienniki(stan.plan, c, { obecne: w.kolej.map((i) => klucz(w.pozycje[i])), wDomu: w.rodzaj === 'dom' || w.miejsce === 'dom' });
  const niezrobione = w.kolej.filter((i) => !W.zrobiona(w, i)).length, ostatnie = niezrobione < 2;
  const opcja = (o) => {
    const poz = o.map((z) => pozycjaZamiennika(stan.plan, c, z, o.length > 1, w.poziom, wariantPlanu));
    const opis = o.length > 1 ? 'para z planu, każde: ' + opisPozycji(poz[0]) : [nazwaWariantu(stan.plan, poz[0].id, poz[0].wariant), opisPozycji(poz[0])].filter(Boolean).join(', ');
    return html`<button class="opt" @click=${() => W.zamien(o.join('+'))}><span class="grow"><b>${poz.map(nazwa).join(' i ')}</b><small>${opis}</small></span>${ikona('swap')}</button>`;
  };
  return html`${glowa(w.miejsce === 'dom' ? 'Zamień ćwiczenie' : 'Maszyna zajęta', nazwa(c))}
    <div class="opts">
      <button class="opt first" ?disabled=${ostatnie} @click=${() => W.zrobPozniej()}><span class="grow"><b>Zrób później</b><small>${ostatnie ? 'To ostatnie ćwiczenie wizyty, więc nie ma czego przesuwać.' : 'Przesuwa to ćwiczenie na koniec wizyty. Nic nie przepada.'}</small></span>${ikona('right')}</button>
      ${zam.map(opcja)}
      ${zam.length ? nothing : html`<p class="t-sub">Plan nie podaje innego odpowiednika dla tego ćwiczenia.</p>`}
      ${!planowa(c) && !c.dodane ? html`<button class="opt" @click=${() => W.zamien('plan')}><span class="grow"><b>Wróć do planu: ${NAZWY[c.plan.id]}</b><small>Cofa zamianę. Zapisane serie zostają.</small></span>${ikona('undo')}</button>` : nothing}
    </div>
    ${zam.length ? html`<p class="t-cap">Zamiennik przejmuje liczbę serii i RIR z planu tej pozycji, a zakres powtórzeń i przerwę ma własne.</p>` : nothing}`;
}

// ---------- lista ćwiczeń wizyty ----------
function arkuszListy(w) {
  const l = W.licznik(w);
  return html`${glowa(w.tryb === 'skrot' ? 'Wersja skrócona' : w.nazwa, l.zr + ' z ' + l.ws + ' serii')}
    <ol class="exlist">${w.kolej.map((idx, k) => {
      const e = w.pozycje[idx], n = W.seriePozycji(w, idx).length, st = n >= e.serie ? 'done' : (k === w.roboczy.i ? 'cur' : '');
      const opis = st === 'done' ? 'zrobione' : (k === w.roboczy.i ? 'teraz, ' : '') + (n ? n + ' z ' + e.serie + ' serii' : ile(e.serie, SERIA) + ', ' + cel(e));
      return html`<li class="exrow ${st}"><button class="exrow-main" @click=${() => W.skocz(k)}><span class="exrow-n num">${k + 1}</span><span class="exrow-t"><b>${nazwa(e)}</b><small>${opis}</small></span></button>${przyciskFilmu(e.id, e.wariant)}</li>`;
    })}</ol>
    ${l.zr && l.zr < l.ws ? html`<button class="btn btn-second" @click=${() => W.zakoncz()}>Zakończ wizytę teraz</button>
      <p class="t-cap">Zostało ${ile(l.ws - l.zr, SERIA)}. Wizyta zapisze się jako niepełna, a wrócić do niej można z podsumowania.</p>` : nothing}
    <button class="btn-quiet" @click=${() => otworzArkusz({ typ: 'usun' })}>${ikona('trash', 18)}<u>Usuń zapis tej wizyty</u></button>
    <p class="t-cap">${stan.plan.bezpieczenstwo.przerwijNatychmiast}</p>`;
}

// ---------- wpisanie ciężaru ----------
const KLAWISZE = ['1', '2', '3', '4', '5', '6', '7', '8', '9', ',', '0', 'usun'];
function arkuszCiezaru(w, a) {
  const c = W.biezaca(w), v = W.wartosci(w), otwor = v.jednostka === 'otwor', wpis = stan.ui.klaw;
  if (c.bezObc) return null;
  const wcisnij = (z) => {
    let t = stan.ui.klaw ?? '';
    if (z === 'usun') t = t.slice(0, -1);
    else if (z === ',') { if (otwor || t.includes(',')) return; t = (t || '0') + ','; }
    else {
      const cz = t.split(',');
      if (cz.length > 1) { if (cz[1].length >= 2) return; t += z; }
      else { if (cz[0].length >= (otwor ? 2 : 3)) return; t = cz[0] === '0' ? z : t + z; }
    }
    ustawUi({ klaw: t });
    W.ustawWartosc('obciazenie', t === '' || t === '0,' ? null : parseFloat(t.replace(',', '.')));
  };
  const jednostka = (j) => { ustawUi({ klaw: null }); W.ustawJednostke(j); };
  const pokaz = wpis != null ? (wpis === '' ? '–' : wpis) : (v.obciazenie == null ? '–' : liczba(v.obciazenie));
  const gotowe = () => {
    const zapisac = a.zapis && W.wartosci(w).obciazenie != null;
    zamknijArkusz();
    if (zapisac) W.zapiszSerie();
  };
  return html`${glowa(otwor ? 'Numer otworu' : 'Ciężar', nazwa(c))}
    ${a.zapis ? html`<p class="t-sub">${maMaszyne(c) ? 'Pierwszy raz na tej maszynie' : 'Pierwszy raz w tym ćwiczeniu'}: wpisz ciężar, z którym zrobiłeś serię. Następnym razem będzie już wpisany.</p>` : nothing}
    <div class="usual"><button class="btn btn-second ${otwor ? '' : 'on'}" aria-pressed=${!otwor} @click=${() => jednostka('kg')}>kilogramy</button><button class="btn btn-second ${otwor ? 'on' : ''}" aria-pressed=${otwor} @click=${() => jednostka('otwor')}>numer otworu</button></div>
    <div class="stepper"><button aria-label="Mniej" @click=${() => { ustawUi({ klaw: null }); W.krok('obciazenie', -1); }}>${ikona('minus')}</button>
      <span class="val num" data-fit aria-live="polite">${pokaz}${otwor || pokaz === '–' ? nothing : html`<small>kg</small>`}</span>
      <button aria-label="Więcej" @click=${() => { ustawUi({ klaw: null }); W.krok('obciazenie', 1); }}>${ikona('plus')}</button></div>
    <div class="klaw">${KLAWISZE.map((z) => html`<button class="num" ?disabled=${z === ',' && otwor} aria-label=${z === 'usun' ? 'Usuń ostatnią cyfrę' : z === ',' ? 'Przecinek' : z} @click=${() => wcisnij(z)}>${z === 'usun' ? ikona('left') : z}</button>`)}</div>
    <button class="btn btn-primary" @click=${gotowe}>${a.zapis ? 'Zapisz serię' : 'Gotowe'}</button>`;
}

// ---------- ustawienie maszyny i zdjęcie ----------
function arkuszUstawienia(a) {
  const k = stan.karty[a.id], klucz = M.kluczMaszyny(a.id, a.wariant), m = maszyna(a.id, a.wariant), url = m && m.zdjecie ? zdjecieUrl(klucz) : null;
  if (!k) return null;
  const plik = (e) => { const f = e.target.files && e.target.files[0]; e.target.value = ''; if (f) M.dodajZdjecie(klucz, f); };
  const wybor = (etykieta, aparat, ik) => html`<label class="btn btn-second plik-l" role="button" tabindex="0">${ikona(ik, 20)}${etykieta}<input class="plik" type="file" accept="image/*" capture=${aparat ? 'environment' : nothing} tabindex="-1" @change=${plik}></label>`;
  const zamknij = () => (a.powrot ? otworzArkusz({ ...a.powrot, auto: false }) : zamknijArkusz());
  return html`${glowa('Ustawienie maszyny', nazwa(a))}
    <div class="kv"><span class="t-label">Jak ustawić</span><p>${wielka(k.setup)}</p></div>
    <div class="stack" style="gap:8px"><span class="t-label">Numer otworu albo pozycji</span>
      <div class="score-grid">${Array.from({ length: 12 }, (_, i) => html`<button class="num" aria-pressed=${!!m && m.ustawienie === String(i + 1)} aria-label=${'Ustawienie ' + (i + 1)} @click=${() => M.ustawOtwor(klucz, i + 1)}>${i + 1}</button>`)}</div></div>
    <label class="pole"><span>Uwagi (opcjonalnie)</span><input type="text" maxlength="200" autocomplete="off" enterkeyhint="done" placeholder="np. oparcie 3, uchwyty 2" .value=${m ? m.uwagi || '' : ''} @change=${(e) => M.ustawUwagi(klucz, e.target.value)}></label>
    ${url ? html`<img class="photo" src=${url} alt=${'Zdjęcie maszyny: ' + nazwa(a)}>` : nothing}
    <div class="usual">${wybor(m && m.zdjecie ? 'Nowe zdjęcie' : 'Zrób zdjęcie', true, 'cam')}${wybor('Z galerii', false, 'grid')}</div>
    ${m && m.zdjecie ? html`<button class="btn-quiet" @click=${() => M.usunZdjecieMaszyny(klucz)}>${ikona('trash', 18)}<u>Usuń zdjęcie</u></button>` : html`<p class="t-cap">Zrób zdjęcie razem z tabliczką maszyny. Zostaje tylko na tym telefonie.</p>`}
    <button class="btn btn-primary" @click=${zamknij}>Gotowe</button>`;
}

// ---------- usunięcie zapisu wizyty ----------
/** Potwierdzenie usunięcia. Przycisk usuwający jest wyżej, a bezpieczny na dole, czyli tam, gdzie przed chwilą był palec;
 *  do tego usunięcie nie działa przez pierwsze 0,7 s, żeby podwójne stuknięcie w „Usuń zapis tej wizyty” niczego nie skasowało. */
const OCHRONA_USUWANIA_MS = 700;
function arkuszUsuniecia(a) {
  const w = W.doUsuniecia(); if (!w) return null;
  const n = W.serieWizyty(w).length;
  const usun = () => { if (teraz() - (a.otwarty || 0) >= OCHRONA_USUWANIA_MS) W.usunDzisiejsza(); };
  return html`${glowa('Usunąć zapis tej wizyty?')}
    <p>${n ? odm(n, ['Zniknie', 'Znikną', 'Zniknie']) + ' ' + ile(n, SERIA) + ' tej wizyty.' : 'Nie ma w niej jeszcze żadnej zapisanej serii.'} Tego nie da się cofnąć.</p>
    <button class="btn btn-second" @click=${usun}>${ikona('trash', 20)}Usuń zapis</button>
    <button class="btn btn-primary" @click=${zamknijArkusz}>Zostawiam zapis</button>`;
}

/** Otwarty arkusz albo nic. Arkusze wizyty są powiększone tak samo jak ekran wizyty (18B). */
export function arkusz() {
  const a = stan.arkusz; if (!a) return nothing;
  const w = W.aktywna();
  let tresc = null;
  if (a.typ === 'film' || a.typ === 'karta') tresc = arkuszFilmu(a);
  else if (a.typ === 'ustaw') tresc = arkuszUstawienia(a);
  else if (a.typ === 'usun') tresc = arkuszUsuniecia(a);
  else if (a.typ === 'plan') tresc = arkuszPlanu();
  else if (a.typ === 'wsteczny') tresc = arkuszWsteczny();
  else if (a.typ === 'wolne') tresc = arkuszWolne();
  else if (a.typ === 'poziom') tresc = arkuszPoziomu();
  else if (a.typ === 'przywroc') tresc = arkuszPrzywroc(a);
  else if (a.typ === 'checkin') tresc = arkuszCheckinu(a);
  else if (a.typ === 'historia') tresc = arkuszHistorii(a);
  else if (a.typ === 'tekst') tresc = arkuszTekstu(a);
  else if (a.typ === 'przeglad') tresc = arkuszPrzegladu(a);
  else if (w && w.roboczy.faza === 'cw') tresc = a.typ === 'zamien' ? arkuszZamiany(w) : a.typ === 'lista' ? arkuszListy(w) : a.typ === 'korekta' ? arkuszCiezaru(w, a) : null;
  if (!tresc) { queueMicrotask(zamknijArkusz); return nothing; }
  return html`<div class="sheet-wrap wchodzi"><div class="scrim" @click=${zamknijArkusz}></div>
    <div class="sheet ${stan.ekran === 'sesja' ? 'sheet-session' : ''}" role="dialog" aria-modal="true" aria-labelledby="sheet-t" tabindex="-1" data-typ=${a.typ}><i class="sheet-grab"></i>${tresc}</div></div>`;
}
