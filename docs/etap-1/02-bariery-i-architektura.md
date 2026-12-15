# Mapa barier i architektura informacji

Każda bariera ma przypisany mechanizm, ekran i źródło. Kolumna „siła” mówi, czy mechanizm stoi na badaniach, na wytycznych i wzorcach z aplikacji, czy jest hipotezą projektową. Pełne tabele dowodów są w plikach `zrodla-badania.md` i `zrodla-wzorce-i-platforma.md`.

## Co badania zmieniły w projekcie

- **Głównym przeciwnikiem jest wieczorne „nie mam siły”, a nie lęk przed siłownią.** U nowych klubowiczów brak czasu i energii był barierą numer jeden, a obawy typu „nie wiem, jak ćwiczyć” oceniano poniżej środka skali ([Gjestvang i in. 2020](https://pubmed.ncbi.nlm.nih.gov/32488898/)). Dlatego wersja skrócona na żądanie i wyjście z domu dostały więcej uwagi niż samouczki.
- **Samo planowanie nie działa.** Wybranie dni i godzin wizyt nie zwiększyło frekwencji w badaniu z randomizacją na 877 osobach ([Carrera i in. 2018](https://pubmed.ncbi.nlm.nih.gov/30336306/)). Aplikacja prowadzi więc do wykonania, a nie do deklaracji.
- **Jedno opuszczenie nie szkodzi, rosnąca przerwa tak.** Jedna opuszczona okazja nie wpłynęła na tworzenie nawyku ([Lally i in. 2010](https://doi.org/10.1002/ejsp.674)), ale u 76% klubowiczów im dłużej od ostatniej wizyty, tym mniejsza szansa kolejnej ([Buyalskaya i in. 2023](https://pubmed.ncbi.nlm.nih.gov/37068252/)).
- **Powrót po przerwie jest najlepiej popartą dźwignią**, choć z zastrzeżeniami: nagroda za powrót wygrała z 52 innymi programami, ale była pieniężna, a autorzy uważają jej efekt za zawyżony ([Milkman i in. 2021](https://pubmed.ncbi.nlm.nih.gov/34880497/)).
- **„21 dni do nawyku” to mit.** Mediana to ok. 66 dni dla prostych zachowań, a chodzenie na siłownię staje się przewidywalne po 4–7 miesiącach. Siatka pokazuje więc 12 tygodni, a nie tydzień.
- **Plan „7 wizyt w tygodniu” jest prawie na pewno zbyt optymistyczną prognozą.** Ludzie planują więcej wizyt, niż odbywają, a większość nie osiąga celów aktywności, zwłaszcza narzuconych ([Swann i in. 2026](https://pubmed.ncbi.nlm.nih.gov/42689845/)). Tydzień ma więc próg „wystarczająco dobry” (5 z 7), a niewykonanie siedmiu wizyt nie jest w interfejsie wydarzeniem.
- **Efekt aplikacji jest mały i z czasem słabnie.** Same aplikacje dały w metaanalizie wynik nieistotny ([Romeo i in. 2019](https://pubmed.ncbi.nlm.nih.gov/30888321/)), a efekt grywalizacji spada po zakończeniu programu ([Mazeas i in. 2022](https://pubmed.ncbi.nlm.nih.gov/34982715/)). Aplikacja jest warunkiem koniecznym, nie gwarancją.

## Mapa barier

| Bariera | Mechanizm w aplikacji | Ekran | Źródło | Siła |
|---|---|---|---|---|
| „Nie wiem, co dziś robić”, „muszę to najpierw ogarnąć” | Jedna wizyta wyliczona z kalendarza i kolejki, jeden przycisk. Żadnego planowania tygodnia. | Dziś | [Rhodes i de Bruijn 2013](https://pubmed.ncbi.nlm.nih.gov/23480428/): prawie połowa osób z zamiarem nie działa; [Carrera i in. 2018](https://pubmed.ncbi.nlm.nih.gov/30336306/); wzorzec: [Hevy](https://www.hevyapp.com/features/workout-plan-generator/), [Duolingo](https://blog.duolingo.com/new-duolingo-home-screen-design/) | Mocny dowód dla zasady; układ ekranu to hipoteza |
| „Nie wiem, jak ustawić maszynę i jak to się robi” | Film jedno dotknięcie od listy i od ćwiczenia, punkty kluczowe z karty, ustawienie maszyny (numer otworu) i zdjęcie zapisane przy pierwszej wizycie. | Dziś, sesja, arkusz filmu | [Davergne i in. 2023](https://pubmed.ncbi.nlm.nih.gov/37440300/): wideo ćwiczeń poprawia pewność wykonania (rehabilitacja); [Hevy](https://www.hevyapp.com/features/exercise-library/) | Hipoteza: nikt nie badał wpływu na frekwencję początkujących |
| „Maszyna zajęta” | „Zajęta?”: zrób później albo odpowiednik z modułu planu. W przerwie przed następną maszyną przycisk dotyczy już tej maszyny. Zamiana nie wpływa na passę. | Sesja | [Hevy Trainer](https://www.hevyapp.com/features/workout-plan-generator/); [NN/g o arkuszach](https://www.nngroup.com/articles/bottom-sheet/) | Wzorzec z aplikacji |
| „Nie mam dziś siły” | Wersja skrócona na żądanie pokazana jako rezerwa 2 dni w tygodniu. Dzień jest zaliczony, sesja wraca do kolejki. Ocena poranna skraca wizytę sama: lista i sesja zmieniają się od razu. | Dziś | [Gjestvang i in. 2020](https://pubmed.ncbi.nlm.nih.gov/32488898/); [Sharif i Shu 2017](https://doi.org/10.1509/jmr.15.0231): cel z rezerwą awaryjną daje większą wytrwałość; [Rhodes i Kates 2015](https://pubmed.ncbi.nlm.nih.gov/25921307/); [Duolingo 2020](https://blog.duolingo.com/improving-the-streak/) | Umiarkowany; przełożenie na siłownię to hipoteza |
| „Opuściłem dwa dni, to i tak bez sensu” | Passa znosi jedno potknięcie i nigdy nie pokazuje „zerwania”. Ekran powrotu: cel, fakty, jeden przycisk. Wizyta po przerwie ma własny znacznik i wyróżnienie. | Powrót, Regularność, po wizycie | [Silverman i Barasch 2023](https://doi.org/10.1093/jcr/ucac029); [Milkman i in. 2021](https://pubmed.ncbi.nlm.nih.gov/34880497/); [Buyalskaya i in. 2023](https://pubmed.ncbi.nlm.nih.gov/37068252/) | Umiarkowany |
| Tarcie przy zapisie serii | Wartości z poprzedniej sesji wpisane z góry, jeden duży przycisk, minus i plus przy powtórzeniach, przerwa rusza sama, RIR w czasie przerwy, „Cofnij”. | Sesja | [Hevy](https://www.hevyapp.com/features/track-exercises/); [Apple HIG](https://developer.apple.com/design/human-interface-guidelines/entering-data); [NN/g o stepperach](https://www.nngroup.com/articles/input-steppers/); [NN/g o celach dotykowych](https://www.nngroup.com/articles/touch-target-size/) | Wzorzec i wytyczne |
| Wyjście z domu | Odliczanie do 21:50, cztery rzeczy do odhaczenia, przewidywana godzina końca. Wizyta o innej porze liczy się tak samo. | Dziś | [Kaushal i in. 2017](https://pubmed.ncbi.nlm.nih.gov/28374463/): ćwiczenie przewidywał nawyk przygotowania; [Kaushal i in. 2017, RCT](https://pubmed.ncbi.nlm.nih.gov/28188586/); [Beshears i in. 2021](https://pubmed.ncbi.nlm.nih.gov/35001975/): nagradzanie tylko w sztywnym oknie szkodzi | Umiarkowany |
| Brak widocznego postępu w pierwszych tygodniach | Kratka zapala się po każdej wizycie, cel procesowy „10 z 12 tygodni”, dowody postępu od drugiej sesji. | Po wizycie, Regularność | [Harkin i in. 2016](https://pubmed.ncbi.nlm.nih.gov/26479070/): monitorowanie postępu zwiększa osiąganie celów; [Williamson i in. 2022](https://doi.org/10.1080/1750984X.2022.2116723): cele procesu (badane w zadaniach sportowych) | Mocny dla monitorowania; umiarkowany dla rodzaju celu |
| „Wszystko albo nic” | Próg dobrego tygodnia (5 z 7). Wizyta niepełna i skrócona mają własne, niekarzące oznaczenia. | Regularność | [Swann i in. 2026](https://pubmed.ncbi.nlm.nih.gov/42689845/); [Sharif i Shu 2017](https://doi.org/10.1509/jmr.15.0231) | Umiarkowany |
| Niepewność, czy robię to dobrze | Zadanie zero rozpuszczone w pierwszej wizycie; „dobrze, jeśli” oraz „błąd i korekta” w każdej karcie. | Sesja, karta | [Morgan i in. 2016](https://pubmed.ncbi.nlm.nih.gov/26944952/); [Gjestvang i in. 2020](https://pubmed.ncbi.nlm.nih.gov/32488898/) | Słabszy, niż się zwykle zakłada |
| Brak sygnału do wyjścia | Powiadomienie przed wyjściem w osobnym etapie. | poza prototypem | [Milkman i in. 2021](https://pubmed.ncbi.nlm.nih.gov/34880497/): pakiet z przypomnieniem dał +0,14 wizyty tygodniowo; [Bell i in. 2023](https://pubmed.ncbi.nlm.nih.gov/37294612/): powiadomienie działa od razu i krótko | Mocny, ale efekt mały |
| Mała przyjemność z wizyty | Pomysł do decyzji: „czego słucham tylko na siłowni” na liście przed wyjściem. | poza prototypem | [Gjestvang i in. 2021](https://pubmed.ncbi.nlm.nih.gov/34122230/): przyjemność najsilniej przewiduje regularność; [Milkman i in. 2014](https://pubmed.ncbi.nlm.nih.gov/25843979/) | Umiarkowany |

## Ekrany

1. **Dziś.** Stany: rano (ocena poranna), przed wyjściem, w trakcie wizyty, po wizycie, dzień wolny, po przerwie.
2. **Sesja.** Bieżnia, ćwiczenie (seria albo przerwa), podsumowanie. Arkusze: film, karta techniczna, maszyna zajęta, lista sesji, korekta wartości, ustawienie maszyny.
3. **Regularność.** Licznik tygodnia z progiem, passa, siatka 12 tygodni z legendą, dowody postępu.
4. **Postęp.** Wykresy: ocena poranna z linią bazy, masa, talia, cztery kluczowe ćwiczenia, serie na partię względem planu.
5. **Ćwiczenia.** 22 karty techniczne.
6. **Check-in niedzielny** i przegląd po 2 i 4 tygodniach.
7. **Ekran powrotu.**
8. **Ustawienia** pod ikoną na ekranie Dziś: wariant i data startu, godzina wyjścia, kopia zapasowa, zasady bezpieczeństwa.

W trakcie sesji pasek kart znika, żeby na ekranie zostało tylko bieżące ćwiczenie.

## Policzone dotknięcia

| Przepływ | Kroki | Dotknięcia |
|---|---|---|
| Otwieram aplikację o 21:15 i jestem w trakcie 1. serii | „Zaczynam wizytę” (stoper bieżni rusza sam), „Bieżnia zrobiona”; ćwiczenie 1 ma już wpisane wartości | 2 |
| Zapis serii takiej jak ostatnio | „Zrobione”; przerwa rusza sama | 1 |
| Zapis serii z inną liczbą powtórzeń | plus albo minus, „Zrobione” | 2 |
| Film z techniką z ekranu Dziś | przycisk filmu w wierszu ćwiczenia; film rusza sam, bez dźwięku. Wieczorem pierwszy przycisk widać bez przewijania, do kolejnych przewijasz listę | 1 |
| Maszyna zajęta | „Zajęta?”, „Zrób później” | 2 |
| Opuściłem 2 dni i wracam wieczorem | „Wracam do najbliższej wizyty” otwiera od razu bieżnię | 1 |
| Dzień bez siły | „Nie mam dziś siły”, „Robię wersję skróconą” | 2 |
| Koniec wizyty | „Zakończ wizytę” na karcie po ostatniej serii | 1 |
| Ocena poranna | dotknięcie liczby | 1 |

Jednorazowo, przy pierwszym użyciu maszyny: ustawienie ciężaru (2 dotknięcia i kroki plus albo minus) oraz ustawienie maszyny, czyli numer otworu (2 dotknięcia).

Co wyciąłem, żeby zejść do tych liczb: okna z pytaniem o potwierdzenie przy zapisie serii (zastąpione przez „Cofnij”), ręczny start przerwy, osobne pytanie o RIR przed zapisem serii i osobny ekran po powrocie z przerwy. Wieczorem przycisk powrotu zastępuje przycisk startu, więc powrót nie kosztuje ani jednego dotknięcia więcej niż zwykły dzień.

Czego nie wyciąłem:

- Kroku „Bieżnia zrobiona”. Dałoby się wejść od razu w pierwsze ćwiczenie, ale wtedy znika pomiar rozgrzewki i przypomnienie o schłodzeniu marszem.
- Kroku „Zakończ wizytę” po ostatniej serii. Daje miejsce na RIR ostatniej serii i chroni przed zamknięciem wizyty, w której zostały niezrobione ćwiczenia.
- Drugiego dotknięcia przy kasowaniu zapisu wizyty. To jedyne działanie, którego nie da się cofnąć.
