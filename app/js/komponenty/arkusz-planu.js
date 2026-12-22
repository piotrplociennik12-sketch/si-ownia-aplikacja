// Arkusz „Plan na dziś”: co robisz i gdzie. Lista pochodzi z planów (logika/wybor.js); aplikacja nie układa własnych wizyt.
// Wybór zapisuje się od razu, dotyczy tylko dzisiejszego dnia i działa do startu wizyty.
import { html, nothing } from '../../vendor/lit-html/lit-html.js';
import { zamknijArkusz } from '../stan.js';
import * as W from '../wizyta.js';
import { nazwa } from '../logika/nazwy.js';
import { zakres } from '../logika/tekst.js';
import { RDZEN, kolejkaRdzenia } from '../logika/plan516.js';
import { dane } from '../baza/magazyn.js';
import { ikona } from './ikony.js';
import { glowaArkusza } from './wspolne.js';
import { dataSlownie, tytulPlanu, opisPlanu, dniCiezkie, dniRdzenia, NAZWA_TRYBU } from '../ekrany/dzis.js';

const MIEJSCE = { silownia: 'Siłownia', dom: 'Dom' };

/** Co wybór zmienia poza samą listą ćwiczeń: kolejka, zaliczenie dnia, rezerwa. Jedno, dwa zdania. */
function skutek(p, o) {
  const zdania = [];
  if (p.tryb === 'skrot' && p.naZadanie) {
    // Do kolejki wraca tylko sesja, która z niej pochodzi (A, B, w planie 5–16 także C); wizyta lekka i dodatek nie są nadrabiane.
    zdania.push(p.kolejka != null ? (p.zamiast || p.nazwa) + ' wraca do kolejki, dzień zaliczony' : 'Dzień zaliczony');
    zdania.push('Rezerwa: wykorzystane ' + o.rezerwa.uzyte + ' z ' + o.rezerwa.limit + ' w tym tygodniu');
  } else if (p.generacja === '1-4' && p.miejsce === 'dom' && p.zamiast) {
    zdania.push(p.kolejka != null ? p.nazwa + ' liczy się jak sesja z kolejki: następna ciężka sesja będzie kolejną w kolejności' : 'Dzień zaliczony jako wizyta w domu');
  } else if (p.generacja === '5-16' && p.pozycje.length) {
    if (p.przesuniety) zdania.push('Jutro nie wypadnie druga sesja rdzenia pod rząd');
    if (p.miejsce === 'dom') zdania.push('To ta sama sesja z wariantami domowymi: te same serie i RIR, powtórzenia do 30');
  }
  return zdania.length ? zdania.join('. ') + '.' : '';
}

/** Układ tygodnia: gdzie są sesje ciężkie i która jest następna w kolejce. Lista dni kończy się skrótem z kropką
 *  („pon., śr. i pt.”), więc zdanie nie dostaje drugiej. */
function uklad(p, u) {
  if (p.generacja === '5-16') {
    return 'Tryb ' + NAZWA_TRYBU[p.trybTygodnia] + ': sesje rdzenia w ' + dniRdzenia(p.trybTygodnia) + ' Następna z kolejki: Sesja ' + RDZEN[kolejkaRdzenia(dane, p.dzien)] + '.';
  }
  return 'Ciężkie sesje w tym planie: ' + dniCiezkie(u.wariant);
}
/** Zdanie zakończone kropką (opis planu w karcie stoi bez kropki, a tu idzie po nim następne zdanie). */
const zKropka = (t) => (/[.!?]$/.test(t) ? t : t + '.');

export function arkuszPlanu() {
  // Wybór działa do startu wizyty: gdy wizyta trwa albo dzisiejsza jest już zapisana, nie ma czego wybierać.
  if (W.aktywna() || W.wizytaDnia()) return null;
  const u = W.ustawieniaPlanu(), o = W.opcjeNaDzis(), w = o.wybrane;
  if (!o.co.length) return null;
  const p = o.plan(w.co, w.gdzie), miejsca = o.miejscaDla(w.co), zPlanu = o.plan('plan', o.miejscaDla('plan')[0]);
  const regulaSkraca = zPlanu.zReguly && (zPlanu.tryb === 'skrot' || zPlanu.tryb === 'bieznia');
  const tytul = { plan: tytulPlanu(zPlanu), skrot: 'Wersja skrócona', chod: 'Walking pad', rdzen: o.co.some((x) => x.id === 'rdzen') ? o.plan('rdzen', 'silownia').nazwa + ' dziś' : '' };
  const pod = {
    plan: regulaSkraca ? 'Z harmonogramu, po korekcie z oceny porannej.' : 'Z harmonogramu.',
    skrot: 'Bieżnia albo walking pad 15–20 min i 1 seria. Dzień zaliczony.',
    chod: o.co.some((x) => x.id === 'chod') ? zakres(o.plan('chod', 'dom').rozgrzewka.minuty) + ' min zamiast Dom D.' : '',
    rdzen: 'Sesja rdzenia z kolejki, przesunięta na dziś.',
  };
  // Miejsce przechodzi na nową pozycję tylko wtedy, gdy było wybrane: walking pad jest zawsze w domu, ale sesja wybrana
  // zamiast niego zaczyna od siłowni.
  const opcja = (x) => html`<button class="opt wybor" data-co=${x.id} aria-pressed=${w.co === x.id} ?disabled=${!x.dostepna} @click=${() => W.ustawWybor(x.id, miejsca.length > 1 ? w.gdzie : null)}>
    <i class="radio" aria-hidden="true">${w.co === x.id ? ikona('check', 16) : nothing}</i><span class="grow"><b>${tytul[x.id]}</b><small>${x.dostepna ? pod[x.id] : x.powod}</small></span></button>`;
  const przyciskMiejsca = (m) => html`<button aria-pressed=${w.gdzie === m} @click=${() => W.ustawWybor(w.co, m)}>${MIEJSCE[m]}<small>ok. ${o.plan(w.co, m).czasMin} min</small></button>`;
  const dodatkowo = skutek(p, o);
  return html`${glowaArkusza('Plan na dziś', dataSlownie(p.dzien) + '. Wybór dotyczy tylko dzisiejszego dnia.')}
    ${regulaSkraca ? html`<div class="hint">${ikona('warn')}<span>Ocena poranna skraca dziś wizytę. Lista pokazuje to, co z niej wynika.</span></div>` : nothing}
    <div class="stack" style="gap:8px"><span class="t-label">Co robisz</span><div class="opts" role="group" aria-label="Co robisz">${o.co.map(opcja)}</div></div>
    ${miejsca.length > 1 ? html`<div class="stack" style="gap:8px"><span class="t-label">Gdzie</span><div class="seg" role="group" aria-label="Gdzie">${miejsca.map(przyciskMiejsca)}</div></div>` : nothing}
    <div class="stack wybrany-plan" style="gap:6px"><span class="t-label">Wybrane</span>
      <p><b>${tytulPlanu(p)}</b>${p.miejsce === 'dom' && miejsca.length < 2 ? ', w domu' : ''}</p>
      <p class="t-sub">${zKropka(opisPlanu(p, u))}${dodatkowo ? ' ' + dodatkowo : ''}</p>
      ${p.pozycje.length ? html`<p class="t-sub">${p.pozycje.map(nazwa).join(', ')}.</p>` : nothing}
    </div>
    <p class="t-cap">${uklad(p, u)} Wybór możesz zmieniać do startu wizyty.</p>
    ${o.zmieniony ? html`<button class="btn-quiet" @click=${() => W.wyczyscWybor()}>${ikona('undo', 18)}<u>Jak w planie</u></button>` : nothing}
    <button class="btn btn-primary" @click=${zamknijArkusz}>Gotowe</button>`;
}
