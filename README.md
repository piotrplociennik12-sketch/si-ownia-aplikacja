# Aplikacja treningowa

Prywatna aplikacja na iPhone'a (PWA) dla jednej osoby: pokazuje, co jest dziś do zrobienia na siłowni, prowadzi przez ćwiczenia, zapisuje serie i pokazuje regularność. Bez kont i bez serwera; dane zostają na telefonie.

## Stan prac

**Etap 1 (projekt) jest gotowy do oceny**, po niezależnej recenzji i poprawkach. Aplikacja jeszcze nie powstała: jej budowa zaczyna się po wyborze wariantów w design mapie.

| Co | Plik |
|---|---|
| Strona startowa etapu 1 | `index.html` |
| Design mapa: 20 decyzji, podgląd na żywo, kod wyboru | `etap-1/design-mapa.html` |
| Klikalny prototyp | `etap-1/prototyp.html` |
| Raport: podsumowanie, bariery, ekrany, iOS, filmy, wnioski, recenzja | `etap-1/raport.html` |
| Pełne tabele źródeł | `etap-1/zrodla.html` |

## Układ repozytorium

| Katalog | Zawartość |
|---|---|
| `data/` | Plan treningowy, 22 karty ćwiczeń i filmy jako pliki JSON. Zmienia się je bez programowania. |
| `docs/` | Specyfikacja (`SPEC.md`), rejestr decyzji (`DECYZJE.md`) i dokumenty etapu 1. |
| `etap-1/src/` | Źródła makiety, design mapy i raportu oraz kroje pisma (`kroje/`). |
| `etap-1/*.html` | Strony zbudowane ze źródeł. Każda jest jednym samodzielnym plikiem z wbudowanymi krojami; z sieci pobiera tylko film po dotknięciu. |
| `tools/` | Skrypty: budowanie stron, test kontrastu, test regresji, generatory danych i krojów. |

## Jak zbudować i sprawdzić strony

Do budowy potrzebny jest tylko Node.js, bez instalowania zależności. Test regresji wymaga dodatkowo Playwrighta (przeglądarka bez interfejsu).

```bash
node tools/build-etap1.mjs
```

```bash
node tools/kontrast.mjs
```

```bash
node tools/test-etap1.cjs
```

Pierwsze polecenie składa strony z plików w `etap-1/src/`, `data/` i `docs/etap-1/`. Drugie sprawdza kontrast 32 par kolorów w każdym z ośmiu zestawów. Trzecie przechodzi prototyp i design mapę w przeglądarce: całą wizytę, długie ciężary, skutki oceny porannej, ochronę zapisu i kod wyboru. Każde kończy się błędem, jeśli coś nie przeszło.

Po zmianie wyliczania odcieni w `etap-1/src/paleta.js` dochodzi czwarte, które nie potrzebuje przeglądarki:

```bash
node tools/test-paleta.cjs
```

Sprawdza przeliczenie kolorów oraz kontrast odcieni wyliczanych dla palety marki i dla akcentu kierunku A.

Plansze decyzji, czyli wszystkie warianty jednej decyzji obok siebie z opisem i rekomendacją, robi piąte polecenie. Katalog wyjściowy podajesz sam; plansze nie trafiają do repozytorium.

```bash
node tools/plansze-decyzji.cjs /tmp/plansze --pdf=plansze-decyzji.pdf
```

Domyślnie powstają plansze tylko dla decyzji, których właściciel jeszcze nie podjął.

Kroje pisma w `etap-1/src/kroje/` przygotowuje `tools/kroje.py` (wymaga Pythona z pakietami `fonttools` i `brotli` oraz dostępu do rejestru npm). Uruchamia się go tylko po zmianie listy krojów.

## Prywatność

W repozytorium nie ma danych osobowych ani zdrowotnych. Pełny dokument przekazania zostaje u właściciela; tutaj jest tylko jego okrojona wersja.
