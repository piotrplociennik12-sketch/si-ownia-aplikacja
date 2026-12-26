// Arkusz „Uzupełnij wcześniejsze dni” (decyzja 6A z 17.12.2026): dzień sprzed aplikacji albo dzień bez zapisu dostaje
// jeden z czterech stanów, bez serii. Wpis zmienia siatkę, passę i licznik tygodnia; kolejki sesji i ciężarów nie rusza.
// Zaplanowany dzień wolny nie ma pozycji „Nie było”: mówi to samo, a wpis zrobiłby z niego dzień opuszczony.
import { html } from '../../vendor/lit-html/lit-html.js';
import { stan, zamknijArkusz } from '../stan.js';
import { dane } from '../baza/magazyn.js';
import * as W from '../wizyta.js';
import { dniDoUzupelnienia } from '../logika/regularnosc.js';
import { glowaArkusza } from './wspolne.js';
import { komorka } from '../ekrany/regularnosc.js';
import { dataSlownie } from '../ekrany/dzis.js';

// Trening w domu zrobiony bez telefonu to „Pełna” albo „Skrócona”: sesja w domu liczy się jak wizyta (decyzja właściciela
// z 26.12.2026). „Walking pad” zapisuje stan `chod`. Starszy wpis „W domu” (stan `dom`) jest pokazany pod tym samym
// przyciskiem i schodzi jednym dotknięciem.
const STANY = [['pelna', 'Pełna'], ['skrocona', 'Skrócona'], ['chod', 'Walking pad'], ['opuszczona', 'Nie było']];
const tenSam = (zapisany, id) => zapisany === id || (zapisany === 'dom' && id === 'chod');
const OPIS = { F: 'pełna wizyta', S: 'wersja skrócona', W: 'walking pad', M: 'wizyty nie było', pre: 'bez wpisu' };
/** Starszy wpis „W domu” nie rozróżniał treningu od walking padu i nadal liczy się po staremu: podpis mówi to wprost. */
const OPIS_STARSZEGO = 'w domu albo walking pad, starszy wpis';
/** Podpis dnia bez wpisu: skąd się wziął na liście. */
const BEZ_WPISU = { M: 'bez zapisu w aplikacji', U: 'zaplanowany dzień wolny', pre: 'sprzed aplikacji' };

export function arkuszWsteczny() {
  const d = W.dzis(), dni = dniDoUzupelnienia(stan.plan, W.ustawieniaPlanu(), dane, d, W.pierwszyDzien(), { p516: stan.plan516 });
  const wybrany = (x) => { const w = dane.wizyty.find((v) => v.wsteczny && v.dzien === x.dzien); return w ? w.stan : null; };
  return html`${glowaArkusza('Uzupełnij wcześniejsze dni', 'Dni sprzed aplikacji i dni bez zapisu, od najnowszego.')}
    <p class="t-sub">Wpis zmienia siatkę, passę i licznik tygodnia; nie zmienia kolejki sesji ani podpowiedzi ciężaru. Drugie dotknięcie zaznaczonej pozycji zdejmuje wpis.</p>
    <div class="wst-lista">${dni.map((x) => { const s = wybrany(x), kiedy = dataSlownie(x.dzien); return html`<div class="wst-dzien">
      <div class="wst-glowa">${komorka(x.kod === 'pre' ? '' : x.kod)}<b>${kiedy}</b><small>${(x.wsteczny && (s === 'dom' ? OPIS_STARSZEGO : OPIS[x.kod])) || BEZ_WPISU[x.kod]}</small></div>
      <div class="seg" role="group" aria-label=${'Co było: ' + kiedy}>${STANY.filter(([id]) => !(x.wolny && id === 'opuszczona')).map(([id, etykieta]) => html`<button aria-pressed=${tenSam(s, id)} @click=${() => W.wpiszWstecznie(x.dzien, tenSam(s, id) ? s : id)}>${etykieta}</button>`)}</div>
    </div>`; })}</div>
    <button class="btn btn-primary" @click=${zamknijArkusz}>Gotowe</button>`;
}
