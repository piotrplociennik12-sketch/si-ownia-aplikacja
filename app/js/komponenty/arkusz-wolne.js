// Arkusz „Zaplanuj dzień wolny” (decyzja właściciela z 23.12.2026): dziś i 13 kolejnych dni, każdy z przełącznikiem.
// Zaplanowany dzień wolny nie przerywa passy i nie wywołuje ekranu powrotu. Reguły (limit tygodnia, tylko dziś i dni
// przyszłe) są w logika/wolne.js; arkusz tylko je pokazuje. Mówi też wprost, czego dzień wolny nie daje (nie jest dniem
// zaliczonym) i kiedy zaznaczone dni sprawiają, że tydzień nie będzie ukończony: koszt ma być widać przed decyzją.
import { html, nothing } from '../../vendor/lit-html/lit-html.js';
import { stan, zamknijArkusz } from '../stan.js';
import { dane } from '../baza/magazyn.js';
import * as W from '../wizyta.js';
import { poniedzialek, roznicaDni } from '../logika/czas.js';
import { dniDoZaplanowania, dniWolneTygodnia, wolneZamykajaTydzien, LIMIT_WOLNYCH } from '../logika/wolne.js';
import { CEL_TYGODNI, TYGODNI_W_STOSIE } from '../logika/regularnosc.js';
import { glowaArkusza } from './wspolne.js';
import { dataSlownie } from '../ekrany/dzis.js';

const TYDZIEN = ['Ten tydzień', 'Następny tydzień', 'Za dwa tygodnie'];
const POWOD = { 'jest-wizyta': 'ten dzień ma już zapis', 'wolne-z-planu': 'wolne z planu', limit: 'limit ' + LIMIT_WOLNYCH + ' dni w tygodniu' };

export function arkuszWolne() {
  const u = W.ustawieniaPlanu(), d = W.dzis(), opcje = { p516: stan.plan516 }, dni = dniDoZaplanowania(stan.plan, u, dane, d, opcje);
  // Dni idą tygodniami, bo limit liczy się w tygodniu od poniedziałku.
  const tygodnie = [];
  for (const x of dni) {
    const pon = poniedzialek(x.dzien);
    if (!tygodnie.length || tygodnie[tygodnie.length - 1].pon !== pon) tygodnie.push({ pon, dni: [] });
    tygodnie[tygodnie.length - 1].dni.push(x);
  }
  return html`${glowaArkusza('Zaplanuj dzień wolny', 'Święta, wyjazd, choroba: dzień, w który z góry wiesz, że nie trenujesz.')}
    <p class="t-sub">Dzień wolny nie przerywa passy i nie wywołuje ekranu powrotu, ale nie jest dniem zaliczonym: nie liczy się do progu tygodnia, a ciężka sesja z takiego dnia czeka w kolejce. Najwyżej ${LIMIT_WOLNYCH} w tygodniu. Jeśli jednak pójdziesz, wizyta liczy się normalnie.</p>
    ${tygodnie.map((t) => { const ileWolnych = dniWolneTygodnia(u, dane, t.pon); return html`<section class="wol-tydz">
      <div class="listhead"><h3 class="t-h3">${TYDZIEN[roznicaDni(poniedzialek(d), t.pon) / 7] || 'Później'}</h3><span class="t-cap">dni wolne: ${ileWolnych} z ${LIMIT_WOLNYCH}</span></div>
      ${wolneZamykajaTydzien(stan.plan, u, dane, t.pon, d, W.pierwszyDzien(), opcje) ? html`<p class="wol-koszt">${ileWolnych === 1 ? 'Z tym dniem wolnym' : 'Z tymi dniami wolnymi'} ten tydzień nie będzie ukończony. Cel to ${CEL_TYGODNI} z ${TYGODNI_W_STOSIE} tygodni.</p>` : nothing}
      ${t.dni.map((x) => html`<button class="toggle zwykly" aria-pressed=${x.wolny} ?disabled=${!x.mozna} @click=${() => W.przelaczDzienWolny(x.dzien)}>
        <span class="stack" style="gap:2px"><b>${dataSlownie(x.dzien)}${x.dzien === d ? ', dziś' : ''}</b>${x.powod ? html`<small>${POWOD[x.powod]}</small>` : nothing}</span><i class="sw"></i></button>`)}
    </section>`; })}
    <button class="btn btn-primary" @click=${zamknijArkusz}>Gotowe</button>`;
}
