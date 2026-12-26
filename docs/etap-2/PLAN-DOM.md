# Trening w domu na równi z siłownią: część niezależna od dokumentu planu

> **Dla wykonawcy:** plan wykonuje się zadanie po zadaniu, test przed kodem (`superpowers:executing-plans`).

**Cel:** właściciel na razie trenuje tylko w domu. Aplikacja ma go prowadzić bez codziennego wybierania miejsca, pokazywać godzinę startu zamiast wyjścia i liczyć sesję zrobioną w domu jak wizytę.

**Skąd:** decyzje właściciela z 26.12.2026 (`docs/DECYZJE.md`, dział „Trening w domu na równi z siłownią”). Sposób: przełącznik wewnątrz ćwiczenia (tak jest zbudowany plan 5–16), a nie osobny plan domowy.

**Zakres tej części:** trzy rzeczy, które nie zależą od odpowiedzi autora planu. Domowe wersje sesji A, B, L1 i L2, wykresy po sprzęcie z bieżącego miejsca oraz karty i filmy nowych ćwiczeń czekają na dokument `PLAN_wersje_domowe.md` i dostaną własny plan.

**Technika:** moduły ES bez kompilacji, lit-html, testy `node --test` (reguły) i Playwright (ekrany).

## Zasady nadrzędne

- Planu treningowego nie zmieniamy: w domu aplikacja podaje to, co plan już przewiduje (plan 1–4: „Dom D” zamiast sesji A albo B, walking pad z dead bugiem zamiast wizyty L; plan 5–16: warianty domowe slotów).
- Miejsce treningu zmienia się tylko przez `W.zmienPlan` (historia ustawień): zmiana działa od dziś, wcześniejsze dni zostają bez zmian.
- Ekran Dziś: nic, co spycha główny przycisk albo film pierwszego ćwiczenia.
- Teksty zwykłą polszczyzną; słownik z `docs/DECYZJE.md` („wizyta”, „wersja skrócona”).
- Stan nigdy samym kolorem; kontrast sprawdza `node tools/kontrast.mjs`.

## Założenia (do poprawek właściciela)

| Nr | Założenie | Skąd |
|---|---|---|
| D1 | Ustawienie „Gdzie trenujesz” (siłownia albo dom) jest w Ustawieniach. Dom: każdy dzień od razu ma wersję domową; pojedynczy dzień da się przełączyć w „Inny plan na dziś”. | Decyzja właściciela z 26.12 (punkt 1 planu). |
| D2 | Wybór miejsca na jeden dzień nadal dotyczy tylko tego dnia; następnego dnia wraca miejsce z Ustawień. | Arkusz „Plan na dziś” mówi to od początku. |
| D3 | W domu ekran Dziś pokazuje „Start” i „Koniec ok.”, a wieczorem odliczanie do startu. Godzina startu to dotychczasowa godzina wyjścia; dojście nie jest doliczane. | Decyzja z 26.12 (punkt 3). Godzinę da się zmienić w Ustawieniach. |
| D4 | Lista rzeczy przed startem w domu: woda, słuchawki, ręcznik, sprzęt. Bez torby. | Właściciel dopuścił kilka minut przygotowania sprzętu. |
| D5 | Kratka: sesja z ćwiczeniami zrobiona w domu liczy się jak wizyta (pełna, niepełna, skrócona). Własny stan zostaje dla walking padu i dla lekkiego zamiennika „walking pad i dead bug”. Legenda mówi „walking pad”. | Decyzja z 26.12 (pytanie 2, odpowiedź A). |
| D6 | Wpis wsteczny: czwarty stan nazywa się „Walking pad”. Trening w domu zrobiony bez telefonu wpisuje się jako „Pełna” albo „Skrócona”. | Wynika z D5. |
| D7 | „Serie na partię” liczą plan tygodnia z miejscem, które obowiązywało danego dnia (w domu: „Dom D” i lekki zamiennik). | Plan ma odpowiadać temu, co aplikacja proponuje. |
| D8 | Karta z godzinami pojawia się przy każdej sesji w domu, także przy samym walking padzie. | Przewidywana godzina końca była jedną z barier w specyfikacji. |

## Na co ma patrzeć przegląd

1. Dzień ciężki w domu nie może dostać pozycji „Walking pad zamiast Dom D” (to wybór tylko dla wtorku planu podstawowego).
2. Zmiana miejsca w środku tygodnia: wcześniejsze dni i „Serie na partię” za miniony tydzień zostają takie, jakie były.
3. Stare wizyty w domu (zapis z `miejsce: 'dom'`) po zmianie kratki: licznik tygodnia, passa i tydzień ukończony bez zmian liczbowych.
4. Wybór „siłownia” na jeden dzień przy domyślnym domu: karta mówi, że to wybór, i podaje plan domyślny.
5. Kopia danych sprzed tej wersji (bez ustawienia miejsca) i z historią planu bez miejsca: wszystko czyta się jako siłownia.

---

### Zadanie 1: reguły

**Pliki:** `app/js/logika/historia.js`, `app/js/logika/sesja.js`, `app/js/logika/wybor.js`, `app/js/logika/regularnosc.js`, `app/js/logika/wykresy.js`; testy `test/logika/dom.test.mjs` (nowy) i poprawione oczekiwania w `test/logika/plan516.test.mjs`, `test/logika/po-wizycie.test.mjs`, `test/logika/regularnosc.test.mjs`.

**Interfejsy (wytwarza):**
- `migawkaPlanu(u)` zwraca także `miejsce` (`'dom'` albo `'silownia'`; brak w zapisie czyta się jako siłownia).
- `planWizyty(plan, u, dane, dzien, opcje)`: gdy `opcje.wybor.gdzie` jest puste, miejsce bierze z `u.miejsce`.
- `opcjeDnia(...)`: `wybrane.gdzie` domyślnie z `u.miejsce` (jeśli dostępne dla pozycji), nowe pole `domyslne` (miejsce planu z harmonogramu albo `null`), `zmieniony` liczony względem niego.
- `kodWizyty(w)`: `'W'` tylko dla `rodzaj === 'chod'`, sesji `WALKING_PAD` i `DOM_L` oraz wpisu wstecznego `dom`; pozostałe wizyty w domu według stanu.
- `serieNaPartie(...)`: w dniu, w którym obowiązywał dom, plan bierze `DOM_D` zamiast ciężkiej sesji i `DOM_L` zamiast wizyty lekkiej.

- [ ] Testy reguł (najpierw nie przechodzą): domyślny dom w planie 1–4 i 5–16, jednodniowy wybór siłowni, brak pozycji `chod` w dniu ciężkim, historia miejsca, kody kratek, plan serii tygodnia po zmianie miejsca w czwartek.
- [ ] Kod.
- [ ] `node --test "test/logika/*.test.mjs"` i `npx tsc -p .` bez błędów.
- [ ] Commit.

### Zadanie 2: ekrany

**Pliki:** `app/js/wizyta.js` (`ustawieniaPlanu`), `app/js/ekrany/ustawienia.js`, `app/js/ekrany/dzis.js`, `app/js/komponenty/arkusz-planu.js`, `app/js/komponenty/arkusz-wsteczny.js`, `app/js/ekrany/regularnosc.js`, `app/js/komponenty/arkusz-przywroc.js`, `app/js/komponenty/ikony.js`, `app/css/komponenty.css`; testy `test/e2e/dom.test.mjs` (nowy) i poprawione oczekiwania w istniejących.

**Korzysta z:** zadania 1.

- [ ] Testy ekranów (najpierw nie przechodzą): przełącznik w Ustawieniach, ekran Dziś bez otwierania arkusza, arkusz z zaznaczonym domem, jednodniowa siłownia, karta startu wieczorem i rano, lista rzeczy ze „Sprzęt”, kratka pełnej wizyty po „Dom D”, legenda, wpis wsteczny, układ 375 px w trybie jasnym.
- [ ] Kod.
- [ ] `npm run sprawdz` bez błędów; zrzuty 440 i 375 w obu trybach obejrzane.
- [ ] Commit.

### Zakończenie

Niezależny przegląd całej zmiany, jedna tura poprawek (każda z testem), próba celowych usterek, dokumenty (`DECYZJE.md`, `POSTEP.md`, `CLAUDE.md`, `README.md`), plik „Pod ręką” z prośbą do projektu z planem, wydanie i sprawdzenie strony.
