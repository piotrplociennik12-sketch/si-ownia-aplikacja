// Ikony: jeden zestaw rysowany linią, przeniesiony z prototypu etapu 1.
import { html } from '../../vendor/lit-html/lit-html.js';
import { unsafeSVG } from '../../vendor/lit-html/directives/unsafe-svg.js';

const SCIEZKI = {
  play: '<path d="M8 5.5v13l11-6.5z" fill="currentColor" stroke="none"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>', check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  right: '<path d="M9 5l7 7-7 7"/>', left: '<path d="M15 5l-7 7 7 7"/>', up: '<path d="M5 15l7-7 7 7"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', minus: '<path d="M5 12h14"/>',
  list: '<path d="M9 6h11M9 12h11M9 18h11"/><path d="M4.5 6h.01M4.5 12h.01M4.5 18h.01" stroke-width="2.6"/>',
  swap: '<path d="M6 8h12l-3-3M18 16H6l3 3"/>',
  today: '<rect x="4" y="5" width="16" height="15" rx="3"/><path d="M8 3v4M16 3v4M4 10h16"/>',
  grid: '<rect x="4" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5" fill="currentColor"/>',
  chart: '<path d="M4 20h16M7.5 16v-5M12 16V6M16.5 16V9"/>',
  book: '<path d="M5 5.5A1.5 1.5 0 016.5 4H19v14H6.5A1.5 1.5 0 005 19.5v-14zM5 19.5A1.5 1.5 0 006.5 21H19"/>',
  bag: '<path d="M6 8.5h12l1 11.5H5l1-11.5z"/><path d="M9 8.5V7a3 3 0 016 0v1.5"/>',
  drop: '<path d="M12 3.5s6 6 6 10.5a6 6 0 01-12 0c0-4.5 6-10.5 6-10.5z"/>',
  phones: '<path d="M4 14v-2a8 8 0 0116 0v2"/><rect x="3" y="14" width="4.5" height="6.5" rx="1.6"/><rect x="16.5" y="14" width="4.5" height="6.5" rx="1.6"/>',
  towel: '<rect x="6" y="4" width="12" height="16" rx="2"/><path d="M6 15.5h12"/>',
  hantel: '<path d="M8.5 12h7"/><rect x="5" y="7.5" width="3.5" height="9" rx="1.2"/><rect x="15.5" y="7.5" width="3.5" height="9" rx="1.2"/><path d="M3 10v4M21 10v4"/>',
  seat: '<path d="M5 7h7M17 7h2M5 17h2M12 17h7"/><circle cx="14.5" cy="7" r="2.2"/><circle cx="9.5" cy="17" r="2.2"/>',
  cam: '<path d="M4 8.5h3l1.8-2.5h6.4L17 8.5h3V19H4z"/><circle cx="12" cy="13.5" r="3.4"/>',
  warn: '<path d="M12 4l9 15.5H3L12 4z"/><path d="M12 10v4.5M12 17.4h.01"/>',
  info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5M12 8h.01"/>',
  timer: '<circle cx="12" cy="13.5" r="7"/><path d="M12 10v3.5l2.3 1.8M9.5 3.5h5"/>',
  ext: '<path d="M14 5h5v5M19 5l-8 8M11 7H6v11h11v-5"/>',
  skip: '<path d="M6 5.5l9 6.5-9 6.5z"/><path d="M18.5 5.5v13"/>',
  gear: '<circle cx="12" cy="12" r="8.1" stroke-width="2.9" stroke-dasharray="2.5 3.862" stroke-dashoffset="1.25" stroke-linecap="butt"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2.3"/>',
  undo: '<path d="M8 8H5V5"/><path d="M5.5 8a8 8 0 111.2 8.5"/>',
  share: '<path d="M12 15V4M8 7.5L12 4l4 3.5"/><path d="M6 11v8h12v-8"/>',
  trash: '<path d="M5 7h14M10 7V4.5h4V7M7 7l1 12.5h8L17 7"/>',
};
export const IKONY = Object.keys(SCIEZKI);

/** Ikona o podanej nazwie i rozmiarze. Ozdobna: czytniki ekranu ją pomijają, opis niesie przycisk. */
export function ikona(nazwa, rozmiar = 24) {
  return html`<svg width=${rozmiar} height=${rozmiar} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${unsafeSVG(SCIEZKI[nazwa] || '')}</svg>`;
}
