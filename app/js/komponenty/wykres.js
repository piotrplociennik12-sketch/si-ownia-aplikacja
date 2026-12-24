// Wykresy karty Postęp, rysowane bez biblioteki. Dane i skale liczy logika/wykresy.js; tu jest tylko rysunek.
//
// Zasady (jedne dla wszystkich wykresów):
// - jedna seria w kolorze wypełnienia (--fill), teksty w kolorach tekstu, linie odniesienia przerywane z podpisem;
// - nigdy dwie osie wartości na jednym polu: ciężar i powtórzenia ćwiczenia to dwa pola o wspólnej osi czasu;
// - odczyt nad wykresem pokazuje ostatni punkt, a po dotknięciu pola (albo strzałkami) punkt wybrany;
// - każda liczba jest też w tabeli pod wykresem („Pokaż liczby”), więc odczyt nie zależy od trafienia w punkt;
// - stan nigdy nie jest oddany samym kolorem: dzień z objawami ma własny kształt znacznika i legendę.
//
// Pole wykresu skaluje się w poziomie razem z ekranem. Linie są w SVG rozciąganym na całe pole (grubość linii się nie
// skaluje), a punkty i podpisy osi to zwykłe elementy ustawione procentami, więc mają stały rozmiar na każdym ekranie.

import { html, svg, nothing } from '../../vendor/lit-html/lit-html.js';
import { stan, ustawUi } from '../stan.js';
import { liczba } from '../logika/tekst.js';
import { czesci } from '../logika/czas.js';
import { osCzasu, pozycjaX } from '../logika/wykresy.js';

/** Punkty nie stoją na samym brzegu pola: oś czasu zajmuje od 3 do 97 procent szerokości. */
const X0 = 3, X1 = 97;
/** Powyżej tylu punktów znaczniki zlewałyby się w pasek, więc zostaje sama linia, ostatni punkt i punkt wybrany. */
const KROPKI_DO = 21;
const lewo = (fx) => X0 + (X1 - X0) * fx;
const gora = (y, s) => (s.max === s.min ? 50 : ((s.max - y) / (s.max - s.min)) * 100);
const dwa = (n) => String(n).padStart(2, '0');
/** „21.12” na osi czasu i „21.12.2026” w tabeli. */
const dzienKrotko = (d) => { const c = czesci(d); return c.dzien + '.' + dwa(c.miesiac); };
export const dzienPelny = (d) => { const c = czesci(d); return c.dzien + '.' + dwa(c.miesiac) + '.' + c.rok; };

/** Punkt wybrany na wykresie o danym identyfikatorze (albo null: odczyt pokazuje ostatni punkt). */
export function wybrany(id, ilePunktow) {
  const i = stan.ui.wyk ? stan.ui.wyk[id] : null;
  return Number.isInteger(i) && i >= 0 && i < ilePunktow ? i : null;
}
function wybierz(id, i) { ustawUi({ wyk: { ...(stan.ui.wyk || {}), [id]: i } }); }

/** Położenia dni na wspólnej osi czasu: [{ fx }] dla podanych dni i znaczniki osi. */
export function osDni(dni) {
  const od = dni[0], do_ = dni[dni.length - 1];
  return { fx: dni.map((d) => pozycjaX(d, od, do_)), os: osCzasu(od, do_) };
}

/** Jedno pole wykresu z osią wartości po lewej, podpisami linii odniesienia po prawej i (opcjonalnie) osią czasu.
 *  o: { id, punkty: [{ fx, y (liczba albo null), znacznik }], skala, linie: [{ y, nazwa }], pasmo: [od, do] | null,
 *       wys (px), os: znaczniki osi czasu albo null, prawe: czy zostawić miejsce na podpisy po prawej, opis }.
 *  Punkt ze znacznikiem (dzień z objawami) dostaje romb w osobnym pasie pod polem: na osi wartości romb przy zerze
 *  wyglądałby jak ocena 0, a dzień z objawami może w ogóle nie mieć oceny (y: null). */
export function pole(o) {
  const { id, punkty, skala } = o, linie = o.linie || [], n = punkty.length, wyb = wybrany(id, n), kropki = n <= KROPKI_DO;
  const naPunkt = (e) => {
    const r = e.currentTarget.getBoundingClientRect(), fx = (((e.clientX - r.left) / r.width) * 100 - X0) / (X1 - X0);
    let naj = 0;
    punkty.forEach((p, i) => { if (Math.abs(p.fx - fx) < Math.abs(punkty[naj].fx - fx)) naj = i; });
    if (naj !== wyb) wybierz(id, naj);
  };
  const klawisz = (e) => {
    const i = wyb ?? n - 1, cel = e.key === 'ArrowLeft' ? Math.max(0, i - 1) : e.key === 'ArrowRight' ? Math.min(n - 1, i + 1) : e.key === 'Home' ? 0 : e.key === 'End' ? n - 1 : null;
    if (cel != null) { e.preventDefault(); wybierz(id, cel); }
  };
  const linia = punkty.filter((p) => p.y != null).map((p) => lewo(p.fx) + ',' + gora(p.y, skala)).join(' ');
  const pasmo = o.pasmo ? { g: gora(o.pasmo[1], skala), d: gora(o.pasmo[0], skala) } : null;
  const prawe = [...linie.map((l) => ({ y: gora(l.y, skala), t: l.nazwa })), ...(o.pasmo ? [{ y: pasmo.g, t: String(o.pasmo[1]) }, { y: pasmo.d, t: String(o.pasmo[0]) }] : [])];
  const pas = punkty.some((p) => p.znacznik);
  return html`<div class="wyk-uklad ${o.prawe ? 'z-prawym' : ''} ${pas ? 'z-pasem' : ''}" style=${'--h:' + o.wys + 'px'}>
    <div class="wyk-osy" aria-hidden="true">${skala.znaczniki.map((z) => html`<span style=${'top:' + gora(z, skala) + '%'}>${liczba(z)}</span>`)}</div>
    <div class="wyk-pole" tabindex="0" role="group" aria-label=${o.opis + '. Strzałki w lewo i w prawo wybierają punkt.'}
      @pointerdown=${naPunkt} @pointermove=${(e) => { if (e.buttons) naPunkt(e); }} @keydown=${klawisz}>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">
        ${pasmo ? svg`<rect class="wyk-pasmo" x="0" width="100" y=${pasmo.g} height=${Math.max(0, pasmo.d - pasmo.g)}></rect>
          <line class="wyk-odn" x1="0" x2="100" y1=${pasmo.g} y2=${pasmo.g}></line><line class="wyk-odn" x1="0" x2="100" y1=${pasmo.d} y2=${pasmo.d}></line>` : nothing}
        ${skala.znaczniki.map((z) => svg`<line class="wyk-siatka" x1="0" x2="100" y1=${gora(z, skala)} y2=${gora(z, skala)}></line>`)}
        ${linie.map((l) => svg`<line class="wyk-odn" x1="0" x2="100" y1=${gora(l.y, skala)} y2=${gora(l.y, skala)}></line>`)}
        ${wyb != null ? svg`<line class="wyk-kursor" x1=${lewo(punkty[wyb].fx)} x2=${lewo(punkty[wyb].fx)} y1="0" y2="100"></line>` : nothing}
        ${linia.includes(' ') ? svg`<polyline class="wyk-linia" points=${linia}></polyline>` : nothing}
      </svg>
      ${punkty.map((p, i) => (p.y != null && (kropki || i === wyb || i === n - 1)
        ? html`<i class="wyk-pt ${i === wyb ? 'wybrany' : ''}" style=${'left:' + lewo(p.fx) + '%;top:' + gora(p.y, skala) + '%'}></i>` : nothing))}
      ${punkty.map((p) => (p.znacznik ? html`<i class="wyk-pt flaga" style=${'left:' + lewo(p.fx) + '%'}></i>` : nothing))}
    </div>
    <div class="wyk-prawe" aria-hidden="true">${prawe.map((p) => html`<span style=${'top:' + p.y + '%'}>${p.t}</span>`)}</div>
    ${o.os ? html`<div class="wyk-osx" aria-hidden="true">${o.os.map((z) => html`<span style=${'left:' + lewo(z.x) + '%'}>${dzienKrotko(z.dzien)}</span>`)}</div>` : nothing}
  </div>`;
}

/** Tabela z liczbami wykresu, zwinięta pod przyciskiem „Pokaż liczby”. */
function tabela(t) {
  return html`<details class="wyk-tabela"><summary>Pokaż liczby</summary>
    <table><thead><tr>${t.naglowki.map((n) => html`<th scope="col">${n}</th>`)}</tr></thead>
      <tbody>${t.wiersze.map((w) => html`<tr>${w.map((k) => html`<td>${k}</td>`)}</tr>`)}</tbody></table></details>`;
}

/** Karta wykresu: tytuł, odczyt, pola, podpis i tabela.
 *  o: { id, tytul, pod, opis (dla czytnika ekranu), odczyt: { v, pod }, tresc, stopka, tabela: { naglowki, wiersze },
 *       wArkuszu: wykres stoi w arkuszu, który ma już tytuł i własne tło }. */
export function karta(o) {
  return html`<figure class="wykres ${o.wArkuszu ? 'w-arkuszu' : ''}" data-wykres=${o.id} role="group" aria-label=${o.opis}>
    ${o.wArkuszu ? nothing : html`<figcaption class="wyk-glowa"><h3 class="t-h3">${o.tytul}</h3>${o.pod ? html`<span class="t-cap">${o.pod}</span>` : nothing}</figcaption>`}
    <p class="wyk-odczyt" aria-live="polite"><b class="num">${o.odczyt.v}</b><small>${o.odczyt.pod}</small></p>
    ${o.tresc}
    ${o.stopka ? html`<p class="t-cap">${o.stopka}</p>` : nothing}
    ${tabela(o.tabela)}
  </figure>`;
}

/** Karta bez wykresu: za mało punktów. Pokazuje liczbę, jeśli jest, i zdanie, kiedy wykres się pojawi. */
export function kartaBezWykresu(o) {
  return html`<section class="wykres" data-wykres=${o.id}>
    <div class="wyk-glowa"><h3 class="t-h3">${o.tytul}</h3></div>
    ${o.odczyt ? html`<p class="wyk-odczyt"><b class="num">${o.odczyt.v}</b><small>${o.odczyt.pod}</small></p>` : nothing}
    <p class="t-sub">${o.tekst}</p>
  </section>`;
}

/** Lista miar: każda wartość na tle własnego planu (serie na partię względem planu tygodnia).
 *  wiersze: [{ nazwa, zrobione, plan }]. Pasek pokazuje część planu; liczby stoją obok, więc pasek nie niesie niczego sam. */
export function miary(wiersze) {
  return html`<div class="miary">${wiersze.map((w) => html`<div class="miara" role="img" aria-label=${w.nazwa + ': ' + w.zrobione + ' z ' + w.plan + ' serii'}>
    <span class="miara-n">${w.nazwa}</span><span class="miara-v num">${w.zrobione}<small> z ${w.plan}</small></span>
    <i class="miara-tor"><i style=${'width:' + (w.plan > 0 ? Math.min(100, (w.zrobione / w.plan) * 100) : w.zrobione > 0 ? 100 : 0) + '%'}></i></i></div>`)}</div>`;
}
