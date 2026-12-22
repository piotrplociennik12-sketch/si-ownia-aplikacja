// Treść pliku „Pod ręką”: jedyne miejsce, w którym właściciel ma wszystko, do czego ma się odnieść.
// Zasada (CLAUDE.md): po każdym zamkniętym wątku pracy zaktualizuj ten plik i wgraj nowe wydanie pod tym samym adresem.
//
// Jak pisać:
// - Plik ma być samowystarczalny. Nie odsyłaj do innych plików ani do wcześniejszych rozmów: to, czego właściciel potrzebuje,
//   żeby odpowiedzieć albo coś zrobić (lista kroków, szablon, adres), ma być tutaj w całości.
// - Pola opisane jako HTML mogą zawierać znaczniki; pozostałe są zwykłym tekstem.
// - Identyfikator pozycji (id) jest kluczem, pod którym telefon właściciela pamięta zaznaczoną odpowiedź.
//   Pytanie o nowym znaczeniu dostaje nowy identyfikator; rozstrzygnięte pozycje usuwa się z pliku.
// - Każda decyzja ma dokładnie jedną rekomendację, jej uzasadnienie i zdanie „jeśli nie odpowiesz”.
// - Żadnych danych zdrowotnych ani adresu e-mail: źródło leży w publicznym repozytorium. Hasła i tokeny, gdyby się pojawiły,
//   dopisuje się wyłącznie w prywatnym artefakcie, nigdy tutaj.
import { nazwa } from '../app/js/logika/nazwy.js';

const STRONA = 'https://piotrplociennik12-sketch.github.io/si-ownia-aplikacja/';
const REPO = 'https://github.com/piotrplociennik12-sketch/si-ownia-aplikacja';
/** Adres tego pliku w Claude (prywatny artefakt właściciela). */
const TEN_PLIK = 'https://claude.ai/artifact/KLrMUQK3u4vfnPMZBuqcqw';

export default function tresc({ plan, cwiczenia, wersja, e }) {
  const tab = (naglowki, wiersze) => `<div class="tab"><table><thead><tr>${naglowki.map((n) => `<th>${n}</th>`).join('')}</tr></thead><tbody>${wiersze.map((w) => `<tr>${w.map((k) => `<td>${k}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;

  // Tydzień wariantu codziennego prosto z danych planu.
  const DNI = [['pon', 'Pon.'], ['wt', 'Wt.'], ['sr', 'Śr.'], ['czw', 'Czw.'], ['pt', 'Pt.'], ['sob', 'Sob.'], ['nd', 'Niedz.']];
  const kod = (t) => e(String(t).split(/[ ,]/)[0]);   // „A + zadanie zero” → „A”, „L2, check-in” → „L2”
  const tydzien = `<div class="tab ciasna"><table><thead><tr><th>Tydz.</th>${DNI.map((d) => `<th>${d[1]}</th>`).join('')}</tr></thead><tbody>${
    plan.harmonogramy.codzienny.tabela.map((w) => `<tr><td>${w.tydzien}</td>${DNI.map((d) => `<td${w.tydzien === 1 && d[0] === 'wt' ? ' class="dzis"' : ''}>${kod(w[d[0]])}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;

  // Zawartość wizyty lekkiej prosto z danych planu.
  const L1 = plan.sesje.find((s) => s.id === 'CODZ_L1'), L2 = plan.sesje.find((s) => s.id === 'CODZ_L2');
  const ile = (p) => (p.powt ? p.powt.join('–') + ' powt.' : p.czasSek.join('–') + ' s') + (p.naStrone ? ' na stronę' : '');
  const rir = (p) => (p.rir ? 'RIR ' + p.rir[0] : p.rirZakres ? 'RIR ' + p.rirZakres.join('–') : 'bez RIR');
  const lekkaWizyta = (s) => tab(['Co', 'Serie w tyg. 1 / 2 / 3 / 4', 'Ile'], [
    ['Bieżnia', '', s.rozgrzewka.minuty.join('–') + ' min, ' + s.rozgrzewka.predkoscKmh.join('–') + ' km/h'],
    ...s.pozycje.map((p) => [e(nazwa({ id: p.cwiczenie, wariant: p.wariant })), p.serie.join(' / '), ile(p) + ', ' + rir(p) + ', przerwa ' + p.przerwaSek[0] + ' s']),
    ['Marsz na koniec', '', s.schlodzenie.minuty.join('–') + ' min'],
  ]);
  const lekka = `<p class="maly"><b>Wizyta L1</b> (wtorek i sobota)</p>${lekkaWizyta(L1)}<p class="maly"><b>Wizyta L2</b> (czwartek i niedziela)</p>${lekkaWizyta(L2)}`;

  const biblioteka = tab(['Nr', 'Ćwiczenie', 'Gdzie w planie'], cwiczenia.map((c) => [c.id, e(c.name), e(c.place.replace(/\.$/, ''))]));

  const SZABLON = `NOWY PLAN WIZYTY
Nazwa na liście:
Miejsce: siłownia / dom
Kiedy ma być do wyboru: dzień lekki / dzień ciężki / każdy dzień
Przewidywany czas (min):
Rozgrzewka (bieżnia albo walking pad, ile minut):
Ćwiczenia po kolei (numer z biblioteki T01–T22 albo opis nowego ćwiczenia):
  1. ćwiczenie: … | serie w tyg. 1 / 2 / 3 / 4: … | powtórzenia: … | RIR: … | przerwa: …
  2. ćwiczenie: … | serie w tyg. 1 / 2 / 3 / 4: … | powtórzenia: … | RIR: … | przerwa: …
Jak liczy się w tygodniu: jak wizyta lekka / jak ciężka sesja (przesuwa kolejkę A, B) / tylko dzień zaliczony
Czy wolno go wybrać przy podwyższonej ocenie porannej: tak / nie
Uwagi (sprzęt, bezpieczeństwo):`;

  const wiersz = (nazwaPlanu, meta, co, wybrany) => `<div class="m-wiersz${wybrany ? ' wybrany' : ''}"><i class="m-kolko"></i><span><b>${nazwaPlanu}</b><span class="m-meta">${meta}</span>${co ? `<span class="m-co">${co}</span>` : ''}</span></div>`;
  const SZKIC = `
    <figure class="makieta"><figcaption>Ekran Dziś w dniu lekkim (wtorek)</figcaption>
      <div class="m-karta"><b class="m-tytul">Wizyta L1</b><span class="m-co">Dzień lekki z planu: 3 ćwiczenia, 4 serie, ok. 55 min</span><span class="m-przycisk">Zaczynam wizytę</span><span class="m-link">Inny plan na dziś</span></div>
    </figure>
    <figure class="makieta"><figcaption>Po dotknięciu „Inny plan na dziś”</figcaption>
      <div class="m-karta"><b class="m-naglowek">Plan na dziś</b>
        ${wiersz('Wizyta L1', 'siłownia, ok. 55 min, z planu', 'bieżnia 20–25 min, 3 ćwiczenia, 4 serie', true)}
        ${wiersz('Wersja skrócona', 'siłownia, ok. 25 min, zostały 2 z 2 w tygodniu', 'bieżnia 15–20 min i 1 seria brzucha')}
        ${wiersz('W domu', 'dom, 20–40 min', 'walking pad i dead bug, 1–2 serie')}
        <span class="m-tydzien">Tydzień: Pn A, Wt L1, Śr B, Cz L2, Pt A, So L1, Nd L2</span></div>
    </figure>
    <figure class="makieta"><figcaption>Lista w dniu ciężkim, na przykład w środę</figcaption>
      <div class="m-karta"><b class="m-naglowek">Plan na dziś</b>
        ${wiersz('Sesja A albo B', 'siłownia, ok. 65 min, z planu', 'pełna sesja, następna w kolejce', true)}
        ${wiersz('Wersja skrócona', 'siłownia, ok. 25 min', 'ciężka sesja wraca do kolejki')}
        ${wiersz('Dom D', 'dom, ok. 30 min', 'liczy się jak ciężka sesja')}</div>
    </figure>`;

  return {
    tytulStrony: 'Siłownia: pod ręką',
    opisDoWyszukiwania: 'Plik zbiorczy właściciela aplikacji treningowej Siłownia. W jednym miejscu są: stan projektu, decyzje do podjęcia z odpowiedzią do skopiowania, kroki do wykonania, adresy i dostępy. Jedna kolumna tekstu z kartami decyzji i przyciskami wyboru, w kolorach aplikacji.',
    nadtytul: 'Siłownia',
    tytul: 'Pod ręką',
    wydanie: '22.12.2026',
    stanNa: 'Wydanie z 22 grudnia 2026, wtorek wieczorem. Aplikacja w wersji ' + wersja.wersja + '.',
    skrot: [
      '<b>Krótki plan z Twojego zrzutu to nie błąd.</b> Wtorek w wariancie codziennym jest dniem lekkim (wizyta L1). Tak mówią oba dokumenty planu; cytaty są w dziale „Krótki plan”.',
      '<b>Listy kilku równoważnych planów do wyboru w źródłach nie ma.</b> Są jej elementy: wersja skrócona i odpowiedniki domowe. Z nich mogę zbudować wybór planu na dziś (D1). Dłuższe plany wymagają dopisania treści do planu (D2).',
      '<b>Zrzut pokazał dwie usterki ekranu.</b> Szary pas pod zegarem poprawiłem w wersji 2A.3. Pusty pas pod dolnym paskiem wygląda na błąd systemu iOS 26.0; żeby to rozstrzygnąć, potrzebuję wersji iOS (I1) i jednej linii z Ustawień aplikacji (I2).',
      '<b>Czekam na 4 decyzje i 2 informacje.</b> Wszystkie są w dziale „Odpowiedz”, z gotowym tekstem do skopiowania. Raport z telefonu jest od teraz opcjonalny.',
    ],

    odpowiedz: {
      wstep: 'Zaznacz odpowiedzi i dotknij „Kopiuj odpowiedź” (jest też w pasku na dole ekranu), a potem wklej tekst w rozmowie. Możesz też odpowiedzieć głosem, podając numery, na przykład „D1 A, D2 A”.',
      grupy: [
        { tytul: 'Decyzje', pozycje: [
          { id: 'wybor-planu-budowa', rodzaj: 'decyzja', tytul: 'Wybór planu na dziś', skrot: 'wybór planu na dziś',
            opis: '<p>Chcesz móc wybrać plan danej wizyty. Proponuję odnośnik „Inny plan na dziś” pod przyciskiem „Zaczynam wizytę”. Otwiera listę planów na ten dzień; każdy ma podane miejsce (siłownia albo dom), czas i zawartość. Plan z harmonogramu zostaje domyślny, więc start wizyty nadal wymaga jednego dotknięcia.</p><p>Szkic ekranu i zasady są w dziale „Wybór planu”.</p>',
            opcje: [
              { k: 'A', rekomendacja: true, nazwa: 'Zbuduj teraz z tego, co plan już definiuje', opis: 'Dzień lekki: wizyta L, wersja skrócona albo w domu walking pad z dead bugiem. Dzień ciężki: sesja A lub B, wersja skrócona albo Dom D. Nowe plany dojdą do listy, gdy je dopiszesz (D2).' },
              { k: 'B', nazwa: 'Poczekaj, aż dopiszę nowe plany', opis: 'Buduję dopiero z kompletem planów. Do tego czasu aplikacja działa jak teraz.' },
              { k: 'C', nazwa: 'Nie buduj wyboru', opis: 'Zostaje jeden plan na dzień. Aplikacja tylko wyjaśnia, że to dzień lekki (robi to od wersji 2A.3).' },
            ],
            dlaczego: 'Lista powstaje z danych planu, więc późniejsze dopisanie planów nie wymaga przebudowy. Wersję skróconą na żądanie zaakceptowałeś już 17.12 w planie etapu 2, a Dom D jako zamiennik ciężkiej sesji jest w samym planie treningowym; wybór planu zbiera je w jednym miejscu.',
            bezOdpowiedzi: 'Nie buduję wyboru planu; reszta punktu 2B też czeka.' },
          { id: 'nowe-plany-wizyt', rodzaj: 'decyzja', tytul: 'Nowe plany wizyt', skrot: 'nowe plany wizyt', etykietaRekomendacji: 'rekomendacja na teraz',
            opis: '<p>W źródłach nie ma dłuższej ani mocniejszej wersji wizyty lekkiej, drugiego planu domowego ani poziomów czasu do wyboru. Jeśli chcesz je mieć na liście, ich treść musi przyjść od Ciebie: nie dopisuję treningu sam (Twoja zasada z dokumentu przekazania).</p><p>Plan mówi też, że wizyty L są lekkie celowo i że dawkę zwiększa się dopiero wtedy, gdy przez 24–72 h po treningu nie było pogorszenia po wysiłku.</p>',
            opcje: [
              { k: 'A', rekomendacja: true, nazwa: 'Na razie bez nowych planów', opis: 'Dni lekkie zostają jak w planie. Wracamy do tematu przy przeglądzie po 2 tygodniach, który plan i tak przewiduje.' },
              { k: 'B', nazwa: 'Dopiszę nowe plany', opis: 'Podasz je w rozmowie albo wypełnisz szablon z działu „Szablon planu”. Dodam je do danych i pojawią się na liście wyboru.' },
            ],
            dlaczego: 'To decyzja o planie treningowym, a nie o aplikacji; aplikacja obsłuży oba warianty. Za A przemawia reguła dawkowania z planu i to, że trwa 1. tydzień. Za B przemawia Twoje zdanie z wywiadu, że wizyta krótsza niż 60 min nie motywuje do dojazdu. Jeśli po 2–3 wizytach lekkich uznasz, że są za krótkie, żeby chciało się jechać, wybierz B: wizyta, która się nie odbywa, jest gorsza niż dłuższa wizyta lekka.',
            bezOdpowiedzi: 'Plan zostaje bez zmian.' },
          { id: 'koniec-od-biezacej-chwili', rodzaj: 'decyzja', tytul: 'Godzina końca przy późniejszym wyjściu', skrot: 'koniec wizyty przy późniejszym wyjściu',
            opis: '<p>Po planowej godzinie wyjścia karta nadal pokazuje planowy start i koniec. Gdy wychodzisz później, „Koniec ok.” jest zaniżony.</p>',
            opcje: [
              { k: 'A', rekomendacja: true, nazwa: 'Licz od bieżącej chwili', opis: 'Po godzinie wyjścia karta pokazuje, o której skończysz, jeśli wyjdziesz teraz.' },
              { k: 'B', nazwa: 'Zostaw planowe godziny' },
            ],
            dlaczego: 'W zarysie aplikacji chciałeś widzieć przewidywany koniec wizyty („skończysz ok. 22:50”). Planowa godzina przestaje być prawdziwa, gdy wychodzisz później.',
            bezOdpowiedzi: 'Zostają planowe godziny.' },
          { id: 'galaz-glowna', rodzaj: 'decyzja', tytul: 'Gałąź główna repozytorium', skrot: 'gałąź główna',
            opis: '<p>Strona repozytorium na GitHubie pokazuje gałąź główną, a w niej jest stan sprzed budowy aplikacji. Aplikacja na telefonie idzie z innej gałęzi, więc ta zmiana niczego w niej nie rusza.</p>',
            opcje: [
              { k: 'A', rekomendacja: true, nazwa: 'Zgoda, przesuń gałąź główną na aktualny stan' },
              { k: 'B', nazwa: 'Później' },
            ],
            dlaczego: 'Porządek: kto otworzy repozytorium, zobaczy aktualny kod i dokumenty. Bez ryzyka dla aplikacji.',
            bezOdpowiedzi: 'Gałąź główna zostaje jak jest.' },
        ] },
        { tytul: 'Informacje z telefonu', pozycje: [
          { id: 'wersja-ios', rodzaj: 'tekst', tytul: 'Wersja iOS', skrot: 'wersja iOS', podpowiedz: 'np. 26.2',
            jak: 'Na iPhonie: Ustawienia, Ogólne, To urządzenie, wiersz „Wersja iOS”.',
            poCo: 'Od niej zależy, czy pusty pas pod dolnym paskiem zniknie po aktualizacji systemu, czy muszę go obejść w aplikacji.' },
          { id: 'wymiary-ekranu', rodzaj: 'tekst', wielowierszowe: true, tytul: 'Wymiary ekranu z aplikacji', skrot: 'wymiary ekranu', podpowiedz: 'Ekran: ekran 440×956, okno …',
            jak: 'W aplikacji w wersji 2A.3: ikona ustawień, dział „Aplikacja”, wiersz „Ekran”, przycisk „Kopiuj”. Wklej tutaj albo od razu w rozmowie.',
            poCo: 'Te liczby mówią, czy telefon oddaje aplikacji cały ekran.' },
        ] },
        { tytul: 'Raport z telefonu, opcjonalny', zwinieta: true, licznik: '<span data-ile-spr>0 z 16</span>',
          wstep: 'Raport nie blokuje już dalszej pracy. Najbardziej przydadzą mi się punkty 1–4 i 15. Zaznacz tylko to, co sprawdziłeś.',
          przyciski: '<div class="rzad"><button class="btn maly" type="button" data-wszystko-dziala>Zaznacz „działa” w pozostałych</button></div>',
          pozycje: [
            ['odbior-film', 'Film jednym dotknięciem', 'Na ekranie Dziś dotknij przycisku ▶ przy ćwiczeniu. Film rusza sam, bez dźwięku, a muzyka w słuchawkach gra dalej.'],
            ['odbior-stukniecie', 'Stuknięcie przy „Zrobione”', 'Przy zapisie serii czuć krótkie stuknięcie telefonu.'],
            ['odbior-sygnal', 'Sygnał końca przerwy', 'Dwa krótkie tony w słuchawkach przy grającej muzyce.'],
            ['odbior-ekran-nie-gasnie', 'Ekran nie gaśnie w trakcie wizyty', 'Stan widać też w Ustawieniach aplikacji, pod działem „Aplikacja”.'],
            ['odbior-powrot', 'Powrót z innej aplikacji', 'W przerwie przejdź do muzyki i wróć: to samo ćwiczenie, przerwa liczy się dalej.'],
            ['odbior-gora-dol', 'Góra i dół ekranu', 'Zegar i bateria są czytelne, a główny przycisk jest nad kreską ekranu głównego.'],
            ['odbior-klawiatura', 'Wpisywanie ciężaru', 'Pierwsze „Zrobione” na nowej maszynie otwiera klawiaturę liczb, a „Zapisz serię” działa od razu.'],
            ['odbior-zdjecie', 'Ustawienie i zdjęcie maszyny', '„Ustawienie”, numer, „Zrób zdjęcie”: otwiera się aparat, a zdjęcie widać w arkuszu.'],
            ['odbior-zajeta', '„Zajęta?” i „Zrób później”', 'Odłożone ćwiczenie wraca na końcu wizyty.'],
            ['odbior-podsumowanie', 'Podsumowanie wizyty', 'Po „Zakończ wizytę” zapala się kratka, a w karcie Regularność dzień jest zaliczony.'],
            ['odbior-zapis-po-przerwie', 'Zapis po długiej przerwie', 'Po kilkunastu minutach w innej aplikacji zapis serii działa bez ostrzeżenia „Zapis na telefonie się nie udaje”.'],
            ['odbior-pola-tekstowe', 'Uwagi do maszyny', 'Tekst zapisuje się po „Gotowe”, a ekran wraca na miejsce po schowaniu klawiatury.'],
            ['odbior-po-zdjeciu', 'Po zrobieniu zdjęcia', 'Aplikacja jest na tym samym arkuszu i zdjęcie jest widoczne.'],
            ['odbior-ekran-po-wizycie', 'Ekran po wizycie', 'Po „Zakończ wizytę” ekran znów gaśnie sam.'],
            ['odbior-kopia', 'Kopia danych', 'Ustawienia, „Zrób kopię danych”, „Zachowaj w Plikach”: plik silownia-kopia-…json jest w aplikacji Pliki.'],
            ['odbior-nastepny-dzien', 'Następnego dnia', 'Wczorajsza wizyta jest w karcie Regularność, a ciężary w karcie Postęp.'],
          ].map(([id, tytul, jak]) => ({ id, rodzaj: 'sprawdzenie', tytul, skrot: tytul, jak })) },
        { tytul: '', pozycje: [
          { id: 'uwagi', rodzaj: 'tekst', wielowierszowe: true, opcjonalne: true, tytul: 'Uwagi', skrot: 'uwagi', podpowiedz: 'Co przeszkadzało najbardziej, co zmienić, czego brakuje',
            opis: '<p>Pole nieobowiązkowe. Wszystko, co chcesz dodać własnymi słowami.</p>' },
        ] },
      ],
    },

    kroki: {
      wstep: 'Cztery rzeczy na telefonie, razem kilka minut. Żadna nie blokuje dzisiejszej wizyty.',
      pozycje: [
        { tytul: 'Włącz wersję 2A.3 aplikacji', kiedy: 'Przy najbliższym otwarciu aplikacji z włączoną siecią.',
          kroki: ['Otwórz aplikację z ikony.', 'Gdy na ekranie Dziś pojawi się pasek „Jest nowa wersja aplikacji”, dotknij go. Aplikacja uruchomi się ponownie, a dane zostają.', 'Jeśli paska nie ma: ikona ustawień w prawym górnym rogu, dział „Aplikacja”, przycisk „Sprawdź”.', 'W wierszu „Wersja” ma być 2A.3.'],
          poCo: 'Ta wersja ma poprawiony pas pod zegarem, wiersz „Ekran” i dopisek, że wizyta L to dzień lekki z planu.' },
        { tytul: 'Skopiuj wymiary ekranu', kiedy: 'Po włączeniu wersji 2A.3.',
          kroki: ['W aplikacji: ikona ustawień, dział „Aplikacja”, wiersz „Ekran”.', 'Dotknij „Kopiuj”.', 'Wklej w polu I2 w tym pliku albo od razu w rozmowie.'],
          poCo: 'Od tych liczb zależy, jak usunę pusty pas pod dolnym paskiem.' },
        { tytul: 'Sprawdź wersję iOS', kiedy: 'W dowolnej chwili.',
          kroki: ['Na iPhonie: Ustawienia, Ogólne, To urządzenie, wiersz „Wersja iOS”.', 'Wpisz ją w polu I1.', 'Jeśli jest niższa niż 26.1, rozważ aktualizację: Ustawienia, Ogólne, Uaktualnienia.'],
          poCo: 'Apple podaje w informacjach o wydaniu Safari 26.1 poprawkę: <a href="https://developer.apple.com/documentation/safari-release-notes/safari-26_1-release-notes">„Fixed a bottom gap appearing on layouts with viewport-sized fixed containers on iOS”</a>. Aplikacja ma taki układ, a pusty pas na Twoim zrzucie ma wysokość wcięcia pod zegar. To dopasowanie objawu do opisu, a nie pomiar na Twoim telefonie. Aktualizacja systemu jest Twoją decyzją; aplikacja działa także bez niej.' },
        { tytul: 'Zrób kopię danych po pierwszych zapisanych wizytach', kiedy: 'Raz w tygodniu, na przykład w niedzielę.',
          kroki: ['W aplikacji: ikona ustawień, „Zrób kopię danych”.', 'W arkuszu udostępniania wybierz „Zachowaj w Plikach”.', 'Sprawdź w aplikacji Pliki, czy jest plik silownia-kopia-…json.'],
          poCo: 'Przywracanie z pliku dojdzie w punkcie 2C. Do tego czasu usunięcie ikony aplikacji kasuje zapisane wizyty, a kopia jest jedynym zabezpieczeniem.' },
      ],
    },

    sekcje: [
      { id: 'krotki-plan', tytul: 'Krótki plan', html: `
        <p><b>Dzisiejsza wizyta L1 jest krótka celowo.</b> W wariancie codziennym chodzisz na siłownię 7 razy w tygodniu, ale tylko 3 wizyty są ciężkie: sesje A i B w poniedziałek, środę i piątek. Pozostałe 4 to wizyta lekka L, czyli bieżnia, brzuch i jedno lekkie ćwiczenie na barki.</p>
        <blockquote>„Codzienne wizyty nie oznaczają codziennego ciężkiego treningu: 3 wizyty w tygodniu to sesje A lub B, pozostałe 4 to lekka wizyta L.”</blockquote>
        <blockquote>„Przy codziennych wizytach zmęczenie sumuje się szybciej niż przy 3 wizytach, dlatego wizyty L są celowo lekkie i to one jako pierwsze się skracają, gdy ocena poranna rośnie.”</blockquote>
        <p class="maly">Oba cytaty pochodzą z dokumentu „Plan treningowy tygodnie 1–4 – wariant codzienny (brzuch)”, z działów „Jak korzystać z planu” oraz „Bezpieczeństwo i dawkowanie”. Adres dokumentu jest w dziale „Adresy”.</p>
        <h3>Tydzień w wariancie codziennym</h3>
        ${tydzien}
        <h3>Co jest w wizycie lekkiej</h3>
        ${lekka}
        <p>Aplikacja pokazywała samo „Wizyta L1”, bez słowa, że to dzień lekki, więc krótki plan wyglądał na błąd. Od wersji 2A.3 karta mówi: „Dzień lekki z planu: 3 ćwiczenia, 4 serie, ok. 55 min. Ciężkie sesje są w pon., śr. i pt.”</p>
        <p><b>Napięcie w samym planie.</b> W dokumencie przekazania jest zdanie, że sesja na siłowni krótsza niż 60 min nie motywuje do dojazdu. Wizyta L ma 50–60 min, z czego 20–25 min to bieżnia. Jeśli lekka wizyta nie będzie Cię motywować do wyjścia, to jest argument za odpowiedzią B w decyzji D2.</p>` },

      { id: 'plany', tytul: 'Co jest w planie', html: `
        <p>Źródła (dokument przekazania i oba dokumenty planu) definiują dwa warianty całego tygodnia oraz po kilka zamienników na dzień. Nie definiują listy równoważnych planów jednej wizyty z wyborem długości albo trudności.</p>
        <h3>Dwa warianty tygodnia</h3>
        <ul>
          <li><b>Codzienny</b> (ten masz ustawiony): siłownia 7 dni, 3 sesje ciężkie i 4 wizyty lekkie.</li>
          <li><b>Podstawowy</b>: siłownia w poniedziałek, czwartek i sobotę, w pozostałe dni walking pad w domu, środa wolna. Plan nazywa go planem powrotu.</li>
        </ul>
        <p class="maly">Wariant zmieniasz w aplikacji: ikona ustawień, dział „Plan”.</p>
        <h3>Zamienniki, które plan już ma</h3>
        <div class="blok"><h4>Dzień ciężki, 55–75 min</h4><dl>
          <dt>Plan</dt><dd>Sesja A albo B: 6–8 ćwiczeń po rozgrzewce na bieżni.</dd>
          <dt>Lżej</dt><dd>O serię mniej w każdym ćwiczeniu, gdy ocena poranna jest o 2 wyższa niż baza. Wersja skrócona, gdy jest o 3 wyższa albo są objawy.</dd>
          <dt>W domu</dt><dd>Dom D, ok. 30 min, gdy siłownia jest niedostępna.</dd></dl></div>
        <div class="blok"><h4>Dzień lekki, 50–60 min</h4><dl>
          <dt>Plan</dt><dd>Wizyta L1 albo L2: bieżnia i 3 ćwiczenia.</dd>
          <dt>Lżej</dt><dd>Wersja skrócona: bieżnia 15–20 min i 1 seria ćwiczenia nr 1. Sama bieżnia 15–20 min albo odpoczynek, gdy ocena jest o 3 wyższa.</dd>
          <dt>W domu</dt><dd>Walking pad 20–40 min i dead bug, 1–2 serie.</dd></dl></div>
        <div class="blok"><h4>Dzień z walking padem (wariant podstawowy)</h4><dl>
          <dt>Plan</dt><dd>Walking pad 20–40 min.</dd>
          <dt>Lżej</dt><dd>15–20 min albo odpoczynek, gdy ocena jest o 3 wyższa.</dd>
          <dt>Zamiast</dt><dd>Dom D we wtorek w tygodniach 3–4, jeśli tygodnie 1–2 przeszły bez pogorszenia.</dd></dl></div>
        <p class="maly">„Lżej” włącza się dziś samo, z oceny porannej. Wersję skróconą na żądanie przewiduje plan etapu 2.</p>
        <h3>Czego w źródłach nie ma</h3>
        <ul>
          <li>Dłuższej albo mocniejszej wersji wizyty w dzień lekki.</li>
          <li>Kilku planów siłownianych różnej długości do wyboru.</li>
          <li>Drugiego planu domowego poza Dom D i walking padem.</li>
          <li>Poziomu trudności wybieranego niezależnie od tygodnia planu i oceny porannej.</li>
          <li>Planu na tydzień 5 i dalsze (dokument przekazania oznacza go jako otwarty).</li>
        </ul>
        <p>Jeśli pamiętasz te rzeczy z wcześniejszych rozmów, to nie trafiły do dokumentów, z których powstała aplikacja. Możesz je dopisać szablonem z działu „Szablon planu”.</p>` },

      { id: 'projekt', tytul: 'Wybór planu', html: `
        <p>Tak zbudowałbym wybór planu na dziś, gdyby decyzja należała do mnie. Nic z tego nie powstanie przed Twoją odpowiedzią na D1.</p>
        ${SZKIC}
        <p class="maly">Czasy w szkicu policzyła dzisiejsza wersja aplikacji; później liczą się też z Twoich wizyt.</p>
        <h3>Zasady</h3>
        <ol>
          <li>Plan z harmonogramu jest domyślny. Start wizyty to nadal jedno dotknięcie, bez żadnej decyzji.</li>
          <li>Wybór dotyczy tylko dzisiejszego dnia i da się go zmienić do zapisania pierwszej serii.</li>
          <li>Na liście jest tylko to, co definiuje plan. Każda pozycja pokazuje miejsce, czas, zawartość i skutek dla tygodnia.</li>
          <li>Reguła oceny porannej ma pierwszeństwo. Gdy skraca wizytę, pełnej wersji nie ma tego dnia na liście.</li>
          <li>Wersja skrócona na żądanie ma rezerwę 2 dni w tygodniu (zaakceptowane 17.12 w planie etapu 2).</li>
          <li>Wersja skrócona i domowy odpowiednik wizyty lekkiej dają dzień zaliczony. Dom D liczy się jak ciężka sesja i przesuwa kolejkę A, B. Wersja skrócona wybrana zamiast ciężkiej sesji kolejki nie przesuwa.</li>
          <li>Lista pokazuje układ tygodnia, żeby było widać, które dni są ciężkie.</li>
          <li>Nowe plany dopisuje się do danych planu. Pojawiają się na liście bez przebudowy aplikacji.</li>
        </ol>
        <h3>Czego nie proponuję</h3>
        <ul>
          <li><b>Zamiany dnia lekkiego z ciężkim.</b> W wariancie codziennym dałaby dwie ciężkie sesje dzień po dniu, a plan ustawia je tak, żeby między nimi zawsze był dzień lekki.</li>
          <li><b>Pełnej wizyty mimo podwyższonej oceny porannej.</b> Plan traktuje tę korektę jako automatyczną.</li>
          <li><b>Dłuższych wizyt wymyślonych przeze mnie.</b> Treść treningu pochodzi z planu, nie z aplikacji.</li>
        </ul>
        <h3>Miejsce w budowie</h3>
        <p>Wybór planu wchodzi do punktu kontrolnego 2B razem z siatką 12 tygodni, passą i ekranem powrotu. Zastępuje osobny przycisk „Nie mam dziś siły”, bo wersja skrócona jest jedną z pozycji listy.</p>` },

      { id: 'szablon', tytul: 'Szablon planu', html: `
        <p>Potrzebny tylko przy odpowiedzi B w decyzji D2. Skopiuj, wypełnij dla każdego nowego planu i wklej w rozmowie. Możesz też opisać plan własnymi słowami albo głosem; dopytam o brakujące pola.</p>
        <pre class="zawin" id="szablon-planu">${e(SZABLON)}</pre>
        <div class="rzad"><button class="btn maly" type="button" data-kopiuj="szablon-planu">Kopiuj szablon</button></div>
        <details class="zwin"><summary>Biblioteka ćwiczeń T01–T22</summary><div class="srodek">
          <p class="maly">Każde z tych ćwiczeń ma już w aplikacji kartę techniczną i film. Nowe ćwiczenie wymaga karty: ustawienie, wykonanie, „dobrze, jeśli”, błędy i korekty.</p>
          ${biblioteka}</div></details>` },

      { id: 'stan', tytul: 'Stan projektu', html: `
        <h3>Zrobione</h3>
        <ul>
          <li><b>Etap 1</b>: badanie, design mapa, komplet 20 decyzji projektowych (kierunek „Nocna siłownia”, akcent bordo, tryb kolorów jak w telefonie).</li>
          <li><b>Punkt 2A, wersja na siłownię</b>: ekran Dziś, prowadzenie przez wizytę, zapis serii, przerwy, film i karta do każdego ćwiczenia, ustawienie i zdjęcie maszyny, kopia danych. Działa bez sieci.</li>
          <li><b>Wersja 2A.3 z 22.12</b>: pas pod zegarem w kolorze tła ekranu, wiersz „Ekran” w Ustawieniach, dopisek o dniu lekkim.</li>
        </ul>
        <h3>Następne</h3>
        <ul>
          <li><b>Punkt 2B</b>: wybór planu na dziś (po D1), siatka 12 tygodni, passa „nigdy dwa razy z rzędu”, ekran powrotu po przerwie, wpis wsteczny wizyt sprzed aplikacji.</li>
          <li><b>Punkt 2C</b>: niedzielny check-in, wykresy postępu, przywracanie danych z kopii, instrukcja.</li>
          <li><b>Etap 3</b>: powiadomienia.</li>
        </ul>
        <h3>Zmiana w sposobie pracy</h3>
        <p>Raport z telefonu przestaje być warunkiem dalszej budowy. Używasz aplikacji od kilku dni i prosisz o kolejną funkcję, więc 2B rusza po Twojej odpowiedzi na D1. Raport nadal się przyda, szczególnie punkty 1–4 i 15.</p>
        <h3>Znane ograniczenia</h3>
        <ul>
          <li>Pusty pas pod dolnym paskiem na Twoim iPhonie. Przyczyna do potwierdzenia (I1, I2).</li>
          <li>Jedna wizyta dziennie (Twoja decyzja B5).</li>
          <li>Kopia danych to na razie tylko eksport; przywracanie dojdzie w 2C.</li>
        </ul>
        <h3>Czego nie zweryfikowałem</h3>
        <p>Niczego, co zależy od iPhone'a: wyglądu pasa pod zegarem po poprawce, stuknięcia, dźwięku przy muzyce, niegasnącego ekranu, filmu, aparatu i arkusza kopii. Testy przechodzą w przeglądarce Chromium na komputerze, nie w Safari.</p>` },

      { id: 'pomoc', tytul: 'Gdy coś nie działa', html: `
        <ul>
          <li><b>Aplikacja nie rusza.</b> Po 15 sekundach pokaże przycisk „Napraw aplikację”. Naprawa pobiera pliki od nowa, a dane zostają.</li>
          <li><b>Ostrzeżenie „Zapis na telefonie się nie udaje”.</b> Dotknij „Ponów teraz”. Jeśli nie znika, dotknij „Zrób kopię danych” i napisz mi o tym.</li>
          <li><b>Ramka „Aplikacja zapisała błąd” w Ustawieniach.</b> Dotknij „Kopiuj opis” i wklej go w rozmowie. Opis zawiera tylko tekst błędu.</li>
          <li><b>Zniknęła ikona albo zmieniasz telefon.</b> Otwórz adres aplikacji w Safari, dotknij „Udostępnij”, potem „Do ekranu początkowego”. Uwaga: nowa ikona zaczyna od pustych danych.</li>
          <li><b>Chcesz zobaczyć aplikację bez telefonu.</b> Otwórz „Podgląd aplikacji” z działu „Adresy”. Podgląd ma własne, osobne dane.</li>
        </ul>
        <p><b>Gdzie są dane.</b> Wizyty, serie, oceny i zdjęcia maszyn leżą tylko w pamięci aplikacji na telefonie. Nie ma ich w repozytorium ani na żadnym serwerze.</p>` },
    ],

    adresyWstep: 'Każdy adres możesz otworzyć albo skopiować przyciskiem.',
    adresy: [
      { tytul: 'Aplikacja', pozycje: [
        { nazwa: 'Aplikacja', adres: STRONA + 'app/', opis: 'Do instalacji na ekranie głównym (w Safari) i do podglądu w przeglądarce. Aktualizacje przychodzą same.' },
        { nazwa: 'Strona projektu', adres: STRONA, opis: 'Wejście do aplikacji, design mapy, prototypu i raportu z etapu 1.' },
        { nazwa: 'System projektowy aplikacji', adres: STRONA + 'app/system/', opis: 'Kolory, kroje i komponenty.' },
      ] },
      { tytul: 'Plan treningowy, dokumenty źródłowe', pozycje: [
        { nazwa: 'Plan, wariant codzienny (brzuch)', adres: 'https://claude.ai/artifact/Gm5SgAcGebG6u4FESsh1Uu', opis: 'Dokument w Claude. Tu dopisuje się zmiany w planie codziennym.' },
        { nazwa: 'Plan podstawowy', adres: 'https://claude.ai/artifact/MopY5G3EDWWvpXR3ijgE2p', opis: 'Dokument w Claude. Plan powrotu: 3 wizyty w tygodniu.' },
      ] },
      { tytul: 'W Claude', pozycje: [
        ...(TEN_PLIK.length > 'https://claude.ai/artifact/'.length ? [{ nazwa: 'Ten plik', adres: TEN_PLIK, opis: 'Adres jest stały. Po każdym zamkniętym wątku pojawia się tu nowe wydanie.' }] : []),
        { nazwa: 'Podgląd aplikacji', adres: 'https://claude.ai/artifact/YCGt6cFX3GZwoVTAehDmjo', opis: 'Aplikacja w oknie Claude, z osobnymi danymi. Bez filmu, aparatu i pracy bez sieci.' },
        { nazwa: 'System projektowy', adres: 'https://claude.ai/artifact/Uqp6mCohTo3otDFTjVmZNp' },
        { nazwa: 'Design mapa z etapu 1', adres: 'https://claude.ai/artifact/4qKKyr4CdtWcQTZsXXLW2x', opis: '20 decyzji projektowych z wariantami.' },
      ] },
      { tytul: 'GitHub', pozycje: [
        { nazwa: 'Repozytorium', adres: REPO, opis: 'Kod, dane planu i dziennik decyzji. Publiczne.' },
        { nazwa: 'Ustawienia strony', adres: REPO + '/settings/pages', opis: 'Tu włączona jest strona projektu: gałąź gh-pages, katalog główny. Nie trzeba nic zmieniać.' },
        { nazwa: 'Ustawienia repozytorium', adres: REPO + '/settings', opis: 'Na dole, w „Danger Zone”, jest widoczność repozytorium. Zmiana na prywatne wyłączy stronę, a więc i aktualizacje aplikacji.' },
      ] },
    ],

    dostepy: `
      <p><b>Ten projekt nie ma haseł, kluczy ani tokenów.</b> Aplikacja nie ma konta ani serwera, a dane leżą tylko na telefonie.</p>
      <ul>
        <li><b>GitHub</b>: konto <code>piotrplociennik12-sketch</code>. Logowanie jest potrzebne tylko do zmiany ustawień strony. Do korzystania z aplikacji nie jest potrzebne.</li>
        <li><b>Claude</b>: ten plik, podglądy i dokumenty planu otwierają się po zalogowaniu na Twoje konto. Są prywatne, nikt poza Tobą ich nie otworzy.</li>
        <li><b>YouTube</b>: filmy w aplikacji działają bez logowania.</li>
      </ul>
      <p>Gdy pojawi się coś do logowania albo token (możliwe przy powiadomieniach w etapie 3), trafi do tego działu z opisem: do czego służy, gdzie go wkleić i jak go wymienić. Tokenów nie zapisuję w repozytorium, bo jest publiczne; ten plik jest prywatny.</p>`,

    wydania: [
      { kiedy: '22.12.2026', co: 'Pierwsze wydanie. Odpowiedź w sprawie krótkiego planu, projekt wyboru planu na dziś, dwie usterki ekranu z Twojego zrzutu, wersja 2A.3 aplikacji.' },
    ],
    stopka: 'Ten plik aktualizuję po każdym zamkniętym wątku pracy. Adres zostaje ten sam, a poprzednie wydanie zastępuje nowe.',
  };
}
