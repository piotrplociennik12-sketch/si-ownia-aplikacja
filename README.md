# Aplikacja treningowa

Prywatna aplikacja na iPhone'a (PWA) dla jednej osoby: pokazuje, co jest dziś do zrobienia na siłowni, prowadzi przez ćwiczenia, zapisuje serie i pokazuje regularność. Bez kont i bez serwera; dane zostają na telefonie.

## Stan prac

**Etap 1 (projekt) jest gotowy do oceny.** Aplikacja jeszcze nie powstała: jej budowa zaczyna się po wyborze wariantów w design mapie.

| Co | Plik |
|---|---|
| Strona startowa etapu 1 | `index.html` |
| Design mapa: 20 decyzji, podgląd na żywo, kod wyboru | `etap-1/design-mapa.html` |
| Klikalny prototyp | `etap-1/prototyp.html` |
| Raport: podsumowanie, bariery, ekrany, iOS, filmy, wnioski | `etap-1/raport.html` |
| Pełne tabele źródeł | `etap-1/zrodla.html` |

## Układ repozytorium

| Katalog | Zawartość |
|---|---|
| `data/` | Plan treningowy, 22 karty ćwiczeń i filmy jako pliki JSON. Zmienia się je bez programowania. |
| `docs/` | Specyfikacja (`SPEC.md`), rejestr decyzji (`DECYZJE.md`) i dokumenty etapu 1. |
| `etap-1/src/` | Źródła makiety, design mapy i raportu. |
| `etap-1/*.html` | Strony zbudowane ze źródeł. Każda jest jednym samodzielnym plikiem. |
| `tools/` | Skrypty: budowanie stron, test kontrastu, generatory danych. |

## Jak zbudować strony

Potrzebny jest tylko Node.js, bez instalowania zależności.

```bash
node tools/build-etap1.mjs
```

```bash
node tools/kontrast.mjs
```

Pierwsze polecenie składa strony z plików w `etap-1/src/`, `data/` i `docs/etap-1/`. Drugie sprawdza kontrast wszystkich zestawów kolorów i kończy się błędem, jeśli któraś para jest poniżej normy.

## Prywatność

W repozytorium nie ma danych osobowych ani zdrowotnych. Pełny dokument przekazania zostaje u właściciela; tutaj jest tylko jego okrojona wersja.
