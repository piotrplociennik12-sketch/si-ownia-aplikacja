# Aplikacja treningowa

Prywatna aplikacja na iPhone'a (PWA) dla jednej osoby: pokazuje, co jest dziś do zrobienia na siłowni albo w domu, prowadzi przez ćwiczenia, zapisuje serie i pokazuje regularność. Bez kont i bez serwera; dane zostają na telefonie.

## Stan prac

**Etap 2, wersja 2C.3 (26.12.2026): aplikacja jest w użyciu na telefonie właściciela.** Prowadzi przez wizytę: ekran Dziś, zapis serii z timerem przerwy, 42 karty ćwiczeń, ustawienie i zdjęcie maszyny, kopia danych. Ma wybór planu na dziś (siłownia albo dom, wersja skrócona), plan na tygodnie 5–16, a od 2B.4 kartę Regularność z siatką 12 tygodni, passą odporną na jedno potknięcie, ekranem powrotu po przerwie, uzupełnianiem dni sprzed aplikacji i planowanymi dniami wolnymi (od 2B.5); od 2B.6 wyjaśnia poziom planu i przywraca dane z pliku kopii, a od 2B.7 pozwala wybrać ciężką sesję z kolejki każdego dnia. Od 2C.1 ma niedzielny check-in (pomiary, uwagi, liczby tygodnia liczone z danych, tekst do skopiowania), kartę Postęp z wykresami i przegląd po 2 i 4 tygodniach z regułami z planu. Od 2C.2 ma ustawienie „Gdzie trenujesz”: przy wyborze domu każdy dzień od razu ma wersję domową z planu, ekran Dziś pokazuje godzinę startu i końca, a sesja zrobiona w domu ma kratkę wizyty. Od 2C.3 w domu prowadzi te same sesje co na siłowni (A, B, L1, L2) z ćwiczeniami, zakresami i zapasem z dokumentu autora planu, z zamiennikiem domowym do zapamiętania i krótką sesją „Dom D” na dzień bez czasu; wykresy i check-in idą po ćwiczeniach z miejsca treningu. Następne: recenzja i odbiór całości, a powiadomienia jako osobny etap. Plan budowy opisuje `docs/etap-2/PLAN.md`, a stan prac `docs/etap-2/POSTEP.md`.

| Co | Plik |
|---|---|
| Aplikacja | `app/` (adres na stronie projektu: `/app/`) |
| System projektowy: kolory, kroje, komponenty | `app/system/` |
| Lista sprawdzeń na telefonie | `docs/etap-2/ODBIOR-2A.md` |
| Strona startowa | `index.html` |
| Etap 1: design mapa, prototyp, raport, źródła | `etap-1/*.html` |

## Układ repozytorium

| Katalog | Zawartość |
|---|---|
| `data/` | Plany treningowe (tygodnie 1–4 i 5–16 oraz wersje domowe sesji w `plan-dom.json`), 42 karty ćwiczeń i filmy jako pliki JSON. Plan 5–16, wersje domowe i karty generują skrypty z dokumentów planu. |
| `pod-reka/` | Źródło pliku „Pod ręką”: jednego miejsca, w którym właściciel ma stan, decyzje, kroki i adresy. |
| `docs/` | Specyfikacja (`SPEC.md`), rejestr decyzji (`DECYZJE.md`) i dokumenty etapu 1. |
| `etap-1/src/` | Źródła makiety, design mapy i raportu oraz kroje pisma (`kroje/`). |
| `etap-1/*.html` | Strony zbudowane ze źródeł. Każda jest jednym samodzielnym plikiem z wbudowanymi krojami; z sieci pobiera tylko film po dotknięciu. |
| `app/` | Aplikacja: `js/` (kod), `css/`, `kroje/`, `ikony/`, `vendor/` (lit-html), `system/` (galeria). Pliki `dane/`, `sw.js` i `wersja.json` generuje `tools/build-app.mjs`. |
| `test/` | Testy aplikacji: `logika/` (reguły planu, bez przeglądarki) i `e2e/` (cała wizyta w przeglądarce). |
| `tools/` | Skrypty: budowanie aplikacji i stron, serwer do podglądu, test kontrastu, testy regresji, generatory danych, krojów i ikon. |

## Jak uruchomić i sprawdzić aplikację

Kod aplikacji nie wymaga kompilacji. Potrzebny jest Node.js; `npm install` dociąga tylko narzędzie do sprawdzania typów. Testy w przeglądarce wymagają Playwrighta.

```bash
npm install
```

```bash
node tools/build-app.mjs
```

```bash
node tools/serwer.mjs 8080 si-ownia-aplikacja
```

```bash
npm run sprawdz
```

Drugie polecenie kopiuje dane planu do aplikacji i generuje plik pracy bez sieci. Trzecie uruchamia podgląd pod adresem `http://127.0.0.1:8080/si-ownia-aplikacja/app/`. Czwarte sprawdza po kolei: aktualność plików generowanych, typy, testy reguł planu i spójności danych, kontrast kolorów oraz testy w przeglądarce (pierwsze uruchomienie, trzy kolejne wizyty, praca bez sieci, kopia danych).

Kopie do podglądu w aplikacji Claude (aplikacja i system projektowy jako artefakty) składa osobny skrypt; katalog wyjściowy podajesz sam:

```bash
node tools/build-podglad.mjs /tmp/podglad
```

## Jak zbudować i sprawdzić strony etapu 1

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

Pierwsze polecenie składa strony z plików w `etap-1/src/`, `data/` i `docs/etap-1/`. Drugie sprawdza kontrast 32 par kolorów w każdym z ośmiu zestawów etapu 1 i w obu trybach aplikacji. Trzecie przechodzi prototyp i design mapę w przeglądarce: całą wizytę, długie ciężary, skutki oceny porannej, ochronę zapisu i kod wyboru. Każde kończy się błędem, jeśli coś nie przeszło.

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
