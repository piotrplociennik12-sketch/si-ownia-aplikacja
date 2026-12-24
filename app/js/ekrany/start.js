// Pierwsze uruchomienie: cztery ustawienia planu z wartościami ustalonymi z właścicielem i jeden przycisk.
import { html } from '../../vendor/lit-html/lit-html.js';
import { idz } from '../stan.js';
import { zapiszUstawienie, ustawienie } from '../baza/magazyn.js';
import * as W from '../wizyta.js';
import { polaPlanu } from './ustawienia.js';
import { wejsciePrzywracania } from '../komponenty/arkusz-przywroc.js';

async function zacznij() {
  // Wartości domyślne też trafiają do bazy, żeby późniejsza zmiana domyślnych w kodzie nie zmieniła czyjegoś planu.
  const u = W.ustawieniaPlanu();
  for (const [k, v] of Object.entries(u)) if (v != null && ustawienie(k, null) == null) zapiszUstawienie(k, v);
  if (!ustawienie('pierwszyDzien', null)) zapiszUstawienie('pierwszyDzien', W.dzis());
  await zapiszUstawienie('skonfigurowano', true);
  idz('dzis', { zastap: true });
}

export function ekranStart() {
  return html`<section class="view">
    <header class="stack" style="gap:6px"><span class="t-sub">Pierwsze uruchomienie</span><h1 class="t-title">Ustaw plan</h1>
      <p class="t-sub">Pięć rzeczy z gotowymi wartościami, każdą zmienisz później w ustawieniach. Wszystko zostaje na tym telefonie: bez konta i bez serwera.</p></header>
    ${polaPlanu()}
    <button class="btn btn-primary" @click=${zacznij}>Gotowe, pokaż dzisiejszy dzień</button>
    ${wejsciePrzywracania({ cichy: true })}
  </section>`;
}
