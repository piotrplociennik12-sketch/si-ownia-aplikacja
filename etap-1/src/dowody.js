/* Podstawa rekomendacji: siła dowodu i źródła dla decyzji z design mapy.
   Trzymane osobno od treści decyzji, żeby dało się je aktualizować po kolejnych przeglądach badań.
   Pełna tabela dowodów: docs/etap-1/zrodla-badania.md. */
(function () {
  var PM = function (id) { return 'https://pubmed.ncbi.nlm.nih.gov/' + id + '/'; };
  var HIG = function (p) { return 'https://developer.apple.com/design/human-interface-guidelines/' + p; };
  var Z = {
    4: {
      dlaczego: 'Jako jedyna łączy oba warunki: jedna decyzja na ekranie i film jedno dotknięcie od otwarcia. Wieczorem film pierwszego ćwiczenia mieści się na ekranie bez przewijania; rano, gdy u góry jest ocena poranna, trzeba przewinąć. Ekran prowadzi do wykonania, a nie do planowania: prawie połowa osób z zamiarem ćwiczeń nie ćwiczy, a samo zaplanowanie wizyt w dużym badaniu nie zwiększyło frekwencji.',
      sila: 'Mocny dowód dla zasady „projektuj pod wykonanie”; sam układ ekranu to hipoteza',
      zrodla: [{ t: 'Rhodes i de Bruijn 2013, metaanaliza luki między zamiarem a działaniem', u: PM(23480428) }, { t: 'Carrera i in. 2018, RCT planowania wizyt na siłowni', u: PM(30336306) }]
    },
    16: {
      dlaczego: 'U nowych klubowiczów ćwiczenie przewidywał nawyk przygotowania i stała pora, a nie nawyk samego treningu. Samo wybranie godziny w dużym badaniu nie dało nic, dlatego lista jest do wykonania, a nie do zadeklarowania.',
      sila: 'Dowód umiarkowany: badania podłużne i jedno małe RCT u nowych klubowiczów',
      zrodla: [{ t: 'Kaushal i in. 2017, nawyk przygotowania', u: PM(28374463) }, { t: 'Kaushal i in. 2017, RCT interwencji nawykowej', u: PM(28188586) }, { t: 'Carrera i in. 2018', u: PM(30336306) }]
    },
    20: {
      dlaczego: 'Zostawia furtkę dokładnie tam, gdzie zaczyna się rezygnacja, ale nie reklamuje skracania. Twój limit dwóch dni pokazuję jako rezerwę: w eksperymentach cel z jawną rezerwą awaryjną dawał większą wytrwałość, bo ludzie starają się jej nie zużyć.',
      uwaga: 'Ryzyko: w teście aplikacji do nauki języków łatwiejsza jednostka podniosła retencję, ale mniej osób robiło pełny cel. Dlatego podsumowanie tygodnia pokazuje proporcję wizyt pełnych do skróconych.',
      sila: 'Dowód umiarkowany z eksperymentów konsumenckich; przełożenie na siłownię to hipoteza',
      zrodla: [{ t: 'Sharif i Shu 2017, rezerwa awaryjna w celach', u: 'https://doi.org/10.1509/jmr.15.0231' }, { t: 'Duolingo 2020, test minimalnej jednostki passy', u: 'https://blog.duolingo.com/improving-the-streak/' }]
    },
    5: {
      dlaczego: 'Plan liczy się tygodniami, więc tydzień powinien być wierszem. Siatka pokazuje miesiące, bo nawyk tworzy się miesiącami, a nie w 21 dni: mediana to ok. 66 dni dla prostych zachowań i 4–7 miesięcy dla chodzenia na siłownię.',
      sila: 'Mocny dowód, że zapisywanie postępu pomaga; forma siatki to hipoteza',
      zrodla: [{ t: 'Harkin i in. 2016, metaanaliza monitorowania postępu', u: PM(26479070) }, { t: 'Lally i in. 2010', u: 'https://doi.org/10.1002/ejsp.674' }, { t: 'Buyalskaya i in. 2023, 30 tys. klubowiczów', u: PM(37068252) }, { t: 'Spring i in. 2021, przegląd studzący oczekiwania', u: PM(31973666) }, { t: 'Hevy, kalendarz i passa tygodniowa', u: 'https://www.hevyapp.com/features/gym-consistency/' }]
    },
    14: {
      dlaczego: 'W kilku eksperymentach pokazanie zerwanej passy zmniejszało chęć kontynuacji, najmocniej gdy przerwę przypisuje się sobie, a słabiej, gdy passę da się naprawić. Jedno opuszczenie nie szkodzi nawykowi; szkodzi rosnąca przerwa, bo im dłużej od ostatniej wizyty, tym mniejsza szansa kolejnej.',
      sila: 'Dowód umiarkowany; dla „zamrażania” passy są tylko dane firmowe z innej dziedziny',
      zrodla: [{ t: 'Silverman i Barasch 2023, zerwane passy', u: 'https://doi.org/10.1093/jcr/ucac029' }, { t: 'Lally i in. 2010, jedno opuszczenie', u: 'https://doi.org/10.1002/ejsp.674' }, { t: 'Buyalskaya i in. 2023, czas od ostatniej wizyty', u: PM(37068252) }]
    },
    11: {
      dlaczego: 'Kratka działa od pierwszego dnia, dowód dochodzi z czasem. Monitorowanie postępu zwiększa osiąganie celów, szczególnie gdy postęp jest fizycznie zapisany. Wizyta po przerwie dostaje własne wyróżnienie, bo powrót jest najlepiej popartą dźwignią.',
      sila: 'Mocny dowód dla monitorowania postępu; wybór formy to hipoteza',
      zrodla: [{ t: 'Harkin i in. 2016', u: PM(26479070) }, { t: 'Milkman i in. 2021, megabadanie frekwencji', u: PM(34880497) }]
    },
    19: {
      dlaczego: 'W megabadaniu na 61 tys. klubowiczów najlepszy z 53 programów nagradzał powrót po opuszczonym treningu. Nagroda była pieniężna, a jej efekt jest zdaniem autorów zawyżony, więc wersja symboliczna to ekstrapolacja. Pytanie o przeszkodę lepiej zadać w niedzielnym check-inie.',
      sila: 'Dowód umiarkowany: mocne badanie, ale z bodźcem pieniężnym i w innej populacji',
      zrodla: [{ t: 'Milkman i in. 2021', u: PM(34880497) }, { t: 'Dai i in. 2014, efekt nowego początku', u: 'https://doi.org/10.1287/mnsc.2014.1901' }]
    },
    10: {
      dlaczego: 'Formalny, konkretny i bez obietnic bez pokrycia. Język wyboru i kompetencji wiąże się z trwalszym ćwiczeniem niż presja i wina, a efekt zerwanej passy jest silniejszy przy samoobwinianiu. Dlatego komunikat nazywa fakt i nie ocenia.',
      sila: 'Dowód umiarkowany dla kierunku; nikt nie testował konkretnych sformułowań w aplikacji',
      zrodla: [{ t: 'Teixeira i in. 2012, przegląd 66 badań', u: PM(22726453) }, { t: 'Ntoumanis i in. 2021, metaanaliza 73 badań', u: PM(31983293) }, { t: 'Silverman i Barasch 2023', u: 'https://doi.org/10.1093/jcr/ucac029' }]
    },
    8: {
      sila: 'Hipoteza i ograniczenie platformy; wideo z ćwiczeniami poprawiało pewność wykonania w rehabilitacji, ale nikt nie badał wpływu na frekwencję początkujących',
      zrodla: [{ t: 'Davergne i in. 2023, metaanaliza aplikacji z wideo ćwiczeń', u: PM(37440300) }, { t: 'Williams i French 2011, instrukcja a samoskuteczność', u: PM(21321008) }]
    },
    15: { sila: 'Hipoteza projektowa: brak badań porównujących sposoby wpisu takiej oceny' },
    1: {
      sila: 'Wytyczne dostępności; wybór kierunku to decyzja estetyczna',
      zrodla: [{ t: 'Apple HIG, tryb ciemny: kontrast co najmniej 4,5:1', u: HIG('dark-mode') }, { t: 'Apple HIG, kolor: informacja nigdy samym kolorem; czerwień bywa odczytywana jako zagrożenie', u: HIG('color') }, { t: 'Apple HIG, przyciski: główny ma kolor akcentu aplikacji, a nieodwracalny systemową czerwień', u: HIG('buttons') }, { t: 'WCAG 2.2, kontrast tekstu', u: 'https://www.w3.org/TR/WCAG22/#contrast-minimum' }, { t: 'WCAG 2.2, kontrast elementów graficznych', u: 'https://www.w3.org/TR/WCAG22/#non-text-contrast' }]
    },
    2: {
      sila: 'Wytyczne platformy i jedno podsumowanie badań czytelności',
      zrodla: [{ t: 'Apple HIG, tryb ciemny', u: HIG('dark-mode') }, { t: 'NN/g, tryb ciemny a jasny', u: 'https://www.nngroup.com/articles/dark-mode/' }]
    },
    3: {
      sila: 'Wytyczne platformy dla rozmiarów; wybór kroju to decyzja estetyczna',
      zrodla: [{ t: 'Apple HIG, typografia: tekst domyślnie 17 pt, nie mniej niż 11 pt', u: HIG('typography') }, { t: 'Apple HIG, treningi: duże fonty i wysoki kontrast', u: HIG('workouts') }]
    },
    6: {
      sila: 'Wzorzec z aplikacji i wytyczne platformy; brak badań porównawczych',
      zrodla: [{ t: 'Duolingo 2022, ścieżka z jednym następnym krokiem', u: 'https://blog.duolingo.com/new-duolingo-home-screen-design/' }, { t: 'Apple HIG, treningi', u: HIG('workouts') }]
    },
    7: {
      sila: 'Wzorzec z aplikacji i wytyczne; liczba dotknięć policzona w prototypie',
      zrodla: [{ t: 'Hevy, wartości z poprzedniej sesji', u: 'https://www.hevyapp.com/features/track-exercises/' }, { t: 'Apple HIG, wprowadzanie danych: rozsądne wartości domyślne', u: HIG('entering-data') }, { t: 'NN/g, steppery', u: 'https://www.nngroup.com/articles/input-steppers/' }, { t: 'NN/g, „Cofnij” zamiast pytania o potwierdzenie', u: 'https://www.nngroup.com/articles/user-control-and-freedom/' }]
    },
    9: {
      zrodla: [{ t: 'Hevy, automatyczny timer przerwy', u: 'https://www.hevyapp.com/features/workout-rest-timer/' }, { t: 'WebKit, Safari 18.4: blokada wygaszania ekranu w aplikacjach z ekranu głównego', u: 'https://webkit.org/blog/16574/webkit-features-in-safari-18-4/' }, { t: 'MDN, Audio Session API', u: 'https://developer.mozilla.org/en-US/docs/Web/API/Audio_Session_API' }, { t: 'Apple HIG, dźwięk a muzyka innych aplikacji', u: HIG('playing-audio') }]
    },
    12: {
      sila: 'Wytyczne platformy i badanie użyteczności',
      zrodla: [{ t: 'Apple HIG, pasek kart: tylko nawigacja, bez karty „More”', u: HIG('tab-bars') }, { t: 'NN/g, wzorce nawigacji mobilnej', u: 'https://www.nngroup.com/articles/mobile-navigation-patterns/' }, { t: 'NN/g, ukryta nawigacja: badanie 179 osób', u: 'https://www.nngroup.com/articles/hamburger-menus/' }]
    },
    13: {
      zrodla: [{ t: 'WebKit, Safari 18.0: stuknięcie przełącznika', u: 'https://webkit.org/blog/15865/webkit-features-in-safari-18-0/' }, { t: 'Apple HIG, haptyka: oszczędnie i zgodnie ze znaczeniem', u: HIG('playing-haptics') }, { t: 'Apple HIG, informacja zwrotna', u: HIG('feedback') }]
    },
    17: {
      sila: 'Wzorzec z aplikacji; brak badań',
      zrodla: [{ t: 'Hevy Trainer, sugerowane zamienniki', u: 'https://www.hevyapp.com/features/workout-plan-generator/' }, { t: 'NN/g, arkusze dolne', u: 'https://www.nngroup.com/articles/bottom-sheet/' }]
    },
    18: {
      dlaczego: 'Warunki na siłowni i w domu są różne, więc skala też może być różna. Minimum Apple to 44 pt, ale NN/g zaleca co najmniej 1 cm, a dla użycia w ruchu podaje przykład 2 cm.',
      sila: 'Wytyczne platformy i badania użyteczności',
      zrodla: [{ t: 'NN/g, cele dotykowe', u: 'https://www.nngroup.com/articles/touch-target-size/' }, { t: 'Apple HIG, dostępność: rozmiary kontrolek', u: HIG('accessibility') }, { t: 'Apple HIG, treningi', u: HIG('workouts') }]
    }
  };
  window.DECYZJE.forEach(function (d) { if (Z[d.nr]) Object.keys(Z[d.nr]).forEach(function (k) { d[k] = Z[d.nr][k]; }); });
  window.DOWODY = Z;
})();
