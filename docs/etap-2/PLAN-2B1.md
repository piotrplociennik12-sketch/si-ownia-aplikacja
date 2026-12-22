# Wybór planu na dziś i plan 5–16: plan wdrożenia (2B.1)

> **Stan: wykonany 22.12.2026 (wersja 2B.1).** Ten plik jest zapisem planu sprzed budowy. Odstępstwa od niego i końcowa lista założeń (Z1–Z28) są w `docs/DECYZJE.md`, a opis tego, co powstało, w `docs/etap-2/POSTEP.md`.

> **Dla wykonawcy:** zadania idą po kolei, każde kończy się przechodzącymi testami i commitem. Kroki mają pola wyboru (`- [ ]`). Właściciel prosił 22.12.2026: „najpierw przetraw, następnie buduj, poprawki po zbudowaniu”, więc plan nie czeka na akceptację; wszystkie przyjęte założenia są zebrane w sekcji „Założenia do poprawek” i trafiają do pliku „Pod ręką”.

**Cel:** właściciel może na każdy dzień wybrać, gdzie ćwiczy (siłownia albo dom) i co robi (plan z harmonogramu, wersja skrócona, a w planie 5–16 także sesja rdzenia przesunięta na dziś), a aplikacja zna plan na tygodnie 5–16.

**Architektura:** plan 5–16 jest drugim, osobnym plikiem danych obok planu 1–4. Czysta logika (`app/js/logika/plan516.js`, `wybor.js`) liczy sesję dnia, pozycje i listę opcji; `planWizyty` wybiera generację planu po dacie startu tygodnia 5. Wybór dnia jest zapisywany jako ustawienie `wybor:<dzień>` i zmienia tylko dzisiejszy plan.

**Technologie:** jak w całej aplikacji: moduły ES bez kompilacji, lit-html, IndexedDB, testy `node --test` i Playwright.

**Specyfikacja:** trzy dokumenty właściciela z 22.12.2026 (poza repozytorium, bo zawierają dane osobowe): „Plan treningowy — tygodnie 5–16 (plany właściwe)” oraz dwa plany tygodni 1–4. Treść planów 1–4 jest identyczna z kopią, z której powstały dane aplikacji (porównanie linia po linii, różni się tylko nagłówek z datą). Plan 5–16 ma status „propozycja do akceptacji”.

## Ograniczenia ogólne

- Nie zmieniaj treści treningu: serie, powtórzenia, RIR, przerwy, sloty i tryby pochodzą z dokumentu. Dane 5–16 generuje `tools/plan-5-16-z-dokumentu.py`; liczby nie są przepisywane ręcznie.
- Miejsc `[DO USTALENIA]` z dokumentu nie uzupełniaj: data startu tygodnia 5, tryb startowy, filmy T23–T26 i T31, maszyna do wyciskania nad głowę, marszobieg, plan po tygodniu 16.
- Start wizyty z planu harmonogramu to nadal jedno dotknięcie. Wybór jest dodatkiem.
- Żadnych danych osobowych ani zdrowotnych w repozytorium; dokumenty źródłowe nie są commitowane.
- Słownik: „wizyta”, „wersja skrócona”, „sesja rdzenia”, „dodatek”, „tryb” (3×, 4×, codzienny), „slot”, „wariant”.
- Interfejs po polsku, cele dotyku co najmniej 44 px, stan nigdy samym kolorem.

## Na co patrzeć w przeglądzie

1. Dzień przed datą startu tygodnia 5 i dzień po tygodniu 16: aplikacja ma dalej prowadzić wizytę (plan 1–4 przed startem; po tygodniu 16 parametry ostatniego tygodnia roboczego z jasnym komunikatem), a nie pokazać pusty ekran.
2. Start ustawiony, ale tryb niewybrany: plan 5–16 jest nieaktywny, Ustawienia proszą o tryb.
3. Wybór zapisany rano, a potem zmiana oceny porannej: reguła oceny ma pierwszeństwo i wybór „pełnej” wersji nie może jej obejść.
4. Zmiana wyboru po rozpoczęciu wizyty: nie zmienia trwającej wizyty; arkusz mówi, że wybór działa do startu.
5. Wizyta rdzenia zrobiona wczoraj i dzień rdzenia dziś: dziś nie ma drugiej sesji rdzenia pod rząd.
6. Stare rekordy wizyt i serii bez pól `plan`, `miejsce`, `slot`: wszystkie ekrany i kolejka muszą je czytać bez błędu.

## Decyzje projektowe

### Dwie generacje planu

- Ustawienia: `plan516Start` (poniedziałek tygodnia 5, napis RRRR-MM-DD albo brak) i `plan516Tryb` (`3x`, `4x`, `codzienny` albo brak). Plan 5–16 działa dla dni `>= plan516Start`, gdy oba są ustawione.
- Tydzień planu: `5 + floor(dni od startu / 7)`. Blok: tygodnie 5–8, 9–12, 13–16; tydzień bloku 1–3, czwarty to deload.
- Po tygodniu 16 (plan milczy): parametry bloku 3, tygodnia 3, z komunikatem „Plan 5–16 jest ukończony, następny jest do ustalenia”.

### Sesja dnia w planie 5–16

- Tryb i dzień tygodnia dają typ dnia: `rdzen` (A, B, C), `dodatek` (D), `lekka` (L1–L4), `brak`.
- Sesje rdzenia idą kolejką A → B → C liczoną z zapisanych wizyt planu 5–16 (reguła „opuszczona sesja rdzenia”). Kolejkę przesuwa sesja zrobiona w całości albo przerwana po co najmniej połowie serii (ta sama zasada co B1 w planie 1–4).
- Dwie sesje rdzenia nie wypadają dzień po dniu (reguła przełączania: „co najmniej 1 dzień przerwy albo lekka wizyta L”). Gdy wczoraj była sesja rdzenia, dzień rdzenia staje się dniem dodatku, który wypadał wczoraj i nie został zrobiony, a gdy takiego nie było: dniem bez sesji.
- Dzień bez sesji: walking pad opcjonalnie (parametry jak w planie 1–4: 20–40 min), dzień wolny nie jest przerwą.

### Pozycje

- Pozycja sesji = slot + kategoria. Kategoria, blok i tydzień bloku dają serie, powtórzenia, RIR i przerwę; slot i miejsce dają wariant ćwiczenia.
- Wariant domyślny: pierwszy z listy slotu, chyba że uwaga sesji mówi inaczej (C: `BRZ_ZGIECIE` na wyciągu, `KL_PRESS` T29, `PL_VERT` maszyna; w domu C bierze drugi wariant slotu tam, gdzie A bierze pierwszy). Wariant wybrany w trakcie wizyty jest zapamiętywany dla pary sesja i slot (osobno siłownia i dom), bo plan każe trzymać wariant w obrębie bloku.
- Dom: te same serie i RIR; zakres powtórzeń od dolnej granicy kategorii (nie mniej niż 8) do 30.
- Seria rozgrzewkowa: przed pierwszym ćwiczeniem sesji oraz przed pierwszym ćwiczeniem klatki, pleców i nóg (jak w planie 1–4).
- Superseria w sesji C: po serii bicepsa 60 s i seria tricepsa, po serii tricepsa 90 s i znów biceps, aż skończą się serie.
- Blok 3, tydzień 3, kategorie `ISO` i `ABS`: RIR 1, a w ostatniej serii 0–1 (tekst przy ćwiczeniu).

### Wybór „Plan na dziś”

Dwie kontrolki w arkuszu otwieranym z ekranu Dziś:

- **Gdzie:** siłownia albo dom.
- **Co:** lista planów na ten dzień.

| Generacja | Dzień | Co | Dom oznacza |
|---|---|---|---|
| 1–4 | ciężki | plan (Sesja A lub B), wersja skrócona | Dom D; skrócona: walking pad 15–20 min |
| 1–4 | lekki | plan (wizyta L), wersja skrócona | walking pad 20–40 min i dead bug 1–2 serie; skrócona: walking pad 15–20 min |
| 1–4 | walking pad (podstawowy) | plan; we wtorek od poziomu 3: Dom D albo walking pad | zawsze dom |
| 5–16 | rdzeń | plan (następna z kolejki), wersja skrócona | ta sama sesja z wariantami domowymi |
| 5–16 | dodatek, lekki, bez sesji | plan, wersja skrócona, sesja rdzenia przesunięta na dziś (gdy wczoraj nie było rdzenia) | jw. |

Zasady:

1. Wybór dotyczy jednego dnia (`wybor:<dzień>`), działa do startu wizyty i da się go cofnąć („Jak w planie”).
2. Reguła oceny porannej ma pierwszeństwo: gdy skraca wizytę, lista pokazuje to, co z niej wynika, bez pełnej wersji.
3. Wersja skrócona na żądanie ma rezerwę 2 dni w tygodniu planu (zaakceptowane w planie etapu 2); po jej wyczerpaniu pozycja jest nieczynna z wyjaśnieniem.
4. Liczenie: wersja skrócona i domowy odpowiednik wizyty lekkiej to dzień zaliczony; Dom D i sesja rdzenia w domu liczą się jak sesja ciężka i przesuwają kolejkę; wersja skrócona zamiast sesji z kolejki jej nie przesuwa.
5. Zapis: wizyta i każda seria dostają pola `plan` (`1-4` albo `5-16`), `miejsce`, a w planie 5–16 także `slot`, `blok`, `tydzienBloku`, `trybTygodnia` (pod przyszły eksport i wykresy na slot).

## Założenia do poprawek

Rzeczy, których dokumenty nie rozstrzygają, a aplikacja musi coś zrobić. Każda jest w jednym miejscu kodu i ma test.

| Nr | Założenie | Skąd |
|---|---|---|
| Z1 | Ocena poranna w planie 5–16 działa jak w 1–4: sesje rdzenia i D jak sesja ciężka (o serię mniej, potem wersja skrócona), wizyty L jak wizyta lekka. | Dokument 5–16 pomija uwagi zdrowotne; usunięcie ochrony byłoby zmianą na gorsze. |
| Z2 | Wersja skrócona w planie 5–16: bieżnia 15–20 min i 1 seria pierwszego ćwiczenia brzucha. | Definicja z planu 1–4; każda sesja 5–16 zaczyna się od brzucha. |
| Z3 | Dzień bez sesji: opcjonalny walking pad 20–40 min. | Dokument 5–16 mówi tylko „walking pad opcjonalnie”. |
| Z4 | Dead bug (T18) w kategorii `STAB`: 8–10 powtórzeń na stronę. | Tabela kategorii podaje tylko T11 i T19; wartość z planu 1–4. |
| Z5 | Zakres powtórzeń w domu: dolna granica kategorii (nie mniej niż 8) do 30. | Reguła równoważności: „dopuszczalne 8–30”. |
| Z6 | Sesja C w domu bierze drugi wariant slotu tam, gdzie A bierze pierwszy. | „Inny wariant niż w A”. |
| Z7 | Po tygodniu 16 parametry bloku 3, tygodnia 3. | Plan po tygodniu 16 jest do ustalenia. |
| Z8 | Tydzień planu 5–16 jest ukończony od 2 sesji rdzenia. | „Tydzień minimalny”. |
| Z9 | Przypomnienie o powolnym wstawaniu także po nowych ćwiczeniach w leżeniu (T23, T24, T25, T29, T31). | Ogólna zasada z planów 1–4: „z ławki, maszyny i podłogi wstawaj powoli”. |
| Z10 | W superserii przerwa po bicepsie 60 s (plan: 30–60 s). | Aplikacja wszędzie bierze górną granicę przerwy. |
| Z11 | Plik `plan_tygodnie_5-16.json` nie został przysłany; dane odtworzono z dokumentu i sprawdzono jego tabelami objętości (sekcja 10). | — |

## Struktura plików

| Plik | Odpowiedzialność |
|---|---|
| `tools/plan-5-16-z-dokumentu.py` (nowy) | Czyta dokument planu 5–16, zapisuje `data/plan-5-16.json`; sprawdza teksty slotów i objętość. |
| `data/plan-5-16.json` (nowy, generowany) | Bloki, kategorie, sloty, sesje, tryby, reguły, objętość, nowe warianty. |
| `data/cwiczenia.json` | Dochodzą karty T23–T31 (generator kart). |
| `app/js/logika/plan516.js` (nowy) | Tydzień i blok, sesja dnia, pozycje, objętość, warianty slotu. |
| `app/js/logika/wybor.js` (nowy) | Lista opcji „Gdzie” i „Co” na dzień, rezerwa wersji skróconej. |
| `app/js/logika/sesja.js` | `planWizyty` wybiera generację i stosuje wybór dnia. |
| `app/js/logika/nazwy.js`, `regularnosc.js`, `harmonogram.js` | Nazwy nowych ćwiczeń i wariantów, typ dnia w planie 5–16. |
| `app/js/wizyta.js` | Plan dnia z wyborem, pola zapisu, wariant slotu, superseria. |
| `app/js/komponenty/arkusz-planu.js` (nowy) | Arkusz „Plan na dziś”. |
| `app/js/ekrany/dzis.js`, `ustawienia.js`, `sesja.js`, `komponenty/arkusze.js` | Odnośnik „Inny plan na dziś”, ustawienia planu 5–16, uwagi i warianty slotu. |
| `test/logika/plan516.test.mjs`, `test/logika/wybor.test.mjs`, `test/e2e/wybor.test.mjs` (nowe) | Testy reguł i ekranów. |

## Zadania

### Task 1: dane planu 5–16 i karty T23–T31

**Pliki:** `tools/plan-5-16-z-dokumentu.py`, `data/plan-5-16.json`, `tools/karty-z-planu.py`, `data/cwiczenia.json`, `tools/build-app.mjs`, `test/logika/plan516.test.mjs`, `test/logika/pomoc.mjs`.

**Daje:** `data/plan-5-16.json` z kluczami `meta`, `blocks`, `categories`, `slots`, `sessions`, `modes`, `rules`, `superseria`, `weeklyVolume`, `warianty`; `app/dane/plan-5-16.json` kopiowane przy budowie; w testach `plan516` z `test/logika/pomoc.mjs`.

- [ ] Test: każdy wariant slotu wskazuje istniejącą kartę i wariant z rejestru; każda pozycja sesji wskazuje istniejący slot i kategorię; tryby wskazują istniejące sesje.
- [ ] Test: dla każdego trybu i tygodnia 5–16 suma serii na partię policzona z sesji, kategorii i trybu równa się tabeli z dokumentu (`weeklyVolume`).
- [ ] Generator i dane; karty T23–T31; filmy T27–T30 sprawdzone oEmbed.
- [ ] `npm run test:logika`, commit.

### Task 2: silnik planu 5–16

**Pliki:** `app/js/logika/plan516.js`, `app/js/logika/nazwy.js`, `test/logika/plan516.test.mjs`.

**Daje:**

- `aktywny516(u, dzien) → boolean`
- `tydzien516(dzien, start) → { tydzien, blok, tb, deload, poPlanie }` (`tb` 1–4)
- `sesjaDnia516(p516, u, dane, dzien) → { typ, sesjaId, kolejka, zamiastRdzenia }`
- `pozycje516(p516, plan, sesjaId, kiedy, miejsce, pamiec) → pozycja[]` (kształt pozycji jak w planie 1–4 plus `slot`, `kategoria`, `partia`, `uwaga`, `miejsce`, `superseria`)
- `objetoscTygodnia(p516, tryb, tydzien) → { [partia]: serie }`
- `wariantySlotu(p516, slot) → { silownia: [], dom: [] }`

- [ ] Testy kryteriów z dokumentu: zmiana trybu w tygodniu 6 nie zmienia numeru tygodnia ani parametrów A, B, C; dom daje warianty domowe tego samego slotu z tą samą liczbą serii i RIR; tygodnie 8, 12, 16 mają parametry deloadu.
- [ ] Testy kolejki: opuszczona sesja rdzenia wraca jako następna; po rdzeniu wczoraj dziś nie ma rdzenia; dodatek opuszczony nie wraca.
- [ ] Testy brzegów: dzień przed startem, tryb niewybrany, tydzień 17.
- [ ] Implementacja, `npm run test:logika`, commit.

### Task 3: wybór dnia w logice

**Pliki:** `app/js/logika/wybor.js`, `app/js/logika/sesja.js`, `app/js/logika/regularnosc.js`, `test/logika/wybor.test.mjs`.

**Daje:**

- `planWizyty(plan, u, dane, dzien, { p516, wybor: { co, gdzie } }) → plan dnia` z nowymi polami `generacja`, `miejsce`, `wybor`, `nazwaPlanu`.
- `opcjeDnia(plan, u, dane, dzien, { p516 }) → { gdzie: string[], co: [{ id, zPlanu, dostepna, powod }], opis(co, gdzie) → { nazwa, czas, zawartosc, skutek } }`
- `rezerwaSkrotu(u, dane, dzien, { p516 }) → { limit, uzyte }`

- [ ] Testy 1–4: dzień lekki (plan, skrócona, dom = walking pad i dead bug), dzień ciężki (dom = Dom D z kolejką), plan podstawowy (wtorek poziomu 3: Dom D albo walking pad), rezerwa 2 na tydzień, reguła oceny ma pierwszeństwo.
- [ ] Testy 5–16: rdzeń w domu zachowuje kolejkę, „rdzeń dziś” na dniu lekkim tylko bez rdzenia wczoraj.
- [ ] Implementacja, komplet testów logiki, commit.

### Task 4: wizyta i zapis

**Pliki:** `app/js/wizyta.js`, `app/js/main.js`, `app/js/stan.js`, `test/e2e/pomoc.mjs`.

- [ ] `planNaDzis()` czyta `wybor:<dzień>`; `ustawWybor(co, gdzie)`, `wyczyscWybor()`; stary klucz `skrot:<dzień>` dalej działa.
- [ ] Rekord wizyty i serii z polami `plan`, `miejsce`, `slot`, `blok`, `tydzienBloku`, `trybTygodnia`.
- [ ] Zamiana wariantu w slocie (`zamienWariant(klucz)`) z zapamiętaniem `w516:<sesja>:<slot>:<miejsce>`.
- [ ] Superseria: po serii pierwszego ćwiczenia pary ekran przechodzi do drugiego.
- [ ] Testy w przeglądarce dochodzą w zadaniu 5; tu komplet istniejących testów ma dalej przechodzić. Commit.

### Task 5: interfejs

**Pliki:** `app/js/komponenty/arkusz-planu.js`, `app/js/komponenty/arkusze.js`, `app/js/ekrany/dzis.js`, `app/js/ekrany/ustawienia.js`, `app/js/ekrany/sesja.js`, `app/js/ekrany/regularnosc.js`, `app/css/komponenty.css`, `test/e2e/wybor.test.mjs`.

- [ ] Ekran Dziś: odnośnik „Inny plan na dziś”, tytuł i opis karty według wyboru, nagłówek z blokiem i tygodniem w planie 5–16.
- [ ] Arkusz „Plan na dziś”: „Gdzie”, „Co”, układ tygodnia, „Jak w planie”.
- [ ] Ustawienia: dział „Plan 5–16” (start, tryb, stan).
- [ ] Wizyta: nazwa slotu, uwaga z planu, „Zajęta?” z wariantami slotu, superseria.
- [ ] Testy w przeglądarce: wybór domu w dniu lekkim kończy się kratką „dom”; Dom D w dniu ciężkim przesuwa kolejkę; rezerwa wersji skróconej; włączenie planu 5–16, sesja w domu, zmiana wariantu, superseria, deload. Zrzuty 440 px, jasny i ciemny.
- [ ] `npm run sprawdz`, commit.

### Task 6: przegląd i wydanie 2B.1

- [ ] Niezależny przegląd kodu i reguł; poprawki z testami.
- [ ] `docs/DECYZJE.md`, `docs/etap-2/POSTEP.md`, `docs/SPEC.md`, `CLAUDE.md`; nowe wydanie pliku „Pod ręką” z listą założeń Z1–Z11 jako pozycjami do poprawek.
- [ ] `WERSJA = '2B.1'`, publikacja na `gh-pages`, `sprawdz-publikacje`, `przejdz-strone`, podgląd w artefakcie.
