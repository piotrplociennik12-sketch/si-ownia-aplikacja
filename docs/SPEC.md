# Specyfikacja aplikacji treningowej

Wersja do repozytorium. Powstała z dokumentu przekazania z 14.12.2026, z którego usunięto dane osobowe i zdrowotne. Pełny dokument zostaje u właściciela projektu i nie trafia do repozytorium.

## 1. Cel

Prywatna aplikacja na iPhone'a (PWA) dla jednej osoby, początkującej na siłowni. Aplikacja ma obniżyć próg wejścia i usunąć decyzje przed treningiem: sama pokazuje, co jest dziś do zrobienia, prowadzi przez ćwiczenia z opisem techniki i filmem, zapisuje serie, pilnuje stopniowej progresji, pokazuje regularność i zbiera cotygodniowy check-in.

Kolejność ważności:

1. Trening ma dochodzić do skutku. Każdą funkcję ocenia pytanie: czy zwiększa szansę, że dziś wieczorem dojdzie do wizyty?
2. Zero decyzji przed treningiem. Od otwarcia aplikacji do filmu z techniką najwyżej jedno dotknięcie.
3. Regularność widoczna jak siatka aktywności, z passą odporną na potknięcie.
4. Dane w strukturze, którą da się później wyeksportować do arkusza (płaska tabela serii).
5. Wygląd i proces projektowy na poziomie, który da się przenieść na aplikację komercyjną.

## 2. Warunki użycia

- iPhone 17 Pro Max, aplikacja dodana do ekranu głównego. iPad tylko przy okazji, bez osobnego projektu i bez synchronizacji.
- Siłownia otwarta całą dobę, wizyty wieczorem: wyjście ok. 21:50, na miejscu ok. 22:10. Zasięg na sali jest dobry, ale aplikacja ma działać bez sieci.
- Na treningu słuchawki z muzyką z innej aplikacji.
- Na start maszyny; wolne ciężary dopiero od tygodnia 5.
- W domu (stan z 26.12.2026): walking pad z bieżnią, hantle regulowane do 10 kg każdy, regulowany kettlebell do 18 kg, wieża z drążkiem i poręczami, zestaw krótkich gum. Od 26.12.2026 właściciel trenuje w domu i chce, żeby dom był równoważny siłowni; ćwiczenia domowe do tego sprzętu dobrał autor planu (dokument wersji domowych z 26.12.2026, punkt 17 w sekcji 6).

## 3. Plan treningowy

Plan na tygodnie 1–4 w dwóch wariantach (podstawowy i codzienny) jest zapisany jako dane:

- `data/plan.json`: moduły, warianty sprzętowe, sesje, harmonogramy, zadanie zero, reguły, komunikaty bezpieczeństwa;
- `data/cwiczenia.json`: 22 karty techniczne (ustawienie, wykonanie, „dobrze, jeśli”, błąd i korekta, materiał wideo).

Zasady, które aplikacja stosuje sama:

| Zasada | Treść |
|---|---|
| Kolejka sesji | Ciężkie sesje idą kolejką A, B, A…; dzień tygodnia wyznacza tylko typ dnia. Lekkich wizyt się nie nadrabia. |
| Ocena poranna | Jedna liczba 0–10 i przełącznik „objawy pogorszenia po wysiłku”. Baza to średnia z pierwszych 4 ocen. |
| Baza + 2 | Sesja A/B: o 1 serię mniej w każdym ćwiczeniu (nie mniej niż 1) i RIR +1. Wizyta lekka: wersja skrócona. |
| Baza + 3 albo flaga | Sesja A/B: wersja skrócona. Wizyta lekka: 15–20 min bieżni albo odpoczynek. Dzień jest zaliczony. |
| Podwójna progresja | Górna granica powtórzeń we wszystkich seriach przy zadanym RIR oznacza: następnym razem ciężar o jeden poziom wyżej, od dolnej granicy. |
| Awans poziomu planu | Tylko gdy w tygodniu nie było flagi i zrobione zostały wszystkie ciężkie sesje. W przeciwnym razie tydzień się powtarza. |
| Wersja skrócona na żądanie | Najwyżej 2 dni w tygodniu. Dzień zaliczony, sesja A/B wraca do kolejki. |
| Po poziomie 4 | Przegląd 4 tygodni, potem powtarzanie poziomu 4 do czasu planu na dalsze tygodnie. |

Aplikacja nie przechowuje rozpoznań ani leków. Nie zastępuje lekarza: komunikaty bezpieczeństwa przy objawach kierują do lekarza.

## 4. Zakres MVP

1. Ekran „Dziś”: wizyta wyliczona z wariantu, daty startu i tygodnia, z listą ćwiczeń i liczbami dla bieżącego tygodnia.
2. Ocena poranna z automatyczną korektą wizyty.
3. Prowadzenie sesji: zapis każdej serii (ciężar albo numer otworu, powtórzenia, RIR) i timer przerwy z planu.
4. Karty techniczne T01–T22 z filmem.
5. Zamienniki z tego samego modułu.
6. Podpowiedź progresji z poprzedniej sesji.
7. Blokada awansu tygodnia.
8. Tracker regularności: siatka, passa, licznik tygodnia.
9. Niedzielny check-in: masa, wizyty, najwyższa ocena, talia, uwagi. Od wersji 2C.1: arkusz check-inu z talią, ramieniem i klatką (co 4 tygodnie), przełącznikiem zdjęć i uwagami; liczby tygodnia liczone z danych; tekst do skopiowania we wzorze z planu; przegląd po 2 i 4 tygodniach z regułami z dokumentów planu (`docs/DECYZJE.md`, Z73–Z102).
10. Ekran powrotu po przerwie: cel, rzeczowe nazwanie przerwy, jeden przycisk.
11. Komunikaty bezpieczeństwa w odpowiednich miejscach.
12. Wybór wariantu i data startu.
13. Kopia zapasowa: eksport i import JSON.
14. Zadanie zero jako część pierwszej wizyty, razem z ustawieniami maszyn (numer otworu) i zdjęciami.

Poza MVP: powiadomienia (osobny etap z Web Push), zdjęcia sylwetki (zostają w galerii telefonu), eksport do arkusza, bieg zamiast części chodu.

### Dodane 22.12.2026 na prośbę właściciela (wersja 2B.1)

15. **Wybór planu na dziś.** Właściciel może na każdy dzień wybrać, gdzie ćwiczy (siłownia albo dom) i co robi (plan z harmonogramu, następna ciężka sesja z kolejki, wersja skrócona na żądanie z rezerwą 2 dni w tygodniu, a zależnie od dnia walking pad zamiast Dom D albo dzień bez sesji po sesji rdzenia zrobionej dzień wcześniej). Lista powstaje wyłącznie z tego, co definiują plany; plan z harmonogramu zostaje domyślny i zaczyna się jednym dotknięciem. Miejsce domyślne (siłownia albo dom) właściciel ustawia w Ustawieniach („Gdzie trenujesz”, decyzja z 26.12.2026); wybór miejsca w arkuszu dotyczy jednego dnia. Sesja z ćwiczeniami zrobiona w domu liczy się w siatce jak wizyta, a w domu ekran Dziś pokazuje godzinę startu i końca zamiast wyjścia i dojścia. Reguła oceny porannej ma pierwszeństwo przed planem z harmonogramu, wersją skróconą i dniem bez sesji. Ciężka sesja wybrana ręcznie jest do wyboru każdego dnia, także niezgodnie z harmonogramem, i zawsze w całości (decyzja właściciela z 24.12.2026); dzień po sesji zrobionej dzień przed terminem bierze z harmonogramu to, co wypadało poprzedniego dnia.
16. **Plan na tygodnie 5–16** (dokument właściciela z 22.12.2026, status: propozycja do akceptacji): bloki, deload, sesje rdzenia A, B, C w kolejce, dodatek D, wizyty L1–L4, tryby 3×, 4× i codzienny, sloty z wariantami na siłownię i do domu, superseria. Działa od poniedziałku i w trybie, które właściciel ustawi w aplikacji. Kryteria akceptacji z dokumentu planu (zmiana trybu nie zmienia tygodnia ani sesji rdzenia; sesja w domu ma te same serie i RIR; deload w tygodniach 8, 12, 16; objętość tygodniowa zgodna z tabelami) są testami w `test/logika/plan516.test.mjs`.
17. **Wersje domowe sesji** (dokument autora planu z 26.12.2026, wersja 2C.3). W domu sesja z harmonogramu zostaje sobą: A, B, L1 i L2 mają tę samą kolejkę, poziom, liczbę serii i przerwy co na siłowni, a każda pozycja ma wersję domową i zamiennik domowy z tabeli autora (własny zakres powtórzeń, RIR, ostatnia seria do upadku od poziomu 3 tam, gdzie tabela to przewiduje). Zamiennik da się zapamiętać dla pozycji danej sesji. „Dom D” jest krótką sesją awaryjną do wyboru w dniu ciężkim: dzień jest zaliczony, sesja z kolejki zostaje następna. Plan 5–16 ma w domu listy wariantów z dokumentu; RIR zostaje tam taki jak na siłowni, dopóki autor planu nie poda liczb. Wykresy, dowody postępu, wynik brzucha w check-inie i lista w przeglądzie idą po ćwiczeniach z miejsca, w którym właściciel trenuje. Komunikaty bezpieczeństwa sprzętu domowego pochodzą z dokumentu. Liczba serii na partię w tygodniu jest w domu taka sama jak na siłowni (test w `test/logika/wersje-domowe.test.mjs`). Założenia przyjęte przy budowie: `docs/DECYZJE.md`, Z121–Z140.

Rzeczy, które dokument planu 5–16 zostawia otwarte (data startu, tryb startowy, filmy do pięciu kart, maszyna do wyciskania nad głowę, marszobieg, plan po tygodniu 16), aplikacja zostawia otwarte. Założenia przyjęte przy budowie są w `docs/DECYZJE.md` (Z1–Z28); osiem z nich właściciel rozstrzygnął 23.12.2026. Ćwiczeń z asystą aplikacja nie podaje (decyzja właściciela z 23.12.2026).

## 5. Monitoring

| Metryka | Częstotliwość | Wizualizacja |
|---|---|---|
| Ocena poranna i flaga | codziennie | wykres z linią bazy i progami +2 i +3 |
| Wizyty zrobione i zaplanowane | na bieżąco | siatka, passa, licznik tygodnia |
| Ciężar, powtórzenia, RIR | każda sesja | wykres na ćwiczenie, szczególnie T01, T03, T04, T09 |
| Serie tygodniowo na partię | tygodniowo | słupki względem planu |
| Masa ciała | kilka pomiarów rano w tygodniu | średnia tygodniowa |
| Obwód talii | co tydzień (codzienny) albo co 2 tygodnie (podstawowy) | wykres |
| Obwód ramienia i klatki | co 4 tygodnie | wykres |

Aplikacja pokazuje dane i reguły przeglądu po 2 i 4 tygodniach, ale poza zasadami z sekcji 3 nie zmienia planu sama.

## 6. Ograniczenia techniczne

- Bez kont, logowania i serwera. Dane zostają na urządzeniu (IndexedDB), z eksportem i importem JSON.
- Działanie bez sieci.
- Koszt 0 zł. Hosting: GitHub Pages.
- Dane planu w osobnych plikach JSON, żeby dało się je zmienić bez programowania.
- Praca małymi, sprawdzalnymi etapami; większa zmiana zaczyna się od planu i struktury plików.

## 7. Kryteria akceptacji MVP

1. Aplikacja otwiera się z ekranu głównego iPhone'a i działa w trybie samolotowym.
2. Po wybraniu wariantu i daty startu ekran „Dziś” pokazuje właściwą wizytę (np. codzienny, tydzień 1, środa: Sesja B; podstawowy, tydzień 2, czwartek: Sesja A).
3. Liczby serii, zakres powtórzeń, RIR i przerwy zgadzają się z planem (np. T01 w tygodniu 3: 3 serie, 8–12 powtórzeń, RIR 3, przerwa 2 min).
4. Ocena poranna o 2 powyżej bazy i o 3 powyżej bazy albo flaga zmieniają wizytę dokładnie według tabeli.
5. Flaga w tygodniu blokuje awans na kolejny poziom.
6. Każdą serię da się zapisać, a przy następnej sesji widać poprzedni wynik i podpowiedź zwiększenia ciężaru, gdy warunek jest spełniony.
7. Każde z 22 ćwiczeń planów 1–4 ma kartę z działającym materiałem; „zamień” pokazuje odpowiedniki. (Od 2B.1 kart jest 31, a w bibliotece 30, bo dipy z asystą są wyłączone decyzją właściciela; pięć kart planu 5–16 czeka na film od właściciela i mówi to wprost.)
8. Wizyta skrócona liczy się jako dzień zaliczony; siatka pokazuje passę i licznik tygodnia.
9. Check-in zapisuje się i pojawia na wykresach masy i talii. (Spełnione w wersji 2C.1: testy `test/e2e/checkin.test.mjs` i `test/e2e/postep.test.mjs`; masa pochodzi z porannych pomiarów.)
10. Eksport i import JSON na czystej instalacji odtwarzają wszystkie dane.
11. Dane przetrwają zamknięcie aplikacji i restart telefonu.
12. Właściciel bez pomocy uruchamia aplikację, instaluje ją i robi kopię zapasową według krótkiej instrukcji.

## 8. Wygląd i działanie

Wygląd i sposób działania ekranów opisuje kod wyboru z design mapy, ustalony w komplecie 17.12.2026: `1A 2C 3C 4A 5D 6C 7D 8B 9C 10A 11D 12A 13B 14B 15B 16C 17B 18B 19A 20B P#9F1239`. Znaczenie każdej pozycji jest w `docs/DECYZJE.md`, a wzorcem zachowania jest prototyp z etapu 1 w stanie wyjściowym.

## 9. Pytania otwarte

- Lista maszyn w klubie po zadaniu zero i ewentualne zmiany zamienników.
- Zamienniki przypisane do konkretnych ćwiczeń, a nie do całych modułów (w module „ramiona” triceps nie może zamienić się w biceps).
- Wersje domowe: liczby RIR w domu dla tygodni 5–16, zakres powtórzeń ćwiczeń z masą ciała w tygodniach 5–16, „Dom D” w tygodniach 5–16, oznaczenie „sufit sprzętu” i kilka drobiazgów z tabeli (prośba do autora planu o doprecyzowanie: `pod-reka/prosba-doprecyzowanie.md`). Dwie propozycje autora (niższy RIR od poziomu 3, kolejność progresji) i rolę „Dom D” w kolejce właściciel potwierdził 26.12.2026.
- Zapis serii do upadku jako RIR 0 (dziś najmniejsza wartość to 1): do rozstrzygnięcia przy weryfikacji po okresie bez zmian.
- Plan na tydzień 5 i dalej.
- Sposób wysyłania powiadomień w osobnym etapie (GitHub Pages nie uruchamia kodu po stronie serwera).
