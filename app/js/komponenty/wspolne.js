// Wspólne kawałki ekranów: opis pozycji planu, film do ćwiczenia, zdjęcie maszyny, przycisk filmu.
import { html, nothing } from '../../vendor/lit-html/lit-html.js';
import { stan, zmiana, otworzArkusz, zamknijArkusz } from '../stan.js';
import { dane, ustawienie, wczytajZdjecie } from '../baza/magazyn.js';
import { ile, SERIA, zakres } from '../logika/tekst.js';
import { NAZWY } from '../logika/nazwy.js';
import { ikona } from './ikony.js';

/** Cel serii: „8–12 powt.” albo „20–40 s”. */
export function cel(c) { return c.czas ? zakres(c.czas) + ' s' : zakres(c.powt) + ' powt.'; }
/** „3 serie, 8–12 powt., RIR 3” (z dopiskiem „na stronę”, gdy trzeba). */
export function opisPozycji(c) { return ile(c.serie, SERIA) + (c.naStrone ? ' na stronę' : '') + ', ' + cel(c) + (c.tempo ? ' po ' + c.tempo : '') + (c.rirTxt ? ', RIR ' + c.rirTxt : ''); }

/** Wyciąga identyfikator filmu i sekundę startu z odnośnika YouTube. Zwraca null, gdy to nie jest taki odnośnik. */
export function zOdnosnika(tekst) {
  const t = String(tekst || '').trim();
  let id = null, start = 0;
  let m = /(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/))([A-Za-z0-9_-]{11})/.exec(t);
  if (m) id = m[1]; else if (/^[A-Za-z0-9_-]{11}$/.test(t)) id = t;
  if (!id) return null;
  m = /[?&#](?:t|start)=(?:(\d+)h)?(?:(\d+)m)?(\d+)?s?/.exec(t);
  if (m) start = (+m[1] || 0) * 3600 + (+m[2] || 0) * 60 + (+m[3] || 0);
  return { videoId: id, start };
}
/** Film do ćwiczenia w wariancie. Kolejność: film wskazany przez właściciela, lista zweryfikowana w etapie 1, materiał z karty. */
export function film(id, wariant) {
  const wlasny = ustawienie('film:' + id + ':' + (wariant || ''), null) || ustawienie('film:' + id + ':', null);
  if (wlasny && wlasny.videoId) return { videoId: wlasny.videoId, start: wlasny.start || 0, title: 'Film wskazany przez Ciebie', wlasny: true };
  const f = (wariant && stan.filmy[id + ':' + wariant]) || stan.filmy[id];
  if (f && f.videoId) return { videoId: f.videoId, start: f.start || 0, title: f.title + (f.kanal ? ', ' + f.kanal : '') };
  const k = stan.karty[id], m = k && k.media.find((x) => x.kind === 'youtube' && x.role === 'Film');
  return m ? { videoId: m.videoId, start: 0, title: m.label } : null;
}
export function adresYouTube(f) { return 'https://youtu.be/' + f.videoId + (f.start ? '?t=' + f.start : ''); }

/** Przycisk filmu przy ćwiczeniu: jedno dotknięcie otwiera arkusz, w którym film rusza sam, bez dźwięku. */
export function przyciskFilmu(id, wariant) {
  return html`<button class="icon-btn film" aria-label=${'Film: ' + NAZWY[id]} @click=${(e) => { e.stopPropagation(); otworzArkusz({ typ: 'film', id, wariant: wariant || null, auto: true }); }}>${ikona('play', 22)}</button>`;
}

/** Zapisane ustawienie maszyny dla ćwiczenia w wariancie (rekord z magazynu `maszyny`) albo null. */
export function maszyna(id, wariant) { return dane.maszyny.find((m) => m.klucz === id + ':' + wariant) || null; }

// Zdjęcia maszyn są w bazie jako pliki; ekran potrzebuje adresu obrazka. Adres powstaje przy pierwszym użyciu.
const adresy = new Map();
/** Adres zdjęcia maszyny do wstawienia w <img> albo null, gdy zdjęcia nie ma (albo jeszcze się wczytuje). */
export function zdjecieUrl(klucz) {
  if (adresy.has(klucz)) return adresy.get(klucz);
  adresy.set(klucz, null);
  wczytajZdjecie(klucz).then((blob) => { if (blob) { adresy.set(klucz, URL.createObjectURL(blob)); zmiana(); } });
  return null;
}
/** Po zapisaniu nowego zdjęcia stary adres jest nieaktualny. */
export function odswiezZdjecie(klucz, blob) {
  const stary = adresy.get(klucz); if (stary) URL.revokeObjectURL(stary);
  adresy.set(klucz, blob ? URL.createObjectURL(blob) : null);
}

/** Głowa arkusza: tytuł, podtytuł i przycisk zamknięcia. */
export function glowaArkusza(tytul, pod) {
  return html`<div class="sheet-head"><div class="stack" style="gap:2px"><h2 class="t-h2" id="sheet-t">${tytul}</h2>${pod ? html`<span class="t-sub">${pod}</span>` : nothing}</div>
    <button class="icon-btn" aria-label="Zamknij" @click=${zamknijArkusz}>${ikona('x')}</button></div>`;
}

/** Nagłówek ekranu z tytułem i przyciskiem powrotu. */
export function naglowek(tytul, wroc, pod) {
  return html`<header class="pagehead"><div class="stack" style="gap:2px"><h1 class="t-h2">${tytul}</h1>${pod ? html`<span class="t-sub">${pod}</span>` : nothing}</div>${wroc ? html`<button class="icon-btn" aria-label="Wróć" @click=${wroc}>${ikona('x')}</button>` : nothing}</header>`;
}
