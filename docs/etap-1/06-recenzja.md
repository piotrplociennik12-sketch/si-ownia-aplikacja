# Recenzja i poprawki

Na koniec etapu 1 osobny recenzent, który nie brał udziału w projektowaniu, sprawdził design mapę i prototyp: zgodność danych ze specyfikacją, kontrast, cele dotyku, układ i polski tekst. Mierzył w przeglądarce bez interfejsu (Chromium), nie na iPhonie. Znalazł 7 problemów wysokiej wagi i kilkadziesiąt mniejszych. Jego pełny raport jest na stronie [Pełne źródła](zrodla.html#z3) (w repozytorium: `docs/etap-1/zrodla-recenzja.md`).

## Wynik w skrócie

- **Wszystkie 7 problemów wysokiej wagi jest poprawionych** i każdy ma automatyczne sprawdzenie w `tools/test-etap1.cjs`.
- Liczby planu były zgodne ze specyfikacją już przed poprawkami: żadna liczba serii, powtórzeń, RIR ani przerwy się nie różniła.
- Najważniejszy wniosek dla sposobu pracy: test kolorów przechodził, a mimo to pierścień timera w trybie jasnym był niewidoczny. Test sprawdzał paletę, a nie to, jak została użyta na ekranie.

| Co zmierzono po poprawkach | Wynik | Przed poprawkami |
|---|---|---|
| Test regresji (`tools/test-etap1.cjs`) | 52 z 52 sprawdzeń w porządku | testu nie było |
| Test par kolorów (`tools/kontrast.mjs`) | 32 pary × 8 zestawów, wszystkie w normie | 21 par; nie obejmował wskaźników w trybie jasnym |
| Kontrast tekstu, skrypt recenzenta: 328 stanów, 9 864 napisy | 0 poniżej progu | poniżej progu m.in. mały napis na przycisku serii w 1B, numery dni w wariancie 5B, karty zrobione w 6A |
| Układ zapisu serii, skrypt recenzenta: 288 pomiarów (4 warianty zapisu × 4 kroje × 3 skale × 6 ciężarów) | 0 wyjść poza ekran | od 37,5 kg przycisk „+” wychodził poza ekran |
| Cele dotyku, skrypt recenzenta: 54 stany, 710 elementów | żaden poniżej 44 × 44 px | bez zmian, też żaden |
| Układ w oknach 375–440 px: 648 stanów | 0 z przewijaniem w poziomie | ekran ćwiczenia wymagał 399 px |

Progi: tekst co najmniej 4,5:1 ([WCAG 2.2, 1.4.3](https://www.w3.org/TR/WCAG22/#contrast-minimum)), elementy graficzne niosące informację co najmniej 3:1 ([1.4.11](https://www.w3.org/TR/WCAG22/#non-text-contrast)), informacja nie samym kolorem ([1.4.1](https://www.w3.org/TR/WCAG22/#use-of-color)), cel dotyku co najmniej 44 × 44 pt ([Apple HIG](https://developer.apple.com/design/human-interface-guidelines/accessibility)).

## Siedem problemów wysokiej wagi

| Nr | Co było źle | Co zmieniłem | Jak sprawdzić |
|---|---|---|---|
| 1 | Ciężar z ułamkiem albo trzycyfrowy (37,5 kg, 102,5 kg) wypychał przycisk „+” powtórzeń poza ekran. | Kolumna ciężaru ma stałą granicę, a duże liczby same się zmniejszają, gdy nie mieszczą się w polu. Dotyczy też timera. | W prototypie dotknij ciężaru i ustaw 102,5 kg: „+” zostaje na miejscu. |
| 2 | „Zajęta?” dotknięte w przerwie przed następną maszyną dotyczyło ćwiczenia już zrobionego, a następne ćwiczenie znikało bez śladu. | Po ostatniej serii ćwiczenia ekran od razu należy do następnego, a przerwa biegnie dalej. Film, ustawienie i „Zajęta?” dotyczą maszyny, do której idziesz. | Zrób ostatnią serię, w przerwie dotknij „Zajęta?”: arkusz ma w nagłówku następne ćwiczenie. |
| 3 | Pasek oceny porannej pisał „o 1 serię mniej” albo „wersja skrócona”, a plan i sesja zostawały pełne. | Ocena faktycznie zmienia listę i sesję: baza + 2 zdejmuje serię z każdego ćwiczenia i podnosi RIR o 1, baza + 3 albo objawy dają wersję skróconą. Bez bazy (pierwsze dni) plan idzie bez zmian i pasek to mówi. | Narzędzia prototypu: dane przykładowe, pora rano, ocena 5 albo 6. |
| 4 | Odnośnik z mapy do prototypu przy palecie marki (1B) i trybie „jak w telefonie” dawał na telefonie w trybie jasnym ciemny tekst na ciemnym tle. | Paleta jest liczona dla trybu, który faktycznie widać, i przelicza się przy zmianie trybu telefonu. Kod wyboru niesie akcent i oba tła. Kolory tekstu przy palecie marki są dobierane do tła automatycznie. | W mapie wybierz 1B i ustaw kolory; kod kończy się trzema kolorami. |
| 5 | Po skończonej wizycie przycisk na ekranie Dziś znów brzmiał „Zaczynam wizytę” i jednym dotknięciem kasował zapis. | Ekran Dziś pokazuje „Sesja A zrobiona” i „Podsumowanie wizyty”. Skasowanie zapisu wymaga drugiego dotknięcia, a skończona wizyta zostawia tekstową kopię zapisu w pamięci telefonu. | Skończ wizytę, wróć na Dziś. |
| 6 | „Kopiuj zapis sesji” zostawiał ciężar tylko pierwszej serii i RIR tylko ostatniej. | Zapis ma jedną linię na serię: ciężar, powtórzenia i RIR każdej serii, a do tego bieżnię, ustawienie maszyny i ewentualną zamianę ćwiczenia. | Zmień ciężar między seriami i skopiuj zapis. |
| 7 | Na ekranie Dziś żaden przycisk filmu nie był widoczny bez przewijania, wbrew zasadzie „film jedno dotknięcie od otwarcia”. | Karta wizyty jest niższa: odliczanie do wyjścia i godziny są w jednym wierszu, lista rzeczy w jednym rzędzie, bieżnia w jednym zdaniu. Wieczorem film pierwszego ćwiczenia widać od razu. | Otwórz prototyp wieczorem. Rano, gdy u góry jest ocena poranna, nadal trzeba przewinąć, i opis wariantu to mówi. |

Zmiana nr 2 pociągnęła dwie następne. Wizytę kończy teraz świadomy krok „Zakończ wizytę” na karcie po ostatniej serii; jest tam też RIR ostatniej serii, którego wcześniej nie dało się wpisać. Stan „zrobione” liczy się z zapisanych serii, a nie z pozycji na liście, więc wizyta przerwana wcześniej jest pokazana jako „Sesja A: 8 z 16 serii” z kratką „niepełna”, a nie jako zrobiona.

## Mniejsze poprawki

**Kontrast i kształt**

- Pierścień timera, zawleczka bieżącego tygodnia, pasek timera i suwak oceny używają koloru wypełnienia, który ma co najmniej 3:1 do tła także w trybach jasnych.
- Stany siatki różnią się kształtem: pusta kratka ma obrys, niepełna jest wypełniona w połowie, dom i walking pad mają ramkę w środku. Wcześniej pełna, niepełna i domowa różniły się tylko barwą.
- Każda kontrolka z wypełnieniem ma cienki obrys, więc granicę dotyku widać także tam, gdzie wypełnienie zlewa się z tłem (w kierunku 1C w trybie jasnym przyciski miały kolor tła).
- Wybrana karta w pasku na dole ma obrys wokół ikony, a bieżące ćwiczenie w pasku postępu jest wyższe od pozostałych.
- Numery dni w widoku miesiąca stoją nad kratką, a zrobione ćwiczenia na liście mają własne kolory zamiast przezroczystości.

**Design mapa**

- Przy podglądzie jest podana jego skala, a przycisk „Pokaż 1:1” pokazuje makietę w rzeczywistym rozmiarze także na komputerze.
- W niskim, szerokim oknie (laptop, podgląd w aplikacji Claude) przełączniki stoją obok telefonu, a nie pod nim, więc podgląd jest większy: przy oknie 1366 × 768 ma 76% zamiast 63%.
- Pełny ekran na telefonie wypełnia okno pod wąskim paskiem powrotu; nic nie jest ucięte ani zasłonięte.
- Panel palety mieści się na telefonie i sprawdza siedem par kolorów zamiast czterech.
- Rozwinięty opis decyzji nakłada się na dół podglądu, zamiast zmniejszać go do 30%.
- Kroje pisma są wbudowane w strony, więc układ nie zależy od sieci.

**Teksty i dane**

- Opisy decyzji 1, 3, 4, 5, 6, 8, 9, 13 i 18 mówią to, co pokazuje makieta i co wyszło w pomiarze (np. w decyzji 3 nie ma już „największych cyfr”: krój D ma większe).
- Jedna rzecz ma jedną nazwę: „wersja skrócona” zamiast trzech nazw, „wizyta” dla zdarzenia, „passa” zamiast „serii” w uzasadnieniach. Słownik jest w `docs/DECYZJE.md`.
- Podsumowanie wizyty, Regularność i ekran powrotu czytają te same dane: po wizycie kratka jest zapalona także w siatce, dowód postępu liczy się z zapisu, a fakty na ekranie powrotu zgadzają się z siatką.
- Odmiana przy liczebnikach (1 minuta, 2 minuty, 5 minut; 0 serii).
- W `data/plan.json` doszedł piąty krok zadania zero i czwarty wiersz tabeli oceny porannej; wartości przyjęte, a nie przepisane z planu, mają dopisane źródło.
- Zamienniki pochodzą z tabeli modułów planu; zamiennik suwnicy to para „prostowanie i uginanie nóg”.

**Zachowanie**

- Przełącznik „Mam objawy pogorszenia po wysiłku” zostaje widoczny po wpisaniu oceny.
- Przy włączonym systemowym „Ogranicz ruch” nie biegnie żadna animacja.
- Kod wyboru z literą spoza zakresu jest pomijany, zamiast wywoływać błąd.
- Komunikaty pojawiają się u góry ekranu i nie przechwytują dotyku.
- Arkusz wysuwa się raz, przy otwarciu. Wcześniej animował się od nowa po każdym dotknięciu w środku, np. przy „+” w korekcie ciężaru.

## Czego nie zmieniłem i dlaczego

| Ustalenie recenzenta | Decyzja | Powód |
|---|---|---|
| Progresja T18 w Dom D: w pliku „wolniej”, w specyfikacji „dłuższe utrzymanie”. | Zostaje, z dopisanym źródłem. | Dokument planu codziennego podaje dla pary T18 + T19 „wolniej, dłuższe utrzymanie”. |
| Wypełnienia przycisków mają 1,05–1,40:1 do otoczenia. | Rozwiązane obrysem, nie zmianą wypełnień. | Obrys ma co najmniej 3:1; mocniejsze wypełnienia odebrałyby kontrast tekstowi na przyciskach. |
| Podgląd w mapie bywa pomniejszony. | Zostaje, z podaną skalą i trybem 1:1. | Na ekranie laptopa telefon 956 px się nie mieści; ważne, żeby było widać, kiedy oglądasz pomniejszenie. |
| Arkusze nie zatrzymują fokusu klawiatury w środku. | Częściowo: arkusz ma nazwę, fokus wchodzi do niego, Esc zamyka. | Pełna obsługa klawiatury należy do budowy aplikacji, nie makiety. |
| Filmy do 15 ćwiczeń różnią się od tych w specyfikacji. | Bez zmian; wpis w rejestrze decyzji. | To propozycja z weryfikacji filmów, która czeka na Twoją akceptację. |
| Chipy mają 44 px w wariancie skali 18A. | Bez zmian. | 44 px to minimum z wytycznych, a rekomendowany wariant 18B daje 51 px. |

## Czego nadal nie da się sprawdzić bez telefonu

1. Stuknięcie przy „Zrobione”, dźwięk końca przerwy przy muzyce, blokada wygaszania ekranu, film w aplikacji z ekranu głównego.
2. Prawdziwe wcięcia ekranu iPhone'a 17 Pro Max. Test przyjmuje 62 i 34 px; od nich zależy, czy film pierwszego ćwiczenia mieści się na ekranie Dziś.
3. Krój systemowy (wariant 3A): poza urządzeniem Apple przeglądarka podstawia inny.
4. Treść filmów: sprawdzone jest tylko to, że istnieją i dają się osadzić.

## Co wymaga Twojej decyzji

Recenzja pokazała trzy miejsca, w których prototyp musiał przyjąć regułę, której plan nie podaje. Są w rejestrze decyzji w sekcji „Czeka na potwierdzenie właściciela”:

1. Parametry zamiennika: serie i RIR z pozycji planu, zakres powtórzeń i przerwa z własnego wiersza zamiennika.
2. Zamiennik suwnicy jako para T13 + T14 po 1 serii.
3. Przewidywany czas wizyty po korekcie: 45 s pracy na serię to moje założenie.
