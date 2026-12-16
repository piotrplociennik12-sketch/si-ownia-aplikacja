/* Treść design mapy: 20 decyzji, warianty, argumenty i rekomendacje.
   Pola: nr, grupa, tytul, pyt, warianty[{k, nazwa, krotko, opis, za, przeciw}], rek, dlaczego, uwaga, sila, zrodla[{t, u}].
   „sila” mówi, na czym opiera się rekomendacja: dowód z badań, wytyczne platformy czy hipoteza projektowa. */
window.DECYZJE = [
  {
    nr: 1, grupa: 'Wygląd', tytul: 'Kierunek wizualny', pyt: 'Jak ma wyglądać aplikacja o 22:00 na siłowni?',
    warianty: [
      { k: 'A', nazwa: 'Nocna siłownia', krotko: 'Nocna', opis: 'Granatowa czerń, stalowe powierzchnie i jeden akcent: bordo, które wybrałeś. Inne czerwienie zostają w panelu poniżej, do porównania.', za: 'Wysoki kontrast tekstu przy słabym świetle (17,6:1) i jeden kolor do działania. Biały napis na bordowym przycisku ma 8:1, więc czyta się go pewniej niż na jaśniejszych czerwieniach.', przeciw: 'Bordo jest na ciemnym tle za ciemne: ma do niego 2,5:1, a poprzedni żółty miał 13,6:1. W trybie ciemnym główny przycisk dostaje więc jasny obrys, a kratki, paski i tekst w kolorze akcentu są jaśniejszą czerwienią tej samej barwy. Czyste bordo widać wszędzie dopiero w trybie jasnym. W iOS czerwień oznacza też działania nieodwracalne, dlatego ostrzeżenia są bursztynowe, a opuszczona wizyta nie ma koloru wcale.' },
      { k: 'B', nazwa: 'Fiolet, biel, czerń', krotko: 'Marka', opis: 'Paleta Twojej marki. Akcent i tło ustawiasz w panelu poniżej, a kontrast liczy się na bieżąco.', za: 'Spójność z marką przenosi się na przyszłą aplikację komercyjną.', przeciw: 'Fiolet jest z natury ciemny: na czerni tekst w kolorze akcentu trzeba rozjaśnić, a przycisk świeci słabiej niż jasne akcenty kierunków C i D.' },
      { k: 'C', nazwa: 'Sportowy minimalizm', krotko: 'Sport', opis: 'Czysta czerń, duże cyfry i trzy żywe kolory przypisane do trzech miar: regularności, czasu i pracy.', za: 'Sportowe skojarzenie jest natychmiastowe, a kolor niesie znaczenie.', przeciw: 'Trzy akcenty konkurują z jednym najważniejszym przyciskiem. To kierunek najbliższy istniejącym aplikacjom.' },
      { k: 'D', nazwa: 'Kreda', krotko: 'Kreda', opis: 'Tablica i kreda wieczorem, zeszyt w kratkę za dnia. Kratki regularności zamalowujesz jak w zeszycie.', za: 'Jedyny kierunek, który wynika z Ciebie: matematyka i magnezja. Kratka w tle porządkuje liczby.', przeciw: 'Zielonkawa tablica daje nieco niższy kontrast niż czerń, a wyrazisty motyw może się opatrzyć.' }
    ],
    rek: 'A', dlaczego: 'O 22:00 liczy się czytelność z odległości ręki, a charakter i tak nadaje siatka. Jeśli ważniejsza jest tożsamość, drugim wyborem jest D.',
    uwaga: 'Każdy z ośmiu zestawów kolorów (4 kierunki × 2 tryby) przechodzi automatyczny test 32 par kolorów: tekst co najmniej 4,5:1, a obrysy i wypełnienia, które niosą informację, co najmniej 3:1. Test nie obejmuje wypełnień ozdobnych, takich jak karta na tle; granicę kontrolek wyznacza obrys. Akcent kierunku A to bordo #9F1239, Twój wybór z 16 grudnia; wcześniej był tu żółty, a potem karmin. Pozostałe czerwienie i poprzedni żółty zostają w panelu do porównania. Każdy odcień z panelu przechodzi te same progi w obu trybach, bo zbyt ciemne są rozjaśniane tam, gdzie niosą informację, z zachowaniem barwy.',
    sila: 'Wytyczne dostępności i hipoteza projektowa', zrodla: []
  },
  {
    nr: 2, grupa: 'Wygląd', tytul: 'Tryb kolorów', pyt: 'Ciemny, jasny czy zgodny z telefonem?',
    warianty: [
      { k: 'A', nazwa: 'Ciemny zawsze', krotko: 'Ciemny', opis: 'Aplikacja jest ciemna niezależnie od ustawień telefonu.', za: 'Gwarantuje ciemny ekran o 22:00, a kolory siatki są zawsze te same.', przeciw: 'W jasnym świetle, także na dobrze oświetlonej sali, jasny tryb czyta się lepiej. Ignoruje ustawienie telefonu, a wytyczne Apple każą za nim iść.' },
      { k: 'B', nazwa: 'Jasny zawsze', krotko: 'Jasny', opis: 'Aplikacja jest jasna niezależnie od ustawień telefonu.', za: 'Najlepsza czytelność w dziennym świetle.', przeciw: 'Wieczorem w półmroku razi, a limonkowy przycisk kierunku C potrzebuje na jasnym tle ciemnego obrysu.' },
      { k: 'C', nazwa: 'Jak w telefonie', krotko: 'Auto', opis: 'Aplikacja idzie za systemowym wyglądem iPhone’a. Podgląd idzie teraz za Twoim urządzeniem.', za: 'Rano jasna, wieczorem ciemna, bez Twojej decyzji, jeśli iPhone przełącza wygląd sam.', przeciw: 'Jeśli telefon stale jest w jednym trybie, nic nie zyskujesz, a każdy ekran trzeba utrzymywać w dwóch wersjach.' }
    ],
    rek: 'C', dlaczego: 'Wytyczne Apple odradzają własny przełącznik motywu i każą iść za ustawieniem systemu, a badania czytelności nie potwierdzają przewagi trybu ciemnego. Jeśli Twój iPhone ma wygląd ustawiony na „Automatycznie”, o 22:00 i tak będzie ciemno. Jeśli trzymasz telefon stale w trybie jasnym, wybierz A.',
    uwaga: 'Przy bordo tryby różnią się bardziej niż przy jasnym akcencie. W jasnym bordo jest wszędzie takie samo. W ciemnym główny przycisk ma jasny obrys, a kratki, paski i tekst są jaśniejszą czerwienią. Zanim wybierzesz, włącz na chwilę wariant A, a potem B, i obejrzyj w obu ekran Regularność.',
    sila: 'Wytyczne platformy', zrodla: []
  },
  {
    nr: 3, grupa: 'Wygląd', tytul: 'Typografia', pyt: 'Jakim krojem pisać, a jakim pokazywać duże liczby?',
    warianty: [
      { k: 'A', nazwa: 'Systemowa', krotko: 'System', opis: 'SF Pro, a cyfry w zaokrąglonym SF Rounded.', za: 'Nic się nie pobiera, wygląda natywnie i respektuje ustawienie wielkości tekstu w iOS.', przeciw: 'Wygląda jak każda aplikacja systemowa. Poza urządzeniami Apple zobaczysz krój zastępczy.' },
      { k: 'B', nazwa: 'Laboratoryjna', krotko: 'Lab', opis: 'IBM Plex Sans, a cyfry w IBM Plex Mono.', za: 'Cyfry o stałej szerokości: kolumny serii i timer nie skaczą. Charakter protokołu z pomiarów.', przeciw: 'Szerokie cyfry zajmują więcej miejsca, więc ciężar i timer są mniejsze niż w wariancie C.' },
      { k: 'C', nazwa: 'Tablica wyników', krotko: 'Tablica', opis: 'Barlow Condensed w liczbach i nagłówkach, Barlow w tekście.', za: 'Wąskie cyfry dają duży stopień pisma: „35 kg” ma 113 px, o 45% więcej niż w B. Ciężar z ułamkiem („42,5 kg”) zmniejsza się do ok. 80 px i mieści się obok przycisków.', przeciw: 'Wąskie litery męczą w dłuższym tekście, dlatego opisy techniki są w zwykłym Barlow.' },
      { k: 'D', nazwa: 'Plakatowa', krotko: 'Plakat', opis: 'Big Shoulders w liczbach i nagłówkach, Instrument Sans w tekście.', za: 'Najbardziej wyrazista, z przemysłowym charakterem. Największe cyfry z zestawów B, C i D: „35 kg” ma 121 px.', przeciw: 'Bardzo ciasne cyfry: przy małych rozmiarach łatwiej pomylić 3 z 8 albo 1 z 7.' }
    ],
    rek: 'C', dlaczego: 'Cyfry prawie tak duże jak w D (113 wobec 121 px) i o 45% większe niż w B, a łatwiejsze do odróżnienia niż ciasne cyfry D. Zestawy B, C i D mają otwartą licencję (SIL OFL) i są wbudowane w stronę, więc działają bez sieci; A to krój systemowy Apple, którego nie trzeba dołączać.',
    uwaga: 'Pomiary dotyczą wariantów rekomendowanych (zapis serii 7D, skala 18B) na ekranie o szerokości 440 px. Kroju systemowego (A) nie dało się zmierzyć poza urządzeniem Apple. Podgląd w mapie bywa pomniejszony, więc wielkość pisma oceń w rzeczywistym rozmiarze albo w prototypie na telefonie.',
    sila: 'Hipoteza projektowa', zrodla: []
  },
  {
    nr: 4, grupa: 'Dziś i wyjście z domu', tytul: 'Ekran „Dziś”', pyt: 'Co widzisz po otwarciu aplikacji o 21:30?',
    warianty: [
      { k: 'A', nazwa: 'Karta wizyty', krotko: 'Karta', opis: 'Jedna karta: nazwa wizyty, godziny i jeden przycisk. Pod spodem lista ćwiczeń z filmem przy każdym.', za: 'Jedna rzecz do zrobienia. Wieczorem film pierwszego ćwiczenia widać od razu pod kartą, bez przewijania; kolejne są niżej na liście.', przeciw: 'Ocena poranna i przygotowanie do wyjścia mieszczą się w małych elementach.' },
      { k: 'B', nazwa: 'Oś dnia', krotko: 'Oś', opis: 'Pionowa oś z godzinami: ocena poranna, przygotowanie, wyjście, wizyta, koniec.', za: 'Wiąże trening z konkretną godziną i pokazuje, co jest teraz.', przeciw: 'Więcej czytania, a przycisk startu nie dominuje. Lista z filmami jest pod osią, więc do filmu trzeba przewinąć.' },
      { k: 'C', nazwa: 'Jedno zdanie', krotko: 'Zdanie', opis: 'Cały ekran to zdanie „Dziś Sesja A. Wyjście 21:50.” i jeden przycisk.', za: 'Zero rozproszeń.', przeciw: 'Lista ćwiczeń i filmy są schowane: do filmu potrzeba dwóch dotknięć, co łamie Twoją zasadę jednego.' }
    ],
    rek: 'A', dlaczego: 'Jako jedyna łączy oba warunki: jedna decyzja na ekranie i film jedno dotknięcie od otwarcia.',
    sila: 'Hipoteza projektowa', zrodla: []
  },
  {
    nr: 15, grupa: 'Dziś i wyjście z domu', tytul: 'Ocena poranna', pyt: 'Jak wpisać jedną liczbę od 0 do 10?',
    warianty: [
      { k: 'A', nazwa: 'Suwak', krotko: 'Suwak', opis: 'Przeciągasz suwak i zatwierdzasz.', za: 'Jeden gest.', przeciw: 'Trudno trafić w konkretną liczbę, a suwak startuje od jakiejś wartości i ciągnie odpowiedź w jej stronę.' },
      { k: 'B', nazwa: 'Jedenaście przycisków', krotko: '0–10', opis: 'Dotykasz liczby od 0 do 10.', za: 'Jedno dotknięcie i żadnej wartości domyślnej, więc aplikacja nie podpowiada odpowiedzi.', przeciw: 'Zajmuje dwa rzędy ekranu.' },
      { k: 'C', nazwa: '„Jak zwykle”', krotko: 'Jak zwykle', opis: 'Jeden przycisk potwierdza bazę, drugi otwiera pełną skalę.', za: 'Najszybsze w typowy dzień.', przeciw: 'Gotowa odpowiedź zachęca do potwierdzania bez zastanowienia, a ta liczba steruje planem.' }
    ],
    rek: 'B', dlaczego: 'Ta liczba skraca albo utrzymuje wizytę, więc pomiar nie powinien mieć wartości domyślnej. Kosztuje tyle samo dotknięć co „jak zwykle”.',
    sila: 'Hipoteza projektowa', zrodla: []
  },
  {
    nr: 16, grupa: 'Dziś i wyjście z domu', tytul: 'Wyjście z domu', pyt: 'Co pomaga wyjść o 21:50?',
    warianty: [
      { k: 'A', nazwa: 'Lista kontrolna', krotko: 'Lista', opis: 'Torba, woda, słuchawki, ręcznik do odhaczenia.', za: 'Usuwa wymówkę „nie mam spakowanej torby”.', przeciw: 'Bez godziny lista nie mówi, kiedy wyjść.' },
      { k: 'B', nazwa: 'Odliczanie', krotko: 'Zegar', opis: 'Czas do wyjścia i przewidywana godzina końca.', za: 'Godzina jest konkretnym sygnałem do działania.', przeciw: 'O 21:50 może się okazać, że torba nie jest gotowa.' },
      { k: 'C', nazwa: 'Odliczanie i lista', krotko: 'Oba', opis: 'Czas do wyjścia, a pod nim cztery rzeczy do odhaczenia.', za: 'Sygnał i przygotowanie w jednym miejscu.', przeciw: 'Najwięcej elementów na karcie wizyty.' }
    ],
    rek: 'C', dlaczego: 'Plan w postaci „gdy jest 21:50, wychodzę” działa lepiej niż samo postanowienie, a lista zdejmuje ostatnią przeszkodę przed drzwiami.',
    sila: 'Do uzupełnienia po badaniu', zrodla: []
  },
  {
    nr: 20, grupa: 'Dziś i wyjście z domu', tytul: 'Wersja skrócona na żądanie', pyt: 'Gdzie jest wyjście awaryjne na dzień bez siły?',
    warianty: [
      { k: 'A', nazwa: 'Widoczny przycisk', krotko: 'Przycisk', opis: 'Pod przyciskiem startu stale widać „Wersja skrócona”.', za: 'Zawsze pod ręką.', przeciw: 'Stale widoczna łatwiejsza opcja kusi także w dni, w których siły są.' },
      { k: 'B', nazwa: '„Nie mam dziś siły”', krotko: 'Link', opis: 'Dyskretny link. Dopiero po dotknięciu aplikacja proponuje wersję skróconą zamiast rezygnacji.', za: 'Pojawia się w chwili wahania i zamienia rezygnację w krótszą wizytę.', przeciw: 'Trzeba wiedzieć, że link istnieje.' },
      { k: 'C', nazwa: 'Tylko z oceny porannej', krotko: 'Brak', opis: 'Na ekranie Dziś nie ma przycisku; wersję skróconą uruchamia wyłącznie reguła oceny porannej.', za: 'Najczystszy ekran, plan nie rozmywa się.', przeciw: 'W dniu „nie chce mi się” zostaje wybór: wszystko albo nic. To Twój dawny schemat.' }
    ],
    rek: 'B', dlaczego: 'Zostawia furtkę dokładnie tam, gdzie zaczyna się rezygnacja, ale nie reklamuje skracania. Limit dwóch dni w tygodniu jest widoczny w arkuszu.',
    sila: 'Hipoteza projektowa', zrodla: []
  },
  {
    nr: 6, grupa: 'Sesja', tytul: 'Prowadzenie sesji', pyt: 'Ile sesji widać naraz?',
    warianty: [
      { k: 'A', nazwa: 'Lista', krotko: 'Lista', opis: 'Cała sesja na jednej przewijanej liście, bieżące ćwiczenie rozwinięte.', za: 'Widać całość i postęp, łatwo przeskoczyć, gdy maszyna jest zajęta.', przeciw: 'Dużo drobnego tekstu naraz, a spoconym palcem łatwo trafić w zły wiersz.' },
      { k: 'B', nazwa: 'Jedno ćwiczenie na ekran', krotko: 'Jeden', opis: 'Pełny ekran na ćwiczenie, strzałki do następnego.', za: 'Wielkie cyfry i przyciski, na ekranie tylko bieżąca seria.', przeciw: 'Widać tylko licznik „2 z 6”. Żeby sprawdzić, co zostało, albo zmienić kolejność, przechodzisz ekran po ekranie.' },
      { k: 'C', nazwa: 'Hybryda', krotko: 'Hybryda', opis: 'Ekran jednego ćwiczenia i pasek postępu u góry. Dotknięcie paska otwiera listę.', za: 'Skupienie wariantu B i orientacja wariantu A.', przeciw: 'Pasek jako przycisk trzeba raz odkryć.' }
    ],
    rek: 'C', dlaczego: 'Między seriami potrzebujesz jednej informacji, a lista jest potrzebna tylko czasem.',
    sila: 'Do uzupełnienia po badaniu', zrodla: []
  },
  {
    nr: 7, grupa: 'Sesja', tytul: 'Zapis serii', pyt: 'Ile dotknięć kosztuje jedna seria?',
    warianty: [
      { k: 'A', nazwa: 'Jedno dotknięcie', krotko: '1 dotyk', opis: 'Gotowe wartości z poprzedniej sesji i jeden duży przycisk. Dotknięcie liczby otwiera korektę.', za: 'Seria taka jak ostatnio to jedno dotknięcie.', przeciw: 'Przy podwójnej progresji powtórzenia zmieniają się prawie co serię, a każda korekta to trzy dotknięcia.' },
      { k: 'B', nazwa: 'Minus i plus', krotko: '− / +', opis: 'Minus i plus stale widoczne przy ciężarze i powtórzeniach.', za: 'Każda korekta od razu pod palcem.', przeciw: 'Cztery dodatkowe przyciski na ekranie, choć ciężar zmienia się rzadko.' },
      { k: 'C', nazwa: 'Koło liczb', krotko: 'Koło', opis: 'Przewijane koła jak w zegarze iOS.', za: 'Znane z systemu, szybko pokonuje duży zakres.', przeciw: 'Wymaga precyzyjnego przeciągania spoconym palcem i jest najwolniejsze przy typowej serii.' },
      { k: 'D', nazwa: 'Hybryda', krotko: 'Hybryda', opis: 'Ciężar gotowy, bo zmienia się rzadko; przy powtórzeniach stały minus i plus; jeden duży przycisk.', za: 'Typowa seria to jedno albo dwa dotknięcia.', przeciw: 'Zmiana ciężaru wymaga wejścia w korektę.' }
    ],
    rek: 'D', dlaczego: 'Dopasowana do tego planu: ciężar rośnie raz na kilka sesji, a powtórzenia co serię.', uwaga: 'RIR potwierdzasz w czasie przerwy, kiedy masz na to czas, a nie przed zapisem serii; po ostatniej serii wizyty jest na karcie „Wszystkie serie zrobione”. Liczba, która nie mieści się w swoim polu, np. 102,5 kg, zmniejsza się sama i nigdy nie wypycha przycisków poza ekran.',
    sila: 'Do uzupełnienia po badaniu', zrodla: []
  },
  {
    nr: 8, grupa: 'Sesja', tytul: 'Dostęp do filmu', pyt: 'Jak dojść do techniki jednym dotknięciem?',
    warianty: [
      { k: 'A', nazwa: 'W karcie', krotko: 'W karcie', opis: 'Odtwarzacz na górze ekranu ćwiczenia.', za: 'Zawsze widoczny na ekranie ćwiczenia; odtwarzanie rusza po dotknięciu plakatu.', przeciw: 'Zabiera ćwierć ekranu także wtedy, gdy technikę już znasz, czyli przez większość czasu.' },
      { k: 'B', nazwa: 'Arkusz od dołu', krotko: 'Arkusz', opis: 'Przycisk „Film” wysuwa arkusz: film, punkty kluczowe z karty i miejsce na zdjęcie Twojej maszyny.', za: 'Jedno dotknięcie z listy i z ekranu ćwiczenia, bez utraty kontekstu serii. Bez zasięgu zostają punkty i zdjęcie.', przeciw: 'Film jest mniejszy niż na pełnym ekranie.' },
      { k: 'C', nazwa: 'Zapętlona miniatura', krotko: 'Pętla', opis: 'Przy ćwiczeniu cicho odtwarza się kilkusekundowy fragment.', za: 'Technika widoczna bez dotykania.', przeciw: 'Wymaga automatycznego odtwarzania z YouTube: zużywa transfer i baterię, może pokazać reklamę, a ruch rozprasza przy zapisie. W podglądzie to symulacja.' },
      { k: 'D', nazwa: 'Aplikacja YouTube', krotko: 'YouTube', opis: 'Przycisk otwiera film w aplikacji YouTube od zadanej sekundy.', za: 'Działa Twoje Premium, czyli brak reklam, i pełny ekran.', przeciw: 'Wychodzisz z aplikacji i musisz wrócić, a bez zasięgu nie zobaczysz nic.' }
    ],
    rek: 'B', dlaczego: 'Spełnia zasadę jednego dotknięcia z obu miejsc. W arkuszu jest też przycisk do aplikacji YouTube, więc Premium nie przepada.',
    uwaga: 'Film w arkuszu rusza sam i bez dźwięku, żeby nie przerywać muzyki. Osadzony odtwarzacz nie jest zalogowany na Twoje konto, więc może pokazać reklamę. Nie jest potwierdzone, jak zachowuje się w aplikacji dodanej do ekranu głównego (są niezweryfikowane zgłoszenia błędów na iOS 26), dlatego w arkuszu zawsze jest przycisk do aplikacji YouTube. Sprawdzisz to prototypem na swoim telefonie.',
    sila: 'Ograniczenie platformy i hipoteza projektowa', zrodla: []
  },
  {
    nr: 9, grupa: 'Sesja', tytul: 'Timer przerwy', pyt: 'Gdzie jest odliczanie między seriami?',
    warianty: [
      { k: 'A', nazwa: 'Pełny ekran', krotko: 'Pełny', opis: 'Po zapisaniu serii cały ekran to odliczanie.', za: 'Największe cyfry, czytelne także wtedy, gdy telefon leży na maszynie.', przeciw: 'Zasłania technikę i następną serię; trzeba go zamykać.' },
      { k: 'B', nazwa: 'Pasek na dole', krotko: 'Pasek', opis: 'Wąski pasek z odliczaniem, reszta ekranu działa.', za: 'Niczego nie zasłania.', przeciw: 'Małe cyfry, łatwo przeoczyć koniec przerwy.' },
      { k: 'C', nazwa: 'W miejscu przycisku', krotko: 'Pierścień', opis: 'Przycisk serii zamienia się w duże odliczanie z pierścieniem i wraca, gdy przerwa się skończy.', za: 'Wzrok zostaje w jednym miejscu, cyfry są duże, a technika dalej pod spodem.', przeciw: 'W czasie przerwy następną serię zapiszesz dopiero po „Pomiń”.' }
    ],
    rek: 'C', dlaczego: 'Duże cyfry bez utraty ekranu. Przerwa rusza sama po zapisaniu serii, więc nie wymaga dotknięcia.',
    uwaga: 'Podstawowym sygnałem końca przerwy jest obraz: ekran nie gaśnie w trakcie sesji (iOS 18.4 i nowsze), a po zerze wraca duży przycisk następnej serii. Dźwięk w słuchawkach nie przerywa muzyki, ale milknie, gdy telefon jest wyciszony. Wibracji i alarmu przy zablokowanym ekranie nie będzie, bo iOS nie udostępnia ich aplikacjom webowym. Zapis serii da się cofnąć jednym dotknięciem. Po ostatniej serii ćwiczenia ekran od razu pokazuje następne, a przerwa biegnie dalej: film, ustawienie i „Zajęta?” dotyczą już maszyny, do której idziesz.',
    sila: 'Ograniczenie platformy', zrodla: []
  },
  {
    nr: 17, grupa: 'Sesja', tytul: 'Maszyna zajęta', pyt: 'Co robisz, gdy ktoś siedzi na Twojej maszynie?',
    warianty: [
      { k: 'A', nazwa: 'Zamień', krotko: 'Zamień', opis: 'Przycisk „Zamień” pokazuje odpowiedniki z tego samego modułu.', za: 'Zgodne z planem: moduł zostaje, ćwiczenie się zmienia.', przeciw: 'Zamiana zmienia zapis progresji, choć często wystarczyłoby poczekać jedno ćwiczenie.' },
      { k: 'B', nazwa: 'Zajęta?', krotko: 'Zajęta?', opis: 'Najpierw „Zrób później”, które przesuwa ćwiczenie na koniec, a pod nim odpowiedniki.', za: 'Najczęstszy przypadek rozwiązuje bez zmiany planu, a odpowiedniki są pod spodem.', przeciw: 'Jedna opcja więcej do przeczytania.' },
      { k: 'C', nazwa: 'Jedna propozycja', krotko: 'Auto', opis: 'Aplikacja sama wskazuje pierwszy odpowiednik i pyta tylko o zgodę.', za: 'Zero wyboru.', przeciw: 'Aplikacja nie wie, które maszyny są wolne, więc propozycja też może być zajęta.' }
    ],
    rek: 'B', dlaczego: 'Usuwa wymówkę w dwóch dotknięciach i nie rusza progresji, jeśli nie trzeba.',
    uwaga: 'Odpowiedniki pochodzą z tabeli modułów w planie, z jednym wyjątkiem: w module „ramiona” triceps nie zamienia się w biceps. Zamiennik przejmuje liczbę serii i RIR z pozycji planu, a zakres powtórzeń i przerwę ma własne; para „prostowanie i uginanie nóg” wchodzi ze swoimi seriami (1 + 1). Obie zasady czekają na Twoje potwierdzenie.',
    sila: 'Hipoteza projektowa', zrodla: []
  },
  {
    nr: 18, grupa: 'Sesja', tytul: 'Skala w trakcie sesji', pyt: 'Jak duże mają być litery i przyciski na siłowni?',
    warianty: [
      { k: 'A', nazwa: 'Standard iOS', krotko: 'Standard', opis: 'Te same rozmiary w całej aplikacji.', za: 'Mieści najwięcej treści.', przeciw: 'Tekst techniki i przyciski mają rozmiar jak w domu, a na siłowni patrzysz z odległości ręki i dotykasz spoconą dłonią.' },
      { k: 'B', nazwa: 'Większa w sesji', krotko: 'W sesji', opis: 'Ekrany sesji są powiększone o 16%: tekst, przyciski i odstępy.', za: 'Duże cele dotyku tam, gdzie warunki są najtrudniejsze, a normalna gęstość w domu.', przeciw: 'Dwa rozmiary do utrzymania.' },
      { k: 'C', nazwa: 'Większa wszędzie', krotko: 'Wszędzie', opis: 'Cała aplikacja powiększona o 16%. Sesja wygląda jak w B; różnicę widać na ekranach Dziś i Regularność.', za: 'Spójność.', przeciw: 'Na ekranie Dziś film pierwszego ćwiczenia schodzi poniżej krawędzi ekranu, a siatka traci miejsce.' }
    ],
    rek: 'B', dlaczego: 'Warunki na siłowni i w domu są różne, więc skala też może być różna.',
    uwaga: 'Podgląd w mapie bywa pomniejszony; aktualna skala jest podana przy podglądzie. Wielkość pisma i przycisków oceń w rzeczywistym rozmiarze albo w prototypie na telefonie.',
    sila: 'Wytyczne platformy i hipoteza projektowa', zrodla: []
  },
  {
    nr: 5, grupa: 'Motywacja', tytul: 'Siatka aktywności', pyt: 'Jak pokazać regularność dzień po dniu?',
    warianty: [
      { k: 'A', nazwa: 'Jak w GitHubie', krotko: 'GitHub', opis: 'Kolumny to tygodnie, wiersze to dni tygodnia.', za: 'Znany wzorzec, ciągłość widać na pierwszy rzut oka.', przeciw: 'Układ obrócony względem kalendarza: tydzień czyta się z góry na dół, a nie od lewej do prawej.' },
      { k: 'B', nazwa: 'Miesiąc', krotko: 'Miesiąc', opis: 'Kalendarz bieżącego miesiąca z numerami dni.', za: 'Najbardziej znajomy układ i duże kratki.', przeciw: 'Miesiąc ucina kontekst celu „10 z 12 tygodni”, a na początku miesiąca siatka jest prawie pusta: w podglądzie to czwarty dzień stycznia.' },
      { k: 'C', nazwa: 'Pierścienie tygodnia', krotko: 'Pierścienie', opis: 'Siedem pierścieni bieżącego tygodnia i paski poprzednich tygodni.', za: 'Skupia na tym tygodniu: domknij dziś.', przeciw: 'Pierścień sugeruje procent, a wizyta skrócona ma być pełnoprawnie zaliczona. Długą historię widać słabiej.' },
      { k: 'D', nazwa: 'Stos 12 tygodni', krotko: 'Stos', opis: 'Wiersze to tygodnie, jak płytki stosu na maszynie. Zawleczka z boku wskazuje bieżący tydzień.', za: 'Układ jak w kalendarzu i obraz z siłowni: co tydzień dokładasz płytkę, a cel 12 tygodni to pełny stos.', przeciw: 'Mniej rozpoznawalny niż kwadraty z GitHuba.' }
    ],
    rek: 'D', dlaczego: 'Plan liczy się tygodniami, więc tydzień powinien być wierszem. To też jedyny wariant, którego nie ma żadna inna aplikacja.',
    uwaga: 'Kodowanie stanów jest wspólne dla wszystkich wariantów i nie polega na samym kolorze: pusta kratka ma obrys, pełna jest wypełniona, niepełna w połowie, skrócona jest kreskowana, dom i walking pad mają drugi kolor z ramką w środku, dzień wolny to kreska, odpoczynek z reguły to kropka, a wizyta opuszczona to przerywany obrys bez czerwieni. Dni wolne z planu występują tylko w wariancie podstawowym, dlatego w danych przykładowych widać je wyłącznie w legendzie.',
    sila: 'Do uzupełnienia po badaniu', zrodla: []
  },
  {
    nr: 14, grupa: 'Motywacja', tytul: 'Mechanika passy', pyt: 'Co dzieje się z licznikiem po opuszczonym dniu?',
    warianty: [
      { k: 'A', nazwa: 'Klasyczna', krotko: 'Klasyczna', opis: 'Dni z rzędu. Pierwszy opuszczony dzień zeruje licznik.', za: 'Najprostsza do zrozumienia i najmocniej ciągnie, dopóki trwa.', przeciw: 'Jedno potknięcie kasuje wszystko. To dokładnie Twój schemat rezygnacji.' },
      { k: 'B', nazwa: 'Nigdy dwa razy z rzędu', krotko: 'Nie 2×', opis: 'Licznik zaliczonych dni. Jeden opuszczony dzień go nie przerywa; przerywają dopiero dwa z rzędu. Dni wolne z planu są neutralne.', za: 'Po potknięciu jest o co grać już następnego dnia.', przeciw: 'Licznik rośnie wolniej i trudniej go wytłumaczyć w jednym zdaniu.' },
      { k: 'C', nazwa: 'Tygodniowa', krotko: 'Tygodnie', opis: 'Liczy tygodnie ukończone z rzędu, bez tygodnia rozruchu.', za: 'Zgodna z celem „10 z 12 tygodni” i odporna na pojedyncze dni.', przeciw: 'Nagroda przychodzi raz na tydzień, a nie co wieczór.' },
      { k: 'D', nazwa: 'Bez passy', krotko: 'Suma', opis: 'Licznik wszystkich zaliczonych dni, który nigdy nie maleje.', za: 'Nie ma czego stracić, więc nie ma czego się bać.', przeciw: 'Brak napięcia „nie przerwij”, które wielu osobom pomaga wyjść z domu.' }
    ],
    rek: 'B', dlaczego: 'Passa ma motywować do powrotu, a nie karać za potknięcie. Tydzień i tak liczy osobny kafel.',
    sila: 'Do uzupełnienia po badaniu', zrodla: []
  },
  {
    nr: 11, grupa: 'Motywacja', tytul: 'Informacja po wizycie', pyt: 'Co widzisz po ostatniej serii?',
    warianty: [
      { k: 'A', nazwa: 'Liczby', krotko: 'Liczby', opis: 'Serie, minuty, ćwiczenia.', za: 'Rzeczowo i kompletnie.', przeciw: 'Liczby bez porównania nic nie mówią, a po pierwszych wizytach nie ma z czym porównać.' },
      { k: 'B', nazwa: 'Zapalona kratka', krotko: 'Kratka', opis: 'Dzisiejsza kratka zapala się na Twoich oczach.', za: 'Nagradza samą obecność, czyli to, o co chodzi w pierwszych tygodniach.', przeciw: 'Nie pokazuje, że praca coś zmienia.' },
      { k: 'C', nazwa: 'Dowód postępu', krotko: 'Dowód', opis: 'Jedna konkretna różnica względem poprzedniej sesji, policzona z zapisu tej wizyty.', za: 'Łączy wysiłek z wynikiem.', przeciw: 'W dniu bez poprawy nie ma czego pokazać.' },
      { k: 'D', nazwa: 'Kratka i dowód', krotko: 'Oba', opis: 'Najpierw kratka, pod nią jeden dowód postępu.', za: 'Obecność jest nagradzana zawsze, a postęp wtedy, gdy jest.', przeciw: 'Dwie informacje zamiast jednej.' }
    ],
    rek: 'D', dlaczego: 'Kratka działa od pierwszego dnia, dowód dochodzi z czasem. Pełne liczby zostają w historii sesji.',
    sila: 'Do uzupełnienia po badaniu', zrodla: []
  },
  {
    nr: 19, grupa: 'Motywacja', tytul: 'Ekran powrotu', pyt: 'Co widzisz po dwóch opuszczonych dniach?',
    warianty: [
      { k: 'A', nazwa: 'Pełny ekran', krotko: 'Ekran', opis: 'Cel, fakty i jeden przycisk powrotu. Wieczorem ten przycisk od razu zaczyna wizytę.', za: 'Zgodny z ustaloną zasadą: najpierw cel, potem rzeczowe nazwanie przerwy. Jedno dotknięcie jest świadomą decyzją powrotu.', przeciw: 'Stoi między Tobą a ekranem Dziś.' },
      { k: 'B', nazwa: 'Karta na ekranie Dziś', krotko: 'Karta', opis: 'Ta sama treść jako karta nad dzisiejszą wizytą.', za: 'Żadnej bramki, od razu widać, co dziś.', przeciw: 'Łatwo ją przewinąć, więc cel przypomina się słabiej.' },
      { k: 'C', nazwa: 'Z pytaniem o przeszkodę', krotko: 'Pytanie', opis: 'Jak A, z opcjonalnym pytaniem „co przeszkodziło?”.', za: 'Zbiera dane do reguły „szukamy przeszkody, a nie motywacji”.', przeciw: 'Dodatkowa decyzja w najsłabszym momencie, nawet jeśli nieobowiązkowa.' }
    ],
    rek: 'A', dlaczego: 'Powrót ma być jednym, wyraźnym gestem. Pytanie o przeszkodę lepiej zadać w niedzielnym check-inie.',
    uwaga: 'Fakty na ekranie powrotu (które dni wypadły i która sesja wraca) pochodzą z tych samych danych co siatka: w podglądzie jest środa po opuszczonym poniedziałku i wtorku.',
    sila: 'Do uzupełnienia po badaniu', zrodla: []
  },
  {
    nr: 10, grupa: 'Motywacja', tytul: 'Ton komunikatów', pyt: 'Jakim głosem mówi aplikacja?',
    warianty: [
      { k: 'A', nazwa: 'Rzeczowy trener', krotko: 'Trener', opis: 'Fakty, liczby i następny krok.', za: 'Zgodny z Twoją zasadą: konkretne działanie połączone z wynikiem.', przeciw: 'Po serii opuszczonych dni może zabrzmieć chłodno.' },
      { k: 'B', nazwa: 'Spokojny partner', krotko: 'Partner', opis: 'Te same fakty, ale ze zdaniem, które zdejmuje ciężar.', za: 'Łagodzi powrót po przerwie.', przeciw: 'Łatwo o frazy brzmiące jak z generatora, których nie chcesz.' },
      { k: 'C', nazwa: 'Minimalny', krotko: 'Minimum', opis: 'Hasła i liczby, bez zdań.', za: 'Najszybszy w czytaniu.', przeciw: 'Nie mieści przypomnienia celu, a to wymóg ekranu powrotu.' }
    ],
    rek: 'A', dlaczego: 'Formalny, konkretny i bez obietnic bez pokrycia. Na ekranie powrotu przypomina cel Twoimi słowami.',
    tony: [
      { kiedy: 'Przed wyjściem', A: 'Sesja A, 6 ćwiczeń, ok. 65 min. Wyjście 21:50, koniec ok. 23:15.', B: 'Dziś Sesja A. Wszystko jest przygotowane, wystarczy wyjść o 21:50.', C: 'Sesja A, 21:50–23:15' },
      { kiedy: 'Po wersji skróconej', A: 'Wersja skrócona zaliczona: bieżnia 18 min i 1 seria. Sesja A wraca do kolejki na środę.', B: 'Zrobiłeś wersję skróconą i to na dziś wystarczy. Sesja A poczeka do środy.', C: 'Zaliczone, wersja skrócona. Sesja A: środa.' },
      /* Ten wiersz wypełnia design mapa tekstami z makiety (Makieta.tonyPowrotu), żeby tabela i podgląd mówiły to samo. */
      { kiedy: 'Po dwóch opuszczonych dniach', zMakiety: true, A: '', B: '', C: '' }
    ],
    sila: 'Do uzupełnienia po badaniu', zrodla: []
  },
  {
    nr: 12, grupa: 'Całość', tytul: 'Nawigacja', pyt: 'Jak poruszasz się między ekranami?',
    warianty: [
      { k: 'A', nazwa: 'Pasek czterech kart', krotko: '4 karty', opis: 'Dziś, Regularność, Postęp, Ćwiczenia. Ustawienia są pod ikoną na ekranie Dziś. W trakcie sesji pasek znika.', za: 'Standard iOS, wszystko jedno dotknięcie od kciuka.', przeciw: 'Zajmuje stały pas ekranu, a karta Postęp przez pierwsze tygodnie jest prawie pusta.' },
      { k: 'B', nazwa: 'Jeden ekran', krotko: '1 ekran', opis: 'Aplikacja to ekran Dziś; reszta otwiera się z ikon w jego nagłówku.', za: 'Zawsze trafiasz na Dziś i nic nie odciąga.', przeciw: 'Regularność, główny motywator, jest schowana za ikoną, a w badaniach ukryta nawigacja była znajdowana prawie o połowę rzadziej.' },
      { k: 'C', nazwa: 'Pasek trzech kart', krotko: '3 karty', opis: 'Dziś, Regularność, Ćwiczenia.', za: 'Mniej pozycji i większe cele dotyku.', przeciw: 'Wykresy postępu trzeba zmieścić w Regularności, a ustawienia schować pod ikoną.' }
    ],
    rek: 'A', dlaczego: 'Regularność zasługuje na stałe miejsce pod kciukiem, a w sesji pasek i tak znika.',
    sila: 'Wytyczne platformy', zrodla: []
  },
  {
    nr: 13, grupa: 'Całość', tytul: 'Animacja i haptyka', pyt: 'Ile ruchu i stuknięć?',
    warianty: [
      { k: 'A', nazwa: 'Minimalna', krotko: 'Min.', opis: 'Bez animacji i bez stuknięć.', za: 'Najszybsza i najmniej rozpraszająca.', przeciw: 'Zapis serii nie daje potwierdzenia poza zmianą ekranu.' },
      { k: 'B', nazwa: 'Umiarkowana', krotko: 'Umiark.', opis: 'Krótkie przejścia arkuszy, zapalenie kratki, pierścień timera i stuknięcie przy zapisie serii.', za: 'Ruch tylko tam, gdzie potwierdza Twoje działanie.', przeciw: 'Stuknięcie działa tylko przy prawdziwym dotknięciu przycisku i może zniknąć w kolejnej wersji iOS.' },
      { k: 'C', nazwa: 'Bogata', krotko: 'Bogata', opis: 'Sprężyste przejścia i rozbłysk przy zapalonej kratce. Stuknięcie jak w B: tylko przy zapisie serii.', za: 'Najwięcej nagrody za każdy krok.', przeciw: 'Opóźnia obsługę między seriami i szybko powszednieje.' }
    ],
    rek: 'B', dlaczego: 'Jedna wyraźna nagroda, czyli zapalenie kratki, robi więcej niż ruch na każdym ekranie.',
    uwaga: 'Safari na iOS nie ma interfejsu wibracji. Stuknięcie da się uzyskać tylko pośrednio, przez systemowy przełącznik ukryty pod przyciskiem, i tylko wtedy, gdy naprawdę dotkniesz ekranu. Końca przerwy nie da się więc zasygnalizować stuknięciem. Przy włączonym systemowym „Ogranicz ruch” znikają wszystkie animacje, także rozbłysk.',
    sila: 'Ograniczenie platformy', zrodla: []
  }
];
window.GRUPY = ['Wygląd', 'Dziś i wyjście z domu', 'Sesja', 'Motywacja', 'Całość'];
