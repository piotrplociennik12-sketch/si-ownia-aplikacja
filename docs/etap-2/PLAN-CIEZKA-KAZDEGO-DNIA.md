# Ciężka sesja do wyboru każdego dnia: plan wdrożenia

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** W arkuszu „Plan na dziś” każdego dnia da się wybrać następną ciężką sesję z kolejki, w pełnej wersji, także niezgodnie z kalendarzem i niezależnie od oceny porannej.

**Architecture:** Nowa pozycja wyboru `ciezka` w `planWizyty` (obie generacje planu) zastępuje pozycję `rdzen` planu 5–16. Kolejka sesji zostaje jedynym źródłem tego, która sesja jest następna. Dzień po ciężkiej sesji zrobionej przed terminem bierze z harmonogramu to, co wypadało dzień wcześniej (w planie 5–16 tak już było; plan 1–4 dostaje to samo w `harmonogram.js`). Reszta aplikacji, która zakładała „ciężka sesja tylko w swoim dniu” (opis poziomu, tydzień osiągalny, teksty), zostaje uzgodniona.

**Tech Stack:** moduły ES bez kompilacji, lit-html, testy `node --test` (logika) i Playwright (przeglądarka).

**Spec:** `docs/SPEC.md` i `docs/DECYZJE.md`; rozstrzygnięcie właściciela z 24.12.2026 poniżej jest nadrzędne wobec wcześniejszych ustaleń.

## Stan: wykonany 24.12.2026, wydany jako wersje 2B.7 i 2B.8

Wersja 2B.7 wyszła o 21:17, przed końcem niezależnego przeglądu (właściciel wychodził na trening o 21:50). Przegląd nie znalazł nic krytycznego; dwa ustalenia ważne i kilka zdań tego samego rodzaju poprawiłem w 2B.8. Odstępstwa od planu: skrypty zadań zastąpił ręcznie prowadzony dziennik; doszedł stan `z-wolnymi` i pole `wolneDoWyboru` w opisie poziomu (Z72). Rozstrzygnięcia, ustalenia przeglądu i rzeczy odłożone są w `docs/DECYZJE.md`, dział „Ciężka sesja do wyboru każdego dnia”.

## Decyzja właściciela (24.12.2026)

Zgłoszenie ze zrzutem arkusza „Plan na dziś” (czwartek, Wizyta L2): „brak możliwości wyboru »ciężkiej« wersji planu, niezależnie od dnia. Tak, chcę mieć możliwość wyboru takiej opcji również »niezgodnie« z kalendarzem; proszę o umożliwienie tego.”

Dwa dopowiedzenia w trakcie pracy:

- o regułach przesuwania ciężkich sesji z dokumentów planu: „proszę je zmienić, jeśli mówią co innego”;
- o regule oceny porannej dla tak wybranej sesji: „nie; proszę to pominąć; nie chcę widzieć kolejnej okrojonej wersji, to ma być normalny, standardowy dzień ciężki”.

Co mówiły dokumenty planu: plan 5–16 pozwalał przesuwać dni sesji tylko wtedy, gdy między sesjami rdzenia jest co najmniej dzień przerwy albo lekka wizyta L; plan 1–4 nie przewidywał ciężkiej sesji poza poniedziałkiem, środą i piątkiem. Od tej decyzji oba ograniczenia przestają obowiązywać dla wyboru ręcznego.

## Global Constraints

- Żadnych danych osobowych ani zdrowotnych w repozytorium. Aplikacja zna tylko ocenę poranną i flagę pogorszenia po wysiłku.
- Dane planów (`data/*.json`) zostają bez zmian: zmienia się reguła wyboru, nie treść sesji.
- Plan z harmonogramu, czyli to, co aplikacja pokazuje bez dotknięcia „Inny plan na dziś”, podlega regule oceny porannej jak dotąd.
- Jedna wizyta dziennie i jedna ciężka sesja w wizycie („nie łączyć dwóch” z planu zostaje).
- Na ekranie Dziś nie przybywa ani jedna linia nad głównym przyciskiem i filmem pierwszego ćwiczenia.
- Stan nigdy nie jest oddany samym kolorem; cele dotyku co najmniej 44 px; oba tryby kolorów.
- Słownik: „wizyta”, „wersja skrócona”, „ciężka sesja” (plan 1–4), „sesja rdzenia” (plan 5–16, w tekstach ogólnych także „ciężka sesja”).
- Teksty nie zachęcają do pomijania zaznaczania objawów i nie straszą; mówią, co wybór zmienia.

## Założenia (do poprawienia przez właściciela po zbudowaniu)

| Nr | Założenie | Dlaczego |
|---|---|---|
| C1 | Pozycja „ciężka sesja” jest na liście każdego dnia, w którym plan z harmonogramu nie jest sam pełną ciężką sesją: w dniu lekkim, w dniu z walking padem, w dniu wolnym z planu, dzień po ciężkiej sesji i w zaplanowanym dniu wolnym. | „niezależnie od dnia” |
| C2 | Ciężka sesja z wyboru to następna z kolejki (plan 1–4: A, B; plan 5–16: A, B, C), z seriami i RIR bieżącego poziomu albo bloku. W domu: Dom D (plan 1–4) albo warianty domowe (plan 5–16). | Kolejka jest w planie jedynym źródłem następnej sesji. |
| C3 | Reguła oceny porannej nie zmienia sesji wybranej ręcznie, także przy zaznaczonych objawach. Zapis wizyty dostaje pole `reczna: true`, a pole `korekta` nadal mówi, co wynikało z oceny. | Decyzja właściciela; dane mają pozwolić później sprawdzić, jak takie dni się kończyły. |
| C4 | W dniu ciężkim, w którym ocena poranna zmniejsza albo skraca plan z harmonogramu, na liście jest ta sama sesja „w całości”. | „nie chcę widzieć kolejnej okrojonej wersji”, „niezależnie od dnia” |
| C5 | Dzień po ciężkiej sesji zrobionej dzień przed terminem: aplikacja domyślnie pokazuje to, co harmonogram miał poprzedniego dnia (wizytę lekką, walking pad albo dzień wolny), a ciężką można wybrać ręcznie. W planie 5–16 tak już było (Z15). | Sesja została przesunięta, nie dołożona; drugi ciężki dzień pod rząd jest tylko z wyboru. |
| C6 | Sesja wybrana ręcznie liczy się do awansu poziomu i do progu tygodnia jak każda sesja z kolejki. | Reguły awansu się nie zmieniają. |
| C7 | Opis poziomu planu dostaje stan „komplet możliwy tylko z sesją z własnego wyboru”; stan „kompletu już nie będzie” jest dopiero wtedy, gdy zabraknie dni do niedzieli. | Wcześniejsze zdanie byłoby nieprawdą. |
| C8 | Tydzień „osiągalny” (arkusz dni wolnych) liczy każdy otwarty dzień jako możliwy dzień ciężkiej sesji, w obu planach. | To samo co C7. |
| C9 | Limit wersji skróconej i pozycja „Dzień bez sesji” zostają bez zmian. Wizyty lekkiej w dniu ciężkim nie dokładam. | Poza zakresem zgłoszenia. |

## Review Focus

1. Dzień wolny z planu (plan podstawowy, środa): lista ma mieć „Dziś wolne” i ciężką sesję, a ekran Dziś odnośnik „Inny plan na dziś”.
2. Dzień po ręcznej ciężkiej sesji na przełomie tygodni (niedziela, potem poniedziałek) i w rozruchu: poziom, kolejka i siatka mają zostać spójne.
3. Zapis wyboru `ciezka`, który przestał mieć zastosowanie (ocena poranna poprawiona na zwykłą): dzień wraca do planu bez śladu „zmieniony”.
4. Wizyta przerwana przed połową serii po wyborze ręcznym: kolejka nie rusza, następny dzień nie zamienia się na lekki.
5. Teksty: żadne zdanie o poziomie, dniach wolnych ani o „kolejce” nie może mówić, że ciężka sesja jest możliwa tylko w swoim dniu.

---

### Task 1: Reguły planu dnia (oba plany)

**Files:** Modify `app/js/logika/harmonogram.js`, `app/js/logika/sesja.js`, `app/js/logika/plan516.js`, `app/js/logika/wybor.js`, `app/js/logika/regularnosc.js`, `app/js/wizyta.js`. Test: `test/logika/wybor.test.mjs`, `test/logika/plan.test.mjs`, `test/logika/regularnosc.test.mjs`.

**Interfaces (Produces):**
- `harmonogram.js`: `ciezkaWDniu(dane, dzien): boolean`; `typDniaPoSesji(plan, wariant, dane, dzien): { typ, poCiezkiej }`; `dzienWPlanie(...)` zwraca dodatkowo `poCiezkiej`.
- `sesja.js`: `planWizyty(..., { wybor: { co: 'ciezka', gdzie } })`; wynik ma `reczna` (wybór ręczny obowiązuje), `bezKorekty` (ocena poranna zmieniłaby sesję) i `poCiezkiej` (dzień po ciężkiej sesji, obie generacje).
- `wybor.js`: `opcjeDnia(...).co` zawiera `{ id: 'ciezka' }`; `opcjeDnia(...).skutek(co, gdzie): string`; `skutekPlanu(p, rezerwa, jutro = null)`.
- `plan516.js`: `rdzenMozliwy` znika.

- [ ] Testy (najpierw, mają nie przejść): ciężka w dniu lekkim, w dniu wolnym z planu, w domu, przy bazie + 2, + 3 i przy fladze; dzień po sesji przed terminem (oba warianty planu 1–4, plan 5–16 dzień po rdzeniu); kolejka; siatka w dniu, który po przesunięciu stał się wolny; tydzień osiągalny.
- [ ] Implementacja, zielony komplet `node --test test/logika/*.test.mjs`, commit.

### Task 2: Poziom planu i dni wolne

**Files:** Modify `app/js/logika/poziom.js`, `app/js/komponenty/arkusz-poziom.js`, `app/js/ekrany/regularnosc.js`. Test: `test/logika/poziom.test.mjs`, `test/logika/wolne.test.mjs`.

**Interfaces (Produces):** `opisPoziomu(...).biezacy` dostaje `brakuje` i `doWyboru` (dni do niedzieli, w które można jeszcze wybrać ciężką sesję) oraz stan `'z-wyboru'`.

- [ ] Testy (najpierw): opuszczona środa nie zamyka kompletu, gdy zostały dni; komplet po sesji przesuniętej o dzień; dzień po przesunięciu nie jest „bez pełnej ciężkiej sesji”; brak dni do niedzieli zamyka komplet.
- [ ] Implementacja, zielony komplet, commit.

### Task 3: Ekrany

**Files:** Modify `app/js/komponenty/arkusz-planu.js`, `app/js/ekrany/dzis.js`, `app/css/komponenty.css` (tylko jeśli potrzeba). Test: `test/e2e/wybor.test.mjs`.

- [ ] Testy w przeglądarce (najpierw): czwartek z Wizytą L2, wybór ciężkiej sesji, wizyta zapisana z kolejką i polem `reczna`, piątek domyślnie Wizyta L2 z wyjaśnieniem, ciężka nadal do wyboru; baza + 3 w dniu ciężkim, sesja „w całości”, pasek oceny mówi o wyborze; dzień wolny planu podstawowego z odnośnikiem.
- [ ] Implementacja, zrzuty w obu trybach kolorów (440 i 375 px), `npm run sprawdz`, commit.

### Task 4: Przegląd i wydanie

- [ ] Niezależny przegląd całej zmiany, jedna tura poprawek (każda z testem, który najpierw nie przechodzi).
- [ ] `docs/DECYZJE.md`, `docs/SPEC.md`, `CLAUDE.md`, `docs/etap-2/POSTEP.md`, `README.md`, plik „Pod ręką”, wersja w `tools/build-app.mjs`, wydanie na `gh-pages`, sprawdzenie strony, podglądy.
