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
/** Czy to iPhone albo iPad (tam instalacja jest ręczna i dane karty Safari są oddzielone od danych aplikacji). */
export function czyIOS() {
  const ua = navigator.userAgent || '';
  return /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
}
