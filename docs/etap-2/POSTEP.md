# Postęp etapu 2

Ten plik mówi kolejnej sesji pracy, co jest zrobione, co jest w toku i jakie ustalenia techniczne już zapadły. Aktualizuj go po każdym kroku. Plan jest w `PLAN.md`, decyzje właściciela w `../DECYZJE.md`.

## Stan

| Krok | Stan | Uwagi |
|---|---|---|
| A1. Fundament i system projektowy | zrobione 17.12.2026 | Galeria: `app/system/`. |
| A2. Dziś i plan | zrobione 17.12.2026 | Korekty z oceny porannej działają już w silniku planu. |
| A3. Sesja | zrobione 17.12.2026 | |
| Punkt kontrolny 2A: sprawdzenie na telefonie właściciela | czeka na właściciela | Lista: `ODBIOR-2A.md`. Wymaga włączonej strony projektu (GitHub Pages). |
| B1. Regularność | nie zaczęty | Kody stanów dnia są już w `app/js/logika/regularnosc.js`. |
| B2. Reguły | nie zaczęty | Zostało: interfejs wersji skróconej na żądanie z rezerwą, wpis wsteczny, Dom D do wyboru. |
| C1. Check-in i postęp | nie zaczęty | |
| C2. Kopia w obie strony | nie zaczęty | Eksport działa; `zastapWszystko` w magazynie czeka na import. |
| C3. Recenzja i odbiór | nie zaczęty | |

Nie zaczynaj kroku B1 przed odpowiedzią właściciela po punkcie 2A.

## Jak uruchomić i sprawdzić

```bash
npm install
```

```bash
node tools/build-app.mjs
```

```bash
npm run sprawdz
```

`npm run sprawdz` to po kolei: aktualność plików generowanych, typy, testy logiki, kontrast i testy w przeglądarce. Podgląd lokalny: `node tools/serwer.mjs 8080 si-ownia-aplikacja`, adres `http://127.0.0.1:8080/si-ownia-aplikacja/app/`.

## Ustalenia techniczne

Architektura:

- Kod aplikacji jest w `app/js` jako moduły ES i nie wymaga kompilacji. `tools/build-app.mjs` kopiuje dane planu do `app/dane/`, liczy skrót plików (`app/wersja.json`) i generuje `app/sw.js`. Tych trzech miejsc nie edytuje się ręcznie. Etykietę wersji (`WERSJA` w skrypcie, teraz `2A.1`) podbija się przy każdej publikacji dla właściciela.
- `app/js/logika/` to czyste funkcje planu bez ekranu i bez bazy; testy w `test/logika/`. `app/js/wizyta.js` steruje wizytą i jest jedynym miejscem, które zmienia rekord wizyty. `app/js/baza/magazyn.js` trzyma migawkę danych w pamięci (`dane`) i zapisuje każdą zmianę do IndexedDB.
- Ekran rysuje `main.js` przez lit-html po każdym `zmiana()`. Stan interfejsu jest w `stan.js`, adres ekranu w części po `#`. `straznik()` w `main.js` pilnuje pierwszego uruchomienia i ekranów, których nie ma do czego pokazać.
- Typy sprawdza TypeScript na plikach JS (`npm run typy`); opisy typów lit-html leżą obok plików w `app/vendor/lit-html/` i nie trafiają do telefonu.

Dane:

- Stan wizyty w toku jest częścią rekordu wizyty (pole `roboczy`) i zapisuje się po każdym dotknięciu. Seria to osobny, płaski rekord (jeden wiersz przyszłego arkusza).
- Zdjęcia maszyn leżą w bazie jako bajty i typ pliku, nie jako Blob, i są zmniejszane do 1600 px na dłuższym boku.
- Zapis idzie z opcją `durability: 'strict'`.
- Wizyta zostawiona „w toku” z poprzedniego dnia domyka się sama (jako niepełna), gdy od ostatniej serii minęły 3 godziny. Wizyta, w której nic nie zrobiono, nie daje kratki.
- Błędy złapane w aplikacji trafiają do magazynu `dziennik` (typ `blad`) i są widoczne w Ustawieniach.

Zachowanie:

- Przerwa i bieżnia liczą się z zegara (`Date.now()`), nie z tyknięć. Tyknięcie co 0,5 s tylko odświeża ekran; raz na minutę odświeża się każdy ekran.
- Dotknięcia przycisków przerwy są ignorowane przez 0,65 s od jej startu, a „Zrobione” przez 0,65 s od jej końca, bo te przyciski zajmują to samo miejsce.
- Ciężar wpisuje się własną klawiaturą w arkuszu, żeby klawiatura systemowa nie zasłaniała ekranu. Pola tekstowe w arkuszach (uwagi do maszyny) korzystają z klawiatury systemowej: do sprawdzenia na telefonie.
- Aktualizacja: nowa wersja pobiera się w tle, a włącza po dotknięciu paska na ekranie Dziś albo przy następnym uruchomieniu od zera. Nic nie przeładowuje się samo w trakcie wizyty.
- Pas pod zegarem telefonu jest ciemny w obu trybach kolorów, bo aplikacja z ekranu głównego ma biały tekst paska stanu.
- Strona ma politykę treści (CSP): skrypty i style tylko własne, ramka tylko z `youtube-nocookie.com`.

Publikacja:

- Gałąź `gh-pages` to ten sam stan co gałąź robocza (cała zawartość repozytorium). Aktualizuje się ją przez przesunięcie na sprawdzony commit. Aplikacja jest pod `/si-ownia-aplikacja/app/`.

## Znane ograniczenia wersji 2A

- Jedna wizyta dziennie (pytanie B5 w `../DECYZJE.md`).
- Import kopii, siatka 12 tygodni, passa, ekran powrotu, wpis wsteczny, check-in i wykresy są w dalszych krokach.
- Galeria systemu projektowego wymaga sieci (nie jest w pamięci aplikacji).

## Do sprawdzenia na telefonie właściciela

Pełna lista z instrukcją jest w `ODBIOR-2A.md`. Tego nie da się zweryfikować w tej sesji: instalacja z ikony, stuknięcie przy „Zrobione”, dźwięk przy grającej muzyce, blokada wygaszania, film w aplikacji z ekranu głównego, powrót z innej aplikacji, prawdziwe wcięcia ekranu i pasek stanu, aparat przy zdjęciu maszyny, klawiatura systemowa w arkuszu, arkusz udostępniania przy kopii danych.
