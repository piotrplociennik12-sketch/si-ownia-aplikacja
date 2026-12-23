# Planowany dzień wolny i podpowiedź po aktualizacji — plan wdrożenia

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Właściciel zaznacza z góry dzień, w który nie trenuje (święta, wyjazd, choroba); taki dzień nie przerywa passy i nie wywołuje ekranu powrotu. Po aktualizacji aplikacja sama pokazuje, gdzie uzupełnić dni sprzed aplikacji i gdzie zaplanować dni wolne.

**Architecture:** Dni wolne to lista dat w ustawieniu `dniWolne`. Kratkę takiego dnia (`'U'`) liczy `kodDnia` w `app/js/logika/regularnosc.js`; wszędzie, gdzie dzień wolny z planu (`'R'`) jest neutralny, neutralny jest też `'U'`. Reguły zaznaczania (limit, tylko dziś i dni przyszłe) są czystymi funkcjami w `app/js/logika/wolne.js`; zapis robi `app/js/wizyta.js`. Silnik planu dnia się nie zmienia: w dniu wolnym plan jest taki jak zwykle, a wizyta, jeśli jednak będzie, liczy się normalnie.

**Tech Stack:** moduły ES, lit-html, IndexedDB przez `baza/magazyn.js`; testy `node --test` (logika) i Playwright (ekrany).

**Spec:** decyzja właściciela z 23.12.2026 w odpowiedzi na pytanie z pliku „Pod ręką”: „Możesz dodać planowany dzień wolny, jak będzie, jako formę przycisku czy coś” oraz „Przejmijmy się obiema rzeczami, czyli aktualizacją na telefonie i uzupełnieniem dni. Cały ten następny krok zróbmy.” Treść zaakceptowanej propozycji: dzień zaznaczany z góry, w siatce wolny, nie przerywa passy i nie wywołuje ekranu powrotu; tylko dzień dzisiejszy i przyszłe; najwyżej 3 takie dni w tygodniu. Podstawa: `docs/etap-1/zrodla-badania.md`, pozycja F2 (rezerwa awaryjna) i wniosek 5.

## Stan: wykonany 23.12.2026, wydany jako wersja 2B.5

Wykonanie w jednej sesji, z testami pisanymi przed kodem, z jednym niezależnym przeglądem całości i jedną rundą poprawek. Wynik przeglądu i lista odłożonych drobiazgów są w `../DECYZJE.md` (dział „Planowany dzień wolny”), założenia w ostatecznym brzmieniu tamże jako Z43–Z52.

Odstępstwa od tego planu i rozstrzygnięcia podjęte w trakcie:

- **W9:** informacja o nowościach stoi na górze karty Regularność (z kropką przy karcie w dolnym pasku), nie na ekranie Dziś. Powód: test kryterium „film jednym dotknięciem” pokazał, że na Dziś spychała przycisk filmu pierwszego ćwiczenia pod pasek kart. Koszt: właściciel widzi ją dopiero po wejściu w kartę.
- **W6:** zdanie o dniu wolnym na ekranie Dziś jest zwykłym tekstem w dwóch liniach, nie przyciskiem do arkusza. Powód: W1 (planowanie nie stoi o jedno dotknięcie od startu wizyty) i miejsce na ekranie. Mówi „nie przerywa passy”, a nie „nic nie przepada”, bo dzień wolny nie jest dniem zaliczonym.
- **W2 i W4:** miejsce w limicie zwalnia tylko zaliczona wizyta, a nowe zaznaczenie zabiera z listy zaznaczenia tygodnia, które je zwolniły. Lista nie ma więc nigdy więcej niż trzech dni w tygodniu, także po usunięciu zapisu wizyty. Zaznaczenie na dniu, który po zmianie planu przestał być dniem wizyty, zostaje widoczne, liczy się do limitu i da się je zdjąć.
- **W5:** próg się nie zmienił, ale arkusz mówi o skutku: gdy to zaznaczone dni sprawiają, że tydzień nie będzie ukończony, pokazuje zdanie pod nazwą tygodnia (`tydzienOsiagalny`, `wolneZamykajaTydzien`). Właściciel potwierdził 23.12.2026, że próg zostaje („Zostaw próg tygodnia”).
- **W8:** dzień wolny, który minął, da się uzupełnić wizytą, ale nie pozycją „Nie było”: taki wpis nie robi z dnia wolnego dnia opuszczonego.
- `W.dzisWolny()` liczy z kratki dnia, nie z samej listy dni wolnych: dzień wolny z planu i dzień z wizytą nie dają zdania na ekranie Dziś. Ma zabezpieczenie takie jak `W.pokazPowrot()`.
- W zaplanowany dzień wolny plan dnia i start wizyty działają jak zwykle (silnik planu bez zmian); ekran Dziś nadal pokazuje odliczanie do wyjścia.
- Bez zmian zostają: sześć dni wolnych z rzędu na przełomie tygodni (limit liczy się w tygodniu), zaznaczanie dzisiejszego dnia o każdej porze, „N dni bez wizyty” liczone w dniach kalendarzowych razem z wolnymi.

## Global Constraints

- Słownik z `docs/DECYZJE.md`; ton 10A: rzeczowy, bez oceniania.
- Stan nigdy nie jest oddany samym kolorem: nowa kratka ma własny kształt i pozycję w legendzie.
- Cele dotyku co najmniej 44 px.
- Reguła oceny porannej, kolejka sesji, poziom planu i próg tygodnia ukończonego działają jak dotąd.
- Żadnych danych osobowych ani zdrowotnych w repozytorium; danych planu (`data/*.json`) ten krok nie zmienia.
- Każda nowa reguła ma test, który najpierw nie przechodzi. Sprawdzenie całości: `npm run sprawdz`.

## Założenia przyjęte tam, gdzie decyzja milczy (do poprawek właściciela)

| Nr | Założenie | Skąd |
|---|---|---|
| W1 | Przycisk „Zaplanuj dzień wolny” jest w karcie Regularność, pod siatką. Arkusz pokazuje dziś i 13 kolejnych dni; jedno dotknięcie włącza dzień wolny, drugie go zdejmuje. Na ekranie Dziś takiego przycisku nie ma. | „Jako formę przycisku”; odpuszczenie nie powinno być o jedno dotknięcie od „Zaczynam wizytę” (cel numer jeden). |
| W2 | Limit 3 dni wolnych w tygodniu liczonym od poniedziałku. Zaznaczyć można tylko dziś i dni przyszłe, tylko dzień, na który plan przewiduje wizytę, i tylko dzień bez zapisanej wizyty. Zdjąć można dziś i dni przyszłe. | Zaakceptowana propozycja; dzień wolny z planu nie potrzebuje zaznaczenia. |
| W3 | Dzień ma w siatce własną kratkę „wolne zaplanowane” (dwie pionowe kreski), widoczną także z wyprzedzeniem. Jest neutralny jak dzień wolny z planu: nie wchodzi do passy, przerwy, znacznika powrotu ani licznika tygodnia. | Zaakceptowana propozycja; zasada „stan nie samym kolorem”. |
| W4 | Wizyta zrobiona w zaplanowany dzień wolny liczy się normalnie, a taki dzień nie zużywa limitu. | Wizyta jest faktem, zaznaczenie zamiarem. |
| W5 | Próg tygodnia ukończonego się nie zmienia: tydzień z trzema dniami wolnymi może nie wejść do celu „10 z 12”. | Cel ma dwa tygodnie zapasu; próg to decyzja właściciela z 15.12. |
| W6 | W zaplanowany dzień wolny ekran powrotu się nie pojawia. Ekran Dziś pokazuje plan jak zwykle i jedno zdanie, że dziś jest dzień wolny. | W dniu, który właściciel sam wyłączył, aplikacja nie powinna namawiać do powrotu. |
| W7 | Kolejka sesji stoi w miejscu: ciężka sesja z dnia wolnego jest następna w kolejności, tak jak po dniu opuszczonym. | Reguła planu: „następna ciężka sesja to kolejna w kolejności”. |
| W8 | Dzień wolny, który minął, da się uzupełnić wpisem wstecznym, jeśli jednak była wizyta bez telefonu. | Żeby zaznaczenie nie blokowało prawdziwego zapisu. |
| W9 | Po aktualizacji karta Regularność pokazuje raz, na górze, informację o nowościach z dwoma przyciskami („Uzupełnij dni”, „Zaplanuj dni wolne”) i „Ukryj”; w dolnym pasku zapowiada ją kropka przy tej karcie. Znika po „Ukryj” albo gdy oba arkusze były otwarte; nie pokazuje się w trakcie wizyty. Na ekranie Dziś jej nie ma (zmiana w budowie: test kryterium „film jednym dotknięciem” pokazał, że na Dziś spychała przycisk filmu pierwszego ćwiczenia pod pasek kart). | „Cały ten następny krok zróbmy”: aplikacja prowadzi przez kroki, których nie da się wykonać za właściciela. |

## Review Focus

1. Zaznaczenie nigdy nie zakrywa dnia już opuszczonego ani dnia z wizytą; dzień przeszły nie da się ani zaznaczyć, ani zdjąć.
2. Limit 3 w tygodniu działa także na przełomie tygodni i po zdjęciu zaznaczenia; dzień z wizytą go nie zużywa.
3. Kratka `'U'` jest neutralna wszędzie tam, gdzie `'R'`: passa, przerwa, znacznik powrotu, licznik tygodnia, ekran powrotu, tydzień ukończony.
4. Baza bez ustawienia `dniWolne` działa jak dotąd.
5. Informacja o nowościach nie zasłania głównego przycisku, nie pojawia się w trakcie wizyty i znika na stałe.

---

### Task 1: Reguły dni wolnych

**Files:**
- Create: `app/js/logika/wolne.js`
- Modify: `app/js/logika/regularnosc.js`
- Test: `test/logika/wolne.test.mjs` (nowy)

**Interfaces:**
- Produces w `wolne.js`: `LIMIT_WOLNYCH = 3`, `DNI_NAPRZOD = 14`, `dzienWolny(u, dzien) → boolean`, `dniWolneTygodnia(u, dane, dzien) → number` (zaznaczone dni tygodnia bez wizyty), `dniDoZaplanowania(plan, u, dane, dzis, opcje) → [{ dzien, wolny, mozna, powod }]` (`powod`: `'wolne-z-planu' | 'jest-wizyta' | 'limit' | null`), `poPrzelaczeniu(plan, u, dane, dzis, dzien, opcje) → string[] | null` (nowa lista `dniWolne` albo `null`, gdy zmiana jest niedozwolona).
- Produces w `regularnosc.js`: kod `'U'` z `kodDnia` (dzień zaznaczony, bez wizyty, planowy; także dziś i w przyszłości), stała `NEUTRALNE = new Set(['R', 'U'])` użyta w `passa`, `dniPowrotu`, `przerwaPrzed`, `licznikTygodnia`; `dniDoUzupelnienia` obejmuje przeszłe dni `'U'`.

- [ ] **Step 1:** testy w `test/logika/wolne.test.mjs`: kratka `'U'` dziś, w przyszłości i w przeszłości; wizyta ma pierwszeństwo; dzień wolny z planu zostaje `'R'`; passa i przerwa przez święta (`FF` + `UUU` + dziś); dwa dni opuszczone przed dniami wolnymi nadal są przerwą; licznik tygodnia; limit 3 i przełom tygodni; dzień z wizytą nie zużywa limitu; dnia przeszłego nie da się zaznaczyć ani zdjąć; plan 5–16 (dzień bez sesji); baza bez `dniWolne`.
- [ ] **Step 2:** `node --test test/logika/wolne.test.mjs` — Expected: FAIL (brak modułu).
- [ ] **Step 3:** implementacja.
- [ ] **Step 4:** `node --test test/logika/*.test.mjs` — Expected: wszystkie przechodzą.
- [ ] **Step 5:** commit.

### Task 2: Sterowanie i ekrany

**Files:**
- Modify: `app/js/wizyta.js`, `app/js/ekrany/regularnosc.js`, `app/js/ekrany/dzis.js`, `app/js/komponenty/arkusze.js`, `app/css/komponenty.css`
- Create: `app/js/komponenty/arkusz-wolne.js`
- Test: `test/e2e/wolne.test.mjs` (nowy)

**Interfaces:**
- Consumes: funkcje z Task 1.
- Produces: `W.ustawieniaPlanu().dniWolne`, `W.dzisWolny()`, `W.przelaczDzienWolny(dzien)`, `W.pokazPowrot()` zwraca `false` w dniu wolnym; arkusz `typ: 'wolne'`; przycisk „Zaplanuj dzień wolny” w karcie Regularność; kratka `.cell.s-U` i pozycja w legendzie; informacja o nowościach na górze karty Regularność i kropka w pasku kart (`nowosci()` w `ekrany/regularnosc.js`, ustawienie `nowosci:regularnosc`).

Scenariusze w przeglądarce: zaznaczenie 24–26 grudnia z karty Regularność (kratki, licznik tygodnia, limit przy czwartym dniu, zdjęcie zaznaczenia); po świętach passa trwa i nie ma ekranu powrotu; dwa dni opuszczone przed dniem wolnym: ekran powrotu dopiero w pierwszy zwykły dzień; wizyta w dniu wolnym liczy się normalnie; zdanie na ekranie Dziś; informacja o nowościach (dwa przyciski, „Ukryj”, brak w trakcie wizyty); układ w 440 i 375 punktach, tryb jasny i ciemny.

### Task 3: Przegląd, dokumenty, plik „Pod ręką”, wydanie

Niezależny przegląd całego zakresu, poprawki z testami, `docs/DECYZJE.md` (decyzja właściciela i założenia W1–W9), `docs/etap-2/POSTEP.md`, `pod-reka/tresc.mjs` (nowe wydanie: kroki na telefonie, pytanie o dni wolne zamknięte), podbicie `WERSJA`, `npm run sprawdz`, publikacja i oba sprawdzenia strony, artefakty.
