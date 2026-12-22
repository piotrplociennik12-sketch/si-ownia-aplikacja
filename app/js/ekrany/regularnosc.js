// Regularność w punkcie kontrolnym 2A: bieżący tydzień i lista zapisanych wizyt.
// Siatka 12 tygodni, passa i ekran powrotu (decyzje 5D, 14B, 19A) dochodzą w kroku B1.
import { html } from '../../vendor/lit-html/lit-html.js';
import { stan } from '../stan.js';
import { dane, ustawienie } from '../baza/magazyn.js';
import * as W from '../wizyta.js';
import { DNI_KROTKIE, DNI_PELNE, ile, SERIA, MINUTA } from '../logika/tekst.js';
import { kodWizyty, tydzienSiatki, ZALICZONE } from '../logika/regularnosc.js';
import { aktywny516 } from '../logika/plan516.js';
import { dataSlownie, tytulSkonczonej } from './dzis.js';

const LEGENDA = [['F', 'pełna'], ['P', 'niepełna'], ['S', 'skrócona'], ['W', 'dom, walking pad'], ['Z', 'odpoczynek z reguły'], ['M', 'opuszczona'], ['R', 'wolne z planu']];
const OPIS = Object.fromEntries(LEGENDA);
/** Kratka dnia. Z opisem (np. „Poniedziałek”) jest obrazkiem z nazwą dla czytnika ekranu; bez opisu jest ozdobą obok napisu. */
export function komorka(kod, dzis, opis) {
  const stan_ = kod === 'pre' ? 'przed instalacją aplikacji' : OPIS[kod] || 'przed nami';
  return opis ? html`<i class="cell ${kod ? 's-' + kod : ''} ${dzis ? 'is-today' : ''}" role="img" aria-label=${opis + ': ' + stan_ + (dzis ? ', dziś' : '')}></i>`
    : html`<i class="cell ${kod ? 's-' + kod : ''} ${dzis ? 'is-today' : ''}" aria-hidden="true"></i>`;
}

export function ekranRegularnosc() {
  const u = W.ustawieniaPlanu(), d = W.dzis(), tydz = tydzienSiatki(stan.plan, u, dane, d, ustawienie('pierwszyDzien', null), { p516: stan.plan516 });
  // Planowe są dni, na które plan przewiduje wizytę; dzień „do wyboru” dochodzi do licznika dopiero, gdy coś w nim zrobiono.
  const zal = tydz.filter((x) => ZALICZONE.has(x.kod)).length, planowych = tydz.filter((x) => x.planowy || ZALICZONE.has(x.kod)).length;
  const wizyty = dane.wizyty.filter((w) => kodWizyty(w)).sort((a, b) => (a.dzien < b.dzien ? 1 : a.dzien > b.dzien ? -1 : (b.start || 0) - (a.start || 0)));
  // Plan 5–16 podaje „tydzień minimalny”: 2 sesje rdzenia, w domu albo na siłowni.
  const prog = stan.plan516 && aktywny516(u, d) ? 'Tydzień jest ukończony od 2 sesji rdzenia, w domu albo na siłowni.'
    : u.wariant === 'codzienny' ? 'Tydzień jest ukończony od 5 zaliczonych dni, w tym 2 ciężkich sesji.' : 'Tydzień jest ukończony od 2 ciężkich sesji.';
  return html`<section class="view">
    <header class="pagehead"><h1 class="t-title">Regularność</h1></header>
    <div class="tiles">
      <div class="tile"><span class="t-label">Ten tydzień</span><span class="big num">${zal}<small> z ${planowych}</small></span><span class="t-cap">zaliczonych dni</span></div>
      <div class="tile"><span class="t-label">Od początku</span><span class="big num">${new Set(wizyty.map((w) => w.dzien)).size}</span><span class="t-cap">zaliczonych dni</span></div>
    </div>
    <div class="weekstrip">${tydz.map((x, i) => html`<div class="wday ${x.dzien === d ? 'today' : ''}">${komorka(x.kod, x.dzien === d, DNI_PELNE[i])}<span aria-hidden="true">${DNI_KROTKIE[i]}</span></div>`)}</div>
    <div class="legend">${LEGENDA.map(([k, t]) => html`<span>${komorka(k)}${t}</span>`)}</div>
    <p class="t-cap">${prog} Dzień wolny z planu nie jest przerwą.</p>
    <section class="stack" style="gap:4px"><h2 class="t-h3">Zapisane wizyty</h2>
      ${wizyty.length ? html`<div class="proofs">${wizyty.slice(0, 30).map((w) => {
        const min = Math.max(1, Math.round((w.koniec - w.start) / 60000));
        return html`<div class="proof"><span>${tytulSkonczonej(w)}</span><span class="v num">${w.ws ? w.zr + '/' + w.ws : w.stan === 'odpoczynek' ? '' : ile(min, MINUTA)}</span><small>${dataSlownie(w.dzien)}${w.ws ? ', ' + ile(w.zr, SERIA) + ', ' + ile(min, MINUTA) : ''}</small></div>`;
      })}</div>` : html`<p class="empty">Pierwsza kratka zapali się po dzisiejszej wizycie.</p>`}
    </section>
    <p class="empty">Siatka 12 tygodni, passa i ekran powrotu po przerwie dojdą w następnej wersji aplikacji. Dane do nich zbierają się już teraz.</p>
  </section>`;
}
