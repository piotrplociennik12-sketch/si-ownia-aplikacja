// Ekran powrotu (decyzja 19A, ton 10A): cel, rzeczowe nazwanie przerwy i jeden przycisk. Pojawia się zamiast ekranu Dziś,
// gdy bezpośrednio przed dzisiejszym dniem wypadły co najmniej dwie wizyty z rzędu; raz dziennie, bez paska kart.
// Fakty pochodzą z tych samych kodów dni co stos na karcie Regularność.
import { html, nothing } from '../../vendor/lit-html/lit-html.js';
import { dane } from '../baza/magazyn.js';
import * as W from '../wizyta.js';
import { DNI_PELNE, DNI_Z, DZIEN, ile, odm, mala } from '../logika/tekst.js';
import { dzienTygodnia, roznicaDni } from '../logika/czas.js';
import { dniOdOstatniejWizyty } from '../logika/regularnosc.js';
import { tytulPlanu } from './dzis.js';

/** Ile ostatnich opuszczonych dni ekran wymienia z nazwy; wcześniejsze zbiera jedno zdanie. */
const NA_LISCIE = 3;
/** Nazwy rodzaju męskiego („walking pad nie odbył się”); pozostałe to sesja albo wizyta. */
const MESKIE = /^(walking pad|Dom )/;
/** „z poniedziałku”, „ze środy”. */
const zDnia = (dzien) => { const n = dzienTygodnia(dzien); return (n === 2 ? 'ze ' : 'z ') + DNI_Z[n]; };

export function ekranPowrot() {
  const przerwa = W.przerwaPrzedDniem(), u = W.ustawieniaPlanu(), plan = W.planNaDzis(), d = W.dzis();
  const odOstatniej = dniOdOstatniejWizyty(dane, d), wczesniej = Math.max(0, przerwa.length - NA_LISCIE), lista = przerwa.slice(-NA_LISCIE);
  const cel = 'Cel się nie zmienił: ' + mala(String(u.cel || '').trim()).replace(/[.!]+$/, '') + '.';
  // Aplikacja wie tylko o tym, co sama zapisała albo co właściciel uzupełnił, więc bez żadnej wizyty mówi o zapisie.
  const fakt = odOstatniej != null ? 'Ostatnia wizyta była ' + ile(odOstatniej, DZIEN) + ' temu.' : 'Aplikacja nie ma jeszcze zapisanej żadnej wizyty.';
  // Ciężka sesja, która wypadła, wraca kolejką: ekran mówi, z którego dnia jest dzisiejsza. Tylko w obrębie tygodnia,
  // bo po dłuższej przerwie sama nazwa dnia tygodnia nie mówi, o który dzień chodzi.
  const wraca = plan.kolejka != null && przerwa.length && roznicaDni(przerwa[0].dzien, d) <= 6 ? przerwa.find((x) => x.co === plan.nazwa) : null;
  const dalej = plan.tryb === 'wolne' ? 'Dziś jest dzień wolny z planu. Wracasz przy najbliższej wizycie.'
    : plan.opcjonalna ? 'Dziś plan przewiduje tylko opcjonalny walking pad. Wracasz przy najbliższej wizycie.'
      : 'Najbliższa wizyta jest dziś: ' + tytulPlanu(plan) + (wraca ? ' wraca ' + zDnia(wraca.dzien) : '') + '.';
  const odRazu = W.powrotOdRazu();
  return html`<section class="view view-powrot">
    <p class="back-goal">${cel}</p>
    <div class="stack" style="gap:10px">
      <p class="t-h3">${fakt}</p>
      ${wczesniej ? html`<p class="t-cap">${odm(przerwa.length, ['Wypadł', 'Wypadły', 'Wypadło'])} ${ile(przerwa.length, DZIEN)} z planu. Poniżej trzy ostatnie.</p>` : nothing}
      <ul class="back-facts">${lista.map((x) => html`<li>${DNI_PELNE[dzienTygodnia(x.dzien)]}, ${x.co} <span>${MESKIE.test(x.co) ? 'nie odbył się' : 'nie odbyła się'}</span></li>`)}</ul>
      <p class="t-sub">${dalej}</p>
    </div>
    <button class="btn btn-primary" @click=${() => W.wracam()}>${odRazu ? 'Wracam: zaczynam wizytę' : 'Wracam do najbliższej wizyty'}</button>
  </section>`;
}
