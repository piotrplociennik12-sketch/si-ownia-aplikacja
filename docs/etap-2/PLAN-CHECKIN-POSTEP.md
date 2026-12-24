# Niedzielny check-in i wykresy postępu: plan wdrożenia

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** W niedzielę właściciel jednym arkuszem zapisuje check-in tygodnia (talia, co cztery tygodnie ramię i klatka, uwagi), a karta Postęp pokazuje wykresy ze specyfikacji i przegląd po 2 i 4 tygodniach.

**Architecture:** Dwa pliki czystych funkcji: `logika/checkin.js` (tydzień check-inu, liczby liczone z danych, tekst do skopiowania, przegląd) i `logika/wykresy.js` (serie danych i skale do wykresów). Ekrany tylko rysują: arkusz check-inu, karta Postęp z wykresami w SVG (bez biblioteki), arkusz przeglądu. Check-in zapisuje mały moduł `app/js/checkin.js`, tak jak ustawienia maszyn zapisuje `maszyny.js`.

**Tech Stack:** moduły ES bez kompilacji, lit-html (`html` i `svg`), IndexedDB (magazyn `checkiny` istnieje od pierwszej wersji), testy `node --test` i Playwright.

**Spec:** `docs/SPEC.md` (zakres 9, sekcja 5 „Monitoring”, kryterium 9), `docs/etap-2/PLAN.md` (krok C1, model danych), `docs/DECYZJE.md` (decyzje 7, 8, 10 z 15.12.2026 i założenie 10). Dokumenty planu treningowego właściciela (wzór check-inu i reguły przeglądu) nie są w repozytorium.

Zgoda właściciela: 24.12.2026, „Zacznij check-in”, na pytanie o niedzielny check-in i wykresy postępu.

## Global Constraints

- Żadnych danych osobowych ani zdrowotnych w repozytorium: w testach i dokumentach tylko wartości przykładowe (masa, obwody).
- Aplikacja pokazuje dane i reguły przeglądu, ale planu sama nie zmienia (specyfikacja, sekcja 5).
- Masa jest wpisywana przy ocenie porannej; check-in sam liczy średnią, wizyty i najwyższą ocenę (założenie 10 z 15.12.2026).
- Obwód ramienia i klatki co 4 tygodnie (decyzja 7). Talia co tydzień w planie codziennym, co 2 tygodnie w podstawowym.
- Zdjęcia sylwetki zostają w galerii telefonu (decyzja 10): aplikacja tylko o nich przypomina.
- Cele w aplikacji: masa i obwody tylko jako wykresy (decyzja 8); kluczowe ćwiczenia to T01, T03, T04, T09.
- Na ekranie Dziś nic nie spycha głównego przycisku ani filmu pierwszego ćwiczenia.
- Stan nigdy nie jest oddany samym kolorem; cele dotyku co najmniej 44 px; oba tryby kolorów; teksty rzeczowe, bez oceniania.
- Wykresy: jedna seria w kolorze `--fill`, linie odniesienia przerywane w kolorze tekstu pomocniczego, żadnych dwóch osi Y, wartości dostępne także w tabeli pod wykresem.

## Założenia (do poprawienia przez właściciela po zbudowaniu)

| Nr | Założenie | Dlaczego |
|---|---|---|
| K1 | Check-in należy do tygodnia od poniedziałku do niedzieli i jest zapisany pod datą poniedziałku. | Zmiana daty startu planu nie przestawia zapisanych check-inów. |
| K2 | Check-in jest „do zrobienia” w niedzielę, a gdy go nie było, jeszcze od poniedziałku do środy za miniony tydzień. Tydzień rozruchu go nie ma. | Plan podaje niedzielę; trzy dni zapasu na pomiar rano. |
| K3 | O check-inie przypominają: kropka przy karcie Postęp, karta na górze Postępu, linia na ekranie po wizycie i odnośnik w porannej ocenie. Ekran Dziś w zwykłym stanie się nie zmienia. | Zasada ekranu Dziś. |
| K4 | Pola: talia, ramię, klatka (centymetry, do jednego miejsca po przecinku), przełącznik „zdjęcia zrobione”, uwagi. Wszystkie nieobowiązkowe; zapis jest możliwy także z samymi uwagami. | Lepszy check-in niepełny niż żaden. |
| K5 | Ramię i klatka są „w tym tygodniu”, gdy nie było ich nigdy albo ostatni pomiar jest sprzed co najmniej 4 tygodni; talia w planie podstawowym analogicznie co 2 tygodnie. Pola da się wypełnić także poza kolejnością. | Decyzja 7; pierwszy pomiar jest punktem odniesienia. |
| K6 | Liczby tygodnia liczą się z danych przy każdym otwarciu, nie są zapisywane: średnia masy z porannych pomiarów, dni zaliczone i planowe, ciężkie sesje, najwyższa ocena z bazą, dni z objawami, ostatni wynik T09. | Założenie 10; liczby zgadzają się z kartą Regularność. |
| K7 | „Kopiuj do rozmowy” składa tekst check-inu we wzorze z dokumentu planu. | Plan: „check-in do wklejenia w czat”. |
| K8 | Zakres wykresów wybiera jeden przełącznik na górze karty: 4 tygodnie, 12 tygodni, całość (domyślnie 12). | Jeden zakres dla wszystkich wykresów. |
| K9 | Wykres ćwiczenia ma dwa małe wykresy o wspólnej osi czasu: ciężar (albo numer otworu) i powtórzenia średnio na serię z pasmem zakresu z planu. Wariant sprzętu: ten z największą liczbą wizyt. | Dwie miary na jednej osi wprowadzałyby w błąd; pasmo pokazuje podwójną progresję. |
| K10 | „Serie na partię” to lista pasków dla bieżącego tygodnia: zrobione serie względem planu tygodnia (trzy ciężkie sesje z kolejki i wizyty lekkie z harmonogramu, na poziomie tygodnia; w planie 5–16 tabela objętości z planu). | Specyfikacja: słupki względem planu. |
| K11 | Przegląd po 2 i 4 tygodniach pokazuje liczby z okresu i reguły z dokumentu planu. Dwie reguły o jednoznacznym warunku aplikacja zaznacza sama (objawy co najmniej raz; za mało wizyt albo sesji przez 2 tygodnie z rzędu), przy pozostałych podaje tylko liczby. Reguły o talii i masie nie są zaznaczane. | „Aplikacja ma tylko pokazywać te reguły i dane do decyzji.” Masa i obwody są w aplikacji tylko wykresami (decyzja 8). |
| K12 | Po zapisaniu check-inu aplikacja przypomina o kopii danych, jeśli nie było jej od 7 dni. | Plan etapu 2: przypomnienie o kopii przy check-inie. |
| K13 | Wykresy planu 5–16 z dokumentu (ciężar na slot osobno dla domu i siłowni, porównanie końca bloków, znaczniki trybu) czekają na start tego planu. Przeglądu po 2 i 4 tygodniach w planie 5–16 nie ma. | Plan 5–16 nie jest jeszcze włączony, a jego dokument nie ma reguł takiego przeglądu. |
| K14 | Wiersz „Ostatni wynik” otwiera historię tego ćwiczenia (ten sam wykres co dla czterech głównych), dla każdego ćwiczenia i wariantu sprzętu. | Bez okrojonych wersji: wykres ma każde ćwiczenie, nie tylko cztery. |
| K15 | Przełącznik zakresu pojawia się razem z pierwszymi danymi. | Na pustej karcie nie ma czego zawężać. |
| K16 | Dzień z objawami po wysiłku ma na wykresie oceny romb w osobnym pasie pod polem, nie na osi wartości. | Romb przy zerze wyglądałby jak ocena 0; dzień z objawami może nie mieć oceny. |
| K17 | Przegląd kończy się na tygodniu odniesienia: w niedzielę bieżącym, w pozostałe dni ostatnim zakończonym. Przypomnienie o nim stoi w karcie check-inu tygodnia 2 i 4. | Przegląd robi się razem z check-inem. |
| K18 | Jedna reguła przeglądu, o spadającej masie, ma w danych brzmienie krótsze o jedno słowo niż w dokumencie planu: „Masa spada”. | Repozytorium jest publiczne, a pominięte słowo opisuje historię właściciela. |

## Review Focus

1. Tydzień bez żadnych danych, pierwszy dzień aplikacji i rozruch: karta Postęp i arkusz nie mogą się wywrócić ani kłamać („0 z 7” w tygodniu sprzed aplikacji).
2. Wartości skrajne i złe wpisy: przecinek i kropka, puste pola, 0, liczby spoza zakresu, bardzo długie uwagi; jeden punkt na wykresie, wszystkie punkty równe, ciężary 37,5 i 102,5 kg, numer otworu zamiast kilogramów.
3. Granica doby 4:00 i przełom tygodni: check-in zrobiony w niedzielę po północy należy do kończącego się tygodnia.
4. Kopia danych: check-in przechodzi przez eksport, porównanie i przywrócenie; stary plik kopii bez check-inów nadal się wczytuje.
5. Zgodność liczb: tydzień w check-inie, w karcie Regularność i w arkuszu „Poziom planu” mówi to samo o wizytach i ciężkich sesjach.

---

### Task 1: Reguły check-inu

**Files:** Create `app/js/logika/checkin.js`, `test/logika/checkin.test.mjs`.

**Interfaces (Produces):**
- `tydzienCheckinu(dzis): string | null` (poniedziałek tygodnia, którego check-in jest dziś do zrobienia: niedziela → bieżący, poniedziałek–środa → miniony, inaczej null).
- `stanCheckinu(ustawienia, dane, dzis, pierwszyDzien): { tydzien, numer, doZrobienia, zalegly, zapisany }`.
- `pomiaryTygodnia(ustawienia, dane, tydzien): { talia: { teraz, za }, ramie: {...}, klatka: {...} }` (`teraz`: pomiar wypada w tym tygodniu; `za`: ile tygodni do następnego).
- `liczbyTygodnia(plan, ustawienia, dane, tydzien, dzis, pierwszyDzien, opcje): { numer, od, do, masa: { srednia, pomiary }, wizyty: { zaliczone, planowe }, ciezkie: { zrobione, plan }, ocena: { najwyzsza, baza, flagi }, t09: { nazwa, obciazenie, jednostka, powtorzenia } | null }`.
- `czytajPomiar(tekst, pole): { ok, wartosc } | { ok: false, blad }`; `ZAKRESY = { talia: [40, 200], ramie: [15, 70], klatka: [50, 200] }`.
- `tekstCheckinu(liczby, checkin): string`.

- [ ] Testy (najpierw): tydzień i okno „do zrobienia”, rozruch i dni sprzed aplikacji, pomiary co 2 i co 4 tygodnie, średnia masy z jednego i z czterech pomiarów, wizyty zgodne z `licznikTygodnia`, najwyższa ocena i baza, T09, parsowanie pól, tekst do skopiowania.
- [ ] Implementacja, `node --test test/logika/checkin.test.mjs`, commit.

### Task 2: Dane do wykresów

**Files:** Create `app/js/logika/wykresy.js`, `test/logika/wykresy.test.mjs`.

**Interfaces (Produces):**
- `zakresDni(dzis, zakres: '4' | '12' | 'all', pierwszy): { od, do }`.
- `seriaOcen(plan, dane, od, do): { punkty: [{ dzien, ocena, flaga }], baza, progi: [{ y, nazwa }] }`.
- `masaTygodniowo(dane, od, do): [{ tydzien, srednia, pomiary }]`; `pomiary(dane, pole, od, do): [{ tydzien, wartosc }]`.
- `historiaCwiczenia(dane, id, od, do): { wariant, sesje: [{ dzien, obciazenie, jednostka, powtorzenia: [], srednio, sekundy, zakres }] } | null`.
- `serieNaPartie(plan, ustawienia, dane, tydzien, opcje): [{ id, nazwa, zrobione, plan }]`.
- `skala(wartosci, { od0, krok }): { min, max, znaczniki: [] }` (czyste liczby na osi).

- [ ] Testy (najpierw), implementacja, commit.

### Task 3: Ekrany

**Files:** Create `app/js/checkin.js`, `app/js/komponenty/arkusz-checkin.js`, `app/js/komponenty/wykres.js`; modify `app/js/ekrany/postep.js`, `app/js/ekrany/po.js`, `app/js/ekrany/dzis.js`, `app/js/main.js`, `app/js/komponenty/arkusze.js`, `app/css/komponenty.css`. Test: `test/e2e/checkin.test.mjs`, `test/e2e/postep.test.mjs`.

- [ ] Testy w przeglądarce (najpierw): niedziela z kropką przy karcie Postęp, arkusz, zapis, wykres talii z punktem, kopiowanie tekstu, zły wpis, edycja wcześniejszego tygodnia, przywrócenie z kopii; wykresy przy pustych danych i przy danych z kilku tygodni; układ i cele dotyku.
- [ ] Implementacja, zrzuty w obu trybach kolorów (440 i 375 px), `npm run sprawdz`, commit.

### Task 4: Przegląd po 2 i 4 tygodniach

**Files:** Modify `data/plan.json` (`reguly.przeglad` z regułami z dokumentów planu), `app/js/checkin.js`; create `app/js/logika/przeglad.js`, `app/js/komponenty/arkusz-przeglad.js`. Test: `test/logika/przeglad.test.mjs`, `test/e2e/przeglad.test.mjs`.

**Interfaces (Produces):** `przegladOkresu(plan, ustawienia, dane, ile, dzis, pierwszyDzien, opcje): { ile, okres: { od, do, numery }, niepelny, wariant, tygodnie, cwiczenia, masa, talia, reguly: [{ obserwacja, dzialanie, stan: 'dotyczy' | 'nie-dotyczy' | 'brak-danych' | null, zDanych, uwaga }] } | { brak }`; `przegladWypada(plan, ustawienia, dzis, opcje): 2 | 4 | null`; `tekstPrzegladu(przeglad): string`.

- [ ] Testy (najpierw), implementacja, commit.

### Task 5: Przegląd kodu i wydanie

- [ ] Niezależny przegląd całej zmiany, jedna tura poprawek (każda z testem, który najpierw nie przechodzi).
- [ ] `docs/DECYZJE.md`, `docs/SPEC.md`, `CLAUDE.md`, `docs/etap-2/POSTEP.md`, `README.md`, plik „Pod ręką”, wersja, wydanie na `gh-pages`, sprawdzenie strony, podglądy.
