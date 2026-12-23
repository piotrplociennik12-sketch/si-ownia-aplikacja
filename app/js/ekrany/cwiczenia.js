// Biblioteka ćwiczeń: karty z planów (T01–T22 z planów 1–4, T23–T31 z planu 5–16). Lista z filmem przy każdym ćwiczeniu i ekran szczegółów,
// na którym da się też podmienić film na własny odnośnik (decyzja właściciela z 17.12.2026, pytanie 3).
import { html, nothing } from '../../vendor/lit-html/lit-html.js';
import { stan, idz, ustawUi, toast, zmiana } from '../stan.js';
import { ustawienie, zapiszUstawienie, usunUstawienie } from '../baza/magazyn.js';
import { NAZWY, nazwa, krokiWariantu, wykluczone } from '../logika/nazwy.js';
import { wielka } from '../logika/tekst.js';
import { ikona } from '../komponenty/ikony.js';
import { film, zOdnosnika, przyciskFilmu } from '../komponenty/wspolne.js';
import { odtwarzacz, linkYouTube, blokMaszyny, pelnaKarta } from '../komponenty/arkusze.js';

const warianty = (id) => stan.plan.warianty[id] || [];
/** Wariant sprzętowy pokazywany w szczegółach: wybrany na tym ekranie albo pierwszy z planu. */
function wybranyWariant(id) {
  const w = warianty(id), wybor = (stan.ui.wariant || {})[id];
  return w.some((x) => x.klucz === wybor) ? wybor : (w[0] ? w[0].klucz : null);
}

function lista() {
  return html`<section class="view">
    <header class="pagehead"><h1 class="t-title">Ćwiczenia</h1></header>
    <ol class="exlist">${Object.keys(stan.karty).filter((id) => !wykluczone(id)).sort().map((id) => { const k = stan.karty[id]; return html`<li class="exrow">
      <button class="exrow-main lib" @click=${() => idz('cwiczenia/' + id)}><span class="exrow-n num">${id}</span><span class="exrow-t"><b>${NAZWY[id]}</b><small>${k.muscles.join(', ').toLowerCase()}</small></span></button>
      ${przyciskFilmu(id, wybranyWariant(id))}</li>`; })}</ol>
  </section>`;
}

function innyFilm(id, wariant) {
  const klucz = 'film:' + id + ':' + wariant, wlasny = ustawienie(klucz, null), f = film(id, wariant);
  const zapisz = () => {
    const z = zOdnosnika(stan.ui.link);
    if (!z) { toast('To nie jest odnośnik do filmu z YouTube'); return; }
    zapiszUstawienie(klucz, z); ustawUi({ link: '', film: null }); toast('Film podmieniony');
  };
  return html`<section class="stack" style="gap:10px"><h2 class="t-h3">Inny film do tego ćwiczenia</h2>
    <p class="t-sub">${wlasny ? 'Używasz filmu, który sam wskazałeś.' : f ? 'Teraz: ' + f.title + '.' : 'Do tego ćwiczenia nie ma jeszcze filmu.'} Żeby go zmienić, wklej odnośnik z YouTube.</p>
    <label class="pole"><span>Odnośnik do filmu</span><input type="url" inputmode="url" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="done" placeholder="https://youtu.be/…" .value=${stan.ui.link || ''} @input=${(e) => { stan.ui.link = e.target.value; }} @change=${() => zmiana()}></label>
    <button class="btn btn-second" @click=${zapisz}>Użyj tego filmu</button>
    ${wlasny ? html`<button class="btn-quiet" @click=${() => { usunUstawienie(klucz); ustawUi({ film: null }); toast('Wraca film z listy'); }}>${ikona('undo', 18)}<u>Wróć do filmu z listy</u></button>` : nothing}
  </section>`;
}

function szczegoly(id) {
  const k = stan.karty[id], w = warianty(id), wariant = wybranyWariant(id);
  return html`<section class="view">
    <header class="pagehead"><div class="stack" style="gap:2px"><span class="t-sub">${id}, ${k.muscles.join(', ').toLowerCase()}</span><h1 class="t-h2">${nazwa({ id, wariant })}</h1></div>
      <button class="icon-btn" aria-label="Wróć do listy ćwiczeń" @click=${() => idz('cwiczenia')}>${ikona('left')}</button></header>
    ${w.length > 1 ? html`<div class="chips" role="group" aria-label="Wariant sprzętowy">${w.map((x) => html`<button class="chip ${x.klucz === wariant ? 'on' : ''}" aria-pressed=${x.klucz === wariant} @click=${() => ustawUi({ wariant: { ...(stan.ui.wariant || {}), [id]: x.klucz }, film: null })}>${wielka(x.nazwa)}</button>`)}</div>` : nothing}
    ${odtwarzacz(id, wariant, false)}
    ${linkYouTube(id, wariant)}
    <ol class="cues">${krokiWariantu(k, wariant).map((s) => html`<li>${wielka(s)}</li>`)}</ol>
    ${blokMaszyny(id, wariant)}
    ${pelnaKarta(k, wariant)}
    ${innyFilm(id, wariant)}
  </section>`;
}

export function ekranCwiczenia() {
  const id = stan.parametr;
  return id && stan.karty[id] ? szczegoly(id) : lista();
}
