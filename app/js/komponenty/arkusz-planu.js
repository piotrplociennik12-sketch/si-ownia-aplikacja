// Arkusz „Plan na dziś”: co robisz i gdzie. Lista pochodzi z planów (logika/wybor.js); aplikacja nie układa własnych wizyt.
// Wybór zapisuje się od razu, dotyczy tylko dzisiejszego dnia i działa do startu wizyty.
// Następna ciężka sesja z kolejki jest na liście każdego dnia i zawsze w całości (decyzja właściciela z 24.12.2026).
import { html, nothing } from '../../vendor/lit-html/lit-html.js';
import { zamknijArkusz } from '../stan.js';
import * as W from '../wizyta.js';
import { nazwa } from '../logika/nazwy.js';
import { zakres } from '../logika/tekst.js';
import { RDZEN, kolejkaRdzenia } from '../logika/plan516.js';
import { dane } from '../baza/magazyn.js';
import { ikona } from './ikony.js';
import { glowaArkusza } from './wspolne.js';
import { dataSlownie, tytulPlanu, opisPlanu, dniCiezkie, dniRdzenia, NAZWA_TRYBU, wDopelniaczu } from '../ekrany/dzis.js';

const MIEJSCE = { silownia: 'Siłownia', dom: 'Dom' };

/** Układ tygodnia: gdzie są sesje ciężkie i która jest następna w kolejce. Lista dni kończy się skrótem z kropką
 *  („pon., śr. i pt.”), więc zdanie nie dostaje drugiej. */
function uklad(p, u) {
  if (p.generacja === '5-16') {
    return 'Tryb ' + NAZWA_TRYBU[p.trybTygodnia] + ': sesje rdzenia w ' + dniRdzenia(p.trybTygodnia) + ' Następna z kolejki: Sesja ' + RDZEN[kolejkaRdzenia(dane, p.dzien, u.plan516Start)] + '.';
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
  const jest = (id) => o.co.some((x) => x.id === id), bezSesji = jest('wolne') ? o.plan('wolne', 'dom') : null;
  // Ciężka sesja z wyboru: następna z kolejki. Gdy to ta sama sesja, którą harmonogram dał na dziś (a ocena poranna ją
  // zmniejszyła albo skróciła), pozycja mówi „w całości”, żeby dwie pozycje listy nie nazywały się tak samo.
  const ciezka = jest('ciezka') ? o.plan('ciezka', 'silownia') : null, taSama = !!ciezka && ciezka.zaplanowana === ciezka.sesjaId;
  // „Dom D”: krótka sesja awaryjna w domu zamiast dzisiejszej ciężkiej sesji (dokument wersji domowych, decyzja 4).
  const domD = jest('domd') ? o.plan('domd', 'dom') : null;
  const tytul = { plan: tytulPlanu(zPlanu), skrot: 'Wersja skrócona', chod: 'Walking pad', ciezka: ciezka ? ciezka.nazwa + (taSama ? ' w całości' : '') : '', wolne: 'Dzień bez sesji', domd: 'Dom D, krótka sesja' };
  const pod = {
    plan: regulaSkraca ? 'Z harmonogramu, po korekcie z oceny porannej.' : zPlanu.zReguly && zPlanu.tryb === 'mniej' ? 'Z harmonogramu, o serię mniej po ocenie porannej.'
      // Dzień po ciężkiej sesji zrobionej dzień przed terminem: kalendarz ma tu ciężką sesję, więc „z harmonogramu” myliłoby.
      : zPlanu.poCiezkiej ? 'Po wczorajszej ' + (zPlanu.generacja === '5-16' ? 'sesji rdzenia' : 'ciężkiej sesji') + '.' : 'Z harmonogramu.',
    skrot: 'Bieżnia albo walking pad 15–20 min i 1 seria. Dzień zaliczony.',
    chod: jest('chod') ? zakres(o.plan('chod', 'dom').rozgrzewka.minuty) + ' min zamiast Dom D.' : '',
    ciezka: taSama ? 'Wszystkie serie z planu, bez korekty z oceny porannej.' : 'Następna ciężka sesja z kolejki, w całości.',
    wolne: bezSesji ? 'Walking pad ' + zakres(bezSesji.rozgrzewka.minuty) + ' min albo wolne, zamiast ' + wDopelniaczu(bezSesji.pominieta) + '.' : '',
    domd: domD ? 'Ok. ' + domD.czasMin + ' min w domu, na dzień bez czasu. ' + domD.zamiast + ' zostaje następna w kolejce.' : '',
  };
  // Miejsce przechodzi na nową pozycję tylko wtedy, gdy było wybrane: walking pad jest zawsze w domu, ale sesja wybrana
  // zamiast niego zaczyna od miejsca z Ustawień.
  const opcja = (x) => html`<button class="opt wybor" data-co=${x.id} aria-pressed=${w.co === x.id} ?disabled=${!x.dostepna} @click=${() => W.ustawWybor(x.id, miejsca.length > 1 ? w.gdzie : null)}>
    <i class="radio" aria-hidden="true">${w.co === x.id ? ikona('check', 16) : nothing}</i><span class="grow"><b>${tytul[x.id]}</b><small>${x.dostepna ? pod[x.id] : x.powod}</small></span></button>`;
  const przyciskMiejsca = (m) => html`<button aria-pressed=${w.gdzie === m} @click=${() => W.ustawWybor(w.co, m)}>${MIEJSCE[m]}<small>ok. ${o.plan(w.co, m).czasMin} min</small></button>`;
  const dodatkowo = o.skutek(w.co, w.gdzie);
  return html`${glowaArkusza('Plan na dziś', dataSlownie(p.dzien) + '. Wybór dotyczy tylko dzisiejszego dnia.')}
    ${regulaSkraca ? html`<div class="hint">${ikona('warn')}<span>Ocena poranna skraca dziś plan z harmonogramu. Ciężka sesja wybrana z listy jest w całości.</span></div>` : nothing}
    <div class="stack" style="gap:8px"><span class="t-label">Co robisz</span><div class="opts" role="group" aria-label="Co robisz">${o.co.map(opcja)}</div></div>
    ${miejsca.length > 1 ? html`<div class="stack" style="gap:8px"><span class="t-label">Gdzie</span><div class="seg" role="group" aria-label="Gdzie">${miejsca.map(przyciskMiejsca)}</div>
      <span class="t-cap">${u.miejsce === 'dom' ? 'Na co dzień trenujesz w domu.' : 'Na co dzień trenujesz na siłowni.'} Zmienisz to w Ustawieniach.</span></div>` : nothing}
    <div class="stack wybrany-plan" style="gap:6px"><span class="t-label">Wybrane</span>
      <p><b>${tytulPlanu(p)}</b>${p.miejsce === 'dom' && miejsca.length < 2 ? ', w domu' : ''}</p>
      <p class="t-sub">${zKropka(opisPlanu(p, u))}${dodatkowo ? ' ' + dodatkowo : ''}</p>
      ${p.pozycje.length ? html`<p class="t-sub">${p.pozycje.map(nazwa).join(', ')}.</p>` : nothing}
    </div>
    <p class="t-cap">${uklad(p, u)} Wybór możesz zmieniać do startu wizyty.</p>
    ${o.zmieniony ? html`<button class="btn-quiet" @click=${() => W.wyczyscWybor()}>${ikona('undo', 18)}<u>Jak w planie</u></button>` : nothing}
    <button class="btn btn-primary" @click=${zamknijArkusz}>Gotowe</button>`;
}
