// Praca bez sieci i aktualizacje: rejestracja service workera (plik sw.js generuje tools/build-app.mjs).
//
// Jak działa aktualizacja: przy otwarciu aplikacji przeglądarka sprawdza, czy sw.js się zmienił. Jeśli tak, pobiera w tle
// komplet plików nowej wersji i czeka. Aplikacja pokazuje wtedy na ekranie Dziś pasek „Jest nowa wersja”. Po dotknięciu
// nowa wersja przejmuje stronę i aplikacja się przeładowuje. Bez dotknięcia włączy się sama przy następnym uruchomieniu
// od zera. Dane w IndexedDB nie są przy tym ruszane. W trakcie wizyty nic się samo nie przeładowuje.

import { ustaw } from '../stan.js';

let rejestracja = null, przeladuj = false, ostatnieSprawdzenie = 0;

function obserwuj(sw) {
  if (!sw) return;
  sw.addEventListener('statechange', () => { if (sw.state === 'installed' && navigator.serviceWorker.controller) ustaw({ nowaWersja: true }); });
}

/** Rejestruje service workera. Zwraca true, gdy przeglądarka go obsługuje i rejestracja się udała. */
export async function rejestruj() {
  if (!('serviceWorker' in navigator)) return false;
  try {
    rejestracja = await navigator.serviceWorker.register('./sw.js', { scope: './' });
    if (rejestracja.waiting && navigator.serviceWorker.controller) ustaw({ nowaWersja: true });
    obserwuj(rejestracja.installing);
    rejestracja.addEventListener('updatefound', () => obserwuj(rejestracja.installing));
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (przeladuj) location.reload(); });
    // „Gotowe” znaczy: jest aktywny service worker, a ten instaluje się dopiero po pobraniu i sprawdzeniu kompletu plików.
    navigator.serviceWorker.ready.then(() => ustaw({ bezSieciGotowe: true })).catch(() => {});
    return true;
  } catch (e) { return false; }
}

/** Sprawdza, czy jest nowa wersja. Zwraca 'nowa' (pobrana, czeka na włączenie), 'aktualna', 'pobieram' (pobieranie trwa),
 *  'nieudana' (nowa wersja jest, ale nie dała się pobrać w całości) albo 'blad' (nie udało się sprawdzić). */
export async function sprawdzAktualizacje() {
  if (!rejestracja) return 'blad';
  try {
    await rejestracja.update();
    ostatnieSprawdzenie = Date.now();
    const sw = rejestracja.installing;
    if (sw) {
      const koniec = await new Promise((ok) => {
        const sprawdz = () => { if (sw.state === 'redundant') ok('nieudana'); else if (sw.state !== 'installing') ok('pobrana'); };
        sw.addEventListener('statechange', sprawdz); sprawdz();
        setTimeout(() => ok('trwa'), 15000);
      });
      if (koniec === 'nieudana') return 'nieudana';
      if (koniec === 'trwa') return 'pobieram';
    }
    return rejestracja.waiting ? 'nowa' : 'aktualna';
  } catch (e) { return 'blad'; }
}
/** Sprawdzenie w tle po powrocie do aplikacji, nie częściej niż raz na godzinę. */
export function sprawdzCoJakisCzas() {
  if (!rejestracja || Date.now() - ostatnieSprawdzenie < 36e5) return;
  ostatnieSprawdzenie = Date.now();
  rejestracja.update().catch(() => {});
}

/** Włącza pobraną nową wersję i przeładowuje aplikację. */
export function wlaczNowaWersje() {
  przeladuj = true;
  if (rejestracja && rejestracja.waiting) rejestracja.waiting.postMessage('aktywuj');
  else location.reload();
}
