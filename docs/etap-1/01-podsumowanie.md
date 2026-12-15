# Podsumowanie etapu 1

## Co rozumiem z dokumentu przekazania

Aplikacja ma jedno zadanie: sprawić, żeby wieczorna wizyta na siłowni doszła do skutku. Reszta jest temu podporządkowana.

- **Plan.** Dwa warianty na tygodnie 1–4 z tych samych 22 ćwiczeń: podstawowy (3 sesje na siłowni i walking pad) oraz codzienny (3 ciężkie sesje A/B i 4 lekkie wizyty L, brzuch jako pierwszy). Startujesz wariantem codziennym.
- **Dawkowanie.** Liczba serii i RIR rosną z tygodnia na tydzień, ale tylko wtedy, gdy poprzedni tydzień przeszedł bez pogorszenia po wysiłku. Codzienna ocena poranna 0–10 skraca albo utrzymuje dzisiejszą wizytę.
- **Zaliczanie.** Wizyta skrócona liczy się jako dzień zaliczony. To celowe: łatwiejsza wersja jest lepsza niż żadna.
- **Zakres.** 14 funkcji MVP, od ekranu „Dziś” po kopię zapasową, bez kont i serwera, z danymi na urządzeniu.

## Sprzeczności i luki, które znalazłem

| Nr | Co | Jak rozstrzygnięte |
|---|---|---|
| 1 | Plan codzienny podaje trzy różne reakcje na pogorszenie po wysiłku. | Twoja decyzja: lekkie wizyty skrócone przez 4 dni i powtórka tygodnia; wariant zmieniasz ręcznie. |
| 2 | „Numer otworu” znaczy w planach dwie rzeczy: obciążenie na stosie i ustawienie siedziska. | Aplikacja zapisuje oba: obciążenie przy serii, ustawienie przy maszynie. |
| 3 | Nie było reguły awansu, gdy tydzień został zrobiony tylko częściowo. | Twoja decyzja: awans wymaga wszystkich ciężkich sesji i braku flagi. |
| 4 | Harmonogram jest sztywny (A, B, A), a reguła mówi o kolejce. | Kolejka: plany same piszą o „powrocie do najbliższej wizyty z kolejki”. |
| 5 | Zamienniki są przypisane do modułów, a moduły bywają za szerokie: w „ramionach” triceps mógłby zamienić się w biceps. Plan nie mówi też, jakie serie i powtórzenia ma zamiennik. | Prototyp bierze zamienniki z tabeli modułów, ale w „ramionach” pilnuje funkcji. Zamiennik przejmuje liczbę serii i RIR z pozycji planu, a zakres powtórzeń i przerwę ma własne. **Do potwierdzenia.** |
| 6 | Część filmów pokazuje inny sprzęt niż plan, a 7 linków to strony, nie filmy. | Tabela filmów w osobnym rozdziale raportu. |
| 7 | „Zapis ustawień siedzisk” był na liście „później”, a wymaga go zadanie zero. | Przeniesione do MVP. |
| 8 | Seria rozgrzewkowa „przed pierwszym ćwiczeniem danej partii” nie mówi, których partii dotyczy. | Założenie: pierwsze ćwiczenie sesji oraz klatki, pleców i nóg. |
| 9 | Dom D ma serie „2–3” i RIR „3→2” bez podziału na tygodnie. | Założenie: tygodnie 1–2 dolna wartość, 3–4 górna. |
| 10 | Brak planu po tygodniu 4. | Przegląd i powtarzanie poziomu 4. |
| 11 | Hosting „z komputera w sieci domowej” nie da aplikacji działającej bez sieci na iPhonie, bo ta funkcja wymaga HTTPS. | GitHub Pages. |
| 12 | Sprzęt domowy się zmienił: doszedł kettlebell 18 kg, a jadą poręcze z drążkiem i taśmy. | Sesja Dom D tego nie uwzględnia. **Pytanie otwarte.** |

## Pytania wynikające z pustych pól

1. **Wersja iOS.** Podałeś model (iPhone 17 Pro Max), a od wersji systemu zależy m.in. blokada wygaszania ekranu i stuknięcie przy zapisie serii. Sprawdzisz w Ustawienia, Ogólne, To urządzenie.
2. **Paleta marki.** Czekam na materiał, o którym pisałeś. Do tego czasu w design mapie jest panel, w którym ustawiasz akcent i tło, a kontrast liczy się na bieżąco.
3. **Trzy odczytania Twoich odpowiedzi** (start planu, awans tygodnia, rola Claude Design) są w rejestrze decyzji oznaczone „do potwierdzenia”.
4. **Nowy sprzęt domowy.** Najmniejsza zmiana, która nie wymaga nowych kart: wiosłowanie (T16) i przysiad (T20) z kettlebellem zamiast hantla, a unoszenie kolan (T10) także w domu, jeśli poręcze mają oparcie i podpórki na przedramiona. Podciąganie i dipy to nowe ćwiczenia, więc decyzja należy do planu, nie do aplikacji.
5. **Powiadomienia.** Wybrałeś etap z prawdziwymi powiadomieniami. GitHub Pages nie potrafi niczego wysłać o zadanej godzinie, więc ten etap będzie wymagał małego, darmowego nadawcy poza GitHub Pages. Opcje przedstawię przed tym etapem.

## Co jest w tym etapie

- Design mapa: 20 decyzji, 67 wariantów, podgląd na żywo, panel palety, kod wyboru.
- Prototyp: Dziś, ćwiczenie z serią, timerem i filmem, Regularność; dodatkowo podsumowanie wizyty, ekran powrotu i 22 karty techniczne.
- Raport: mapa barier, architektura informacji, ograniczenia iOS, tabela filmów, wnioski oraz wynik niezależnej recenzji i lista poprawek.
