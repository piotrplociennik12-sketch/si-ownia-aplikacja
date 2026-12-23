# Krok B1: siatka 12 tygodni, passa, ekran powrotu, wpis wsteczny — plan wdrożenia

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Stan:** wykonany 23.12.2026 i wydany jako wersja 2B.4. Założenia R3, R4 i R5 zmieniły się w budowie i po przeglądzie kodu, doszły też trzy nowe; obowiązującą listę (Z31–Z42) i wynik przeglądu ma `docs/DECYZJE.md`.

**Goal:** Karta Regularność pokazuje stos 12 tygodni, passę odporną na jedno potknięcie i liczbę tygodni ukończonych; po dwóch opuszczonych dniach z rzędu aplikacja otwiera się ekranem powrotu; wizyta po przerwie jest wyróżniona; dni sprzed aplikacji da się uzupełnić.

**Architecture:** Stan pochodny (kody dni, passa, tygodnie ukończone, przerwa) liczą czyste funkcje w `app/js/logika/regularnosc.js` z zapisanych wizyt; nic z tego nie jest zapisywane. Ekrany tylko je rysują. Wpis wsteczny to rekord w magazynie `wizyty` z polem `wsteczny`, bez serii. Ekran powrotu to osobny ekran bez paska kart, na który kieruje strażnik w `main.js`.

**Tech Stack:** moduły ES, lit-html, IndexedDB przez `baza/magazyn.js`; testy `node --test` (logika) i Playwright (ekrany).

**Spec:** `docs/etap-2/PLAN.md` (krok B1, zaakceptowany 17.12.2026), `docs/SPEC.md` (pozycje MVP 8 i 10, kryterium 8), decyzje 5D, 11D, 14B, 19A i 10A w `docs/DECYZJE.md`; wzorzec zachowania: `etap-1/src/app.js` (funkcje `passa`, `siatka`, `vRegularnosc`, `vPo`, `vPowrot`, `tonyZ`). Właściciel dał sygnał do startu 23.12.2026 („Zacznij kolejną część”); poprawki zgłasza po zbudowaniu.

## Global Constraints

- Słownik z `docs/DECYZJE.md`: „wizyta”, „wersja skrócona”, „passa” (nigdy „seria” o dniach). Ton 10A: rzeczowy, bez oceniania i bez słowa „zerwana”.
- Stan nigdy nie jest oddany samym kolorem: kratki różnią się kształtem (klasy `.cell.s-*` już istnieją), znacznik powrotu to `.cell.ret`.
- Cele dotyku co najmniej 44 px; kratki stosu (20 px) nie są przyciskami.
- Żadnych danych osobowych ani zdrowotnych w repozytorium. Danych planu (`data/*.json`) ten krok nie zmienia.
- Reguła oceny porannej, kolejka sesji i awans poziomu działają jak dotąd: wpis wsteczny ich nie dotyka.
- Każda nowa reguła ma test, który najpierw nie przechodzi. Sprawdzenie całości: `npm run sprawdz`.
- Teksty dla właściciela zwykłą polszczyzną (zasada z `CLAUDE.md`).

## Założenia przyjęte tam, gdzie decyzje milczą (do poprawek właściciela)

| Nr | Założenie | Skąd |
|---|---|---|
| R1 | Ekran powrotu pojawia się po co najmniej dwóch opuszczonych dniach z rzędu bezpośrednio przed dzisiejszym dniem (dni wolne z planu się nie liczą). Po jednym opuszczonym dniu ekranu nie ma. | Zarys właściciela: „Opuściłem już dwa dni”; ta sama granica co w passie 14B. |
| R2 | Ekran powrotu pokazuje się raz dziennie: po dotknięciu przycisku wraca dopiero następnego dnia, jeśli wizyty nadal nie było. | Jeden wyraźny gest (19A), bez bramki przy każdym otwarciu. |
| R3 | „Wieczorem przycisk od razu zaczyna wizytę” (19A) znaczy: od planowej godziny startu wizyty (wyjście + dojście). Wcześniej przycisk prowadzi na ekran Dziś. Napis przycisku mówi, co się stanie. | Start wizyty uruchamia stoper bieżni, więc nie może ruszyć w domu. |
| R4 | Znacznik powrotu i linia „Powrót po przerwie” po wizycie pojawiają się już po jednym opuszczonym dniu. | Prototyp (`vPo`, przykład `FFPMWFZ` ze znacznikiem w piątek); wniosek 3 i 4 z badań. |
| R5 | Passa równa 0 jest pokazana liczbą, z podpisem „nowa zaczyna się od najbliższej wizyty”; nigdzie nie ma komunikatu o stracie. Obok jest licznik, który nie maleje (zaliczone dni od początku). | Wniosek 5 z badań; decyzja 14B. |
| R6 | Tydzień ukończony: plan codzienny co najmniej 5 zaliczonych dni i 2 ciężkie sesje, podstawowy 2 ciężkie, plan 5–16 dwie sesje rdzenia. Ciężka sesja liczy się, gdy przesunęła kolejkę (zrobiona w całości albo co najmniej w połowie). Tydzień liczy się od chwili spełnienia progu, także bieżący. Rozruch się nie liczy. | Decyzja 5 z 15.12 i B1 z 18.12; reguła „tydzień minimalny” planu 5–16. |
| R7 | Stos ma wiersz rozruchu („0”) i tygodnie 1–12 liczone kalendarzowo od daty startu planu 1–4. Po tygodniu 12 zaczyna się następny stos (13–24). | 5D: „cel 12 tygodni to pełny stos”; plan sięga dziś tygodnia 16. |
| R8 | Wpis wsteczny: dzień przeszły bez wizyty zapisanej w aplikacji (sprzed instalacji albo opuszczony) może dostać jeden z czterech stanów: pełna wizyta, wersja skrócona, dom albo walking pad, opuszczona. Wpis da się usunąć. Wpływa na siatkę, passę, licznik tygodnia i tydzień ukończony; nie wpływa na kolejkę sesji, poziom planu ani podpowiedzi ciężaru. | Decyzja 6A z 17.12 podaje trzy stany; „dom” dochodzi, bo siatka go rozróżnia. |
| R9 | Dowody postępu na karcie Regularność: przyrost ciężaru od pierwszej wizyty w ćwiczeniach T01, T03, T04, T09 (gdy są co najmniej dwie wizyty z ciężarem w kg), tygodnie ukończone i zaliczone dni od początku. „Serie na partię względem planu” zostają na krok C1. | Decyzja 8 z 15.12; zarys właściciela. |

## Review Focus

1. Dzień dzisiejszy przed wizytą nie jest opuszczony: nie przerywa passy, nie wchodzi do przerwy, nie uruchamia ekranu powrotu sam z siebie.
2. Dni wolne z planu (środa i niedziela planu podstawowego, dni bez sesji planu 5–16, dzień bez sesji z wyboru) są neutralne dla passy i przerwy.
3. Rekord wpisu wstecznego nie psuje niczego, co chodzi po `dane.wizyty`: kolejki, awansu, rezerwy, listy wizyt, podsumowania, szacunku czasu, kopii.
4. Ekran powrotu nie blokuje aplikacji: nie pojawia się w trakcie wizyty ani po dzisiejszej wizycie, a po dotknięciu przycisku nie wraca tego samego dnia.
5. Bazy sprzed tej wersji (bez wpisów wstecznych, bez `pierwszyDzien`) otwierają wszystkie ekrany.
6. Długa przerwa (kilkanaście dni) i pierwszy dzień bez żadnej wizyty: ekrany mieszczą się i mówią prawdę.

---

### Task 1: Reguły regularności

**Files:**
- Modify: `app/js/logika/regularnosc.js`
- Modify: `app/js/logika/progresja.js` (jedna funkcja: przyrost od pierwszej wizyty)
- Test: `test/logika/regularnosc.test.mjs` (nowy)

**Interfaces:**
- Consumes: `kodDnia`, `tydzienSiatki`, `ZALICZONE` (ten sam plik); `tydzienPlanu`, `poczatekTygodnia`, `dodajDni`, `roznicaDni`, `poniedzialek` z `czas.js`; `dzienWPlanie`, `przesuwaKolejke`, `typDnia` z `harmonogram.js`; `aktywny516`, `sesjaDnia516`, `nazwaSesji`, `RDZEN` z `plan516.js`.
- Produces (wszystkie funkcje biorą `(plan, u, dane, dzis, pierwszyDzien, opcje)` jak `tydzienSiatki`, chyba że podano inaczej):
  - `kodWizyty(w)`: dla `w.wsteczny === true` zwraca `'F'` (stan `pelna`), `'S'` (`skrocona`), `'W'` (`dom`), `'M'` (`opuszczona`).
  - `ciagDni(...)` → `[{ dzien, kod }]` od poniedziałku wiersza rozruchu do dziś; bez dni `'pre'`, bez dni przyszłych i bez dzisiejszego, jeśli nie ma jeszcze kratki.
  - `passa(ciag)` → liczba zaliczonych dni; dzień `'R'` jest pomijany, pojedynczy `'M'` nie przerywa, dwa `'M'` z rzędu kończą liczenie.
  - `przerwa(...)` → `[{ dzien, co }]`: opuszczone dni bezpośrednio przed dziś (z pominięciem `'R'`), od najstarszego; `co` to „Sesja A”, „wizyta L1”, „walking pad” albo „wizyta” (gdy plan dnia nie da się odtworzyć).
  - `dniPowrotu(ciag)` → `Set` dni zaliczonych, przed którymi (z pominięciem `'R'`) był dzień `'M'`.
  - `siatka(...)` → `{ stos, wiersze: [{ tydzien, etykieta, biezacy, dni: [{ dzien, kod, dzis, powrot }] }] }`.
  - `tydzienUkonczony(plan, u, dane, tydzien, dzis, pierwszyDzien, opcje)` → `boolean`; `ukonczoneTygodnie(...)` → `{ ukonczone, cel: 10, z: 12 }` dla bieżącego stosu.
  - `dniDoUzupelnienia(...)` → `[{ dzien, kod, wsteczny }]`, od najnowszego, najwyżej 28 dni: dni przeszłe z kodem `'pre'` albo `'M'` oraz dni z wpisem wstecznym.
  - `dniOdOstatniejWizyty(dane, dzis)` → liczba dni od ostatniego zaliczonego dnia albo `null`.
  - `przyrostOdStartu(dane, id)` w `progresja.js` → `{ od, do, roznica }` w kg albo `null`.

- [ ] **Step 1:** testy w `test/logika/regularnosc.test.mjs` (przykłady z prototypu: `--FSFWF / FFPMWFZ / FWFFWFS` daje passę 18; `MM` przed dziś daje przerwę 2 i passę 0; `M` pojedynczy nie przerywa; plan podstawowy ze środą wolną; plan 5–16 w trybie 3×; wpis wsteczny; stos i etykiety; tygodnie ukończone w obu wariantach i w planie 5–16).
- [ ] **Step 2:** `node --test test/logika/regularnosc.test.mjs` — Expected: FAIL (brak eksportów).
- [ ] **Step 3:** implementacja.
- [ ] **Step 4:** `node --test test/logika/*.test.mjs` — Expected: wszystkie przechodzą.
- [ ] **Step 5:** commit.

### Task 2: Sterowanie: wpis wsteczny i powrót

**Files:**
- Modify: `app/js/wizyta.js`, `app/js/main.js`
- Test: `test/e2e/regularnosc.test.mjs` (nowy; scenariusze sterowania razem z ekranami w Task 3)

**Interfaces:**
- Produces: `W.siatkaDzis()`, `W.passaDzis()`, `W.przerwaDzis()`, `W.pokazPowrot()` (przerwa ≥ 2, brak wizyty dziś i w toku, brak znacznika `powrot:<dziś>`), `W.wracam()` (zapisuje znacznik; od godziny startu zaczyna wizytę, wcześniej prowadzi na Dziś), `W.wieczor()` (czy minęła planowa godzina startu), `W.wpiszWstecznie(dzien, stan)`, `W.usunWsteczny(dzien)`.
- Rekord wpisu wstecznego: `{ id: 'wst-<dzień>', dzien, wsteczny: true, stan, nazwa: 'Wpis wsteczny', rodzaj: 'wsteczny', kolejka: null, plan: null, zr: 0, ws: 0, start: null, koniec: null, pozycje: [], kolej: [] }`.
- `main.js`: ekran `powrot` w `EKRANY`, bez paska kart; `straznik()` kieruje z `dzis` na `powrot`, gdy `W.pokazPowrot()`, i z `powrot` na `dzis`, gdy już nie trzeba; `sprzatnij()` usuwa stare znaczniki `powrot:`.

### Task 3: Ekrany

**Files:**
- Modify: `app/js/ekrany/regularnosc.js`, `app/js/ekrany/po.js`, `app/js/komponenty/arkusze.js`, `app/css/komponenty.css` (tylko gdy brakuje stylu)
- Create: `app/js/ekrany/powrot.js`, `app/js/komponenty/arkusz-wsteczny.js`
- Test: `test/e2e/regularnosc.test.mjs`

Układ karty Regularność (jak w prototypie): dwa kafle (tydzień z progiem, passa), pasek bieżącego tygodnia, sekcja „12 tygodni planu” ze stosem, legendą i przyciskiem „Uzupełnij wcześniejsze dni”, sekcja „Dowody postępu”, lista zapisanych wizyt.

Ekran powrotu: zdanie celu z ustawień, fakt („Ostatnia wizyta była N dni temu”), lista opuszczonych wizyt (najwyżej trzy ostatnie i dopisek o wcześniejszych), co jest dziś, jeden przycisk.

Po wizycie: kratka ze znacznikiem powrotu i linia „Powrót po przerwie” (pierwszeństwo), po wersji skróconej na żądanie stan rezerwy, w pozostałych przypadkach dowód postępu jak dotąd.

Scenariusze w przeglądarce: stos z danymi przykładowymi (kafle, zawleczka przy bieżącym tygodniu, znacznik powrotu); ekran powrotu po dwóch dniach (rano prowadzi na Dziś, po godzinie startu zaczyna wizytę; nie wraca tego samego dnia; brak po jednym dniu); po wizycie po przerwie; wpis wsteczny i jego usunięcie; baza sprzed tej wersji; układ w 440 i 375 punktach, oba tryby kolorów.

### Task 4: Przegląd, dokumenty, plik „Pod ręką”, wydanie

Niezależny przegląd całego zakresu, poprawki z testami, `docs/DECYZJE.md` (założenia R1–R9), `docs/etap-2/POSTEP.md`, `pod-reka/tresc.mjs` (nowe wydanie, zwykłym językiem), podbicie `WERSJA`, `npm run sprawdz`, publikacja i oba sprawdzenia strony, artefakty.

---

## Odstępstwa od tego planu przyjęte w budowie (23.12.2026)

Zapis decyzji wykonawczych, żeby kolejna sesja nie szukała funkcji, których nie ma. Decyzje widoczne dla właściciela są w `docs/DECYZJE.md` (Z31–Z42).

- Funkcja przerwy nazywa się `przerwaPrzed(plan, u, dane, dzien, dzis, pierwszyDzien, opcje)`: podsumowanie wizyty potrzebuje przerwy sprzed dnia wizyty, a nie sprzed dziś.
- Doszła `pierwszyDzienZ(dane, ustawiony, dzis)` dla baz bez zapisanego pierwszego dnia.
- Ciężka sesja do progu tygodnia liczy się niezależnie od generacji planu (`przesuwaKolejke`); pełna wizyta albo „dom” wpisane wstecznie w dniu ciężkiej sesji też się liczą.
- Nie powstały `W.siatkaDzis`, `W.passaDzis`, `W.przerwaDzis`, `W.wieczor` ani `W.usunWsteczny`. Ekrany wołają czyste funkcje z `logika/regularnosc.js` z `W.pierwszyDzien()`; przerwę daje `W.przerwaPrzedDniem(dzien)`, godzinę startu `W.poGodzinieStartu()`, a wpis zdejmuje drugie wywołanie `W.wpiszWstecznie` z tym samym stanem.
- Zadania 2 i 3 poszły jednym commitem (wspólny plik testów, `main.js` importuje nowy ekran).
- Po przeglądzie: `logika/historia.js` i `W.zmienPlan` (ustawienia obowiązujące danego dnia), `W.oznaczPowrot`, `W.powrotOdRazu` bez warunku oceny porannej, `wizytaDnia` bez wpisów wstecznych, `pokazPowrot` z własną obsługą błędu.
- Starsze testy w przeglądarce, które przestawiają zegar o kilka dni bez wizyt, przechodzą przez ekran powrotu pomocnikiem `przezPowrot`; to zamierzona zmiana zachowania aplikacji.
