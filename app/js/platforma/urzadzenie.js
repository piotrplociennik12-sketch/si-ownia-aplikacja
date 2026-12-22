// To, co zależy od telefonu: blokada wygaszania ekranu, sygnał dźwiękowy, rozpoznanie sposobu uruchomienia.
// Ograniczenia iOS i ich źródła opisuje docs/etap-1/03-platforma-ios.md. Każda funkcja jest bezpieczna tam,
// gdzie przeglądarka danej rzeczy nie obsługuje: po prostu nic nie robi i mówi o tym wynikiem.

let blokada = null, audio = null;
// Kilka rzeczy istnieje tylko w Safari (audioSession, standalone, webkitAudioContext), więc sięgamy po nie bez sprawdzania typów.
const nav = /** @type {any} */ (navigator), okno = /** @type {any} */ (window);

/** Prosi telefon, żeby ekran nie gasł w trakcie wizyty. Zwraca true, false (telefon odmówił) albo null (brak obsługi).
 *  iOS zwalnia blokadę po przejściu do innej aplikacji, dlatego trzeba ją ponowić po powrocie. */
export async function blokadaEkranu() {
  try {
    if (!navigator.wakeLock) return null;
    // Jedna blokada naraz: kolejna prośba przy żywej blokadzie zostawiałaby starą bez właściciela i ekran nie gasłby po wizycie.
    if (blokada && !blokada.released) return true;
    blokada = await navigator.wakeLock.request('screen');
    return true;
  } catch (e) { return false; }
}
export function zwolnijEkran() { try { if (blokada) blokada.release(); } catch (e) { /* już zwolniona */ } blokada = null; }

/** Przygotowuje dźwięk. Musi być wywołane w obsłudze dotknięcia, inaczej przeglądarka nie pozwoli potem zagrać.
 *  Typ sesji „ambient” sprawia, że sygnał miesza się z muzyką z innej aplikacji, zamiast ją zatrzymywać. */
export function przygotujDzwiek() {
  try {
    if (nav.audioSession) nav.audioSession.type = 'ambient';
    const AC = okno.AudioContext || okno.webkitAudioContext;
    if (!audio && AC) audio = new AC();
    // Po powrocie z innej aplikacji iPhone zostawia dźwięk w stanie „interrupted”; każdy stan inny niż „running” trzeba wznowić.
    if (audio && audio.state !== 'running') audio.resume();
  } catch (e) { /* brak dźwięku nie przeszkadza w wizycie */ }
}
/** Dwa krótkie tony na koniec przerwy. Podstawą jest obraz na ekranie; dźwięk jest dodatkiem i milknie przy wyciszonym telefonie. */
export function sygnal() {
  // Dźwięk zaplanowany na uśpionym kontekście zagrałby dopiero po jego obudzeniu, czyli w złej chwili.
  if (!audio || audio.state !== 'running') return;
  try {
    [0, .22].forEach((d) => {
      const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + d;
      o.frequency.value = 880; o.connect(g); g.connect(audio.destination);
      g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.25, t + .02); g.gain.exponentialRampToValueAtTime(.0001, t + .16);
      o.start(t); o.stop(t + .18);
    });
  } catch (e) { /* jw. */ }
}

/** Czy aplikacja działa jako ikona z ekranu głównego (a nie w karcie przeglądarki). */
export function zEkranuGlownego() {
  try { return nav.standalone === true || window.matchMedia('(display-mode: standalone)').matches; } catch (e) { return false; }
}
/** Wymiary, które telefon podaje aplikacji: ekran, okno, obszar aplikacji i wcięcia (pod zegar i nad kreskę ekranu głównego).
 *  Służy do diagnozy układu na telefonie właściciela (wiersz „Ekran” w Ustawieniach); niczego nie zmienia. */
export function wymiaryEkranu() {
  const wynik = { ekran: null, okno: null, strona: null, widok: null, aplikacja: null, wciecia: null, zIkony: zEkranuGlownego(), pion: true, gestosc: 1 };
  try {
    wynik.ekran = [screen.width, screen.height];
    wynik.okno = [window.innerWidth, window.innerHeight];
    wynik.strona = [document.documentElement.clientWidth, document.documentElement.clientHeight];
    if (window.visualViewport) wynik.widok = [Math.round(window.visualViewport.width), Math.round(window.visualViewport.height)];
    const app = document.getElementById('app');
    if (app) { const r = app.getBoundingClientRect(); wynik.aplikacja = [Math.round(r.top), Math.round(r.bottom)]; }
    // Wartości env() nie da się odczytać wprost, więc dostaje je jako dopełnienie niewidoczny element i z niego się je czyta.
    const sonda = document.createElement('div');
    sonda.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;visibility:hidden;pointer-events:none;'
      + 'padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)';
    document.body.appendChild(sonda);
    const s = getComputedStyle(sonda);
    wynik.wciecia = [s.paddingTop, s.paddingRight, s.paddingBottom, s.paddingLeft].map((x) => Math.round(parseFloat(x) || 0));
    sonda.remove();
    wynik.pion = window.innerHeight >= window.innerWidth;
    wynik.gestosc = window.devicePixelRatio || 1;
  } catch (e) { /* pomiar jest tylko informacją */ }
  return wynik;
}
/** Wymiary w jednej linii, do pokazania w Ustawieniach i skopiowania do rozmowy. */
export function opisEkranu(w = wymiaryEkranu()) {
  const para = (p) => (p ? p[0] + '×' + p[1] : '?');
  return 'ekran ' + para(w.ekran) + ', okno ' + para(w.okno) + ', strona ' + para(w.strona) + (w.widok ? ', widok ' + para(w.widok) : '')
    + ', aplikacja ' + (w.aplikacja ? w.aplikacja[0] + '–' + w.aplikacja[1] : '?')
    + ', wcięcia ' + (w.wciecia ? w.wciecia.join('/') : '?')
    + ', ' + (w.zIkony ? 'z ikony' : 'w przeglądarce') + ', ' + (w.pion ? 'pion' : 'poziom') + ', gęstość ' + w.gestosc;
}

/** Czy to iPhone albo iPad (tam instalacja jest ręczna i dane karty Safari są oddzielone od danych aplikacji). */
export function czyIOS() {
  const ua = navigator.userAgent || '';
  return /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
}
