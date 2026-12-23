// Arkusz „Zaplanuj dzień wolny” (decyzja właściciela z 23.12.2026): dziś i 13 kolejnych dni, każdy z przełącznikiem.
// Zaplanowany dzień wolny nie przerywa passy i nie wywołuje ekranu powrotu. Reguły (limit tygodnia, tylko dziś i dni
// przyszłe) są w logika/wolne.js; arkusz tylko je pokazuje.
import { html, nothing } from '../../vendor/lit-html/lit-html.js';
import { stan, zamknijArkusz } from '../stan.js';
import { dane } from '../baza/magazyn.js';
import * as W from '../wizyta.js';
import { poniedzialek, roznicaDni } from '../logika/czas.js';
import { dniDoZaplanowania, dniWolneTygodnia, LIMIT_WOLNYCH } from '../logika/wolne.js';
import { glowaArkusza } from './wspolne.js';
import { dataSlownie } from '../ekrany/dzis.js';

const TYDZIEN = ['Ten tydzień', 'Następny tydzień', 'Za dwa tygodnie'];
const POWOD = { 'jest-wizyta': 'ten dzień ma już zapis', 'wolne-z-planu': 'wolne z planu', limit: 'limit ' + LIMIT_WOLNYCH + ' dni w tym tygodniu' };

export function arkuszWolne() {
  const u = W.ustawieniaPlanu(), d = W.dzis(), dni = dniDoZaplanowania(stan.plan, u, dane, d, { p516: stan.plan516 });
  // Dni idą tygodniami, bo limit liczy się w tygodniu od poniedziałku.
  const tygodnie = [];
  for (const x of dni) {
    const pon = poniedzialek(x.dzien);
    if (!tygodnie.length || tygodnie[tygodnie.length - 1].pon !== pon) tygodnie.push({ pon, dni: [] });
    tygodnie[tygodnie.length - 1].dni.push(x);
  }
  return html`${glowaArkusza('Zaplanuj dzień wolny', 'Święta, wyjazd, choroba: dzień, w który z góry wiesz, że nie trenujesz.')}
    <p class="t-sub">Zaplanowany dzień wolny nie przerywa passy i nie wywołuje ekranu powrotu. Najwyżej ${LIMIT_WOLNYCH} w tygodniu. Jeśli jednak pójdziesz, wizyta liczy się normalnie.</p>
    ${tygodnie.map((t) => html`<section class="wol-tydz">
      <div class="listhead"><h3 class="t-h3">${TYDZIEN[roznicaDni(poniedzialek(d), t.pon) / 7] || 'Później'}</h3><span class="t-cap">dni wolne: ${dniWolneTygodnia(u, dane, t.pon)} z ${LIMIT_WOLNYCH}</span></div>
      ${t.dni.map((x) => html`<button class="toggle zwykly" aria-pressed=${x.wolny} ?disabled=${!x.mozna} @click=${() => W.przelaczDzienWolny(x.dzien)}>
        <span class="stack" style="gap:2px"><b>${dataSlownie(x.dzien)}${x.dzien === d ? ', dziś' : ''}</b>${x.powod ? html`<small>${POWOD[x.powod]}</small>` : nothing}</span><i class="sw"></i></button>`)}
    </section>`)}
    <button class="btn btn-primary" @click=${zamknijArkusz}>Gotowe</button>`;
}
