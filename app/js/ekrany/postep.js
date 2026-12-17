// Postęp w punkcie kontrolnym 2A: ostatni wynik każdego ćwiczenia. Wykresy i check-in dochodzą w kroku C1.
import { html } from '../../vendor/lit-html/lit-html.js';
import { dane } from '../baza/magazyn.js';
import { liczba } from '../logika/tekst.js';
import { nazwa } from '../logika/nazwy.js';
import { ostatnieSerie } from '../logika/progresja.js';
import { dataSlownie } from './dzis.js';

function ostatnieWyniki() {
  const klucze = [...new Set(dane.serie.map((s) => s.cwiczenie + ':' + s.wariant))];
  return klucze.map((k) => { const [id, wariant] = k.split(':'); return { id, wariant, o: ostatnieSerie(dane, id, wariant, null) }; })
    .filter((x) => x.o).sort((a, b) => (a.o.dzien < b.o.dzien ? 1 : a.o.dzien > b.o.dzien ? -1 : a.id < b.id ? -1 : 1));
}
function wynik(o) {
  const s0 = o.serie[0], ile = o.serie.map((s) => (s.sekundy != null ? s.sekundy + ' s' : s.powtorzenia)).join(', ');
  if (s0.jednostka === 'brak') return { v: ile, pod: '' };
  return { v: (s0.jednostka === 'otwor' ? 'nr ' + liczba(s0.obciazenie) : liczba(s0.obciazenie) + ' kg'), pod: ', powtórzenia: ' + ile };
}

export function ekranPostep() {
  const wyniki = ostatnieWyniki();
  return html`<section class="view">
    <header class="pagehead"><h1 class="t-title">Postęp</h1></header>
    <section class="stack" style="gap:4px"><h2 class="t-h3">Ostatni wynik w każdym ćwiczeniu</h2>
      ${wyniki.length ? html`<div class="proofs">${wyniki.map((x) => { const w = wynik(x.o); return html`<div class="proof"><span>${nazwa(x)}</span><span class="v num">${w.v}</span><small>${dataSlownie(x.o.dzien)}${w.pod}</small></div>`; })}</div>`
        : html`<p class="empty">Wyniki pojawią się po pierwszej wizycie z zapisanymi seriami. Od drugiej wizyty aplikacja podpowiada te same ciężary.</p>`}
    </section>
    <p class="empty">Wykresy dojdą w kolejnej wersji aplikacji: ocena poranna z linią bazy, masa ciała, obwód talii oraz ciężar i powtórzenia w czterech głównych ćwiczeniach. Dane do nich zbierają się już teraz.</p>
  </section>`;
}
