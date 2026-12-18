// Siatka bezpieczeństwa. Ten mały skrypt ładuje się osobno i przed resztą aplikacji, więc działa także wtedy, gdy któryś
// z jej plików się nie wczyta albo ma błąd (np. po nieudanej aktualizacji).
//
// Robi dwie rzeczy:
// 1. Rejestruje service workera niezależnie od startu aplikacji, żeby poprawiona wersja mogła się pobrać nawet wtedy,
//    gdy bieżąca nie umie się uruchomić.
// 2. Jeśli aplikacja nie narysuje niczego w kilkanaście sekund, pokazuje przycisk „Napraw aplikację”. Naprawa pobiera
//    nowszą wersję i ją włącza, a gdy nowszej nie ma, usuwa pamięć plików, żeby następne otwarcie pobrało je od nowa.
//    Dane właściciela (wizyty, serie) leżą w osobnej bazie i naprawa ich nie dotyka.
(function () {
  'use strict';
  var okno = /** @type {any} */ (window);
  var podglad = okno.__PODGLAD === true, gotowa = false, limit = okno.__RATUNEK_MS || 15000;

  if ('serviceWorker' in navigator && !podglad) navigator.serviceWorker.register('./sw.js', { scope: './' }).catch(function () { /* brak sieci albo brak pliku: aplikacja powie o tym sama */ });

  function czekaj(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }

  /** Aplikacja woła to po pierwszym narysowaniu ekranu (także ekranu błędu). */
  okno.__aplikacjaGotowa = function () {
    gotowa = true;
    var e = document.getElementById('ratunek');
    if (e) e.remove();
  };

  okno.__naprawAplikacje = async function () {
    try {
      var rej = 'serviceWorker' in navigator ? await navigator.serviceWorker.getRegistration('./') : null;
      if (rej) {
        try { await rej.update(); } catch (e) { /* bez sieci zostaje to, co już pobrane */ }
        var nowy = rej.installing;
        if (nowy) await Promise.race([new Promise(function (ok) { nowy.addEventListener('statechange', function () { if (nowy.state !== 'installing') ok(); }); }), czekaj(20000)]);
        if (rej.waiting) {
          // Nowsza wersja jest pobrana i czeka: włączamy ją i przeładowujemy.
          var przejela = new Promise(function (ok) { navigator.serviceWorker.addEventListener('controllerchange', ok, { once: true }); });
          rej.waiting.postMessage('aktywuj');
          await Promise.race([przejela, czekaj(4000)]);
          location.reload();
          return;
        }
        await rej.unregister();
      }
      if (window.caches) {
        var klucze = await caches.keys();
        await Promise.all(klucze.filter(function (k) { return k.indexOf('silownia-') === 0; }).map(function (k) { return caches.delete(k); }));
      }
    } catch (e) { /* w najgorszym razie zostaje zwykłe przeładowanie */ }
    location.reload();
  };

  function pokaz() {
    if (gotowa || document.getElementById('ratunek')) return;
    var pole = document.createElement('div'), tekst = document.createElement('p'), napraw = document.createElement('button'), ponow = document.createElement('button');
    pole.id = 'ratunek'; pole.className = 'ratunek';
    tekst.textContent = 'Aplikacja nie uruchamia się poprawnie. Twoje dane są na telefonie i naprawa ich nie zmieni.';
    napraw.className = 'btn btn-primary'; napraw.type = 'button'; napraw.textContent = 'Napraw aplikację';
    napraw.addEventListener('click', function () { napraw.disabled = true; napraw.textContent = 'Naprawiam…'; okno.__naprawAplikacje(); });
    ponow.className = 'btn-quiet'; ponow.type = 'button'; ponow.textContent = 'Spróbuj ponownie bez naprawy';
    ponow.addEventListener('click', function () { location.reload(); });
    pole.appendChild(tekst); pole.appendChild(napraw); pole.appendChild(ponow);
    var miejsce = document.querySelector('#app .wczytywanie > div') || document.getElementById('app') || document.body;
    miejsce.appendChild(pole);
  }
  setTimeout(pokaz, limit);
})();
