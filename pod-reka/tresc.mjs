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
// - Zrzuty ekranu robi `node tools/zrzuty-pod-reka.mjs` (do pod-reka/obrazy/); po zmianie wyglądu ekranów zrób je od nowa.
import { nazwa, wariantyRazem, nazwaWariantu, wykluczone, zNazwami, NAZWY } from '../app/js/logika/nazwy.js';
import { dodajDni, czesci } from '../app/js/logika/czas.js';
import { MIESIACE_D } from '../app/js/logika/tekst.js';
import { readFileSync } from 'node:fs';

/** Prośba do autora planu o doprecyzowanie wersji domowych (26.12.2026, po wdrożeniu jego dokumentu). Właściciel kopiuje
 *  ją z tego pliku i wkleja w rozmowie z planem. */
const PROSBA = readFileSync(new URL('./prosba-doprecyzowanie.md', import.meta.url), 'utf8').trim();

const STRONA = 'https://piotrplociennik12-sketch.github.io/si-ownia-aplikacja/';
const REPO = 'https://github.com/piotrplociennik12-sketch/si-ownia-aplikacja';
/** Adres tego pliku w Claude (prywatny artefakt właściciela). */
const TEN_PLIK = 'https://claude.ai/artifact/KLrMUQK3u4vfnPMZBuqcqw';
/** Poniedziałek tygodnia 1 planu 1–4 (decyzja z 17.12.2026; ta sama data jest domyślna w aplikacji). */
const START_TYGODNIA_1 = '2026-12-21';

export default function tresc({ plan, plan516, cwiczenia, filmy, wersja, e, obraz }) {
  const tab = (naglowki, wiersze, klasa = '') => `<div class="tab${klasa ? ' ' + klasa : ''}"><table><thead><tr>${naglowki.map((n) => `<th>${n}</th>`).join('')}</tr></thead><tbody>${wiersze.map((w) => `<tr>${w.map((k) => `<td>${k}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  const zakres = (z) => (z[0] === z[1] ? String(z[0]) : z[0] + '–' + z[1]);
  /** Bloki zamiast szerokiej tabeli: [[tytuł (HTML), [[etykieta, treść (HTML)], …]], …]. Czytelne w szerokości telefonu. */
  const karty = (pozycje) => pozycje.map(([tytul, pary]) => `<div class="blok"><h4>${tytul}</h4><dl>${pary.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl></div>`).join('');
  const DNI = [['pon', 'Pon.'], ['wt', 'Wt.'], ['sr', 'Śr.'], ['czw', 'Czw.'], ['pt', 'Pt.'], ['sob', 'Sob.'], ['nd', 'Niedz.']];
  const TRYB = { '3x': '3×', '4x': '4×', codzienny: 'Codzienny' };

  // ---------- plan 5–16 prosto z danych, z których korzysta aplikacja ----------
  // Jeden spis nazw wariantów, taki sam jak w aplikacji: plan 1–4, plan 5–16 i nazwy z dokumentu wersji domowych.
  const spis = { warianty: wariantyRazem(wariantyRazem(plan.warianty, plan516.warianty), plan.dom.warianty, true) };

  // ---------- wersje domowe sesji prosto z danych, z których korzysta aplikacja ----------
  const zOpisem = (o) => e(nazwa(o)) + (nazwaWariantu(spis, o.id, o.wariant) ? ' <span class="maly">(' + e(nazwaWariantu(spis, o.id, o.wariant)) + ')</span>' : '');
  const celDom = (o) => (o.czasSek ? zakres(o.czasSek) + ' s' : zakres(o.powt) + ' powt.') + (o.naStrone ? ' na stronę' : '') + (o.tempo ? ', każde to ' + e(o.tempo) : '');
  const poziomy = (lista) => lista.map((x, i) => (x ? i + 1 : null)).filter(Boolean).join(' i ');
  const rirDom = (o) => (o.rir ? o.rir.join(' / ') + (o.ostatnia && o.ostatnia.some(Boolean) ? '; ostatnia seria do upadku na poziomie ' + poziomy(o.ostatnia) : '') + (o.bezUpadku ? '; nigdy do upadku' : '')
    : o.rirZakres ? zakres(o.rirZakres) + ', bez upadku' : o.koniec ? e(o.koniec.replace(' < ', ' krótsze niż ')) : 'bez RIR, ćwiczenie na czas');
  const sesjaDom = (litera, tytul) => `<details class="zwin"><summary>${tytul}</summary><div class="srodek">${karty(plan.dom.sesje[litera].map((w) => [
    'Zamiast: ' + e(NAZWY[w.zamiast].toLowerCase()) + '<br>' + zOpisem(w.opcje[0]),
    [['Serie', w.serie.join(' / ')], ['Cel serii', celDom(w.opcje[0])], ['Zapas (RIR)', rirDom(w.opcje[0])],
      ['Zamiennik', zOpisem(w.opcje[1]) + (w.opcje[1].uwaga ? ', ' + e(zNazwami(w.opcje[1].uwaga)) : '')], ['Sprzęt', e(w.sprzet)]]]))}</div></details>`;
  // Filmy dobrane do ćwiczeń domowych (bez oglądania treści): wpisy z dopiskiem o źródle doboru.
  const dobrane = Object.entries(filmy).filter(([, f]) => f.zrodlo);
  const listaFilmow = (pewne) => '<ul>' + dobrane.filter(([, f]) => (f.pewnosc === 'wysoka') === pewne).map(([k, f]) => {
    const [id, wariant] = k.split(':');
    return `<li><b>${e(nazwa({ id, wariant }))}</b>: <a href="https://youtu.be/${f.videoId}">${e(f.title)}</a>, kanał ${e(f.kanal)}${f.short ? ' (krótki film)' : ''}</li>`;
  }).join('') + '</ul>';
  const filmyDomowe = `<p><b>Tytuł i kanał pasują do ćwiczenia (${dobrane.filter(([, f]) => f.pewnosc === 'wysoka').length}):</b></p>${listaFilmow(true)}
    <p><b>Ruch pasuje, ale mam wątpliwość co do sprzętu, kanału albo długości (${dobrane.filter(([, f]) => f.pewnosc !== 'wysoka').length}):</b></p>${listaFilmow(false)}`;
  const wariant = (w) => e(nazwa(w)) + (nazwaWariantu(spis, w.id, w.wariant) ? ' <span class="maly">(' + e(nazwaWariantu(spis, w.id, w.wariant)) + ')</span>' : '');
  const tryby = tab(['Tryb', ...DNI.map((d) => d[1])], Object.entries(plan516.modes).map(([k, m]) => [TRYB[k], ...DNI.map((d) => m.dni[d[0]] || '–')]), 'ciasna');
  const bloki = tab(['Blok', 'Tygodnie', 'Deload', 'Co się zmienia'], plan516.blocks.map((b) => ['Blok ' + b.nr, zakres(b.tygodnie), 'tydzień ' + b.deload, e(b.zmiana)]));
  const sesje = Object.values(plan516.sessions).map((s) => `<div class="blok"><h4>${e(s.nazwa)}: ${e(s.akcent)}</h4><dl>
      <dt>Czas</dt><dd>siłownia ${zakres(s.czasMin.silownia)} min, dom ${zakres(s.czasMin.dom)} min</dd>
      <dt>Po kolei</dt><dd>${s.pozycje.map((p) => e(plan516.slots[p.slot].nazwa.toLowerCase())).join(', ')}</dd></dl></div>`).join('');
  const sloty = tab(['Slot', 'Na siłowni, w kolejności z planu', 'W domu'], Object.values(plan516.slots).map((s) => [e(s.nazwa), s.silownia.filter((w) => !wykluczone(w.id)).map(wariant).join('; '), s.dom.filter((w) => !wykluczone(w.id)).map(wariant).join('; ')]));
  const rirKat = (c) => (c.rirTxt ? c.rirTxt.map((r, i) => r + (c.ostatniaSeria && c.ostatniaSeria[i] ? ' (ostatnia seria ' + c.ostatniaSeria[i] + ')' : '')).join(' / ') : 'bez RIR');
  const powtKat = (c) => (c.powt ? zakres(c.powt) : Object.entries(c.wg).map(([id, w]) => e(nazwa({ id })) + ': ' + (w.czasSek ? zakres(w.czasSek) + ' s' : zakres(w.powt) + (w.naStrone ? ' na stronę' : ''))).join('; '));
  const przerwaKat = (c) => (c.przerwaSek[1] >= 120 ? zakres(c.przerwaSek.map((s) => s / 60)) + ' min' : zakres(c.przerwaSek) + ' s');
  const kategorie = plan516.blocks.map((b) => `<details class="zwin"><summary>Blok ${b.nr} (tygodnie ${zakres(b.tygodnie)})</summary><div class="srodek">${
    tab(['Kategoria', 'Serie w tyg. 1 / 2 / 3 / deload', 'Powtórzenia', 'RIR w tyg. 1 / 2 / 3 / deload', 'Przerwa'], Object.values(plan516.categories[String(b.nr)]).map((c) => [e(c.opis), c.serie.join(' / '), powtKat(c), rirKat(c), przerwaKat(c)]))}</div></details>`).join('');
  const biblioteka = tab(['Nr', 'Ćwiczenie', 'Gdzie w planie'], cwiczenia.map((c) => [c.id, e(c.name) + (wykluczone(c.id) ? ' <span class="maly">(wyłączone na Twoją prośbę)</span>' : ''), e(c.place.replace(/\.$/, ''))]));
  // Kalendarzowy początek tygodnia 5: cztery tygodnie po starcie planu 1–4. To podpowiedź, nie ustawienie.
  const t5 = czesci(dodajDni(START_TYGODNIA_1, 28)), tydzien5 = t5.dzien + ' ' + MIESIACE_D[t5.miesiac - 1] + ' ' + t5.rok;

  const ZALOZENIA = [
    ['Z1', 'Ocena poranna w planie 5–16 działa jak w planach 1–4.', 'potwierdziłeś 23.12'],
    ['Z2', 'Wersja skrócona w planie 5–16: bieżnia (w domu walking pad) 15–20 min i 1 seria pierwszego ćwiczenia brzucha.', 'definicja z planu 1–4'],
    ['Z3', 'Dzień bez sesji w planie 5–16: opcjonalny walking pad 20–40 min, 4–5,5 km/h.', 'plan mówi tylko „walking pad opcjonalnie”'],
    ['Z4', 'Dead bug w kategorii stabilizacji: 8–10 powtórzeń na stronę.', 'tabela kategorii podaje tylko Pallof press i deskę bokiem'],
    ['Z5', 'Zakres powtórzeń w domu: od dolnej granicy kategorii (nie mniej niż 8) do 30. Ten sam zakres ma wariant domowy bez ciężaru (pompki, odwrotne spięcia) wzięty na siłowni.', 'potwierdziłeś 23.12'],
    ['Z6', 'Sesja C w domu bierze inne warianty niż sesja A tam, gdzie slot ma dwa.', 'potwierdziłeś 23.12'],
    ['Z7', 'Po tygodniu 16 aplikacja mówi, że plan jest ukończony, i powtarza blok 3 w tym samym rytmie: trzy tygodnie robocze i deload.', 'plan po tygodniu 16 jest otwarty'],
    ['Z8', 'Tydzień planu 5–16 jest ukończony od 2 sesji rdzenia, zrobionych w domu albo na siłowni.', '„tydzień minimalny” z planu'],
    ['Z9', 'Przypomnienie o powolnym wstawaniu także po nowych ćwiczeniach w leżeniu i w podporze; marsz na koniec bieżni w wizytach L.', 'zasady bezpieczeństwa z planów 1–4'],
    ['Z10', 'Superseria: 60 s przerwy po serii bicepsa, 90 s po serii tricepsa.', 'potwierdziłeś 23.12'],
    ['Z11', 'Dane planu 5–16 powstały z dokumentu, bo pliku JSON wspomnianego w dokumencie nie było wśród przysłanych. Zgodność sprawdzają tabele objętości z dokumentu: 3 tryby, 12 tygodni, 11 partii.', 'brak pliku'],
    ['Z12', 'Blok 3, tydzień 3, ćwiczenia izolowane i brzuch: serie przed ostatnią mają RIR 1, ostatnia 0–1. Przy ćwiczeniu stoi warunek z planu (tylko na maszynie lub z bezpiecznym odłożeniem ciężaru); w wersji skróconej dopisku nie ma.', 'tabela podaje tylko „0–1 w ostatniej serii”'],
    ['Z13', 'Nieaktualne od 26.12: wizyta L ma w domu wersję domową z dokumentu autora planu (Z121–Z140). Wcześniej: walking pad 20–40 min i dead bug, 1 seria, 2 serie od poziomu 3.', 'potwierdziłeś 23.12; zastąpione dokumentem autora planu'],
    ['Z14', 'Siatka: sesja rdzenia zrobiona dzień później, w dniu bez sesji, nie zostawia dnia opuszczonego.', 'plan pozwala przesuwać dni sesji'],
    ['Z15', 'Dzień po ciężkiej sesji zrobionej dzień wcześniej dostaje lekką wizytę albo dodatek z poprzedniego dnia. Możesz ją sam zamienić na dzień bez sesji albo na kolejną ciężką sesję („Inny plan na dziś”).', 'potwierdziłeś 23.12 i poprosiłeś o ręczną zmianę; ciężka sesja doszła 24.12'],
    ['Z16', 'Nieaktualne od 26.12: sesja z ćwiczeniami zrobiona w domu ma kratkę wizyty (Z107), a do kolejki liczy się domowa wersja sesji A albo B (Z121). Wcześniej: stan „dom, walking pad” i miejsce w kolejce dla „Dom D”.', 'tak działał „Dom D” do 26.12'],
    ['Z17', 'Zamiana wariantu działa na bieżącą wizytę; stały wariant ustawia przełącznik.', 'potwierdziłeś 23.12'],
    ['Z18', 'Rezerwa wersji skróconej: 2 dni w tygodniu liczonym od poniedziałku; wersja skrócona z reguły oceny porannej jej nie zużywa.', 'plan etapu 2 podaje samą liczbę'],
    ['Z19', 'Nieaktualne od 24.12: sesję rdzenia możesz wybrać każdego dnia, także dzień po poprzedniej (Z63–Z67). Wcześniej było to możliwe tylko wtedy, gdy ani wczoraj, ani dziś jej nie było.', 'Twoja decyzja z 24.12 zmienia regułę z planu'],
    ['Z20', 'Seria rozgrzewkowa w planie 5–16: przed pierwszym ćwiczeniem sesji oraz pierwszym ćwiczeniem klatki, pleców i nóg.', 'tak jak w planach 1–4'],
    ['Z21', 'Czas wizyty to środek przedziału z planu (osobno siłownia i dom), potem średnia z Twoich wizyt. Tydzień deload nie skraca tego szacunku.', 'tak jak w planach 1–4'],
    ['Z22', 'W sesji C bok barków i triceps mają to samo ćwiczenie co w sesji A. Wznosy na wyciągu jedną ręką są alternatywą pod „Zajęta?”.', 'potwierdziłeś 23.12'],
    ['Z23', 'Slot „plecy – wiosłowanie” ma na siłowni oba ustawienia karty T04: maszynę i wyciąg dolny.', 'dokument wymienia „T04”, a karta opisuje oba ustawienia'],
    ['Z24', 'Zmiana trybu tygodnia działa od dnia zmiany; wcześniejsze dni zostają przy trybie, który wtedy obowiązywał.', 'plan: zmiana trybu od dowolnego tygodnia, reszta zostaje'],
    ['Z25', 'Plan 5–16 włączony ponownie z nową datą zaczyna kolejkę od sesji A.', 'próba planu nie powinna przestawiać jego pierwszego tygodnia'],
    ['Z26', 'Kolejka A, B, C jest ciągła między tygodniami; „tydzień minimalny” (dwie sesje rdzenia) to próg ukończenia tygodnia, a nie zerowanie kolejki.', 'dokument zawiera obie reguły'],
    ['Z27', '„Zrób później” na ćwiczeniu z superserii wyłącza naprzemienność do końca wizyty: biceps i triceps idą wtedy zwykłymi seriami z przerwą 90 s.', 'inaczej aplikacja po każdej serii odsyłałaby do zajętego sprzętu'],
    ['Z28', 'Plan 5–16 jest w aplikacji, choć jego dokument ma status „propozycja do akceptacji”. Nie działa, dopóki nie ustawisz daty i trybu; status widać w Ustawieniach.', 'Twoje polecenie: najpierw przetrawić, potem budować'],
    ['Z29', 'Dipy z asystą są wyłączone w całej aplikacji, nie tylko w sesji C: nie ma ich wśród zamienników, wśród ćwiczeń na triceps w planie 5–16 ani na liście ćwiczeń. Zamiennikiem prostowania ramion na wyciągu jest prostowanie ramienia nad głową z hantlem.', 'Twoje „żadnych asyst” i „Dodaj hantel”; to, że wyłączenie dotyczy obu planów i listy ćwiczeń, jest moim wyborem'],
    ['Z30', 'Dzień bez sesji wybrany ręcznie jest w karcie Regularność dniem wolnym, a nie opuszczonym, i nie wchodzi do licznika tygodnia. Lekka wizyta z poprzedniego dnia wtedy przepada.', 'plan nie każe nadrabiać opuszczonej lekkiej wizyty'],
    ['Z31', 'Ekran powrotu pojawia się, gdy bezpośrednio przed dzisiejszym dniem wypadły co najmniej dwie wizyty z rzędu. Dni wolne z planu się nie liczą. Po jednym opuszczonym dniu ekranu nie ma. W trybach 3× i 4× planu 5–16 oznacza to dwie opuszczone sesje, czyli nawet około sześciu dni.', 'Twój zarys: „opuściłem już dwa dni”; ta sama granica co w passie'],
    ['Z32', 'Ekran powrotu pokazuje się raz dziennie. Po dotknięciu przycisku wraca dopiero następnego dnia, jeśli wizyty nadal nie było.', 'jeden wyraźny gest zamiast bramki przy każdym otwarciu'],
    ['Z33', 'Przycisk na ekranie powrotu od razu zaczyna wizytę, gdy minęła godzina, o której zwykle jesteś na siłowni (wyjście plus dojście). Wcześniej prowadzi na ekran Dziś. Na Dziś prowadzi też w dniu wolnym, w dniu z samym opcjonalnym walking padem i wtedy, gdy ocena poranna pozwala odpocząć. Napis na przycisku mówi, co się stanie. O ocenę poranną przycisk nie pyta.', 'Twoja decyzja o ekranie powrotu; start wizyty uruchamia stoper bieżni, więc nie może ruszyć w domu; jedno dotknięcie do wizyty potwierdziłeś 26.12'],
    ['Z34', 'Wizyta po jednym opuszczonym dniu dostaje znacznik powrotu na kratce. Osobna linia „Powrót po przerwie” w podsumowaniu pojawia się od dwóch opuszczonych dni i podaje, ile dni kalendarzowych byłeś bez wizyty. Pierwsza kratka w siatce nie jest powrotem.', 'w planie codziennym pojedynczy dzień wypada często i zasłaniałby dowód postępu'],
    ['Z35', 'Po przerwie kafel passy nie pokazuje zera. Stoi w nim liczba zaliczonych dni od początku, która nie maleje, i zdanie, że nowa passa zaczyna się od najbliższej wizyty. Nigdzie nie ma komunikatu o stracie.', 'wniosek z badań etapu 1: nie eksponować zerwania ani zera'],
    ['Z36', 'Tydzień jest ukończony: w planie codziennym od 5 zaliczonych dni, w tym 2 ciężkich sesji; w podstawowym od 2 ciężkich sesji. Ciężka sesja liczy się, gdy zrobiłeś ją w całości albo co najmniej w połowie. Tydzień liczy się od chwili spełnienia progu, także bieżący. Wiersz rozruchu się nie liczy.', 'progi to Twoje decyzje z 15 i 18 grudnia; moment zaliczenia i rozruch to mój wybór'],
    ['Z37', 'Siatka ma wiersz rozruchu („0”) i tygodnie 1–12 liczone kalendarzowo od startu planu. Po tygodniu 12 zaczyna się następna siatka, z tygodniami 13–24. Dni rozruchu liczą się do passy tak samo jak pozostałe.', 'cel 12 tygodni to pełna siatka, a plan sięga tygodnia 16'],
    ['Z38', 'Uzupełniany dzień może dostać jeden z czterech stanów: pełna wizyta, wersja skrócona, walking pad, wizyty nie było. Uzupełnić można dni sprzed aplikacji i dni bez zapisu, do 28 dni wstecz i nie dalej niż do tygodnia rozruchu. Wpis liczy się do siatki, passy, licznika tygodnia i tygodni ukończonych. Nie zmienia kolejki sesji, poziomu planu ani podpowiedzi ciężaru.', 'Twoja decyzja z 17 grudnia podaje trzy stany; „dom” dochodzi, bo siatka go rozróżnia'],
    ['Z39', 'Dowody postępu w karcie Regularność: przyrost ciężaru od pierwszej wizyty w czterech ćwiczeniach z Twojej decyzji (pokazany, gdy są co najmniej dwie wizyty z ciężarem w kilogramach i ciężar wzrósł), tygodnie ukończone i zaliczone dni od początku.', 'Twoja decyzja z 15 grudnia o celach w aplikacji'],
    ['Z40', 'Zmiana wariantu planu albo planu 5–16 w Ustawieniach działa od dnia zmiany. Wcześniejsze dni zostają w siatce takie, jakie były. Wyjątek: przesunięcie poniedziałku tygodnia 1 przenumerowuje tygodnie, więc tydzień, który stał się rozruchem, przestaje liczyć się do tygodni ukończonych.', 'ustalenie z przeglądu kodu: jedno dotknięcie w Ustawieniach nie może przepisać historii'],
    ['Z41', 'Ekran powrotu mówi „nie odbyła się” o każdym dniu z planu, którego aplikacja nie ma zapisanego. Jeśli trenowałeś bez telefonu, uzupełnij ten dzień, a zniknie z przerwy. Podczas dłuższej nieobecności ekran wraca codziennie, raz dziennie.', 'aplikacja wie tylko o tym, co zapisała albo co uzupełniłeś'],
    ['Z42', 'Dzień, w którym odpoczywasz zgodnie z regułą oceny porannej, może dostać znacznik powrotu, jeśli dzień wcześniej wizyta wypadła. „Ostatnia wizyta” na ekranie powrotu to zawsze dzień z wizytą, nie dzień odpoczynku.', 'odpoczynek potwierdzony w aplikacji jest powrotem do planu, ale nie jest wizytą'],
    ['Z43', 'Przycisk „Zaplanuj dzień wolny” jest w karcie Regularność, nie na ekranie Dziś. Arkusz pokazuje dziś i 13 kolejnych dni.', 'Twoje „jako formę przycisku”; odpuszczenie treningu nie powinno być o jedno dotknięcie od startu wizyty'],
    ['Z44', 'Limit 3 dni wolnych w tygodniu liczonym od poniedziałku. Zaznaczyć można tylko dziś i dni przyszłe, tylko dzień, na który plan przewiduje wizytę, i tylko dzień bez zapisu. Dzisiejszy dzień da się zaznaczyć o każdej porze, dopóki nie ma w nim wizyty.', 'propozycja, którą zaakceptowałeś; pora zaznaczania dzisiejszego dnia to mój wybór'],
    ['Z45', 'Dzień wolny ma w siatce własną kratkę ze znakiem pauzy, inną niż „wolne z planu”. Widać dzięki temu, ile dni wolnych sam wziąłeś.', 'zasada projektu: stan nie samym kolorem'],
    ['Z46', 'Wizyta zrobiona w dniu wolnym liczy się normalnie, a taki dzień nie zużywa limitu. Wizyta dopiero zaczęta miejsca nie zwalnia.', 'wizyta jest faktem, zaznaczenie zamiarem'],
    ['Z47', 'Dni wolne nie obniżają progu tygodnia ukończonego ani nie dają awansu poziomu planu. Arkusz mówi wprost, kiedy zaznaczone dni sprawiają, że tydzień nie będzie ukończony.', 'Twoja decyzja z 23 grudnia: próg tygodnia zostaje'],
    ['Z48', 'W dniu wolnym ekran powrotu się nie pojawia, a ekran Dziś pokazuje plan jak zwykle, z jednym zdaniem o dniu wolnym. To zdanie nie jest przyciskiem.', 'w dniu, który sam wyłączyłeś, aplikacja nie powinna namawiać do powrotu'],
    ['Z49', 'Kolejka sesji stoi w miejscu: ciężka sesja z dnia wolnego jest następna w kolejności, tak jak po dniu opuszczonym.', 'reguła planu o kolejności ciężkich sesji'],
    ['Z50', 'Dzień wolny, który minął, da się uzupełnić wizytą, ale nie pozycją „Nie było”: dzień wolny mówi to samo, a taki wpis robiłby z niego dzień opuszczony.', 'zaznaczenie nie może blokować prawdziwego zapisu; ustalenie z przeglądu kodu'],
    ['Z51', 'Limit liczy się osobno w każdym tygodniu, więc na przełomie dwóch tygodni da się zaznaczyć do sześciu dni z rzędu (3 + 3).', 'wynika z zasady „najwyżej 3 w tygodniu”'],
    ['Z52', 'Ramka z nowościami stoi w karcie Regularność, a nie na ekranie Dziś, żeby nie spychać głównego przycisku ani filmu pierwszego ćwiczenia.', 'film jednym dotknięciem to jedno z głównych założeń aplikacji'],
    ['Z53', 'Do arkusza „Poziom planu” prowadzą: data i tydzień na górze ekranu Dziś oraz wiersz w karcie Regularność. Na ekranie Dziś nie ma nowego baneru.', 'ekran Dziś ma zostać bez dodatków, które spychają film pierwszego ćwiczenia'],
    ['Z54', 'Wyjaśnienie poziomu dotyczy planu na tygodnie 1–4. Plan 5–16 ma bloki, nie poziomy, więc tam nagłówek zostaje zwykłym tekstem.', 'dokument planu 5–16'],
    ['Z55', 'Do awansu liczą się ciężkie sesje zrobione w całości i zapisane w aplikacji. Sesja przerwana i wpis wsteczny się nie liczą. To reguła sprzed tej wersji; teraz jest wypisana w arkuszu.', 'potwierdziłeś 26.12: zostaje jak jest'],
    ['Z56', 'Zdanie po wizycie mówi „komplet ciężkich sesji to warunek awansu”, a nie obiecuje awansu. Awans zależy jeszcze od objawów po wysiłku, a aplikacja nie powinna zachęcać do ich pomijania.', 'ton: bez obietnic bez pokrycia; reguła bezpieczeństwa z planu'],
    ['Z57', 'Przywrócenie zastępuje wszystkie dane w telefonie zawartością pliku. Kopii i telefonu nie da się połączyć.', 'dwie różne historie wizyt nie mają jednoznacznego wyniku łączenia'],
    ['Z58', 'Arkusz liczy dokładnie te wpisy z telefonu, których w kopii nie ma albo które się od niej różnią, wymienia też zmienione ustawienia (dni wolne, plan, zdanie celu) i wymaga osobnej zgody, zanim to zniknie.', 'najgroźniejsza pomyłka to wczytanie starego pliku; ustawienia doszły po przeglądzie kodu'],
    ['Z59', 'Zdjęcia maszyn wracają, gdy kopia je zawiera. Gdy nie zawiera, zdjęcia w telefonie zostają, a karta maszyny bez zdjęcia nie udaje, że je ma.', 'pusta ramka zamiast zdjęcia wprowadzałaby w błąd'],
    ['Z60', 'Po przywróceniu aplikacja wczytuje się od nowa, a „Ostatnia kopia” pokazuje datę wczytanego pliku.', 'każdy ekran liczy się wtedy z tego, co naprawdę jest w telefonie'],
    ['Z61', 'Przywracanie jest wyłączone w trakcie wizyty i w podglądzie w aplikacji Claude.', 'wizyta w toku zapisuje serie'],
    ['Z62', 'Przypomnienie o kopii stoi tylko na ekranie po wizycie i pojawia się po 7 dniach bez kopii.', 'po wizycie telefon jest w ręku; ekran Dziś zostaje czysty'],
    ['Z63', 'Ciężka sesja jest na liście „Co robisz” każdego dnia, w którym plan z kalendarza sam nie jest pełną ciężką sesją: w dniu lekkim, w dniu z walking padem, w dniu wolnym z planu, dzień po ciężkiej sesji i w zaplanowanym dniu wolnym.', 'Twoje „niezależnie od dnia”'],
    ['Z64', 'Jest to zawsze następna sesja z kolejki (teraz A albo B, w planie 5–16 A, B albo C), z seriami i zapasem powtórzeń bieżącego poziomu. W domu to ta sama sesja w wersji domowej (od 26.12; wcześniej „Dom D”), a w planie 5–16 warianty domowe. Kolejka idzie po niej dalej jak po każdej sesji.', 'kolejka jest w planie jedynym źródłem następnej sesji'],
    ['Z65', 'Ocena poranna nie zmienia sesji, którą wybrałeś sam, także wtedy, gdy zaznaczysz objawy po wysiłku. Zapis wizyty pamięta, że sesja była z wyboru i co tego dnia wynikało z oceny, żeby dało się później sprawdzić, jak takie dni się kończyły.', 'Twoje „to ma być normalny, standardowy dzień ciężki”'],
    ['Z66', 'W dniu ciężkim, w którym ocena poranna zmniejsza albo skraca plan z kalendarza, na liście jest ta sama sesja z dopiskiem „w całości”.', 'Twoje „nie chcę widzieć kolejnej okrojonej wersji”'],
    ['Z67', 'Dzień po ciężkiej sesji zrobionej dzień przed terminem aplikacja domyślnie pokazuje to, co kalendarz miał poprzedniego dnia (wizytę lekką, walking pad albo dzień wolny). Ciężką możesz wtedy wybrać tak samo. Skutek uboczny: po sesji dołożonej w niedzielę poniedziałek jest domyślnie lekki.', 'sesja została przesunięta, nie dołożona; dwa ciężkie dni pod rząd są tylko z Twojego wyboru; tak już działał plan 5–16'],
    ['Z68', 'Sesja z wyboru liczy się do awansu poziomu i do tygodnia ukończonego jak każda ciężka sesja. Reguły awansu się nie zmieniły.', 'bez zmian w regułach, o które nie prosiłeś'],
    ['Z69', 'Arkusz „Poziom planu” rozróżnia sesje, które wypadają z kalendarza, i dni, w które ciężką sesję możesz jeszcze wybrać. „Kompletu już nie będzie” pojawia się dopiero, gdy do niedzieli zabraknie dni, licząc także dni zaplanowane jako wolne.', 'wcześniejsze zdanie byłoby teraz nieprawdą'],
    ['Z70', 'Zdanie w arkuszu dni wolnych o tym, że tydzień nie będzie ukończony, liczy każdy otwarty dzień jako możliwy dzień ciężkiej sesji.', 'to samo co Z69'],
    ['Z71', 'Bez zmian zostały: limit wersji skróconej (2 w tygodniu), pozycja „Dzień bez sesji” i jedna wizyta dziennie. W dniu ciężkim nie ma na liście wizyty lekkiej.', 'poza zakresem Twojego zgłoszenia; napisz, jeśli ma dojść'],
    ['Z72', 'Dzień zaplanowany jako wolny nie zamyka kompletu tygodnia ostatecznie. Gdy komplet jest możliwy tylko z treningiem w takim dniu, arkusz „Poziom planu” mówi to wprost i wymienia zaplanowane dni wolne.', 'wizyta w dniu wolnym liczy się normalnie; poprawka po przeglądzie kodu'],
    ['Z73', 'Check-in należy do tygodnia od poniedziałku do niedzieli. Zmiana daty startu planu nie przestawia zapisanych check-inów.', 'check-in opisuje tydzień kalendarzowy'],
    ['Z74', 'Check-in jest „do zrobienia” w niedzielę, a potem jeszcze od poniedziałku do środy za miniony tydzień. Tydzień rozruchu i tygodnie sprzed instalacji aplikacji nie przypominają.', 'plan podaje niedzielę; trzy dni zapasu na poranny pomiar to mój wybór'],
    ['Z75', 'O check-inie przypominają: kropka przy karcie „Postęp”, ramka na górze tej karty, linia po zakończonej wizycie i odnośnik obok „Gotowe” przy porannej ocenie. Ekran Dziś w zwykłym stanie się nie zmienia.', 'ekran Dziś ma zostać bez dodatków, które spychają główny przycisk'],
    ['Z76', 'Pola: talia (40–200 cm), ramię (15–70 cm), klatka (50–200 cm), z dokładnością do jednego miejsca po przecinku, przełącznik zdjęć i uwagi do 500 znaków. Wszystkie nieobowiązkowe; pusty check-in też się zapisuje.', 'lepszy check-in niepełny niż żaden; zakresy mają tylko wyłapać pomyłkę'],
    ['Z77', 'Ramię i klatka wypadają, gdy nie było ich nigdy albo od ostatniego pomiaru minęły co najmniej 4 tygodnie. Talia w planie podstawowym co 2 tygodnie. Pola da się wypełnić także wcześniej.', 'Twoja decyzja z 15 grudnia i dokumenty planu'],
    ['Z78', 'Liczby tygodnia (średnia masy, zaliczone dni, ciężkie sesje, najwyższa ocena, dni z objawami) liczą się przy każdym otwarciu z tego, co jest w telefonie. Wynik spięć brzucha pochodzi ze sprzętu z ciężkiej sesji (u Ciebie maszyna); gdy w danym tygodniu jej nie było, z wyciągu.', 'Twoje założenie z 15 grudnia: masa przy ocenie porannej, resztę liczy check-in'],
    ['Z79', 'Z listy da się otworzyć każdy tydzień planu od instalacji aplikacji (do 16 wstecz) i każdy tydzień z zapisanym check-inem: do zrobienia, do zmiany, do usunięcia. Bieżący tydzień także przed niedzielą; arkusz mówi wtedy, że tydzień jeszcze trwa.', 'pomyłkę ma się dać poprawić; bez okrojonych wersji'],
    ['Z80', 'Gdy telefon nie pozwoli aplikacji użyć schowka, tekst check-inu albo przeglądu otwiera się w arkuszu do zaznaczenia ręcznie.', 'schowek bywa niedostępny; na Twoim iPhonie tego nie sprawdziłem'],
    ['Z81', 'Po zapisaniu check-inu ramka przypomina o kopii danych, jeśli nie było jej od 7 dni.', 'plan etapu 2: przypomnienie o kopii przy check-inie'],
    ['Z82', 'Jeden przełącznik zakresu dla wszystkich wykresów: 4 tygodnie, 12 tygodni, całość. Domyślnie 12. Pojawia się razem z pierwszymi danymi.', 'jeden zakres zamiast osobnego przy każdym wykresie'],
    ['Z83', 'Wykres ćwiczenia to dwa pola o wspólnej osi czasu: ciężar (albo numer otworu) i powtórzenia średnio na serię, z pasmem obecnego zakresu z planu. Wykres idzie po sprzęcie z ciężkiej sesji; ćwiczenie, którego w ciężkich sesjach nie ma, po sprzęcie z największą liczbą wizyt. Wizyty zapisane w innej jednostce niż ostatnia są pominięte i policzone w podpisie. RIR jest przy wyniku i w tabeli.', 'ciężar i powtórzenia na jednej osi wprowadzałyby w błąd; postęp niesie ciężka sesja'],
    ['Z84', 'Wykres pojawia się od dwóch punktów; wcześniej stoi liczba i zdanie, kiedy wykres będzie. Każdy wykres ma tabelę z liczbami. Odczyt nad wykresem pokazuje ostatni punkt albo punkt wybrany dotknięciem.', 'liczby nie mogą zależeć od trafienia palcem w punkt'],
    ['Z85', 'Oś masy i obwodów ma co najmniej 4 kg albo 4 cm rozpiętości, więc zmiana o pół kilograma nie wygląda jak przepaść.', 'mój wybór; mała zmiana nie powinna wypełniać całej wysokości wykresu'],
    ['Z86', 'Dzień z objawami po wysiłku ma na wykresie oceny romb w osobnym pasie pod wykresem i legendę. Linie bazy i progów mają podpisy.', 'romb przy zerze wyglądałby jak ocena 0; stan nie samym kolorem'],
    ['Z87', '„Serie na partię” pokazuje bieżący albo poprzedni tydzień na tle planu tygodnia: ciężkie sesje po kolei z kolejki i wizyty lekkie z kalendarza (w planie podstawowym także wtorkowa sesja w domu od trzeciego poziomu), bez pozycji opcjonalnych. Ciężka sesja dołożona z własnego wyboru nie podnosi planu, więc zrobionych serii może być więcej niż planowych.', 'specyfikacja: słupki względem planu'],
    ['Z88', 'Dodatek ode mnie, ponad plan tej części: każde ćwiczenie ma wykres historii. Dotknij wiersza na liście „Ostatni wynik w każdym ćwiczeniu”.', 'uznałem, że wykres tylko dla czterech ćwiczeń byłby wersją okrojoną; jeśli wolisz bez tego, napisz'],
    ['Z89', 'Przegląd kończy się na ostatnim zakończonym tygodniu, a w niedzielę na bieżącym. Nie sięga przed tydzień 1 ani przed instalację aplikacji; gdy okres jest krótszy, arkusz to mówi. Po starcie planu 5–16 przegląd zostaje i pokazuje ostatnie tygodnie planu 1–4.', 'przegląd robi się razem z check-inem'],
    ['Z90', 'Aplikacja sama sprawdza tylko dwie reguły przeglądu: objawy po wysiłku co najmniej raz i za mało zaliczonych dni (w planie podstawowym: ciężkich sesji) przez dwa tygodnie z rzędu. Pisze „nierozstrzygnięte”, gdy liczby nie pozwalają tego uczciwie ocenić: rozstrzyga dzisiejszy dzień, w okresie zmienił się wariant planu albo tydzień ma dni sprzed instalacji aplikacji. Reguły o masie, talii i o tym, czy ciężary rosną, oceniasz sam.', 'dokument planu: aplikacja pokazuje reguły i dane do decyzji; 26.12 potwierdziłeś, że reguła o talii zostaje do Twojej oceny'],
    ['Z91', 'Przy regule o objawach stoi zdanie o tym, co aplikacja robi po objawach sama: wizyty lekkie skrócone przez 4 dni i powtórka poziomu.', 'reguła z dokumentu mówi „przez tydzień”; to dwie różne rzeczy i nie wolno ich pomylić'],
    ['Z92', 'Reguła o spadającej masie ma w aplikacji brzmienie krótsze o jedno słowo niż w Twoim dokumencie: „Masa spada”. Jeśli wolisz dokładne brzmienie z dokumentu, napisz.', 'kod aplikacji i ten opis leżą w publicznym miejscu, a pominięte słowo mówi o Twojej historii'],
    ['Z93', 'Reguły przeglądu po 2 i 4 tygodniach dotyczą tylko planu na tygodnie 1–4. Wykresy opisane w planie 5–16 (ciężar osobno dla domu i siłowni, porównanie końca bloków) czekają na jego start.', 'dokument planu 5–16 nie ma reguł takiego przeglądu'],
    ['Z94', 'Arkusz nie mówi, jak mierzyć ramię i klatkę; podpowiada tylko, żeby mierzyć zawsze tak samo.', 'dokumenty planu tego nie opisują; pytam o to w dziale „Informacje od Ciebie”'],
    ['Z95', 'Liczby tygodnia mówią, gdy nie są ostateczne. W niedzielę przed zapisaną wizytą arkusz pisze „Dzisiejszy dzień jest jeszcze otwarty”, a tekst do skopiowania ma dopisek „przed dzisiejszą wizytą”. Przegląd dopisuje wtedy przy bieżącym tygodniu „dzisiejszy dzień jeszcze otwarty”.', 'trenujesz wieczorem, a check-in bywa robiony rano; poprawka po przeglądzie kodu'],
    ['Z96', 'Check-in i przegląd nie liczą dni sprzed instalacji aplikacji, których nie uzupełniłeś, i mówią, od którego dnia liczą. Karta Regularność trzyma je w swoim liczniku, bo tam da się je uzupełnić; po uzupełnieniu liczby są wszędzie takie same.', 'aplikacja nie wie, co działo się przed instalacją; poprawka po przeglądzie kodu'],
    ['Z97', 'Ciężka sesja liczy się w check-inie i w przeglądzie, gdy zrobiłeś ją co najmniej w połowie albo dopisałeś wstecznie jako pełną wizytę w dniu ciężkim. To ta sama miara co „tydzień ukończony” w karcie Regularność. Awans poziomu liczy się osobno i ostrzej.', 'check-in mówi o obecności, nie o awansie; poprawka po przeglądzie kodu'],
    ['Z98', 'Numer tygodnia w check-inie jest taki sam jak na ekranie Dziś. W planie 5–16 ciężkie sesje nazywają się w nim sesjami rdzenia.', 'jedna rzecz ma jedną nazwę'],
    ['Z99', 'Arkusz check-inu ma dwa przyciski: „Zapisz check-in” i „Zapisz i skopiuj do rozmowy”.', 'check-in zrobiony po czasie też ma się dać od razu wkleić w rozmowę; poprawka po przeglądzie kodu'],
    ['Z100', 'Niezapisany wpis w arkuszu check-inu wraca przy następnym otwarciu, także po ponownym uruchomieniu aplikacji. Arkusz mówi, że wpisy wróciły, i ma przycisk „Odrzuć”. Taki szkic jest jeden i nie trafia do kopii danych.', 'arkusz zamyka dotknięcie tła, a telefon potrafi przeładować aplikację po powrocie z galerii zdjęć'],
    ['Z101', 'Wykres ramienia i klatki nie zależy od przełącznika zakresu: zawsze idzie od pierwszego pomiaru.', 'pomiar jest co 4 tygodnie, więc w czterech tygodniach zmieściłby się jeden punkt'],
    ['Z102', 'Gdyby reguły check-inu miały błąd, przypomnienie po prostu się nie pokaże, a reszta aplikacji działa dalej. Opis błędu trafia do Ustawień.', 'dolny pasek jest na każdym ekranie, także na ekranie Dziś; poprawka po przeglądzie kodu'],
    ['Z103', 'Przełącznik „Gdzie trenujesz” jest w Ustawieniach, nie na ekranie Dziś. Zmiana działa od dziś; wcześniejsze dni zostają w siatce tak, jak były.', 'ekran Dziś ma zostać bez dodatkowych decyzji'],
    ['Z104', 'Wybór miejsca w „Inny plan na dziś” dotyczy tylko jednego dnia. Następnego dnia wraca miejsce z Ustawień.', 'arkusz mówi to od początku'],
    ['Z105', 'W domu godzina z Ustawień jest godziną startu treningu (domyślnie 21:50, czyli dawna godzina wyjścia). Dojście nie jest doliczane.', 'Twoje „pasuje” z 26.12; godzinę zmienisz w Ustawieniach'],
    ['Z106', 'Lista rzeczy przed startem w domu: woda, słuchawki, ręcznik, sprzęt. Bez torby.', 'dopuściłeś kilka minut przygotowania sprzętu'],
    ['Z107', 'Kratkę wizyty (pełna, niepełna, skrócona) dostaje każda sesja z ćwiczeniami zrobiona w domu, także ta zapisana przed tą zmianą. Własną kratkę mają sam walking pad i starsze zapisy lekkiego zamiennika „walking pad i dead bug”, którego aplikacja już nie proponuje.', 'Twoja decyzja z 26.12'],
    ['Z108', 'W uzupełnianiu dni czwarty przycisk nazywa się „Walking pad” i nie liczy się jak ciężka sesja. Trening w domu zrobiony bez telefonu wpisujesz jako „Pełna” albo „Skrócona”.', 'wynika z Z107'],
    ['Z109', '„Serie na partię” w karcie Postęp liczą plan tygodnia z miejscem, które obowiązywało danego dnia.', 'plan ma odpowiadać temu, co aplikacja wtedy proponowała'],
    ['Z110', 'Karta z godziną startu i końca jest w domu przy każdej sesji, także przy samym walking padzie.', 'przewidywana godzina końca była jedną z barier w specyfikacji'],
    ['Z111', 'Nieaktualne od 26.12 wieczorem: dokument autora planu przyszedł i aplikacja prowadzi w domu sesje A, B, L1 i L2 w wersjach domowych (Z121–Z140). Wcześniej ciężki dzień w domu to był „Dom D”, a lekki „walking pad i dead bug”.', 'planu nie zmieniam na własną rękę'],
    ['Z112', 'Starsze wpisy „W domu” z uzupełniania dni zostają bez zmian: mają kratkę walking padu, a w dniu ciężkim nadal liczą się do ciężkich sesji tygodnia.', 'nie wiem, czy to był trening, czy walking pad, więc niczego nie odbieram; poprawisz je jednym dotknięciem „Pełna”'],
    ['Z113', 'Opisy wariantów planu w Ustawieniach nie mówią o siłowni, gdy wybrany jest dom.', 'napis „siłownia 7 dni” przeczyłby wyborowi'],
    ['Z114', 'Kopia danych zrobiona przed tą wersją nie pamięta miejsca treningu. Po jej przywróceniu aplikacja układa dni na siłowni, dopóki znów nie wybierzesz „Dom”; arkusz przywracania mówi o tej różnicy.', 'tak czytane są wszystkie starsze zapisy'],
    ['Z115', 'Check-in i przegląd dopisują przy ciężkich sesjach, ile z nich było w domu, na przykład „ciężkie sesje: 3 z 3 (w domu: 2)”. Sesja dopisana w uzupełnianiu dni nie ma miejsca i do dopisku się nie liczy.', 'tekst check-inu wklejasz autorowi planu; bez dopisku wyglądałoby to na sesje z siłowni (uwaga z przeglądu kodu)'],
    ['Z116', 'Karta dnia ma przy lekkim dniu w domu krótki opis („W domu zamiast wizyty L1, ok. 30 min”). Pełny opis zostaje w arkuszu „Plan na dziś”.', 'dłuższe zdanie spychało film pierwszego ćwiczenia pod dolny pasek'],
    ['Z117', 'Pozycja „Sprzęt” na liście rzeczy jest tylko przy sesji z ćwiczeniami. Sam walking pad ma wodę, słuchawki i ręcznik.', 'walking padu się nie rozkłada'],
    ['Z118', 'W sesji prowadzonej w domu przycisk zamiany nazywa się „Zamień”, a arkusz „Zamień ćwiczenie”. Na siłowni zostaje „Zajęta?” i „Maszyna zajęta”.', 'w domu nie ma zajętych maszyn (uwaga z przeglądu kodu)'],
    ['Z119', 'Ekran powrotu po przerwie liczy w domu godzinę startu bez dojścia. Część o nazwach dni jest nieaktualna: opuszczone dni domowe nazywa teraz nazwą sesji (Z137).', 'poprawka po przeglądzie kodu'],
    ['Z120', 'Zdania o dniu wolnym mówią „trening zrobiony dziś liczy się normalnie” zamiast „jeśli pójdziesz”.', 'w domu nigdzie się nie idzie'],
    ['Z121', '„Dom D” wybrany jako krótka sesja na dzień bez czasu nie zajmuje miejsca w kolejce: sesja A albo B zostaje następna, a „Dom D” nie liczy się do poziomu planu ani do ciężkich sesji tygodnia. Dzień jest zaliczony.', 'dokument nazywa „Dom D” sesją awaryjną i nie mówi nic o kolejce; potwierdziłeś 26.12'],
    ['Z122', 'Zamiennik, dla którego tabela autora nie podaje własnych liczb, bierze zakres powtórzeń i RIR swojej pozycji. Własne liczby mają podciąganie i negatywy, Pallof press i spacer z kettlebellem; dead bug bierze zakres z planu 1–4.', 'tabela ma jeden zakres na pozycję, a wyjątki zapisuje wprost'],
    ['Z123', 'Rozgrzewka w domu trwa tyle co w sesji (10–15 albo 20–25 minut) i idzie na walking padzie z jego prędkością z planu (4–5,5 km/h).', 'dokument mówi tylko „w domu walking pad zamiast bieżni”'],
    ['Z124', 'Liczby z tabeli dla poziomów 3 i 4 (mniejszy zapas, ostatnia seria do upadku) działają od razu.', 'sam prosiłeś o serie bliżej upadku; tabela autora jest węższa niż ta prośba; potwierdziłeś 26.12'],
    ['Z125', 'W planie 5–16 zapas w domu zostaje taki jak na siłowni. Ćwiczenia „bez upadku” tracą w domu tylko dopisek o ostatniej serii bliżej upadku.', 'dla tygodni 5–16 dokument podaje zasadę, a nie liczby; prośba do autora jest w dziale „Trening w domu”'],
    ['Z126', 'Podciąganie i negatywy mają w planie 5–16 w domu zakres z tabeli tygodni 1–4 (3–10 i 3–5 opuszczeń), a negatywy warunek końca serii zamiast RIR.', 'ogólny zakres domowy 8–30 jest dla nich nie do zrobienia'],
    ['Z127', 'Po górnej granicy powtórzeń we wszystkich seriach podpowiedź w domu podaje kolejny krok z planu danej pozycji, także dla ćwiczeń bez ciężaru.', 'dokument podaje kroki progresji dla każdej pozycji; nową kolejność (najpierw ciężar) potwierdziłeś 26.12'],
    ['Z128', 'Oznaczania pozycji jako „sufit sprzętu” jeszcze nie ma.', 'zadziałałoby dopiero, gdy seria przekroczy 30 powtórzeń; na poziomach 1 i 2 zakresy kończą się na 20–25'],
    ['Z129', '„Dom D” jako krótka sesja jest tylko w planie 1–4.', 'dokument nie podaje dla niego liczby serii w planie 5–16'],
    ['Z130', 'Komunikaty bezpieczeństwa: sprawdzenie wieży na ekranie rozgrzewki; hantle, kettlebell i guma przy pierwszym ćwiczeniu wizyty, które ich używa; komunikat ćwiczenia przed jego pierwszą serią i w karcie. Po przysiadach przypomnienie brzmi „Po serii wstawaj powoli”.', 'dwa pełne pola przed pierwszą serią spychały główny przycisk; dokument każe pokazać komunikaty, nie mówi gdzie'],
    ['Z131', 'Odwrotne rozpiętki, wznosy bokiem i uginanie ramion są w domu zapisane jako ćwiczenia oburącz, z dwoma hantlami.', 'dokument pisze „z hantlami” i dopisuje „na stronę” tylko tam, gdzie o to chodzi; karta odwrotnych rozpiętek opisuje wersję jednorącz, więc pytam o to autora'],
    ['Z132', 'Na stronę liczą się: wiosłowanie kettlebellem i hantlem, wznosy leżąc bokiem, przysiad bułgarski, spacer z kettlebellem, Pallof press, wyciskanie kettlebella jednorącz i martwy ciąg na jednej nodze. Spacer z kettlebellem aplikacja mierzy czasem (30 s na stronę), nie metrami.', 'opis ćwiczeń i zapis „20–30 m lub 30 s na stronę”'],
    ['Z133', 'Bez pola ciężaru (same powtórzenia): podciąganie, negatywy, dipy, unoszenie kolan, przysiad sissy, ślizgowe uginanie nóg, rozciąganie gumy i Pallof press z gumą. Siły gumy aplikacja nie zapisuje.', 'masa ciała i guma nie mają kilogramów do wpisania'],
    ['Z134', 'Zapamiętany zamiennik dotyczy jednej pozycji jednej sesji w domu (na przykład podciągania w sesji A). Powrót do wersji z planu kasuje zapamiętanie.', 'tak samo działa zapamiętany wariant w planie 5–16'],
    ['Z135', 'Wykresy, dowody postępu i lista w przeglądzie idą w domu po pompkach, podciąganiu, wiosłowaniu kettlebellem i spięciach z obciążeniem. Ćwiczenia z siłowni zostają na liście, gdy mają zapisane serie. Ćwiczenie bez ciężaru ma dowód postępu w powtórzeniach najlepszej serii.', 'Twoje ustalenie z 26.12: wykresy idą po sprzęcie z miejsca, w którym trenujesz'],
    ['Z136', 'Wynik brzucha w check-inie to ćwiczenie z miejsca, które obowiązywało na koniec tygodnia; gdy go w tym tygodniu nie było, liczy się ćwiczenie z drugiego miejsca.', 'liczba nie znika po zmianie miejsca w środku tygodnia'],
    ['Z137', 'Plan serii na partię jest w domu taki sam jak na siłowni, a ekran powrotu nazywa opuszczone dni domowe nazwą sesji („Sesja A”), także te sprzed tej wersji.', 'w domu to te same sesje; zastępuje część Z119'],
    ['Z138', 'Filmy do ćwiczeń domowych dobrałem po tytule, kanale i opisie z wyszukiwarki. Każdy odnośnik sprawdziłem (film istnieje i da się osadzić), ale żadnego nie oglądałem.', 'dokument zostawia filmy otwarte, a zaakceptowany plan zmian obejmował karty i filmy; własny film ustawisz w karcie ćwiczenia'],
    ['Z139', 'Dipy na poręczach bez asysty zostają w bibliotece i na listach wariantów planu 5–16.', 'Twoje „żadnych asyst” dotyczyło dipów z asystą'],
    ['Z140', 'Dopisek autora o podciąganiu z odciążeniem długą gumą nie trafił do aplikacji.', 'Twoje „żadnych asyst”; jeśli zdecydujesz inaczej, napisz'],
    ['Z141', 'Wykres, dowód postępu i wynik w check-inie idą po ciężkich sesjach, gdy to samo ćwiczenie jest też w lżejszej wizycie L (w domu spięcia z obciążeniem i wznosy bokiem; na siłowni wznosy bokiem i odwrotne rozpiętki). Wyniki z wizyt lekkich zostają zapisane i podpowiadają ciężar przy następnej wizycie lekkiej.', 'poprawka po przeglądzie kodu: zmieszane dawały wykres w zęby i zaniżony wynik dla autora planu'],
    ['Z142', 'Podpowiedź po górnej granicy powtórzeń w domu: kolejny krok, gdy plan pozycji zaczyna od powtórzeń; cała kolejność z planu, gdy zaczyna inaczej (podciąganie); kolejność ogólna z dokumentu dla zamiennika; brak podpowiedzi przy stałej liczbie powtórzeń (Pallof press z gumą). Licznik wraca na dół zakresu tylko przed większym ciężarem.', 'poprawka po przeglądzie kodu; doprecyzowuje Z127'],
    ['Z143', 'W planie 5–16 sesja C w domu bierze w slocie „najszerszy” podciąganie, tak jak sesja A, z uwagą z planu o innym chwycie. Dawny wybór (wiosłowanie hantlem) nie jest już na liście autora. Klatka w sesji C zostaje przy wyciskaniu hantli na podłodze.', 'dokument nie mówi, czym sesja C ma się w domu różnić od A; pytam o to autora planu'],
    ['Z144', 'Komunikat sprzętu (hantle, kettlebell, guma) stoi pod przyciskiem „Zrobione”, a nie nad nim. Zmienia Z130 w tej części.', 'poprawka po przeglądzie kodu: nad przyciskiem spychał go poza widoczną część ekranu'],
    ['Z145', 'Zapamiętać da się tylko zamiennik z tabeli autora planu. Dead bug w wersji skróconej wizyty lekkiej działa na jeden dzień.', 'poprawka po przeglądzie kodu: przełącznik przy nim niczego nie zmieniał'],
    ['Z146', 'Ciężka sesja wybrana przez Ciebie ręcznie jest w domu w całości także w gorszy dzień według oceny porannej, razem z serią do upadku od trzeciego poziomu.', 'Twoja decyzja z 24.12 („normalny, standardowy dzień ciężki”); dokument autora daje ocenie porannej pierwszeństwo, co działa dla planu z harmonogramu'],
  ];

  return {
    tytulStrony: 'Siłownia: pod ręką',
    opisDoWyszukiwania: 'Plik zbiorczy właściciela aplikacji treningowej Siłownia. W jednym miejscu są: stan projektu, decyzje do podjęcia z odpowiedzią do skopiowania, kroki do wykonania, adresy i dostępy. Jedna kolumna tekstu z kartami decyzji, zrzutami ekranu i przyciskami wyboru, w kolorach aplikacji.',
    nadtytul: 'Siłownia',
    tytul: 'Pod ręką',
    wydanie: '27.12.2026',
    stanNa: 'Czternaste wydanie, z nocy z 26 na 27 grudnia 2026. Aplikacja w wersji ' + wersja.wersja + ', bez zmian.',
    skrot: [
      '<b>Twoje odpowiedzi z 26 grudnia są zapisane.</b> Osiem pytań jest zamkniętych. W siedmiu zostaje to, co aplikacja robi dziś, więc nie ma nowej wersji do włączenia. Ósme, porządek na GitHubie, wykonałem.',
      '<b>Aplikacja zostaje bez zmian do weryfikacji</b>, którą zapowiedziałeś za 1–2 tygodnie. Do tego czasu niczego nie wydaję, chyba że sam napiszesz, że coś przeszkadza w treningu.',
      '<b>Nic nie czeka na Twoją odpowiedź.</b> Trenujesz z aplikacją jak zwykle. Przydadzą się tylko dwie rzeczy, które i tak są w planie: niedzielny check-in i kopia danych raz w tygodniu.',
      '<b>Weryfikacja:</b> naturalne terminy to niedziela 3 albo 10 stycznia, przy check-inie. Otwierasz ten plik, wpisujesz uwagi, zaznaczasz w raporcie z telefonu, co działa, i wklejasz odpowiedź w rozmowie. Dział „Weryfikacja” mówi, na co patrzeć i co wtedy rozstrzygamy.',
      '<b>Drugie urządzenie:</b> dane się nie synchronizują. Przenosi je tylko plik kopii, który zastępuje wszystko na drugim urządzeniu. Na Macu aplikacja działa pod tym samym adresem: instalację i sposób pracy „Mac w trakcie sesji, zapis na telefonie po sesji” opisuje dział „Drugie urządzenie”, razem z tym, czego wymagałaby synchronizacja.',
    ],

    odpowiedz: {
      wstep: 'Dziś nic nie czeka na odpowiedź: osiem pytań rozstrzygnąłeś 26 grudnia (zestawienie jest w dziale „Co nowego”). Ten dział przyda się przy weryfikacji. Wpisz uwagi, zaznacz raport z telefonu i dotknij „Kopiuj odpowiedź” (jest też w pasku na dole ekranu), a potem wklej tekst w rozmowie. Możesz też odpowiedzieć własnymi słowami.',
      grupy: [
        { tytul: 'Uwagi i informacje', wstep: 'Wszystkie pola są nieobowiązkowe. Wpisane trafiają do odpowiedzi, puste są pomijane.', pozycje: [
          { id: 'uwagi-z-praktyki', rodzaj: 'tekst', wielowierszowe: true, opcjonalne: true, tytul: 'Po 1–2 tygodniach: co przeszkadzało, czego brakowało, co jest zbędne', skrot: 'uwagi z praktyki', podpowiedz: 'np. za dużo dotknięć przy zapisie serii; brakuje podglądu poprzedniej sesji; komunikat o hantlach jest zbędny',
            opis: '<p>Główne pole weryfikacji. Wystarczą hasła, w dowolnej kolejności. Najważniejsze jest to, co utrudniało zaczęcie albo dokończenie treningu.</p>',
            poCo: 'Z tego ułożę kolejność dalszej pracy: to, co przeszkadza w treningu, idzie przed wszystkim innym.' },
          { id: 'po-pierwszej-sesji-w-domu', rodzaj: 'tekst', wielowierszowe: true, opcjonalne: true, tytul: 'Po pierwszych sesjach w domu: co nie pasowało', skrot: 'uwagi po sesjach w domu', podpowiedz: 'np. podciąganie: 2 powtórzenia; wieża bez oparcia; kettlebell ma stopnie 4, 6, 8 … 18 kg; film do przysiadu sissy pokazuje co innego',
            opis: '<p>Pole nieobowiązkowe. Autor planu nie znał czterech rzeczy: ile razy się podciągniesz, czy wieża ma oparcie i podpórki, czy podłoga jest gładka i jakie stopnie ciężaru ma Twój kettlebell. Ja z kolei nie oglądałem filmów, które dobrałem. Aplikacja poradzi sobie bez tej odpowiedzi, bo na trzy pierwsze rzeczy ma „Zamień”, a ciężar wpisujesz sam.</p>',
            jak: 'Wpisz to, co zauważyłeś: liczby, sprzęt, nazwę ćwiczenia z filmem, który nie pasuje.',
            poCo: 'Z tego poprawię filmy i przekażę autorowi planu to, co dotyczy doboru ćwiczeń.' },
          { id: 'wiersz-ekran', rodzaj: 'tekst', wielowierszowe: true, opcjonalne: true, tytul: 'Wymiary ekranu z aplikacji (tylko gdy pod dolnym paskiem nadal jest pusty pas)', skrot: 'wiersz „Ekran”', podpowiedz: 'Ekran: ekran 440×956, okno …',
            opis: '<p>26 grudnia wpisałeś w tym miejscu model telefonu, który już znałem. Chodzi o wiersz „Ekran” z Ustawień aplikacji: kilka liczb, które kopiuje jeden przycisk. Jeśli pustego pasa pod dolnym paskiem już nie widzisz, zostaw to pole puste.</p>',
            jak: 'W aplikacji: ikona ustawień, dział „Aplikacja”, wiersz „Ekran”, przycisk „Kopiuj”. Wklej tutaj albo od razu w rozmowie.',
            poCo: 'Twój system (iOS 27.2.1) ma już poprawkę Apple z wydania 26.1, więc aktualizacja systemu pasa nie usunie. Jeśli nadal go widać, obejdę go w aplikacji, a te liczby mówią, o ile.' },
          { id: 'pomiar-ramienia-i-klatki', rodzaj: 'tekst', wielowierszowe: true, opcjonalne: true, tytul: 'Jak mierzysz ramię i klatkę', skrot: 'sposób pomiaru ramienia i klatki', podpowiedz: 'np. ramię: prawe, napięte, w najszerszym miejscu; klatka: na wysokości sutków, na wydechu',
            opis: '<p>Plan mówi, jak mierzyć talię (na wysokości pępka, na wydechu, rano), ale o ramieniu i klatce mówi tylko „co 4 tygodnie”. Arkusz check-inu podpowiada więc jedynie: „mierz zawsze w tym samym miejscu i o tej samej porze dnia”.</p>',
            jak: 'Jeśli masz swój sposób, wpisz go tutaj. Wstawię go jako podpowiedź pod polami, tak jak przy talii.',
            poCo: 'Wykres ma sens tylko wtedy, gdy każdy pomiar jest zrobiony tak samo. Sam sposobu nie wymyślam, bo dokumenty planu go nie podają.' },
          { id: 'uwagi', rodzaj: 'tekst', wielowierszowe: true, opcjonalne: true, tytul: 'Poprawki własnymi słowami', skrot: 'poprawki', podpowiedz: 'Co zmienić w aplikacji albo w liście moich wyborów',
            opis: '<p>Pole nieobowiązkowe. Wszystko, czego nie ma w polach wyżej: inna kolejność, inne nazwy, błąd w liczbach, numer z działu „Moje wybory”.</p>' },
        ] },
        { tytul: 'Raport z telefonu: do zaznaczenia przy weryfikacji', zwinieta: true, licznik: '<span data-ile-spr>0 z 37</span>',
          wstep: 'Zaznacz tylko to, co sprawdziłeś; reszta zostaje jako „nie wiem”. Najbardziej przydadzą mi się cztery pierwsze punkty (trening w domu) i każdy punkt, przy którym coś nie działa.',
          przyciski: '<div class="rzad"><button class="btn maly" type="button" data-wszystko-dziala>Zaznacz „działa” w pozostałych</button></div>',
          pozycje: [
            ['odbior-sesja-w-wersji-domowej', 'Sesja w wersji domowej', 'Przy ustawieniu „Dom” ekran Dziś ma tytuł sesji z planu (dziś „Wizyta L1”, w poniedziałek „Sesja A” albo „Sesja B”) z dopiskiem o domu i listę ćwiczeń domowych. Rozgrzewka to walking pad.'],
            ['odbior-zamien-w-domu', '„Zamień” w domu', 'W trakcie ćwiczenia „Zamień” otwiera arkusz z zamiennikiem z planu domowego. Po zamianie ponowne „Zamień” pokazuje przełącznik „Zapamiętaj to ćwiczenie dla tej sesji w domu”, a następna taka sesja zaczyna od zapamiętanego ćwiczenia.'],
            ['odbior-komunikaty-w-domu', 'Komunikaty przed serią', 'Na ekranie rozgrzewki sesji A i B jest przypomnienie o sprawdzeniu wieży; przy pierwszym ćwiczeniu z hantlami albo kettlebellem o zakrętkach i blokadzie talerzy. Przycisk „Zrobione” widać bez przewijania.'],
            ['odbior-filmy-domowe', 'Filmy do ćwiczeń domowych', 'Przycisk ▶ przy ćwiczeniu domowym otwiera film, który pokazuje to ćwiczenie na takim sprzęcie, jaki masz. Jeśli któryś nie pasuje, napisz mi nazwę ćwiczenia albo ustaw własny film w karcie.'],
            ['odbior-gdzie-trenujesz', 'Przełącznik „Gdzie trenujesz”', 'Ustawienia, na górze działu „Plan”. Po dotknięciu „Dom” pole „Wyjście z domu” zmienia nazwę na „Start treningu”, a ekran Dziś od razu pokazuje wersję domową.'],
            ['odbior-dzis-w-domu', 'Ekran Dziś w domu', 'Wieczorem karta ma odliczanie „do startu”, godzinę startu i końca oraz cztery pozycje: Woda, Słuchawki, Ręcznik, Sprzęt. Przycisk „Zaczynam” widać bez przewijania.'],
            ['odbior-kratka-sesja-w-domu', 'Kratka sesji w domu', 'Po sesji z ćwiczeniami w domu kratka dnia w karcie Regularność jest taka jak po wizycie na siłowni (pełna albo niepełna). Sam walking pad ma osobną kratkę „walking pad”.'],
            ['odbior-checkin', 'Arkusz check-inu', 'Karta „Postęp”, „Zrób check-in” (w niedzielę) albo wiersz tygodnia na liście „Check-iny”. Pole talii otwiera klawiaturę z cyframi i przecinkiem, klawiatura nie zasłania pola, w którym piszesz, a po przypadkowym zamknięciu arkusza wpisy wracają przy ponownym otwarciu.'],
            ['odbior-kopiowanie', 'Zapis i kopiowanie do rozmowy', '„Zapisz i skopiuj do rozmowy” zamyka arkusz i pokazuje „Check-in zapisany i skopiowany”, a tekst da się wkleić w rozmowie. Jeśli zamiast tego otwiera się arkusz z tekstem do zaznaczenia, napisz mi o tym.'],
            ['odbior-wykresy', 'Wykresy w karcie Postęp', 'Linie i punkty są ostre, podpisy osi się nie nakładają. Dotknięcie wykresu zmienia liczby nad nim, a przesuwanie palcem w górę i w dół nadal przewija ekran.'],
            ['odbior-ciezka', 'Ciężka sesja z arkusza', '„Inny plan na dziś” ma na liście „Co robisz” pozycję z ciężką sesją, na przykład „Sesja A”. Po jej wyborze i „Gotowe” karta ma tytuł tej sesji i pełną listę ćwiczeń, a „Zaczynam wizytę” prowadzi przez nią jak zwykle. Arkusz mieści się na ekranie razem z przyciskiem „Gotowe”.'],
            ['odbior-poziom', 'Poziom planu', 'Dotknięcie daty i tygodnia na górze ekranu Dziś otwiera arkusz „Poziom planu”. Ekran Dziś wygląda poza tym jak wcześniej: przycisk „Zaczynam wizytę” i film pierwszego ćwiczenia są tam, gdzie były.'],
            ['odbior-przywracanie', 'Przywracanie kopii na próbę', 'Ustawienia, „Przywróć dane z kopii”: otwiera się wybór pliku, po wybraniu świeżej kopii arkusz pisze „Wszystko, co jest teraz w telefonie, jest też w tej kopii”, a po „Zastąp dane w telefonie” aplikacja wczytuje się od nowa z tymi samymi danymi.'],
            ['odbior-regularnosc-siatka', 'Karta Regularność', 'Widać dwa kafle (tydzień i passa), pasek bieżącego tygodnia i siatkę z 13 wierszami. Bieżący tydzień ma znacznik z prawej strony.'],
            ['odbior-uzupelnianie-dni', 'Uzupełnianie wcześniejszych dni', 'Przycisk „Uzupełnij wcześniejsze dni” otwiera arkusz. Cztery przyciski mieszczą się w jednym wierszu, a kratka w siatce zmienia się zaraz po wyborze.'],
            ['odbior-dni-wolne', 'Planowanie dni wolnych', 'Przycisk „Zaplanuj dzień wolny” otwiera arkusz z przełącznikami. Zaznaczony dzień dostaje w siatce kratkę ze znakiem pauzy, a licznik przy tygodniu rośnie.'],
            ['odbior-ekran-powrotu', 'Ekran powrotu, jeśli go zobaczysz', 'Pojawia się po dwóch opuszczonych dniach z rzędu. Tekst mieści się na ekranie bez przewijania, a przycisk prowadzi dalej.'],
            ['odbior-inny-plan', '„Inny plan na dziś”', 'Odnośnik pod głównym przyciskiem otwiera arkusz. Po wyborze innego miejsca niż zwykle (przy ustawieniu „Dom” będzie to „Siłownia”) karta zmienia tytuł, a „Jak w planie” wraca do planu.'],
            ['odbior-arkusz-planu', 'Arkusz mieści się na ekranie', 'Przycisk „Gotowe” jest widoczny bez przewijania, a napisy nie wychodzą poza ekran.'],
            ['odbior-ustawienia-516', 'Ustawienia planu 5–16', 'Pole daty otwiera systemowy wybór daty, a po wyborze trybu ramka mówi, kiedy plan zacznie działać.'],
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
            ['odbior-bez-asyst', 'Bez dipów z asystą', 'Przy prostowaniu ramion na wyciągu „Zajęta?” proponuje prostowanie ramienia nad głową z hantlem, a nie dipy z asystą. Karta Ćwiczenia nie wymienia dipów z asystą; dipy na poręczach bez asysty są, bo należą do planu domowego.'],
          ].map(([id, tytul, jak]) => ({ id, rodzaj: 'sprawdzenie', tytul, skrot: tytul, jak })) },
      ],
    },

    kroki: {
      wstep: 'Do weryfikacji nie ma nic obowiązkowego. Pierwszy krok opisuje samą weryfikację. Kolejne to rzeczy, które przydadzą się po drodze: aktualizacja, jeśli jeszcze jej nie włączyłeś, trzy rzeczy do sprawdzenia przy pierwszych sesjach w domu, niedzielny check-in i kopia danych. Dalej są instrukcje do funkcji aplikacji z poprzednich wydań.',
      pozycje: [
        { tytul: 'Weryfikacja po 1–2 tygodniach', kiedy: 'Kiedy uznasz, że aplikacja już „podziałała”. Naturalne terminy: niedziela 3 stycznia (razem z przeglądem po dwóch tygodniach) albo niedziela 10 stycznia.',
          kroki: ['Otwórz ten plik i przejdź do działu „Odpowiedz”.', 'W pierwszym polu wpisz własnymi słowami, co przeszkadzało w treningu, czego brakowało i co jest zbędne. Wystarczą hasła.', 'Rozwiń „Raport z telefonu” i zaznacz „działa” albo „nie działa” przy tym, co sprawdziłeś. Reszty nie ruszaj.', 'Dotknij „Kopiuj odpowiedź” i wklej tekst w rozmowie.', 'Jeśli chcesz, dopisz jednym zdaniem, czym mam się zająć najpierw. Lista spraw jest w dziale „Weryfikacja”.'],
          poCo: 'Z tego ułożę kolejność dalszej pracy. Bez raportu też się da: napisz po prostu, co działa, a co nie. Jeśli coś przeszkodzi w treningu wcześniej, nie czekaj na weryfikację, tylko napisz od razu.' },
        { tytul: 'Jeśli chcesz ćwiczyć z Makiem: zainstaluj aplikację i przenieś dane z telefonu', kiedy: 'Raz. Potem dane przenosisz ponownie tylko wtedy, gdy Mac pokaże co innego niż telefon.',
          kroki: ['Na Macu otwórz w Safari adres aplikacji: ' + STRONA + 'app/ (jest też w dziale „Adresy”).', 'W menu „Plik” wybierz „Dodaj do Docka”. Aplikacja dostanie własną ikonę i okno. Ten krok możesz pominąć: aplikacja działa też w zwykłej karcie i w Chrome.', 'Na telefonie: ikona ustawień, „Zrób kopię danych”, a w arkuszu udostępniania AirDrop i Twój Mac (albo „Zachowaj w Plikach” na iCloud Drive).', 'Na Macu, na pierwszym ekranie „Ustaw plan”, przewiń na dół i wybierz „Mam kopię danych: przywróć”. Wskaż plik silownia-kopia-…json i potwierdź przyciskiem „Zastąp dane w telefonie” (tak się nazywa także na Macu).', 'Po sesji z Makiem przejdź tę samą wizytę na telefonie: „Zaczynam”, „Walking pad zrobiony”, przy każdej serii liczby z Maca, „Zrobione” i „Pomiń” przy przerwie.'],
          poCo: 'Mac zaczyna od pustych danych, więc bez kopii nie wie, która sesja jest następna, na jakim jesteś poziomie i jakie były ostatnie ciężary. Zapisem głównym zostaje telefon. Szczegóły i ograniczenia są w dziale „Drugie urządzenie”.' },
        { tytul: 'Włącz nową wersję aplikacji', kiedy: 'Jeśli jeszcze tego nie zrobiłeś: przy najbliższym otwarciu aplikacji z włączoną siecią.',
          kroki: ['Otwórz aplikację z ikony.', 'Gdy na ekranie Dziś pojawi się pasek „Jest nowa wersja aplikacji”, dotknij go. Aplikacja uruchomi się ponownie, a dane zostają.', 'Jeśli paska nie ma: ikona ustawień w prawym górnym rogu, dział „Aplikacja”, przycisk „Sprawdź”.', 'W wierszu „Wersja” ma być ' + wersja.wersja + '.'],
          poCo: 'Ta wersja zamienia „Dom D” i „walking pad i dead bug” na domowe wersje sesji A, B, L1 i L2. Zapisane wizyty i ustawienia zostają bez zmian; wizyty „Dom D” z ostatnich dni liczą się tak jak dotąd. Jeśli w ostatnich dniach aplikacja nie zapisała dwóch wizyt z rzędu, po aktualizacji zobaczysz najpierw ekran powrotu: dotknij przycisku i przejdź dalej.' },
        { tytul: 'Przełącz aplikację na trening w domu, jeśli jeszcze tego nie zrobiłeś', kiedy: 'Raz.',
          kroki: ['Na ekranie Dziś dotknij ikony ustawień w prawym górnym rogu.', 'Na górze działu „Plan” jest „Gdzie trenujesz”. Dotknij „Dom”.', 'Pole „Wyjście z domu” zmienia nazwę na „Start treningu”. Jeśli w domu zaczynasz o innej porze niż dotąd wychodziłeś, ustaw ją tutaj.', 'Wróć na ekran Dziś krzyżykiem. Karta dnia ma teraz dopisek o domu, listę ćwiczeń domowych oraz godzinę startu i końca.', 'Dzień na siłowni: „Inny plan na dziś”, w części „Gdzie” dotknij „Siłownia”. Ten wybór dotyczy tylko jednego dnia.'],
          poCo: 'Bez tego przełącznika miejsce trzeba wybierać każdego dnia od nowa. Zmiana działa od dziś: wcześniejsze dni zostają w siatce bez zmian. Powrót na siłownię to ten sam przełącznik.' },
        { tytul: 'Przy pierwszej sesji A i B sprawdź trzy rzeczy', kiedy: 'W trakcie sesji, przy danym ćwiczeniu. Nic nie trzeba przygotowywać wcześniej.',
          kroki: ['Sesja A, podciąganie na drążku: jeśli wychodzi mniej niż 3 powtórzenia, dotknij „Zamień” i wybierz „Negatywne podciąganie” (wejście ze stopnia, opuszczanie ok. 5 s).', 'Sesja B i wizyta L2, unoszenie kolan na wieży: jeśli Twoja wieża nie ma oparcia i podpórek na przedramiona, „Zamień” i „Odwrotne spięcia brzucha”.', 'Sesja B, ślizgowe uginanie nóg: jeśli podłoga nie jest gładka, „Zamień” i „Rumuński martwy ciąg”.', 'Żeby zamiennik został na stałe: dotknij „Zamień” jeszcze raz i włącz „Zapamiętaj to ćwiczenie dla tej sesji w domu”. Wyłączysz to tym samym przełącznikiem albo powrotem do wersji z planu.'],
          poCo: 'Tych trzech rzeczy autor planu nie mógł wiedzieć i sam je tak opisał. Zamiennik ma tę samą liczbę serii i przerwę, więc sesja zostaje równoważna. Na ekranie rozgrzewki jest przypomnienie, żeby przed sesją sprawdzić, czy wieża stoi stabilnie.' },
        { tytul: 'Wklej autorowi planu prośbę o doprecyzowanie (nieobowiązkowe)', kiedy: 'Kiedy chcesz. Dobrze, żeby odpowiedź była przed tygodniem 5 planu (według kalendarza ' + tydzien5 + '), więc najpóźniej przy weryfikacji.',
          kroki: ['W dziale „Trening w domu” tego pliku dotknij „Kopiuj prośbę o doprecyzowanie”.', 'Otwórz w Claude projekt „Trening, glow-up i zdrowie”, rozmowę „wywiad treningowy i plan”, i wklej tekst jako wiadomość.', 'Odpowiedź ma być jednym plikiem o nazwie PLAN_wersje_domowe_uzupelnienie.md. Wgraj go w naszej rozmowie.'],
          poCo: 'Dokument autora rozstrzyga tygodnie 1–4 co do liczby. Dla tygodni 5–16 podaje zasadę o zapasie, ale nie liczby, a kilku drobiazgów nie rozstrzyga (na przykład odwrotne rozpiętki jednorącz czy oburącz). Planu nie uzupełniam sam, więc do czasu odpowiedzi plan 5–16 ma w domu zapas taki jak na siłowni.' },
        { tytul: 'Zrób pierwszy check-in w niedzielę 27 grudnia', kiedy: 'W niedzielę rano, po pomiarach. Jeśli nie zdążysz, aplikacja czeka z nim do środy, a potem check-in da się zrobić z listy tygodni.',
          kroki: ['Do soboty: rano, przy ocenie porannej, wpisz masę w polu „Masa rano w kg”. Z tych pomiarów aplikacja policzy średnią tygodnia. Dwa lub trzy pomiary wystarczą na początek.', 'W niedzielę rano zmierz talię: na wysokości pępka, na wydechu. W pierwszym check-inie także ramię i klatkę; potem aplikacja przypomni o nich co cztery tygodnie.', 'Zrób zdjęcia jak zwykle: przód i bok, brzuch w napięciu i rozluźniony, to samo światło i odległość. Zostają w galerii telefonu.', 'W aplikacji dotknij karty „Postęp” (w niedzielę ma kropkę), a potem „Zrób check-in”. To samo otwiera odnośnik „Check-in tygodnia” obok „Gotowe” po wpisaniu porannej oceny.', 'Wpisz pomiary (przecinek albo kropka), zaznacz „Zdjęcia zrobione”, dopisz uwagi: co poszło dobrze, co przeszkodziło. Niżej widać liczby tygodnia policzone przez aplikację. Rano, przed wizytą, arkusz napisze, że dzisiejszy dzień jest jeszcze otwarty: po treningu liczby się zmienią.', 'Dotknij „Zapisz i skopiuj do rozmowy” i wklej tekst w rozmowie ze mną. Samo „Zapisz check-in” zapisuje bez kopiowania; „Kopiuj do rozmowy” jest potem także na karcie.'],
          poCo: 'Check-in to kilka liczb i zdjęcia, z których po 2 i 4 tygodniach podejmuje się decyzje o planie na danych, a nie na nastroju. Wszystkie pola są nieobowiązkowe: check-in z samymi uwagami też się zapisuje. Gdy arkusz zamknie się przez przypadek, wpisy wrócą po ponownym otwarciu. Pomyłkę poprawisz, dotykając tygodnia na liście „Check-iny” na dole karty.' },
        { tytul: 'Zajrzyj do przeglądu po dwóch tygodniach', kiedy: 'W niedzielę 3 stycznia, po check-inie tygodnia 2. Potem jeszcze raz po tygodniu 4.',
          kroki: ['W karcie „Postęp”, w ramce check-inu, pojawi się „Koniec tygodnia 2: czas na przegląd po 2 tygodniach”. Dotknij „Otwórz przegląd”. W inne dni przegląd otwiera przycisk „Przegląd po 2 i 4 tygodniach” pod listą check-inów.', 'Na górze są liczby tydzień po tygodniu, pierwsza i ostatnia wizyta w głównych ćwiczeniach, masa i talia.', 'Niżej są reguły z Twojego planu. Przy dwóch aplikacja sama pisze „dotyczy”, „nie dotyczy” albo „nierozstrzygnięte” (objawy po wysiłku; za mało zaliczonych dni przez dwa tygodnie z rzędu). Pozostałe oceniasz sam na podstawie liczb powyżej.', '„Kopiuj przegląd do rozmowy” wkłada całość do schowka.'],
          poCo: 'To jest miejsce na decyzję „co zmieniamy w planie”. Aplikacja tylko zbiera liczby i przypomina reguły; planu sama nie zmienia.' },
        { tytul: 'Wybierz ciężką sesję w dniu, w którym kalendarz jej nie ma', kiedy: 'Kiedy chcesz, przed wizytą. Działa każdego dnia.',
          kroki: ['Na ekranie Dziś, pod przyciskiem „Zaczynam wizytę”, dotknij „Inny plan na dziś”. W dniu wolnym z planu ten odnośnik jest pod napisem „Dziś wolne”.', 'W części „Co robisz” dotknij pozycji z nazwą sesji, na przykład „Sesja A”. Pod nazwą stoi „Następna ciężka sesja z kolejki, w całości”.', 'W części „Gdzie” wybierz siłownię albo dom. Niżej widać listę ćwiczeń, czas i to, co wybór zmienia jutro.', '„Gotowe” zamyka arkusz. Karta na ekranie Dziś ma teraz tytuł tej sesji; „Zaczynam wizytę” prowadzi przez nią jak zwykle.', 'Pomyłkę cofa „Jak w planie” w tym samym arkuszu. Wybór działa do startu wizyty i dotyczy tylko dzisiejszego dnia.'],
          poCo: 'To zwykła, pełna ciężka sesja, niezależnie od dnia tygodnia i od oceny porannej. Liczy się do kolejki, do awansu poziomu i do tygodnia jak każda inna. Następnego dnia aplikacja domyślnie pokaże wizytę lekką z dzisiaj, a ciężką wybierzesz znów tak samo, jeśli zechcesz.' },
        { tytul: 'Uzupełnij dni sprzed aplikacji', kiedy: 'Raz, po włączeniu nowej wersji. Potem tylko wtedy, gdy trenowałeś bez telefonu.',
          kroki: ['W dolnym pasku przy karcie „Regularność” jest kropka. Dotknij tej karty.', 'Na górze jest ramka „Nowe w tej karcie”. Dotknij „Uzupełnij dni”. Ten sam arkusz otwiera przycisk „Uzupełnij wcześniejsze dni” pod siatką.', 'Lista zaczyna się od najnowszego dnia. Przy każdym dniu, w którym trenowałeś, dotknij: „Pełna”, „Skrócona” albo „Walking pad”. Trening w domu to „Pełna” albo „Skrócona”, tak samo jak wizyta na siłowni. Dzień, w którym wizyty nie było, możesz oznaczyć „Nie było” albo zostawić bez wpisu.', 'Pomyłkę poprawisz drugim dotknięciem tej samej pozycji: wpis znika.', '„Gotowe” zamyka arkusz. Siatka, passa i tygodnie ukończone zmieniają się od razu.'],
          poCo: 'Aplikacja zna tylko dni, które sama zapisała. Po uzupełnieniu passa i tygodnie ukończone liczą się od początku planu, a nie od dnia instalacji. Kolejka sesji i podpowiedzi ciężaru się nie zmieniają.' },
        { tytul: 'Zaplanuj dzień wolny, gdy wiesz, że nie będziesz trenować', kiedy: 'Przed pierwszym dniem, w który nie trenujesz. Dzisiejszy dzień też da się zaznaczyć, dopóki nie ma w nim wizyty.',
          kroki: ['W karcie „Regularność” dotknij „Zaplanuj dni wolne” w ramce na górze albo „Zaplanuj dzień wolny” pod siatką.', 'Przy każdym dniu, w który nie trenujesz, przesuń przełącznik. Licznik przy tygodniu pokazuje, ile dni wolnych już zaznaczyłeś (najwyżej 3 w tygodniu).', 'Pomyłkę cofniesz tym samym przełącznikiem. Dnia, który już minął, zmienić się nie da.', '„Gotowe” zamyka arkusz. Zaznaczone dni mają w siatce kratkę ze znakiem pauzy.'],
          poCo: 'Dzień zaznaczony z góry nie przerywa passy i nie wywołuje ekranu powrotu. Jeśli jednak pójdziesz na trening, wizyta liczy się normalnie. W jednym tygodniu możesz zaznaczyć najwyżej trzy dni. Z trzema dniami wolnymi tydzień nie będzie „ukończony”; arkusz powie to od razu. Cel „10 z 12 tygodni” ma na to zapas dwóch tygodni.' },
        { tytul: 'Wypróbuj „Inny plan na dziś”', kiedy: 'Przed wizytą, na ekranie Dziś.',
          kroki: ['Pod przyciskiem „Zaczynam wizytę” dotknij „Inny plan na dziś”.', 'W części „Co robisz” wybierz plan, ciężką sesję albo wersję skróconą, w części „Gdzie” siłownię albo dom. Pod spodem widać, co wybrałeś i ile to potrwa.', '„Gotowe” zamyka arkusz. „Jak w planie” cofa wybór.', 'Wybór dotyczy tylko dziś i działa do startu wizyty.'],
          poCo: 'Gdy siłownia odpada albo nie masz siły, dzień nadal da się zaliczyć: w domu albo wersją skróconą.' },
        { tytul: 'Włącz plan 5–16, gdy zdecydujesz o dacie i trybie', kiedy: 'W dowolnej chwili przed startem tygodnia 5. Do tego czasu działa plan 1–4.',
          kroki: ['W aplikacji: ikona ustawień, dział „Plan 5–16”.', 'W polu „Poniedziałek tygodnia 5” wybierz datę. Inny dzień tygodnia zamieni się na poniedziałek tego samego tygodnia. Według kalendarza planu 1–4 tydzień 5 zaczyna się ' + tydzien5 + '.', 'Wybierz tryb tygodnia: 3×, 4× albo codzienny. Ramka nad polami powie, od kiedy plan działa.', 'Tryb możesz zmieniać w trakcie planu. „Wyłącz plan 5–16” wraca do planu 1–4.'],
          poCo: 'Dokument planu zostawia datę startu i tryb startowy otwarte, więc aplikacja nie ustawia ich za Ciebie.' },
        { tytul: 'Skopiuj wymiary ekranu, jeśli pod dolnym paskiem nadal jest pusty pas', kiedy: 'Tylko wtedy, gdy pas nadal widać. Jeśli go nie ma, pomiń ten krok.',
          kroki: ['W aplikacji: ikona ustawień, dział „Aplikacja”, wiersz „Ekran”.', 'Dotknij „Kopiuj”.', 'Wklej w polu „Wymiary ekranu z aplikacji” w dziale „Odpowiedz” albo od razu w rozmowie.'],
          poCo: 'Twój system (iOS 27.2.1) ma już poprawkę Apple, która w wydaniu 26.1 usuwała podobny pas, więc aktualizacja systemu niczego tu nie zmieni. Od tych liczb zależy, jak obejdę pas w aplikacji.' },
        { tytul: 'Zrób kopię danych', kiedy: 'Teraz, po włączeniu nowej wersji. Potem raz w tygodniu; po wizycie aplikacja sama o tym przypomni.',
          kroki: ['W aplikacji: ikona ustawień, „Zrób kopię danych”. Po wizycie wystarczy przycisk „Zrób kopię” na dole podsumowania.', 'W arkuszu udostępniania wybierz „Zachowaj w Plikach”.', 'Sprawdź w aplikacji Pliki, czy jest plik silownia-kopia-…json.'],
          poCo: 'Dane są tylko w telefonie. Usunięcie ikony aplikacji kasuje zapisane wizyty, a kopia jest jedynym zabezpieczeniem. Od tej wersji kopię da się wczytać z powrotem.' },
        { tytul: 'Wypróbuj przywracanie na próbę', kiedy: 'Raz, zaraz po zrobieniu świeżej kopii. Niczego to nie zmienia, a pokaże, czy wybór pliku działa na Twoim iPhonie.',
          kroki: ['Zrób kopię danych (krok wyżej).', 'W Ustawieniach dotknij „Przywróć dane z kopii” i wybierz w Plikach plik, który przed chwilą zapisałeś.', 'Arkusz pokaże porównanie. Przy świeżej kopii pisze: „Wszystko, co jest teraz w telefonie, jest też w tej kopii”.', 'Dotknij „Zastąp dane w telefonie”. Aplikacja wczyta się od nowa i pokaże to samo co przed chwilą.', 'Jeśli na którymś kroku coś pójdzie inaczej, dotknij „Anuluj” i napisz mi, co widzisz.'],
          poCo: 'Przywracanie sprawdziłem tylko w przeglądarce na komputerze. Wybór pliku na iPhonie to jedyne miejsce, którego nie mogłem zobaczyć, a lepiej wiedzieć o kłopocie teraz niż w dniu, w którym kopia będzie potrzebna.' },
        { tytul: 'Przywróć dane po utracie albo na nowym telefonie', kiedy: 'Tylko wtedy, gdy dane zniknęły albo instalujesz aplikację od nowa.',
          kroki: ['Zainstaluj aplikację z adresu z działu „Adresy”. Na ekranie „Pierwsze uruchomienie” dotknij „Mam kopię danych: przywróć” pod głównym przyciskiem.', 'Wybierz w Plikach najnowszy plik silownia-kopia-…json.', 'Arkusz pokaże, co jest w kopii: datę, liczbę wizyt i serii. Dotknij „Zastąp dane w telefonie”.', 'Aplikacja wczyta się od nowa z wizytami, ustawieniami i siatką z kopii.'],
          poCo: 'Wraca wszystko, co było w telefonie w chwili robienia kopii: wizyty, serie, oceny poranne, ustawienia maszyn, dni wolne i ustawienia planu. Zdjęcia maszyn wracają, jeśli kopia była zrobiona przyciskiem „Kopia razem ze zdjęciami maszyn”.' },
      ],
    },

    sekcje: [
      { id: 'weryfikacja', tytul: 'Weryfikacja', html: `
        <p>26 grudnia napisałeś: „na razie zostawiamy w spokoju - niech podziała, sprawdzi się w praktyce; za 1-2 tyg. weryfikacja”. Do tego czasu aplikacja zostaje w wersji ${e(wersja.wersja)} i niczego w niej nie zmieniam. Jeśli coś przeszkodzi w treningu wcześniej, napisz: poprawię to od razu, osobnym małym wydaniem.</p>
        <h3>Kiedy</h3>
        <p>Kiedy uznasz, że wystarczy. Dwa naturalne terminy wypadają w niedziele, przy check-inie: <b>3 stycznia</b> (koniec drugiego tygodnia planu; aplikacja sama zaproponuje wtedy przegląd po dwóch tygodniach) i <b>10 stycznia</b> (dwa pełne tygodnie sesji w domu). Polecam pierwszy: to, co przeszkadza, widać już po tygodniu, a na ewentualne zmiany zostaje więcej czasu przed tygodniem 5 planu (według kalendarza ${tydzien5}). Drugi ma sens, jeśli chcesz najpierw zobaczyć dwa pełne tygodnie na wykresach.</p>
        <h3>Na co patrzeć w trakcie</h3>
        <ul>
          <li><b>Czy trening dochodzi do skutku.</b> To jedyna miara, która naprawdę się liczy: zaliczone dni i passa w karcie Regularność.</li>
          <li><b>Zapis serii:</b> czy „Zrobione” jest pod kciukiem, czy podpowiedziane liczby się zgadzają i jak często musisz coś poprawiać.</li>
          <li><b>Ćwiczenia domowe i filmy:</b> które ćwiczenie nie pasuje do sprzętu i który film pokazuje coś innego.</li>
          <li><b>Zakresy powtórzeń przy Twoich ciężarach:</b> gdzie od razu dochodzisz do górnej granicy, a gdzie nie sięgasz dolnej.</li>
          <li><b>Komunikaty na ekranie ćwiczenia:</b> czy pomagają, czy tylko zajmują miejsce.</li>
          <li><b>Check-in i wykresy:</b> czy liczby zgadzają się z tym, co pamiętasz.</li>
          <li><b>To, czego nie mogłem sprawdzić na iPhonie:</b> lista jest w „Raporcie z telefonu” w dziale „Odpowiedz”.</li>
        </ul>
        <h3>Jedno ograniczenie na ten czas</h3>
        <p>Od trzeciego poziomu planu (najwcześniej po dwóch tygodniach z kompletem ciężkich sesji) plan domowy przewiduje w części ćwiczeń ostatnią serię do upadku, a aplikacja pozwala dziś zaznaczyć najmniej RIR 1. Jeśli dojdziesz do tego poziomu przed weryfikacją, serię do upadku zapisz jako RIR 1. Trening i podpowiedzi działają normalnie; nieścisły jest tylko ten jeden zapis. Swój poziom zobaczysz po dotknięciu daty na górze ekranu Dziś.</p>
        <h3>Co wtedy rozstrzygamy</h3>
        <p>Niczego z tej listy nie zaczynam bez Twojego słowa. Kolejność to moja propozycja.</p>
        ${karty([
          ['1. Poprawki z Twoich uwag i z raportu', [['Co polecam', 'zacząć od nich'], ['Dlaczego', 'to, co przeszkadza w treningu, jest ważniejsze niż każda nowa funkcja']]],
          ['2. Zapis serii do upadku jako RIR 0', [['Co polecam', 'dodać'], ['Dlaczego', 'plan domowy przewiduje takie serie od trzeciego poziomu, a dziś najmniejsza wartość do zaznaczenia to 1; to mała zmiana']]],
          ['3. Prośba do autora planu o doprecyzowanie', [['Co polecam', 'wkleić ją najpóźniej wtedy (przycisk jest w dziale „Trening w domu”)'], ['Dlaczego', 'bez odpowiedzi plan 5–16 ma w domu zapas taki jak na siłowni; tydzień 5 zaczyna się według kalendarza ' + tydzien5]]],
          ['4. Start planu 5–16: data i tryb', [['Co polecam', 'ustawić w aplikacji przed tygodniem 5'], ['Dlaczego', 'dokument planu zostawia datę i tryb Tobie; bez ustawienia aplikacja dalej prowadzi plan 1–4']]],
          ['5. Przegląd całej aplikacji i odbiór etapu', [['Co polecam', 'po poprawkach'], ['Dlaczego', 'to ostatni krok planu budowy: niezależny przegląd kodu i lista do Twojego odbioru']]],
          ['6. Powiadomienia', [['Co polecam', 'osobny etap, po odbiorze'], ['Dlaczego', 'wymagają nadawcy poza telefonem, czyli decyzji o usłudze i ewentualnym koszcie']]],
          ['7. Synchronizacja między urządzeniami', [['Co polecam', 'tylko jeśli chcesz korzystać z dwóch urządzeń'], ['Dlaczego', 'zmienia ustalenie „bez kont i serwera”; opis jest w dziale „Drugie urządzenie”']]],
        ])}` },

      { id: 'co-nowego', tytul: 'Co nowego', html: `
        <p>Najpierw Twoje odpowiedzi z 26 grudnia, potem domowe wersje sesji z tego samego wieczoru. Dalej check-in i wykresy, ciężka sesja z wyboru, poziom planu, kopia, dni wolne i karta Regularność z poprzednich wydań, a po rozwinięciu to, co weszło wcześniej. Zrzuty pochodzą z aplikacji uruchomionej na komputerze, w szerokości Twojego telefonu, z danymi przykładowymi (żadna liczba na nich nie jest Twoja).</p>
        <h3>Teraz: Twoje odpowiedzi z 26 grudnia</h3>
        <p>Odpowiedziałeś na wszystkie osiem pytań i dopisałeś, że aplikacja ma teraz „podziałać” i sprawdzić się w praktyce. Żadna odpowiedź nie zmienia aplikacji, więc nie ma nowej wersji do włączenia.</p>
        ${karty([
          ['Mniejszy zapas w domu od trzeciego poziomu planu', [['Twoja odpowiedź', 'A: zostaje jak w tabeli autora planu'], ['Co to znaczy', 'od poziomu 3 część ćwiczeń ma mniejszy zapas i ostatnią serię do upadku; w dzień, w którym ocena poranna zmniejsza trening, seria do upadku znika']]],
          ['Co robić po dojściu do górnej granicy powtórzeń', [['Twoja odpowiedź', 'A: nowa kolejność, najpierw ciężar'], ['Co to znaczy', 'powtórzenia, potem ciężar, tempo i pauza, trudniejszy wariant, wyższy zakres']]],
          ['„Dom D” zamiast ciężkiej sesji', [['Twoja odpowiedź', 'A: nie zastępuje sesji z kolejki'], ['Co to znaczy', 'dzień jest zaliczony, sesja A albo B czeka, a „Dom D” nie liczy się do poziomu planu']]],
          ['Reguła o talii w przeglądzie po 2 i 4 tygodniach', [['Twoja odpowiedź', 'A: zostaje do Twojej oceny'], ['Co to znaczy', 'przegląd pokazuje pomiary obok reguły i nie wydaje werdyktu']]],
          ['Trening bez telefonu a awans poziomu planu', [['Twoja odpowiedź', 'A: zostaje jak jest'], ['Co to znaczy', 'do awansu liczą się ciężkie sesje poprowadzone w aplikacji; dzień dopisany później zapala kratkę, ale awansu nie daje']]],
          ['Wieczorny przycisk na ekranie powrotu', [['Twoja odpowiedź', 'A: jedno dotknięcie do wizyty'], ['Co to znaczy', 'wieczorem przycisk od razu zaczyna wizytę i nie pyta o ocenę poranną']]],
          ['Godzina końca treningu, gdy wychodzisz później', [['Twoja odpowiedź', 'B: zostają zaplanowane godziny'], ['Co to znaczy', 'karta na ekranie Dziś liczy koniec od zaplanowanej godziny; do liczenia „od teraz” nie wracam, chyba że o to poprosisz']]],
          ['Porządek na GitHubie', [['Twoja odpowiedź', 'A: tak, zaktualizuj'], ['Co to znaczy', 'zrobione: kto otworzy projekt na GitHubie, widzi aktualny kod i dokumenty; aplikacja na telefonie korzysta z innej kopii i nic się w niej nie zmieniło']]],
        ])}
        <ul>
          <li><b>Wersja iOS: 27.2.1.</b> Apple opisało w wydaniu Safari 26.1 poprawkę <a href="https://developer.apple.com/documentation/safari-release-notes/safari-26_1-release-notes">„Fixed a bottom gap appearing on layouts with viewport-sized fixed containers on iOS”</a>. Twój system jest nowszy, więc ma ją od dawna, a w informacjach Apple o wydaniach 26.2, 27.0, 27.1 i 27.2 nie znalazłem ani podobnej poprawki, ani powrotu tego błędu. Wniosek: jeśli pusty pas pod dolnym paskiem nadal jest, aktualizacja systemu go nie usunie i obejdę go w aplikacji. Nie wiem, na jakim systemie powstał zrzut z 22 grudnia ani czy pas nadal widzisz.</li>
          <li><b>Wymiary ekranu.</b> W tym polu wpisałeś model telefonu, który już znałem. Liczby z wiersza „Ekran” są potrzebne tylko do obejścia pustego pasa, więc pole zostało w dziale „Odpowiedz” jako nieobowiązkowe: wypełnij je tylko wtedy, gdy pas nadal widać.</li>
          <li><b>Aplikacja na innym urządzeniu.</b> Odpowiedź na Twoje pytanie z komentarza i z rozmowy jest w dziale „Drugie urządzenie”.</li>
        </ul>
        <h3>26 grudnia wieczorem: te same sesje w domu, z ćwiczeniami od autora planu</h3>
        <div class="zrzuty">
          ${obraz('dzis-w-domu.jpg', 'Ekran Dziś wieczorem w domu: karta Sesja A, w domu: 6 ćwiczeń, 12 serii, ok. 65 min; odliczanie 35 min do startu o 21:50, Start 21:50, Koniec ok. 22:55; cztery pozycje do odhaczenia: Woda, Słuchawki, Ręcznik, Sprzęt; przycisk Zaczynam i odnośnik Inny plan na dziś; niżej plan wizyty: najpierw walking pad 10–15 min, potem spięcia brzucha z obciążeniem, pompki na podłodze, podciąganie na drążku, każde z przyciskiem filmu', 'Ekran Dziś w domu: Sesja A w wersji domowej.')}
          ${obraz('arkusz-plan-w-domu.jpg', 'Arkusz Plan na dziś przy ustawieniu Dom: na liście Sesja A z harmonogramu, Dom D krótka sesja ok. 30 min w domu na dzień bez czasu z dopiskiem, że Sesja A zostaje następna w kolejce, oraz Wersja skrócona; w części Gdzie zaznaczony Dom, ok. 65 min, obok Siłownia, ok. 65 min; wybrane: Sesja A, w domu 6 ćwiczeń, 12 serii, to ta sama sesja w wersji domowej, i lista sześciu ćwiczeń', '„Inny plan na dziś”: krótka sesja „Dom D” jest osobną pozycją.')}
          ${obraz('sesja-w-domu-rozgrzewka.jpg', 'Ekran rozgrzewki sesji A w domu: Walking pad, 10–15 min, 4–5,5 km/h, zegar w pierścieniu, przypomnienie o zwolnieniu na koniec, a pod nim pole: Wieża: przed treningiem sprawdź, czy wieża stoi stabilnie i śruby są dokręcone, maksymalne obciążenie według producenta 300 kg; przycisk Walking pad zrobiony', 'Rozgrzewka: walking pad i sprawdzenie wieży.')}
          ${obraz('sesja-w-domu-pierwsze.jpg', 'Ekran pierwszego ćwiczenia sesji A w domu: Spięcia brzucha z obciążeniem, kettlebell lub hantel na klatce; przyciski Film i Zamień; wskazówka o serii rozgrzewkowej z połową ciężaru; seria 1 z 2, cel 10–20 powtórzeń, RIR 3; pole ciężaru i licznik powtórzeń; przycisk Zrobione, a pod nim pole: Kettlebell, przed każdą serią sprawdź blokadę talerzy, Hantle, przed każdą serią sprawdź, czy zakrętki są dokręcone', 'Pierwsze ćwiczenie: komunikat sprzętu jest pod przyciskiem.')}
          ${obraz('sesja-w-domu-podciaganie.jpg', 'Ekran ćwiczenia w domu: Podciąganie na drążku, drążek wieży, podchwyt; przyciski Film i Zamień; pole z komunikatem: Wchodź na drążek ze stopnia, nie skacz, schodź kontrolowanie; seria 1 z 2, cel 3–10 powtórzeń, RIR 3; licznik powtórzeń i przycisk Zrobione z dopiskiem przerwa 2 min ruszy sama', 'Podciąganie: komunikat z planu i cel serii.')}
          ${obraz('arkusz-zamien-w-domu.jpg', 'Arkusz Zamień ćwiczenie przy podciąganiu na drążku: Zrób później oraz Negatywne podciąganie, drążek wieży, wejście ze stopnia, 2 serie, 3–5 powtórzeń po 5 s opuszczania, gdy podciąganie na drążku wychodzi na mniej niż 3 powtórzenia; pod spodem zdanie, że zamiennik ma tę samą liczbę serii i przerwę, a zapamiętany wraca przy następnej takiej sesji', '„Zamień”: zamiennik z planu domowego.')}
        </div>
        <ul>
          <li><b>Sesja zostaje sobą.</b> Przy ustawieniu „Dom” ekran Dziś pokazuje „Sesja A”, „Sesja B”, „Wizyta L1” albo „Wizyta L2” z dopiskiem o domu. Kolejka, poziom planu, liczba serii i przerwy są takie same jak na siłowni; zmieniają się ćwiczenia, zakres powtórzeń i zapas. „Dom D” i „walking pad i dead bug” przestały zastępować sesje.</li>
          <li><b>Ćwiczenia</b> pochodzą z tabeli autora planu. Sesja A: spięcia brzucha z obciążeniem, pompki, podciąganie, wznosy bokiem z hantlami, prostowanie ramion leżąc, przysiad z kettlebellem. Sesja B: unoszenie kolan na wieży, Pallof press z gumą, rozpiętki na podłodze, wiosłowanie kettlebellem, odwrotne rozpiętki, uginanie ramion, przysiad sissy, ślizgowe uginanie nóg. Wszystkie pozycje z liczbami są w dziale „Trening w domu”.</li>
          <li><b>„Zamień”</b> przy każdym ćwiczeniu podaje zamiennik z tej samej tabeli, z tą samą liczbą serii i przerwą. Przełącznik „Zapamiętaj to ćwiczenie dla tej sesji w domu” robi z zamiany stały wybór.</li>
          <li><b>„Dom D”</b> jest teraz w „Inny plan na dziś” jako krótka sesja na dzień bez czasu: dzień jest zaliczony, ale sesja A albo B zostaje następna w kolejce (potwierdziłeś to 26 grudnia).</li>
          <li><b>Komunikaty z planu:</b> sprawdzenie wieży na ekranie rozgrzewki; uwaga samego ćwiczenia nad przyciskiem „Zrobione”, na przykład „Wchodź na drążek ze stopnia, nie skacz”; hantle i kettlebell pod przyciskiem, przy pierwszym ćwiczeniu, które ich używa. Po ćwiczeniach w leżeniu i po przysiadach jest przypomnienie o powolnym wstawaniu. Te same uwagi są w karcie ćwiczenia.</li>
          <li><b>Negatywne podciąganie</b> ma na ekranie tempo i warunek końca serii z planu („każde powtórzenie to 5 s opuszczania; koniec, gdy opuszczanie krótsze niż 3 s”), także wtedy, gdy zamienisz na nie podciąganie po pierwszej serii.</li>
          <li><b>Od trzeciego poziomu planu</b> (najwcześniej w trzecim tygodniu, po dwóch tygodniach z kompletem ciężkich sesji) część ćwiczeń ma w domu mniejszy zapas i ostatnią serię do upadku; ekran pisze to wprost, na przykład „RIR 1, w ostatniej serii 0”. W dzień, w którym ocena poranna zmniejsza trening, seria do upadku znika.</li>
          <li><b>Po górnej granicy powtórzeń</b> aplikacja podaje w domu kolejny krok z planu danego ćwiczenia, na przykład przy pompkach „pauza 1 s na dole”, zamiast ogólnego „ciężar o poziom wyżej”. Gdy plan nie zaczyna od powtórzeń (podciąganie), podaje całą kolejność i nie zgaduje, na którym kroku jesteś. Licznik powtórzeń wraca na dół zakresu tylko przed większym ciężarem.</li>
          <li><b>Postęp i Regularność:</b> wykresy i dowody postępu idą teraz po pompkach, podciąganiu, wiosłowaniu kettlebellem i spięciach z obciążeniem; pompki i podciąganie mają dowód w powtórzeniach, także na ekranie po wizycie. Zapamiętane negatywy mają własny wykres zamiast podciągania. Ćwiczenia z siłowni zostają na liście, jeśli mają zapisane serie.</li>
          <li><b>Wykres i check-in biorą ciężkie sesje.</b> Spięcia z obciążeniem robisz w sesji A i, lżej, w wizycie L1. Wykres, dowód postępu i wynik w check-inie idą po sesji A; inaczej wykres skakałby co drugi dzień, a autor planu dostawałby wynik z lżejszej wizyty. Check-in dopisuje też, że w tygodniu była krótka sesja „Dom D”.</li>
          <li><b>Plan 5–16 w domu</b> ma nowe listy wariantów pod Twój sprzęt (drążek, poręcze, kettlebell, krótkie gumy). Zapas zostaje tam na razie taki jak na siłowni.</li>
          <li><b>Nowe karty i filmy:</b> jedenaście kart z dokumentu (od podciągania po martwy ciąg na jednej nodze) i filmy do nich oraz do pięciu kart, które filmu dotąd nie miały. Listę filmów i zastrzeżenie, że ich nie oglądałem, znajdziesz w dziale „Trening w domu”.</li>
          <li><b>Czego ta wersja nie robi:</b> nie obniża zapasu w planie 5–16 w domu (autor podał zasadę, nie liczby), nie oznacza „sufitu sprzętu” i nie ma „Dom D” w planie 5–16. Wszystko to jest w prośbie o doprecyzowanie.</li>
        </ul>
        <h3>Z 26 grudnia rano: przełącznik „Gdzie trenujesz”</h3>
        <div class="zrzuty">
          ${obraz('ustawienia-gdzie-trenujesz.jpg', 'Ustawienia, dział Plan: na górze przełącznik Gdzie trenujesz z zaznaczonym Dom, wersje domowe z planu, i zdaniem, że każdy dzień ma od razu wersję domową, pojedynczy dzień zmienia się w Inny plan na dziś, a zmiana działa od dziś; niżej wariant planu Codzienny: 7 dni, 3 ciężkie sesje', 'Ustawienia: „Gdzie trenujesz”.')}
          ${obraz('regularnosc-w-domu.jpg', 'Karta Regularność w środę: kafel Tydzień 1 z liczbą 2 z 7 zaliczonych dni i kafel Passa 2 dni; w pasku tygodnia poniedziałek i wtorek mają pełne kratki po sesji A i wizycie L1 zrobionych w domu', 'Poniedziałek i wtorek w domu: kratki jak po wizycie na siłowni.')}
        </div>
        <ul>
          <li><b>Jeden przełącznik zamiast codziennego wyboru.</b> „Gdzie trenujesz” jest w Ustawieniach, na górze działu „Plan”. Przy „Dom” każdy dzień od razu ma wersję domową z planu. Zmiana działa od dziś, a wcześniejsze dni zostają w siatce bez zmian.</li>
          <li><b>Siłownia na jeden dzień:</b> „Inny plan na dziś”, część „Gdzie”. Karta dnia pisze wtedy, że to Twój wybór, i podaje, co wypadało z planu. Następnego dnia wraca dom.</li>
          <li><b>Godziny w domu:</b> start o godzinie z Ustawień (dotąd była to godzina wyjścia), bez doliczania dojścia, i przewidywany koniec. Wieczorem karta odlicza do startu, tak jak dotąd do wyjścia.</li>
          <li><b>Lista rzeczy</b> w domu: woda, słuchawki, ręcznik i sprzęt zamiast torby. W dniu samego walking padu pozycji „Sprzęt” nie ma.</li>
          <li><b>Check-in i przegląd</b> dopisują, ile ciężkich sesji było w domu, na przykład „ciężkie sesje: 2 z 3 (w domu: 2)”.</li>
          <li><b>Kratka:</b> sesja z ćwiczeniami zrobiona w domu ma kratkę pełnej albo niepełnej wizyty. Osobną kratkę ma sam walking pad. Liczniki tygodnia, passa i tygodnie ukończone liczą się tak samo jak dotąd.</li>
          <li><b>Uzupełnianie dni:</b> czwarty przycisk nazywa się „Walking pad”. Trening w domu zrobiony bez telefonu wpisujesz jako „Pełna” albo „Skrócona”.</li>
        </ul>
        <h3>Z 25 grudnia: check-in tygodnia, wykresy i przegląd</h3>
        <div class="zrzuty">
          ${obraz('postep-checkin.jpg', 'Karta Postęp w niedzielę: ramka Check-in tygodnia 4 z przyciskiem Zrób check-in i przypomnieniem o przeglądzie po 4 tygodniach, niżej przełącznik zakresu i wykres wyciskania na maszynie z ciężarem i powtórzeniami; w dolnym pasku kropka przy karcie Postęp', 'Niedziela: karta „Postęp” z check-inem do zrobienia.')}
          ${obraz('arkusz-checkin.jpg', 'Arkusz Check-in: tydzień 4 w całości: zdanie, że dzisiejszy dzień jest jeszcze otwarty, pole Talia w cm z wpisaną liczbą, odnośnik do ramienia i klatki, przełącznik Zdjęcia zrobione, pole uwag, liczby tygodnia (średnia masa, zaliczone dni i ciężkie sesje, najwyższa ocena poranna, spięcia brzucha na maszynie) i dwa przyciski: Zapisz check-in oraz Zapisz i skopiuj do rozmowy', 'Arkusz check-inu w całości: pola, liczby tygodnia i dwa przyciski zapisu.')}
        </div>
        <ul>
          <li><b>Kiedy:</b> w niedzielę, a gdy nie zdążysz, jeszcze do środy. Przypomina kropka przy karcie „Postęp”, ramka na górze tej karty, linia po zakończonej wizycie i odnośnik obok „Gotowe” przy porannej ocenie. Ekran Dziś wygląda poza tym jak dotąd.</li>
          <li><b>Co wpisujesz:</b> talię co tydzień, ramię i klatkę co cztery tygodnie (pierwszy raz od razu), przełącznik „Zdjęcia zrobione” i uwagi. Wszystko nieobowiązkowe.</li>
          <li><b>Co liczy aplikacja:</b> średnią masy z porannych pomiarów, zaliczone dni na tle planowych, ciężkie sesje, najwyższą ocenę poranną z bazą, dni z objawami i ostatni wynik spięć brzucha na maszynie. Dni i sesje liczy tak samo jak karta Regularność.</li>
          <li><b>Rano przed wizytą</b> arkusz mówi, że dzisiejszy dzień jest jeszcze otwarty, a tekst do skopiowania ma dopisek „przed dzisiejszą wizytą”. Po treningu liczby są już pełne.</li>
          <li><b>Zapisz i skopiuj do rozmowy:</b> jeden przycisk zapisuje check-in i składa go w tekst według wzoru z Twojego planu. Samo „Kopiuj do rozmowy” jest też na karcie.</li>
          <li><b>Niezapisany wpis nie przepada:</b> gdy arkusz zamknie się przez przypadek albo telefon przeładuje aplikację, wpisy wracają przy następnym otwarciu.</li>
          <li><b>Poprawki:</b> lista „Check-iny” na dole karty otwiera każdy tydzień planu od instalacji aplikacji. Check-in da się zmienić, uzupełnić po czasie albo usunąć (usunięcie pyta drugi raz).</li>
          <li><b>Zły wpis</b> (na przykład talia 20 cm) niczego nie zapisuje: arkusz wraca do pola i mówi, jaki zakres przyjmuje.</li>
          <li><b>Zdjęcia sylwetki</b> zostają w galerii telefonu, tak jak ustaliliśmy. Aplikacja pamięta tylko, czy je zrobiłeś.</li>
        </ul>
        <div class="zrzuty">
          ${obraz('wykres-cwiczenie.jpg', 'Wykres Wyciskanie na maszynie: nad wykresem ostatni wynik z datą i RIR, pierwsze pole z ciężarem w kilogramach, drugie z powtórzeniami średnio na serię i szarym pasmem zakresu z planu, wspólna oś czasu z datami poniedziałków', 'Ćwiczenie: ciężar i powtórzenia na wspólnej osi czasu.')}
          ${obraz('wykres-ocena.jpg', 'Wykres Ocena poranna: linia ocen dzień po dniu, przerywane linie bazy i dwóch progów z podpisami po prawej, żółty romb pod wykresem w dniu z objawami po wysiłku i legenda', 'Ocena poranna z bazą, progami i dniem z objawami.')}
        </div>
        <ul>
          <li><b>Cztery główne ćwiczenia</b> (wyciskanie na maszynie, ściąganie drążka, wiosłowanie siedząc, spięcia brzucha): ciężar i powtórzenia to dwa pola o wspólnej osi czasu, a szare pasmo to zakres powtórzeń z planu. Gdy powtórzenia dochodzą do górnej granicy pasma, czas na większy ciężar.</li>
          <li><b>Sprzęt:</b> wykres idzie po sprzęcie z ciężkiej sesji (spięcia brzucha: maszyna). Wizyty lekkie na innym sprzęcie mają własną historię.</li>
          <li><b>Dodatek ode mnie, ponad plan tej części:</b> każde inne ćwiczenie ma taki sam wykres. Dotknij go na liście „Ostatni wynik w każdym ćwiczeniu”.</li>
          <li><b>Serie na partię:</b> ile serii zrobiłeś w tym albo poprzednim tygodniu na tle planu tygodnia.</li>
          <li><b>Ocena poranna:</b> linia bazy i dwa progi, od których plan dnia się zmniejsza i skraca. Dzień z objawami po wysiłku ma romb pod wykresem.</li>
          <li><b>Masa i talia</b> są tylko wykresami, bez ocen i celów, tak jak ustaliliśmy 15 grudnia. Masa to średnia tygodnia z porannych pomiarów.</li>
          <li><b>Liczby zawsze pod ręką:</b> dotknięcie wykresu pokazuje wynik z wybranego dnia (z RIR), a „Pokaż liczby” otwiera tabelę. Wykres pojawia się od dwóch punktów; wcześniej stoi sama liczba.</li>
          <li><b>Zakres:</b> 4 tygodnie, 12 tygodni albo całość, jednym przełącznikiem dla wszystkich wykresów.</li>
        </ul>
        <div class="zrzuty">
          ${obraz('arkusz-przeglad.jpg', 'Arkusz Przegląd po 4 tygodniach: przełącznik 2 albo 4 tygodnie, liczby tydzień po tygodniu z zaliczonymi dniami, ciężkimi sesjami, najwyższą oceną, średnią masą i talią, przy bieżącym tygodniu dopisek, że dzisiejszy dzień jest jeszcze otwarty, niżej pierwsza i ostatnia wizyta w wyciskaniu na maszynie', 'Przegląd: liczby z czterech tygodni w jednym miejscu.')}
          ${obraz('arkusz-przeglad-reguly.jpg', 'Arkusz przeglądu, część z regułami z planu: przy regule o pogorszeniu po wysiłku ramka z napisem Według liczb: dotyczy i datą, przy regule o wizytach Według liczb: nie dotyczy, pozostałe reguły z dopiskiem Do Twojej oceny', 'Reguły z planu: dwie sprawdzone z liczb, reszta do Twojej oceny.')}
        </div>
        <ul>
          <li><b>Przegląd po 2 i 4 tygodniach</b> to reguły „Decyzje po 2 i 4 tygodniach” z Twojego planu, pokazane obok liczb z okresu.</li>
          <li><b>Aplikacja niczego nie zmienia w planie.</b> Przy dwóch regułach sama pisze „dotyczy” albo „nie dotyczy”: objawy po wysiłku co najmniej raz i za mało zaliczonych dni przez dwa tygodnie z rzędu. Gdy liczby nie pozwalają tego uczciwie ocenić (na przykład rozstrzyga dzisiejszy dzień), pisze „nierozstrzygnięte”. Pozostałe reguły oceniasz sam (26 grudnia potwierdziłeś, że tak ma zostać także przy regule o talii).</li>
          <li><b>Kiedy:</b> przypomnienie stoi w ramce check-inu po tygodniu 2 i 4. Przycisk „Przegląd po 2 i 4 tygodniach” pod listą check-inów działa od pierwszej niedzieli planu, także po starcie planu 5–16 (pokazuje wtedy ostatnie tygodnie planu 1–4).</li>
          <li><b>Kopiuj przegląd do rozmowy</b> wkłada do schowka liczby i wynik dwóch sprawdzonych reguł.</li>
          <li><b>Jedno słowo mniej niż w Twoim dokumencie:</b> reguła o spadającej masie brzmi w aplikacji „Masa spada”. Kod aplikacji leży w publicznym miejscu, a pominięte słowo mówi o Twojej historii. Jeśli wolisz brzmienie z dokumentu, napisz.</li>
        </ul>
        <h3>Z poprzedniego wydania: ciężka sesja do wyboru każdego dnia</h3>
        <div class="zrzuty">
          ${obraz('arkusz-ciezka.jpg', 'Arkusz Plan na dziś w czwartek: na liście Wizyta L2 z harmonogramu, zaznaczona Sesja A z dopiskiem Następna ciężka sesja z kolejki, w całości, oraz Wersja skrócona; niżej wybór miejsca (siłownia albo dom, po ok. 65 min), lista sześciu ćwiczeń i zdanie o jutrzejszym dniu', 'Czwartek, dzień lekki: na liście jest Sesja A z kolejki.')}
          ${obraz('dzis-ciezka.jpg', 'Ekran Dziś po wyborze: karta Sesja A z dopiskiem Twój wybór na dziś, plan z harmonogramu Wizyta L2, sześć ćwiczeń, dwanaście serii, godziny wyjścia i przycisk Zaczynam wizytę', 'Ekran Dziś po wyborze: zwykła ciężka sesja.')}
        </div>
        <ul>
          <li><b>Gdzie:</b> „Inny plan na dziś” pod przyciskiem „Zaczynam wizytę”, część „Co robisz”. Pozycja nazywa się tak jak sesja, na przykład „Sesja A”.</li>
          <li><b>Kiedy:</b> każdego dnia, w którym kalendarz sam nie daje pełnej ciężkiej sesji. W dniu lekkim, w dniu wolnym z planu, dzień po innej ciężkiej sesji i w dniu, który zaznaczyłeś jako wolny.</li>
          <li><b>Która sesja:</b> zawsze następna z kolejki. Po sesji A jest B, po B znowu A, niezależnie od dnia tygodnia.</li>
          <li><b>W całości:</b> te same ćwiczenia, serie i zapas powtórzeń co w dniu ciężkim z kalendarza. Ocena poranna jej nie zmniejsza ani nie skraca, także przy zaznaczonych objawach. Pasek oceny na ekranie Dziś mówi wtedy „ciężka sesja z Twojego wyboru, w całości”.</li>
          <li><b>Gorszy dzień w dniu ciężkim:</b> gdy ocena poranna zmniejsza albo skraca plan z kalendarza, na liście jest ta sama sesja z dopiskiem „w całości”.</li>
          <li><b>Plan z kalendarza się nie zmienił.</b> Kto nie dotknie „Inny plan na dziś”, dostaje to samo co dotąd, razem z korektą z oceny porannej.</li>
          <li><b>Dzień po:</b> jeśli sesję zrobisz dzień przed jej terminem, w dniu terminu aplikacja pokaże wizytę lekką z poprzedniego dnia i napisze dlaczego. Ciężką wybierzesz wtedy tak samo.</li>
          <li><b>W domu:</b> „Dom” w części „Gdzie” daje tę samą sesję w wersji domowej (od 26 grudnia; wcześniej „Dom D”).</li>
          <li><b>Poziom planu:</b> sesja z wyboru liczy się do kompletu tygodnia. Opuszczony dzień ciężki nie zamyka już awansu, dopóki do niedzieli zostają dni; arkusz „Poziom planu” mówi, ile sesji brakuje. Dzień zaznaczony jako wolny też go nie zamyka: arkusz pisze wtedy, że komplet jest możliwy, jeśli w takim dniu wybierzesz ciężką sesję.</li>
          <li><b>Bez zmian:</b> jedna wizyta dziennie, limit wersji skróconej, reguły awansu.</li>
        </ul>
        <p><b>Zmieniona zasada planu.</b> Napisałeś, żeby zmienić zasady z dokumentów planu, jeśli mówią co innego. Mówiły: plan 5–16 pozwalał przesuwać sesję rdzenia tylko wtedy, gdy między sesjami jest dzień przerwy albo wizyta lekka, a plan 1–4 nie przewidywał ciężkiej sesji poza poniedziałkiem, środą i piątkiem. W aplikacji i w jej dokumentach obowiązuje teraz nowa zasada. Twoich plików z planami nie mam jak zmienić (są u Ciebie), więc jeśli chcesz mieć w nich to samo, wklej to zdanie:</p>
        <blockquote>Zmiana z 24.12.2026: ciężką sesję (A albo B, w planie na tygodnie 5–16 A, B albo C) można zrobić w dowolnym dniu tygodnia, także dzień po poprzedniej i niezależnie od oceny porannej. Jest to zawsze następna sesja z kolejki, w pełnej wersji. Rozkład tygodnia z planu zostaje rozkładem domyślnym.</blockquote>
        <h3>Z poprzedniego wydania: poziom planu i przywracanie kopii</h3>
        <div class="zrzuty">
          ${obraz('arkusz-poziom.jpg', 'Arkusz Poziom planu: tydzień 2 planu, poziom 1 z 4, ciężkie sesje w tym tygodniu 1 z 3, do kompletu brakuje 2 ciężkich sesji, w harmonogramie środa, pozostałą można wybrać w Inny plan na dziś; w poprzednim tygodniu 2 z 3 ciężkich sesji', 'Arkusz „Poziom planu”: jedna brakująca sesja jest w kalendarzu, drugą można wybrać.')}
          ${obraz('arkusz-przywracanie.jpg', 'Arkusz Przywróć dane z kopii: w kopii 3 wizyty i 38 serii, w telefonie 5 wizyt i 59 serii, ostrzeżenie o wpisach, których nie ma w kopii, przełącznik zgody i wyłączony przycisk Zastąp dane w telefonie', 'Przywracanie: starsza kopia wymaga osobnej zgody.')}
        </div>
        <ul>
          <li><b>Poziom planu pod ręką.</b> Data i tydzień na górze ekranu Dziś są przyciskiem (znak › obok). Ekran nie dostał ani jednej linii więcej.</li>
          <li><b>Arkusz „Poziom planu”</b> mówi, co ustala poziom (liczbę serii i zapas powtórzeń), ile ciężkich sesji jest w tym tygodniu i czy awans jest jeszcze możliwy. Wymienia też tygodnie, po których poziom został, razem z powodem.</li>
          <li><b>Dzień wolny w dniu ciężkiej sesji:</b> sesja czeka w kolejce. Możesz ją wybrać innego dnia, a arkusz mówi, ile sesji brakuje do kompletu. Sesja zrobiona mimo dnia wolnego liczy się normalnie.</li>
          <li><b>Objawy po wysiłku</b> nadal powtarzają poziom. Arkusz nazywa to zabezpieczeniem z planu, a nie karą, i prosi, żeby zaznaczać je zawsze, gdy są.</li>
          <li><b>Po wizycie</b>, która domyka komplet ciężkich sesji tygodnia, podsumowanie mówi, że to warunek awansu.</li>
          <li><b>Reguły awansu się nie zmieniły.</b> Zmieniło się tylko to, że aplikacja je tłumaczy.</li>
          <li><b>Przywracanie kopii:</b> „Przywróć dane z kopii” w Ustawieniach i „Mam kopię danych” na ekranie pierwszego uruchomienia.</li>
          <li><b>Najpierw porównanie.</b> Arkusz pokazuje, co jest w kopii, a co w telefonie. Jeśli telefon ma wpisy albo ustawienia, których w kopii nie ma (na przykład dni wolne zaplanowane po jej zrobieniu), wymienia je i wymaga osobnego przełącznika.</li>
          <li><b>Zły plik niczego nie zmienia.</b> Aplikacja odrzuca plik, który nie jest jej kopią, jest uszkodzony albo pochodzi z nowszej wersji, i mówi dlaczego.</li>
          <li><b>Przypomnienie o kopii</b> stoi na dole podsumowania wizyty, gdy kopii nie było od 7 dni albo nigdy. Na ekranie Dziś go nie ma.</li>
        </ul>
        <h3>Wcześniej: planowany dzień wolny</h3>
        <div class="zrzuty">
          ${obraz('regularnosc-nowosci.jpg', 'Karta Regularność po aktualizacji: na górze ramka Nowe w tej karcie z przyciskami Uzupełnij dni, Zaplanuj dni wolne i Ukryj, w dolnym pasku kropka przy karcie Regularność', 'Po aktualizacji: ramka na górze karty i kropka w dolnym pasku.')}
          ${obraz('arkusz-dni-wolne.jpg', 'Arkusz Zaplanuj dzień wolny: tydzień z licznikiem dni wolne 3 z 3, zaznaczone przełączniki przy 24, 25 i 26 grudnia, dzień dzisiejszy i niedziela niedostępne z powodu limitu', 'Arkusz „Zaplanuj dzień wolny” z zaznaczonymi świętami.')}
        </div>
        <ul>
          <li><b>Przycisk „Zaplanuj dzień wolny”</b> jest w karcie Regularność, pod siatką. Arkusz pokazuje dziś i 13 kolejnych dni, każdy z przełącznikiem.</li>
          <li><b>Limit:</b> najwyżej 3 dni wolne w tygodniu liczonym od poniedziałku. Licznik stoi przy każdym tygodniu. Na przełomie dwóch tygodni da się więc zaznaczyć do sześciu dni z rzędu.</li>
          <li><b>Tylko dziś i dni przyszłe.</b> Dnia, który już minął, nie da się ani zaznaczyć, ani zdjąć, więc dzień wolny nie zakryje dnia opuszczonego.</li>
          <li><b>W siatce</b> dzień wolny ma kratkę ze znakiem pauzy, widoczną z wyprzedzeniem. Nie liczy się do passy, do przerwy ani do dni planowych tygodnia.</li>
          <li><b>Nie jest dniem zaliczonym.</b> Nie liczy się do progu tygodnia, a ciężka sesja z takiego dnia czeka w kolejce. Gdy zaznaczone dni sprawiają, że tydzień nie będzie ukończony, arkusz mówi to od razu pod nazwą tygodnia.</li>
          <li><b>Jeśli jednak pójdziesz na trening</b>, wizyta liczy się normalnie, a dzień nie zużywa limitu.</li>
          <li><b>W dniu wolnym</b> ekran Dziś pokazuje plan jak zwykle i jedno zdanie o dniu wolnym. Ekran powrotu w taki dzień się nie pojawia. Jeśli przed dniami wolnymi wypadły dwa dni z rzędu, zobaczysz go w pierwszy zwykły dzień.</li>
          <li><b>Uzupełnianie dni:</b> przy dniu, który był zaplanowany jako wolny, nie ma pozycji „Nie było”, bo dzień wolny mówi to samo. Jeśli jednak trenowałeś, wpisujesz wizytę jak w każdym innym dniu.</li>
          <li><b>Przycisku nie ma na ekranie Dziś</b> celowo: odpuszczenie treningu nie powinno być o jedno dotknięcie od „Zaczynam wizytę”.</li>
          <li><b>Ramka „Nowe w tej karcie”</b> i kropka przy karcie znikają, gdy otworzysz oba arkusze albo dotkniesz „Ukryj”.</li>
        </ul>
        <h3>Wcześniej: regularność, passa i powrót po przerwie</h3>
        <div class="zrzuty">
          ${obraz('regularnosc-stos.jpg', 'Karta Regularność po siedmiu tygodniach: kafel tygodnia, kafel passy, pasek bieżącego tygodnia i siatka 12 tygodni z kratkami o różnych kształtach', 'Karta Regularność po siedmiu tygodniach (dane przykładowe).')}
          ${obraz('ekran-powrotu.jpg', 'Ekran powrotu: zdanie Cel się nie zmienił, informacja, że ostatnia wizyta była 3 dni temu, dwa opuszczone dni i przycisk Wracam do najbliższej wizyty', 'Ekran powrotu po dwóch opuszczonych dniach.')}
        </div>
        <ul>
          <li><b>Siatka 12 tygodni.</b> Każdy wiersz to tydzień planu, każda kratka to dzień. Wiersz „0” to rozruch przed tygodniem 1. Bieżący tydzień ma znacznik z prawej strony. Po tygodniu 12 zaczyna się następna siatka.</li>
          <li><b>Osiem stanów dnia.</b> Każdy ma inny kształt, nie tylko kolor: pełna wizyta, niepełna, wersja skrócona, walking pad, odpoczynek z reguły oceny porannej, dzień opuszczony, wolne z planu i dzień wolny zaplanowany przez Ciebie.</li>
          <li><b>Passa</b> liczy zaliczone dni. Jeden opuszczony dzień jej nie przerywa; przerywają dopiero dwa z rzędu. Dzień wolny z planu nie jest przerwą. Po przerwie kafel nie pokazuje zera: stoi w nim liczba zaliczonych dni od początku, która nie maleje, i zdanie, że nowa passa zaczyna się od najbliższej wizyty.</li>
          <li><b>Tygodnie ukończone</b> (cel: 10 z 12). W planie codziennym tydzień jest ukończony od 5 zaliczonych dni, w tym 2 ciężkich sesji, i liczy się od chwili spełnienia progu.</li>
          <li><b>Dowody postępu</b> pod siatką: o ile wzrósł ciężar od pierwszej wizyty w czterech ćwiczeniach (${['T01', 'T03', 'T04', 'T09'].map((id) => e(nazwa({ id }).toLowerCase())).join(', ')}), tygodnie ukończone i zaliczone dni od początku.</li>
          <li><b>Ekran powrotu.</b> Gdy bezpośrednio przed dzisiejszym dniem wypadły co najmniej dwie wizyty z rzędu, aplikacja zaczyna od ekranu z Twoim zdaniem celu, listą tego, co wypadło (najwyżej trzy ostatnie dni), i jednym przyciskiem. Pokazuje się raz dziennie. Zdanie celu zmienisz w Ustawieniach aplikacji.</li>
          <li>Przed godziną, o której zwykle jesteś na siłowni, przycisk prowadzi na ekran Dziś. Później od razu zaczyna wizytę. W dniu wolnym i w dniu z samym opcjonalnym walking padem ekran mówi to wprost i niczego nie zaczyna.</li>
        </ul>
        <div class="zrzuty">
          ${obraz('po-wizycie-powrot.jpg', 'Podsumowanie wizyty po przerwie: Sesja A zrobiona, kratka zapalona ze znacznikiem powrotu i linia Powrót po przerwie: 2 dni bez wizyty', 'Podsumowanie wizyty, która zakończyła przerwę.')}
          ${obraz('arkusz-wsteczny.jpg', 'Arkusz Uzupełnij wcześniejsze dni: lista dni, przy każdym cztery przyciski: Pełna, Skrócona, W domu, Nie było; trzy dni mają już zaznaczony stan', 'Arkusz „Uzupełnij wcześniejsze dni”.')}
        </div>
        <ul>
          <li><b>Wizyta po przerwie</b> dostaje znacznik na kratce, a podsumowanie mówi, ile dni byłeś bez wizyty. Po jednym opuszczonym dniu jest sam znacznik, bez osobnej linii.</li>
          <li><b>Uzupełnianie dni.</b> Dni sprzed aplikacji i dni bez zapisu dostają jeden z czterech stanów. Uzupełnione dni liczą się do siatki, passy i tygodni ukończonych. Nie zmieniają kolejki sesji ani podpowiedzi ciężaru, bo nie mają serii.</li>
          <li><b>Zmiana planu działa od dziś.</b> Gdy w Ustawieniach zmienisz wariant planu albo włączysz czy wyłączysz plan 5–16, wcześniejsze dni zostają w siatce takie, jakie były. Wolna środa planu podstawowego nie stanie się po zmianie dniem opuszczonym.</li>
          <li>Po wersji skróconej na żądanie podsumowanie pokazuje, ile dni rezerwy zostało w tym tygodniu.</li>
        </ul>
        <details class="zwin"><summary>Wcześniej: 22 i 23 grudnia</summary><div class="srodek">
        <h3>Poprawki z Twoich odpowiedzi (23 grudnia)</h3>
        <div class="zrzuty">
          ${obraz('arkusz-dzien-bez-sesji.jpg', 'Arkusz Plan na dziś w dniu po przesuniętym treningu: Wizyta L1, Sesja C, Wersja skrócona i zaznaczona pozycja Dzień bez sesji', 'Pozycja „Dzień bez sesji” w arkuszu „Plan na dziś”.')}
        </div>
        <ul>
          <li><b>Dzień wolny po przesuniętym treningu.</b> Pozycja „Dzień bez sesji” dotyczy planu na tygodnie 5–16. Gdy ciężki trening zrobisz dzień wcześniej, niż wypadał, następnego dnia aplikacja pokaże lekki trening z poprzedniego dnia. Jeśli wolisz mieć wolne, dotknij „Inny plan na dziś” i wybierz „Dzień bez sesji”. Taki dzień ma w siatce kratkę „wolne z planu”.</li>
          <li><b>Bez asyst.</b> Dipy z asystą zniknęły z zamienników, z ćwiczeń na triceps w planie 5–16 i z listy ćwiczeń.</li>
          <li>Gdy wyciąg do tricepsa jest zajęty, „Zajęta?” proponuje prostowanie ramienia nad głową z hantlem. Wznosy na wyciągu jedną ręką są alternatywą dla barków w sesji C.</li>
        </ul>
        <h3>Wybór planu na dziś (22 grudnia)</h3>
        <div class="zrzuty">
          ${obraz('dzis-inny-plan.jpg', 'Ekran Dziś w dniu lekkim: karta Wizyta L1, przycisk Zaczynam wizytę, a pod nim odnośnik Inny plan na dziś', 'Odnośnik jest pod głównym przyciskiem. Kto go nie dotknie, zaczyna wizytę jak dotąd.')}
          ${obraz('arkusz-plan-dom.jpg', 'Arkusz Plan na dziś we wtorek: wybrana Wizyta L1, miejsce Dom, pod spodem opis: dzień lekki z planu, w domu: 3 ćwiczenia, 4 serie, ok. 55 min; spięcia brzucha z obciążeniem, deska bokiem, wznosy bokiem z hantlami', 'Arkusz „Plan na dziś” po wyborze domu w dniu lekkim.')}
        </div>
        <ul>
          <li><b>Co robisz:</b> plan z harmonogramu, następna ciężka sesja z kolejki (od 24.12, każdego dnia) albo wersja skrócona (bieżnia 15–20 min i 1 seria brzucha). We wtorek planu podstawowego dochodzi walking pad zamiast Dom D.</li>
          <li><b>Gdzie:</b> siłownia albo dom. Od 26 grudnia dom oznacza w obu planach tę samą sesję w wersji domowej (wcześniej w planach 1–4: „Dom D” i walking pad z dead bugiem).</li>
          <li>Wybór dotyczy tylko dzisiejszego dnia i działa do startu wizyty. „Jak w planie” cofa go jednym dotknięciem.</li>
          <li>Wersja skrócona na żądanie ma rezerwę 2 dni w tygodniu. Dzień jest zaliczony, a sesja A, B albo C wraca do kolejki.</li>
          <li>Reguła oceny porannej ma pierwszeństwo przed planem z harmonogramu i wersją skróconą. Ciężka sesja, którą wybierzesz sam, jest zawsze w całości.</li>
        </ul>
        <h3>Plan na tygodnie 5–16 (22 grudnia)</h3>
        <div class="zrzuty">
          ${obraz('ustawienia-plan-516.jpg', 'Ustawienia, dział Plan 5–16: ramka ze stanem planu, pole Poniedziałek tygodnia 5 i trzy tryby tygodnia: 3 razy, 4 razy, Codzienny', 'Ustawienia: data startu tygodnia 5 i tryb tygodnia.')}
          ${obraz('arkusz-warianty.jpg', 'Arkusz Maszyna zajęta w planie 5–16: Zrób później, pięć wariantów tego samego slotu (dwa siłowniane i trzy domowe: pompki, dipy na poręczach, wyciskanie hantli na podłodze) i przełącznik Zapamiętaj ten wariant dla tej sesji', '„Zajęta?” w planie 5–16: warianty tego samego slotu.')}
        </div>
        <ul>
          <li>Sesje rdzenia A, B, C idą kolejką. Opuszczona wraca jako następna, a z kalendarza nigdy nie wypadają dwie dzień po dniu. Sam możesz wybrać sesję rdzenia każdego dnia.</li>
          <li>Czwarty tydzień każdego bloku to deload: aplikacja sama zmniejsza liczbę serii i podaje RIR 4.</li>
          <li>„Zajęta?” pokazuje warianty tego samego slotu, na przykład hantle na skosie zamiast maszyny. Przełącznik „Zapamiętaj ten wariant” robi z zamiany stały wybór dla tej sesji.</li>
          <li>W sesji C biceps i triceps idą superserią: po serii jednego aplikacja sama przechodzi do drugiego.</li>
          <li>Lista ćwiczeń ma teraz 41 kart i każda ma film. Filmów dobranych 26 grudnia nie oglądałem (dział „Trening w domu”).</li>
          <li>Tryb tygodnia możesz zmieniać w trakcie planu. Od piątego tygodnia planu 1–4 ekran Dziś przypomina o planie 5–16, dopóki go nie włączysz.</li>
        </ul>
        </div></details>` },

      { id: 'dom', tytul: 'Trening w domu', html: `
        <p>Od 26 grudnia trenujesz w domu i chciałeś, żeby dom był równoważny siłowni, łącznie z ciężkimi dniami. Autor planu odpowiedział dokumentem z wersjami domowymi i aplikacja już według niego prowadzi. Tu jest wszystko w tej sprawie: jak to działa, Twoje sesje pozycja po pozycji, trzy rzeczy do sprawdzenia, co zostało otwarte, prośba o doprecyzowanie, filmy, serie do upadku i zakupy.</p>
        <h3>Jak to teraz działa</h3>
        ${karty([
          ['Dzień ciężki (sesja A albo B)', [['Siłownia', 'pełna sesja na maszynach, ok. 65 min'], ['Dom', 'ta sama sesja z kolejki: te same partie, ta sama liczba serii i przerwy, ćwiczenia z planu domowego; liczy się do kolejki, poziomu planu i tygodnia tak samo'], ['Na dzień bez czasu', '„Dom D”, ok. 30 min: dzień zaliczony, ale sesja z kolejki zostaje następna']]],
          ['Dzień lekki (wizyta L1 albo L2)', [['Siłownia', 'bieżnia 20–25 min i 3 ćwiczenia'], ['Dom', 'walking pad 20–25 min i te same 3 pozycje na sprzęcie domowym'], ['Wersja skrócona', 'walking pad 15–20 min i 1 seria pierwszego ćwiczenia; pod „Zamień” jest też dead bug']]],
          ['Plan 5–16', [['Siłownia', 'warianty na maszynach'], ['Dom', 'nowe listy wariantów pod Twój sprzęt (drążek, poręcze, kettlebell, krótkie gumy); zapas na razie taki jak na siłowni']]],
        ])}
        <p>Sposób, który wybrałem, to przełącznik wewnątrz ćwiczenia, tak jak w planie 5–16. Sesje, kolejka, poziomy, passa i wykresy zostają te same, a każda pozycja ma wersję na siłownię i do domu. Autor planu potwierdził ten układ w swoim dokumencie.</p>
        <h3>Twoje sesje w domu, pozycja po pozycji</h3>
        <p>Liczby pochodzą wprost z danych aplikacji, czyli z tabeli autora planu. Tam, gdzie są cztery liczby, dotyczą kolejno poziomu planu 1, 2, 3 i 4. Poziom rośnie co tydzień, o ile poprzedni tydzień miał komplet ciężkich sesji; swój zobaczysz po dotknięciu daty na górze ekranu Dziś.</p>
        ${sesjaDom('A', 'Sesja A: brzuch, klatka, najszerszy, bok barków, triceps, nogi')}
        ${sesjaDom('B', 'Sesja B: brzuch, klatka, plecy, tył barków, biceps, nogi')}
        ${sesjaDom('L1', 'Wizyta L1 (po walking padzie 20–25 min)')}
        ${sesjaDom('L2', 'Wizyta L2 (po walking padzie 20–25 min)')}
        <h3>Trzy rzeczy do sprawdzenia przy pierwszych sesjach</h3>
        <p>Autor planu nie mógł ich wiedzieć i sam je tak oznaczył. Żadnej nie musisz zgłaszać: aplikacja ma na każdą zamiennik pod przyciskiem „Zamień”, z tą samą liczbą serii.</p>
        ${karty([
          ['Ile razy się podciągniesz (sesja A)', [['3 razy albo więcej', 'zostaje podciąganie; zapisujesz powtórzenia'], ['Mniej niż 3', '„Zamień”, „Negatywne podciąganie”; potem jeszcze raz „Zamień” i przełącznik „Zapamiętaj to ćwiczenie dla tej sesji w domu”']]],
          ['Czy wieża ma oparcie i podpórki na przedramiona (sesja B, wizyta L2)', [['Ma', 'unoszenie kolan w podporze, jak na siłowni'], ['Nie ma', '„Zamień”, „Odwrotne spięcia brzucha”, i zapamiętaj']]],
          ['Czy podłoga jest gładka (sesja B)', [['Tak', 'ślizgowe uginanie nóg na ręczniku albo w skarpetach'], ['Nie', '„Zamień”, „Rumuński martwy ciąg”, i zapamiętaj']]],
        ])}
        <h3>Co zostało otwarte</h3>
        <ul>
          <li><b>Potwierdziłeś 26 grudnia:</b> mniejszy zapas od trzeciego poziomu, nową kolejność progresji i „Dom D” poza kolejką. Zostają tak, jak są w aplikacji.</li>
          <li><b>Do autora planu:</b> dziesięć pytań, na które dokument nie odpowiada liczbą. Najważniejsze: zapas w tygodniach 5–16 w domu. Dokument mówi „od tygodnia 5 zasady obowiązują we wszystkich tygodniach roboczych”, ale nie podaje liczb dla poszczególnych ćwiczeń, więc aplikacja zostawia tam zapas z siłowni. Reszta to drobiazgi: odwrotne rozpiętki jednorącz czy oburącz, zakres dla dipów, „Dom D” w planie 5–16, czym sesja C ma się w domu różnić od A. Nic z tego nie zmienia treningu przed końcem tygodnia 4.</li>
          <li><b>Zakupy:</b> średnica otworu talerzy do Twoich hantli i to, czy wyciąg da się zamocować do drążka wieży. Autor planu zostawił to otwarte, ja też tego nie sprawdzałem; cen nikt nie sprawdzał.</li>
          <li><b>Podciąganie z odciążeniem długą gumą</b> autor wymienił jako opcję do Twojej decyzji. Nie dodałem go, bo 23 grudnia napisałeś „żadnych asyst”. Jeśli tu chcesz inaczej, napisz.</li>
        </ul>
        <div class="rzad"><button class="btn glowny" type="button" data-kopiuj="prosba-do-autora">Kopiuj prośbę o doprecyzowanie</button></div>
        <details class="zwin"><summary>Pokaż treść prośby</summary><div class="srodek"><pre class="zawin" id="prosba-do-autora">${e(PROSBA)}</pre></div></details>
        <h3>Filmy do ćwiczeń domowych</h3>
        <p>Dokument zostawił filmy otwarte. Dobrałem je po tytule, kanale i opisie z wyszukiwarki, a każdy odnośnik sprawdziłem: film istnieje i da się osadzić w aplikacji. <b>Żadnego nie oglądałem</b>, więc może się zdarzyć film z innym sprzętem albo dłuższy, niż byś chciał. Własny film ustawisz w aplikacji: karta Ćwiczenia, wybrane ćwiczenie, „Inny film do tego ćwiczenia”.</p>
        <details class="zwin"><summary>Lista filmów</summary><div class="srodek">${filmyDomowe}</div></details>
        <h3>Serie do upadku: co postanowił autor planu i na czym się oparł</h3>
        <p><b>Krótko:</b> na poziomach 1 i 2 zapas jak na siłowni; od poziomu 3 ostatnia seria do upadku w ćwiczeniach bezpiecznych w pojedynkę, pozostałe serie z zapasem 1; w przysiadach, martwym ciągu, dipach, negatywach i prostowaniu ramion nigdy; wizyty lekkie bez upadku. To węższa wersja Twojej prośby z 26 grudnia; potwierdziłeś ją tego samego dnia.</p>
        <p>Pięć źródeł, według PubMed (sprawdzone 26.12.2026); te same przywołuje dokument autora:</p>
        ${karty([
          ['<a href="https://doi.org/10.1519/JSC.0000000000002200">Schoenfeld i in., 2017</a>: metaanaliza 21 badań', [['Kto i jak długo', 'dorośli bez schorzeń ograniczających trening, co najmniej 6 tygodni, wszystkie serie do upadku'], ['Wynik', 'przyrost mięśni podobny przy obciążeniu do 60% i powyżej 60% maksymalnego; siła maksymalna rosła bardziej przy dużym obciążeniu'], ['Ograniczenie', 'porównuje obciążenia, a nie upadek z zapasem']]],
          ['<a href="https://doi.org/10.1519/JSC.0000000000003454">Lasevicius i in., 2022</a>', [['Kto i jak długo', '25 niewytrenowanych mężczyzn, 8 tygodni, prostowanie nogi'], ['Wynik', 'przy lekkim ciężarze (30% maksymalnego) serie kończone daleko od upadku dały 2,8% przyrostu przekroju mięśnia, a do upadku 7,8%; przy ciężkim (80%) różnicy nie było: 7,7% i 8,1%'], ['Ograniczenie', 'małe badanie, jedno ćwiczenie; „daleko od upadku” znaczyło kilkanaście powtórzeń zapasu']]],
          ['<a href="https://doi.org/10.1007/s40279-022-01784-y">Refalo i in., 2023</a>: metaanaliza 15 badań', [['Kto', 'zdrowi dorośli'], ['Wynik', 'brak przewagi upadku mięśniowego nad seriami kończonymi przed nim (wielkość efektu 0,12; 95% CI od −0,13 do 0,37)'], ['Ograniczenie', 'badania różnie definiują upadek']]],
          ['<a href="https://doi.org/10.1007/s40279-024-02069-2">Robinson i in., 2024</a>: metaregresje', [['Co porównano', 'badania z różnym zapasem powtórzeń'], ['Wynik', 'przyrost mięśni rośnie, im bliżej upadku kończy się seria; dla siły zależność jest pomijalna'], ['Ograniczenie', 'analiza eksploracyjna, zapas szacowany z opisów badań']]],
          ['<a href="https://doi.org/10.1007/s00421-017-3725-7">Morán-Navarro i in., 2017</a>', [['Kto', '10 wytrenowanych mężczyzn, wyciskanie i przysiad'], ['Wynik', 'serie do upadku wydłużały regenerację do 24–48 godzin względem tej samej pracy bez upadku'], ['Ograniczenie', 'mała próba, ciężkie ćwiczenia wielostawowe']]],
        ])}
        <p><b>Co z tego wynika (moja interpretacja, nie zalecenie):</b> z lekkim ciężarem nie wolno kończyć serii bardzo wcześnie, ale „wszystko do upadku” nie ma oparcia w danych: zysk względem zapasu jednego albo dwóch powtórzeń jest mały albo żaden, a koszt w regeneracji jest udokumentowany i przy codziennym treningu wraca następnego dnia. Jedna seria do upadku na ćwiczenie, tylko tam, gdzie upadek jest bezpieczny, mieści się w tym, co te badania pokazują. Żadne z nich nie badało dokładnie Twojego układu (codzienny trening w domu, cztery poziomy), więc to wnioskowanie, a nie dowód.</p>
        <h3>Zakupy: kolejność autora planu</h3>
        <p>Plan jest ułożony na sprzęt, który masz. Poniżej kolejność z dokumentu autora, od tego, co da najwięcej. Cen ani modeli nikt nie sprawdzał.</p>
        ${karty([
          ['1. Dodatkowe talerze do hantli', [['Co dają', 'dłuższy postęp ciężarem w wiosłowaniu hantlem, uginaniu i prostowaniu ramion, wyciskaniu nad głowę, przysiadzie bułgarskim i martwym ciągu, oraz drobniejsze kroki we wznosach bokiem'], ['Zanim kupisz', 'zmierz średnicę gryfu swoich hantli: talerze muszą do niego pasować']]],
          ['2. Długie gumy oporowe', [['Co dają', 'ruchy „wyciągowe”: Pallof press w pełnym zakresie, przyciąganie do twarzy, prostowanie ramion, rozpiętki i uginanie nóg z gumą; zbliżają dom do siłowni w pięciu pozycjach przy małym koszcie']]],
          ['3. Ławka regulowana', [['Co daje', 'wyciskanie hantli płasko i na skosie, rozpiętki w pełnym zakresie, wiosłowanie z podparciem klatki'], ['Kiedy', 'ma sens dopiero z talerzami: przy 10 kg na hantel pompki dają więcej niż wyciskanie']]],
          ['4. Wyciąg mocowany do drążka', [['Co daje', 'pełne odpowiedniki ściągania drążka, prostowania ramion, spięć klęcząc, Pallof pressa, przyciągania liny do twarzy i wiosłowania siedząc'], ['Zanim kupisz', 'sprawdź, czy mocowanie pasuje do drążka Twojej wieży; wymaga talerzy na trzpień']]],
          ['5. Uchwyty do pompek', [['Co dają', 'większy zakres ruchu w pompkach i mniejszy nacisk na nadgarstki; mała zmiana']]],
        ])}
        <p>W poprzednim wydaniu stawiałem wyciąg albo długie gumy na pierwszym miejscu, a talerze na trzecim. Kolejność autora jest lepiej uzasadniona: talerze są najtańsze i przedłużają postęp ciężarem w sześciu pozycjach planu, a wyciąg ma dwa warunki, których nikt jeszcze nie sprawdził. Sztangi autor planu nie wymienia.</p>
        <p>Źródło do gum: według PubMed metaanaliza 8 badań (<a href="https://doi.org/10.1177/2050312119831116">Lopes i in., 2019</a>, z <a href="https://doi.org/10.1177/2050312120961220">korektą z 2020</a>) nie wykazała różnicy w przyroście siły między oporem elastycznym a klasycznym: dla nóg różnica −0,11 (95% CI od −0,40 do 0,19), dla rąk 0,09 (od −0,18 do 0,35). Ograniczenia: wynik dotyczy siły, a nie masy mięśni, a badania obejmowały różne grupy, w tym osoby starsze i w rehabilitacji.</p>` },

      { id: 'plan', tytul: 'Plan 5–16', html: `
        <p>Tak aplikacja czyta Twój dokument „Plan treningowy — tygodnie 5–16”. Liczby pochodzą z jego tabel; generator danych sam porównuje sumy serii na partię z tabelami objętości z dokumentu i zatrzymuje się przy pierwszej różnicy.</p>
        <h3>Bloki</h3>
        ${bloki}
        <h3>Tryby tygodnia</h3>
        ${tryby}
        <p class="maly">A, B, C to sesje rdzenia, D to dodatek, L1–L4 to wizyty lekkie. Kreska oznacza dzień bez sesji z opcjonalnym walking padem.</p>
        <h3>Sesje</h3>
        ${sesje}
        <h3>Serie, powtórzenia i RIR</h3>
        ${kategorie}
        <h3>Sloty i warianty</h3>
        <p class="maly">Pierwszy wariant na liście jest domyślny, chyba że uwaga przy sesji C mówi inaczej. Dipów z asystą tu nie ma: są wyłączone na Twoją prośbę.</p>
        ${sloty}
        <h3>Czego plan nie rozstrzyga</h3>
        <ul>
          <li>Daty startu tygodnia 5 i trybu startowego. Ustawiasz je w aplikacji.</li>
          <li>Filmów do pięciu kart z tego planu. Dobrałem je 26 grudnia razem z filmami do ćwiczeń domowych, bez oglądania treści.</li>
          <li>Maszyny do wyciskania nad głowę: plan odsyła do zadania zero. Do tego czasu slot ma wyciskanie hantli siedząc.</li>
          <li>Marszobiegu zamiast chodu w rozgrzewce. Aplikacja zostaje przy chodzie.</li>
          <li>Planu po tygodniu 16. Aplikacja powie wtedy, że plan jest ukończony, i będzie powtarzać blok 3 razem z deloadem, dopóki nie ustalisz następnego.</li>
        </ul>
        <p class="maly">W dokumencie plan ma status „${e(plan516.meta.status)}” (stan na ${e(plan516.meta.stanNa)}). Aplikacja pokazuje ten status w Ustawieniach.</p>
        <details class="zwin"><summary>Biblioteka ćwiczeń T01–T31</summary><div class="srodek">${biblioteka}</div></details>` },

      { id: 'zalozenia', tytul: 'Moje wybory', html: `
        <p>Lista wszystkiego, co wybrałem sam, bo dokumenty planu albo wcześniejsze decyzje tego nie rozstrzygają. Osiem pozycji potwierdziłeś 23 grudnia, a sześć kolejnych (Z33, Z55, Z90, Z121, Z124, Z127) 26 grudnia. Pozycje Z31–Z42 dotyczą regularności, Z43–Z52 planowanych dni wolnych, Z53–Z62 poziomu planu i kopii danych, Z63–Z72 ciężkiej sesji do wyboru każdego dnia, Z73–Z102 check-inu, wykresów i przeglądu (Z95–Z102 doszły po przeglądzie kodu), Z103–Z120 treningu w domu jako miejsca domyślnego, a Z121–Z146 domowych wersji sesji z dokumentu autora planu (Z141–Z146 doszły po przeglądzie kodu). Jeśli coś ma działać inaczej, napisz mi numer i jak ma być.</p>
        ${tab(['Nr', 'Co wybrałem', 'Skąd'], ZALOZENIA.map((z) => [z[0], e(z[1]), e(z[2])]))}` },

      { id: 'stan', tytul: 'Stan projektu', html: `
        <h3>Zrobione</h3>
        <ul>
          <li><b>Etap 1</b>: badanie, design mapa, komplet 20 decyzji projektowych (kierunek „Nocna siłownia”, akcent bordo, tryb kolorów jak w telefonie).</li>
          <li><b>Punkt 2A, wersja na siłownię</b>: ekran Dziś, prowadzenie przez wizytę, zapis serii, przerwy, film i karta do każdego ćwiczenia, ustawienie i zdjęcie maszyny, kopia danych. Działa bez sieci.</li>
          <li><b>Wersja 2B.1 z 22.12</b>: wybór planu na dziś (siłownia albo dom, wersja skrócona z rezerwą), plan 5–16 z trybami, blokami i wariantami, 9 nowych kart ćwiczeń.</li>
          <li><b>Poprawki z 23.12</b>: dzień bez sesji na życzenie, bez dipów z asystą, hantel jako zamiennik przy zajętym wyciągu do tricepsa.</li>
          <li><b>Regularność z 23.12</b>: karta z siatką 12 tygodni, passa, tygodnie ukończone, ekran powrotu po przerwie, uzupełnianie dni sprzed aplikacji.</li>
          <li><b>Dni wolne z 23.12</b>: planowany dzień wolny i ramka z nowościami w karcie Regularność.</li>
          <li><b>Wersja 2B.6 z 24.12</b>: wyjaśnienie poziomu planu, przywracanie danych z kopii i przypomnienie o kopii po wizycie.</li>
          <li><b>Wersja 2B.8 z 24.12</b>: ciężka sesja z kolejki do wyboru każdego dnia, w całości.</li>
          <li><b>Wersja 2C.1 z 25.12</b>: niedzielny check-in, wykresy w karcie Postęp i przegląd po 2 i 4 tygodniach.</li>
          <li><b>Wersja 2C.2 z 26.12</b>: trening w domu jako miejsce domyślne, godzina startu i końca w domu, kratka sesji zrobionej w domu.</li>
          <li><b>Wersja ${e(wersja.wersja)} z 26.12 wieczorem</b>: domowe wersje sesji A, B, L1 i L2 z dokumentu autora planu, zamiennik domowy z zapamiętaniem, „Dom D” jako krótka sesja, nowe karty i filmy, wykresy i check-in po ćwiczeniach domowych.</li>
          <li><b>26.12 w nocy</b>: Twoje odpowiedzi na osiem pytań zapisane w dzienniku decyzji, kod na GitHubie uporządkowany. Aplikacja bez zmian.</li>
        </ul>
        <h3>Następne</h3>
        <p>Do weryfikacji nic: aplikacja zostaje w tej wersji (Twoja decyzja z 26 grudnia). Pełna lista z uzasadnieniem jest w dziale „Weryfikacja”; w skrócie:</p>
        <ul>
          <li><b>Poprawki z Twoich uwag i z raportu z telefonu.</b></li>
          <li><b>Zapis serii do upadku jako RIR 0.</b> Dziś najmniejsza wartość do zaznaczenia to 1, a plan domowy przewiduje serie do upadku od trzeciego poziomu.</li>
          <li><b>Odpowiedź autora planu na prośbę o doprecyzowanie</b> (nieobowiązkowa): po niej zapas w planie 5–16 w domu i kilka drobiazgów.</li>
          <li><b>Przegląd całości i odbiór</b> tego etapu: ostatni krok planu budowy.</li>
          <li><b>Etap 3</b>: powiadomienia.</li>
        </ul>
        <h3>Znane ograniczenia</h3>
        <ul>
          <li>W planie 5–16 zapas w domu jest taki jak na siłowni, bo autor planu podał dla tych tygodni zasadę, a nie liczby. Zmieni się po jego odpowiedzi.</li>
          <li>Aplikacja nie oznacza „sufitu sprzętu” (pozycji, w której ciężaru nie da się już zwiększyć, a seria przekracza 30 powtórzeń) i nie ma „Dom D” w planie 5–16.</li>
          <li>Siły gumy aplikacja nie zapisuje: przy ćwiczeniach z gumą wpisujesz same powtórzenia.</li>
          <li>Pusty pas pod dolnym paskiem na Twoim iPhonie (zrzut z 22 grudnia). Aktualizacja systemu go nie usunie, bo Twój iOS 27.2.1 ma już poprawkę Apple. Jeśli nadal go widać, potrzebuję wiersza „Ekran” z Ustawień aplikacji.</li>
          <li>Dane nie synchronizują się między urządzeniami; przenosi je tylko plik kopii (dział „Drugie urządzenie”).</li>
          <li>Godzina końca na ekranie Dziś liczy się od zaplanowanej godziny, także gdy zaczynasz później (Twoja decyzja z 26 grudnia).</li>
          <li>Jedna wizyta dziennie (Twoja decyzja B5). Dlatego wybór planu działa do startu wizyty.</li>
          <li>Dni wolnych jest najwyżej 3 w tygodniu. Tygodniowy wyjazd bez treningu zapisze się więc częściowo jako dni opuszczone, a po dwóch z rzędu zobaczysz ekran powrotu.</li>
          <li>Dzień, w którym ocena poranna pozwala odpocząć, jest zaliczony dopiero po dotknięciu „Odpoczywam dziś”. Bez tego jest opuszczony i nie da się go potem uzupełnić jako odpoczynku.</li>
          <li>Uzupełnić można najwyżej 28 ostatnich dni i tylko te, których aplikacja sama nie zapisała.</li>
          <li>Przegląd po 2 i 4 tygodniach obejmuje tylko tygodnie planu 1–4, a reguł o masie, talii i ciężarach aplikacja nie rozstrzyga sama (reguła o talii zostaje do Twojej oceny: Twoja decyzja z 26 grudnia).</li>
          <li>Wykresów opisanych w planie 5–16 (ciężar osobno dla domu i siłowni, porównanie końca bloków) jeszcze nie ma. Zaproponuję je, gdy ustawisz start tego planu.</li>
          <li>Po 12. tygodniu siatka zaczyna się od nowa i ukończonych 12 tygodni nie da się już obejrzeć. Do tego czasu zaproponuję, gdzie je pokazać.</li>
          <li>Karta Regularność liczy tygodnie od startu planu 1–4, a ekran Dziś w planie 5–16 od startu planu 5–16. Jeśli plan 5–16 zaczniesz później niż po czterech tygodniach, numery tygodni na tych dwóch ekranach się rozjadą.</li>
        </ul>
        <h3>Odłożone drobiazgi z przeglądu kodu</h3>
        <p class="maly">Drobne rzeczy, które zauważył niezależny sprawdzający przy kolejnych wersjach. Żadna nie zmienia treningu. Napisz numer, jeśli któraś ma wejść wcześniej. Osiem ostatnich doszło w poprzednim wydaniu; dwie wcześniejsze (ćwiczenia z siłowni w przeglądzie tygodni domowych, wykresy tylko dla ćwiczeń z siłowni) są już poprawione.</p>
        <ol>
          <li>„Wyłącz plan 5–16” działa od razu, bez pytania o potwierdzenie. Datę i tryb da się wpisać ponownie, a wcześniejsze dni w siatce zostają bez zmian.</li>
          <li>Nie da się zapisać RIR 0: przyciski mają 1–5+. Przyda się dopiero w tygodniu 15, przy ostatniej serii 0–1.</li>
          <li>Wskazówka o „tabliczce i numerze otworu” pojawia się także przy ławce.</li>
          <li>Szacunek czasu wizyty w planie 5–16 nie zależy od liczby serii, dopóki nie masz trzech własnych wizyt danej sesji.</li>
          <li>Jeśli po próbie planu 5–16 przesuniesz jego start na późniejszą datę, wizyty z tej próby mogą policzyć się do awansu poziomu w planie 1–4.</li>
          <li>Dwie sprawy czysto techniczne: porządek w plikach z tekstami planu dnia i dodatkowe testy superserii (cofnięcie serii, „Zrób później”, wznowienie wizyty).</li>
          <li>Wizyta, która trwa jeszcze po 4:00 rano, pokazuje swój dzień jako opuszczony, dopóki jej nie zakończysz.</li>
          <li>Jeśli ustawisz start planu na dzień odległy o dwa tygodnie albo więcej, passa i siatka są puste aż do tej daty.</li>
          <li>Zdanie celu zakończone znakiem zapytania albo napisane wielkimi literami wygląda na ekranie powrotu nieładnie.</li>
          <li>Liczba wizyt w Ustawieniach („Na tym telefonie”) liczy także dni uzupełnione ręcznie.</li>
          <li>Ekran powrotu nie ma nagłówka dla czytnika ekranu.</li>
          <li>W bazie bez zapisanego pierwszego dnia aplikacji wpis „nie było” mógłby stać się pierwszym dniem liczenia. Twoja baza ma ten zapis od pierwszej wersji, więc Ciebie to nie dotyczy.</li>
          <li>Ekran powrotu podaje sam dzień tygodnia także wtedy, gdy opuszczone dni były ponad tydzień temu (możliwe, gdy po nich były dni wolne). Czytelniejsza byłaby data.</li>
          <li>Arkusz dni wolnych nie ma testu w przeglądarce dla planu na tygodnie 5–16; jego reguły dla tego planu są sprawdzone testami reguł.</li>
          <li>Odmowa zapisu „Nie było” w dniu wolnym nie ma własnego testu po stronie zapisu. Tej pozycji nie ma w arkuszu, a siatka i tak zostawia taki dzień wolnym.</li>
          <li>Gdyby zapis przy przywracaniu nigdy się nie skończył, arkusz zostałby na „Przywracam…” do ponownego otwarcia aplikacji. Nie ma limitu czasu.</li>
          <li>Przywracanie przy zerwanym połączeniu z bazą danych i przy zaległym zapisie jest zabezpieczone w kodzie, ale nie ma własnego testu w przeglądarce.</li>
          <li>Kopia zrobiona w trakcie wizyty i przywrócona później nie ma własnego testu (wizyta w toku z kopii jest domykana jak każda inna).</li>
          <li>Arkusz przywracania nie porównuje numeru wersji aplikacji z kopii z wersją w telefonie; liczy się tylko wersja zapisu danych.</li>
          <li>Po dołożonej ciężkiej sesji arkusz „Poziom planu” pisze „4 z 3”. Liczba jest prawdziwa, tylko wygląda dziwnie.</li>
          <li>W planie podstawowym zdanie „Do zrobienia” w arkuszu poziomu może wymienić więcej dni, niż brakuje sesji.</li>
          <li>Arkusz „Poziom planu” nie widzi ciężkiej sesji wybranej na dziś, dopóki jej nie zrobisz: przez ten czas wymienia jeszcze następny dzień z kalendarza.</li>
          <li>Jeśli w ostatnią niedzielę planu na tygodnie 1–4 wybierzesz ciężką sesję, pierwszy poniedziałek planu 5–16 pokaże mimo to sesję A.</li>
          <li>W dniu, w którym zmienisz wariant planu (codzienny na podstawowy albo odwrotnie), „dzień po ciężkiej sesji” może zostać policzony według nowego wariantu.</li>
          <li>W dniu wolnym z planu, po wyborze ciężkiej sesji, karta pisze „plan z harmonogramu: Dziś wolne”. Zgrabniej byłoby „dzień wolny”.</li>
          <li>Tydzień starszy niż 16 tygodni, który nie ma zapisanego check-inu, nie ma wiersza na liście check-inów. Zapisane są na niej zawsze.</li>
          <li>Dopisek „aplikacja liczy od…” w check-inie jest nieścisły, gdy uzupełnisz tylko część dni sprzed instalacji: uzupełnione dni są liczone, a dopisek dalej podaje dzień instalacji.</li>
          <li>Szkic niezapisanego check-inu jest jeden. Wpis zaczęty w arkuszu innego tygodnia zastępuje poprzedni szkic.</li>
          <li>W planie 5–16 „Serie na partię” w tygodniu instalacji aplikacji pokazują plan na cały tydzień, a nie od dnia instalacji. Ciebie to nie dotyczy: aplikację masz od grudnia.</li>
          <li>Ciężka sesja dołożona z własnego wyboru nie podnosi planu w „Seriach na partię”, więc może tam stać na przykład „4 z 2”. Liczba jest prawdziwa.</li>
          <li>Starsza wersja aplikacji przyjęłaby kopię danych z nowym wpisem „Walking pad” i pokazała te dni jako opuszczone. Dotyczy tylko kopii zrobionej w nowej wersji i wczytanej na urządzeniu, które jeszcze się nie zaktualizowało; u Ciebie takiej sytuacji nie ma.</li>
          <li>Starszy wpis „W domu” z uzupełniania dni ma w siatce opis „walking pad”. Arkusz uzupełniania i lista wizyt piszą przy nim „w domu albo walking pad, starszy wpis”.</li>
          <li>Opisy w galerii systemu projektowego nie mają testu.</li>
          <li>Serii do upadku nie da się zapisać jako RIR 0: najmniejsza wartość do zaznaczenia to 1. Plan domowy przewiduje takie serie od trzeciego poziomu. Do rozstrzygnięcia przy weryfikacji; do tego czasu serię do upadku zapisz jako RIR 1.</li>
          <li>Narzędzie, które wczytuje dokument autora planu, po przeglądzie zatrzymuje się przy innym brzmieniu zapisu zapasu i przy zmianie sprzętu pod tym samym numerem ćwiczenia. Zostały rzadsze przypadki (listy wariantów planu 5–16, tabela komunikatów bezpieczeństwa); poprawię je przed wczytaniem uzupełnienia od autora. Obecne dane są zgodne z dokumentem.</li>
          <li>Twoje imię jest wpisane w narzędziu i w dwóch testach jako słowo, które ma nie przejść z dokumentów planu do danych aplikacji. W danych go nie ma; adres repozytorium i tak je zawiera.</li>
          <li>Karta Pallof pressa mówi o wyciągu także w wersji z gumą. Tekst karty pochodzi z dokumentu planu, więc pytam o to autora.</li>
          <li>Arkusz przywracania kopii nazywa zapamiętane zamienniki domowe „inne ustawienia”.</li>
          <li>Ekran Dziś w jednym rzadkim układzie (siłownia wybrana na jeden dzień, zaplanowany dzień wolny, wpisana ocena, brak zapisanych maszyn): przycisk filmu ma tylko 2 punkty zapasu nad dolnym paskiem.</li>
          <li>Wizyta zaczęta przed aktualizacją i dokończona po niej: ekran Dziś pokazuje nazwę nowej sesji, a „Wracam do wizyty” otwiera tę starą. Wystarczy włączyć nową wersję przed treningiem.</li>
          <li>Jeśli robiłeś wcześniej sesję „Dom D”, wykresy pompek i wiosłowania idą po jej wariantach, dopóki nowych sesji nie będzie więcej (jedna albo dwie sesje).</li>
        </ol>
        <h3>Jak to sprawdziłem</h3>
        <ul>
          <li>${e(SPRAWDZENIA.testy)}</li>
          <li>${e(SPRAWDZENIA.kryteria)}</li>
          <li>${e(SPRAWDZENIA.przeglad)}</li>
          ${SPRAWDZENIA.strona ? '<li>' + e(SPRAWDZENIA.strona) + '</li>' : ''}
          <li>Nowe i zmienione ekrany obejrzałem na zrzutach w szerokości 440 punktów (tryb ciemny) i 375 (jasny): ekran Dziś w domu z sesją A, arkusz „Plan na dziś” z krótką sesją „Dom D”, rozgrzewkę ze sprawdzeniem wieży, pierwsze ćwiczenie z komunikatem sprzętu pod przyciskiem, podciąganie, negatywy po zamianie, arkusz „Zamień ćwiczenie”, pierwsze ćwiczenie na trzecim poziomie planu i kartę ćwiczenia w bibliotece. Na zrzutach wyłapałem dwie rzeczy, których testy nie widziały: dwa pełne pola nad przyciskiem serii i regułę planu 5–16 pokazaną przy sesji planu 1–4. Poprawiłem je.</li>
          <li>Położenie przycisku „Zrobione” zmierzyłem przy każdym ćwiczeniu czterech sesji domowych na najwyższym poziomie planu, przy ekranie o rozmiarze Twojego telefonu: najniżej kończy się powyżej progu, który zostawia miejsce na wcięcia ekranu iPhone’a.</li>
        </ul>
        <h3>Czego nie zweryfikowałem</h3>
        <ul>
          <li>Niczego na iPhonie. Z nowych rzeczy: sesji w wersji domowej, ekranu ćwiczenia z komunikatami z planu (czy „Zrobione” widać bez przewijania), arkusza „Zamień ćwiczenie” z zapamiętaniem i krótkiej sesji „Dom D”. Z wcześniejszych: przełącznika „Gdzie trenujesz”, ekranu Dziś w domu, check-inu z klawiaturą i schowkiem, wykresów pod palcem, arkusza „Plan na dziś” z ciężką sesją, karty Regularność, ekranu powrotu, arkusza uzupełniania dni, arkusza dni wolnych i wyboru pliku przy przywracaniu kopii.</li>
          <li>Poprawek po przeglądzie nikt niezależny nie czytał drugi raz. Pilnują ich testy, z których każdy najpierw nie przechodził, i próba celowych usterek.</li>
          <li>Twojego sprzętu. Znam go z opisu i ze zdjęć ze sklepów. Czy wieża ma oparcie i podpórki, czy podłoga jest gładka i ile razy się podciągniesz, pokaże pierwsza sesja; aplikacja ma na to zamienniki.</li>
          <li>Treści filmów do ćwiczeń domowych. Sprawdziłem, że istnieją, dają się osadzić i jak się nazywają; nie oglądałem żadnego.</li>
          <li>Samych wersji domowych jako planu treningowego. Aplikacja wykonuje tabelę autora planu i nie ocenia doboru ćwiczeń; sprawdziłem tylko, że liczba serii na partię jest w domu taka sama jak na siłowni, w każdym dniu czterech tygodni obu wariantów planu.</li>
          <li>Liczb check-inu na Twoich prawdziwych danych. Testy używają danych przykładowych; pierwszy check-in pokaże, czy średnia masy, zaliczone dni i ciężkie sesje zgadzają się z tym, co pamiętasz. Jeśli nie, napisz, co się różni.</li>
          <li>Tego, czy wykresy pomagają Ci w decyzjach. Ich dobór pochodzi ze specyfikacji; ocenisz go po kilku tygodniach danych.</li>
          <li>Tego, jak ekran powrotu działa na Ciebie. To, że rzeczowy ton i jeden przycisk pomagają wrócić, jest wnioskiem z badań z etapu 1, a nie pomiarem. Rozstrzygnie pierwsza prawdziwa przerwa.</li>
          <li>Treści czterech nowych filmów. Sprawdziłem, że istnieją i jak się nazywają; nie oglądałem ich.</li>
          <li>Samego planu 5–16 jako planu treningowego. Aplikacja wykonuje to, co jest w dokumencie, i nie ocenia doboru ćwiczeń ani objętości.</li>
        </ul>` },

      { id: 'urzadzenia', tytul: 'Drugie urządzenie', html: `
        <h3>Jak jest dziś</h3>
        <ul>
          <li><b>Dane się nie synchronizują.</b> Aplikacja nie ma konta ani serwera; zapis jest tylko na urządzeniu, na którym ją otwierasz. Na komputerze albo iPadzie (ten sam adres w przeglądarce) działa, ale zaczyna od pustych danych.</li>
          <li><b>Dane przenosi tylko plik kopii.</b> Na telefonie: Ustawienia, „Zrób kopię danych”. Na drugim urządzeniu: „Mam kopię danych: przywróć” na pierwszym ekranie albo „Przywróć dane z kopii” w Ustawieniach. Po treningu to samo w drugą stronę.</li>
          <li><b>Przywrócenie zastępuje wszystko na urządzeniu i niczego nie łączy.</b> To, co w międzyczasie zapisałeś na drugim urządzeniu, przepada. Dlatego jedno urządzenie powinno być główne.</li>
          <li><b>Trening zrobiony gdzie indziej</b>, bez przenoszenia pliku, dopiszesz w karcie Regularność („Uzupełnij wcześniejsze dni”). Kratka i passa się liczą, ale bez serii i ciężarów, a do awansu poziomu taki wpis się nie liczy (Twoja decyzja z 26 grudnia).</li>
          <li>Przenoszenie pliku sprawdziłem tylko w przeglądarce na komputerze, nie na iPhonie.</li>
        </ul>
        <h3>Aplikacja na Macu</h3>
        <p>Adres jest ten sam co na telefonie: <a href="${STRONA}app/">${STRONA}app/</a>. Na komputerze aplikacja rusza od razu w oknie przeglądarki, jako wąska kolumna pośrodku, bez ekranu z instrukcją instalacji.</p>
        <ol>
          <li><b>Otwórz adres w Safari na Macu.</b></li>
          <li><b>W menu „Plik” wybierz „Dodaj do Docka”</b> (po angielsku „Add to Dock”; działa od systemu macOS Sonoma, <a href="https://webkit.org/blog/14445/webkit-features-in-safari-17-0/">opis WebKit</a>). Aplikacja dostaje własną ikonę i okno. Możesz ten krok pominąć: działa też w zwykłej karcie i w Chrome.</li>
          <li><b>Przenieś dane z telefonu.</b> Na telefonie: Ustawienia, „Zrób kopię danych”, w arkuszu udostępniania AirDrop i Twój Mac. Na Macu: pierwszy ekran „Ustaw plan”, na dole „Mam kopię danych: przywróć”, plik silownia-kopia-…json, „Zastąp dane w telefonie”.</li>
        </ol>
        <p>Bez trzeciego kroku Mac zaczyna od pustych danych: nie wie, która sesja jest następna, na jakim jesteś poziomie ani jakie były ostatnie ciężary. Dane na Macu traktuj jako pomocnicze. Safari kasuje dane strony, z której nie korzystasz przez siedem dni używania przeglądarki (<a href="https://webkit.org/blog/10218/full-third-party-cookie-blocking-and-more/">WebKit</a>); czy dotyczy to także aplikacji dodanej do Docka, nie sprawdziłem. Jeśli dane znikną, przenieś kopię z telefonu jeszcze raz.</p>
        <h3>Trening z Makiem, zapis na telefonie</h3>
        <ol>
          <li><b>W trakcie sesji</b> korzystasz z aplikacji na Macu: film, karta ćwiczenia, „Zrobione” po każdej serii, przerwy.</li>
          <li><b>Po sesji, tego samego wieczoru,</b> przejdź tę samą wizytę na telefonie: „Zaczynam”, „Walking pad zrobiony”, a przy każdej serii wpisz liczby z Maca, dotknij „Zrobione” i „Pomiń” przy przerwie.</li>
          <li><b>Gdy Mac pokaże inną sesję albo inny poziom niż telefon,</b> przenieś kopię z telefonu na Maca jeszcze raz: na Macu Ustawienia, „Przywróć dane z kopii”.</li>
        </ol>
        <ul>
          <li>Kratka, passa, kolejka sesji, poziom planu i wykresy na telefonie będą takie jak po zwykłej wizycie.</li>
          <li>Zapisany czas takiej wizyty to kilka minut. Niczego to nie psuje: do szacowania czasu treningu aplikacja bierze tylko wizyty trwające co najmniej 10 minut.</li>
          <li>Ocenę poranną wpisujesz na telefonie, więc Mac o niej nie wie. W dzień z gorszą oceną sprawdź na telefonie, czy plan nie jest zmniejszony.</li>
          <li>Nie zastępuj tego wpisem w „Uzupełnij wcześniejsze dni”: taki wpis nie przesuwa kolejki sesji i nie liczy się do poziomu planu.</li>
          <li>Sprawdziłem, że aplikacja rusza i prowadzi przez plan w oknie przeglądarki Chrome na komputerze. W Safari na Macu i z AirDropem z iPhone’a jej nie sprawdzałem.</li>
        </ul>
        <h3>Czego wymagałaby synchronizacja</h3>
        <p>Miejsca na dane poza telefonem i sposobu, żeby aplikacja rozpoznała, że to Ty. Sam hosting aplikacji już jest (strona projektu na GitHubie) i nic nie kosztuje, ale podaje on tylko pliki i niczego nie zapisuje. Doszłaby więc mała usługa w chmurze albo konto u dostawcy. Przy jednej osobie darmowe progi takich usług zwykle wystarczają; aktualnych cenników nie sprawdzałem.</p>
        ${karty([
          ['1. Automatyczna kopia w chmurze', [['Jak działa', 'po wizycie aplikacja wysyła zaszyfrowaną kopię całości, a drugie urządzenie przy otwarciu pobiera nowszą'], ['Zmiana w kodzie', 'mała do średniej: kopia i przywracanie już są, dochodzi wysyłka, pobieranie i hasło do szyfrowania'], ['Ograniczenie', 'naraz zapisuje jedno urządzenie; zapis z drugiego w tym samym czasie przepada albo wymaga wyboru']]],
          ['2. Łączenie rekord po rekordzie', [['Jak działa', 'każde urządzenie zapisuje swoje, a aplikacja scala wizyty, serie i ustawienia'], ['Zmiana w kodzie', 'duża, ale skupiona w warstwie danych: data zmiany i znacznik usunięcia w każdym rekordzie, reguły konfliktu (na przykład dwie wizyty tego samego dnia), kolejka zapisów bez sieci, logowanie'], ['Co zostaje', 'reguły planu i ekrany prawie bez zmian, bo passa, poziom i wykresy liczą się z zapisanych wizyt']]],
          ['3. Aplikacja natywna z iCloud', [['Jak działa', 'synchronizacja przez konto Apple, bez własnej usługi'], ['Zmiana w kodzie', 'pisanie aplikacji od nowa'], ['Koszt', 'konto deweloperskie Apple: <a href="https://developer.apple.com/programs/whats-included/">99 USD rocznie</a>']]],
        ])}
        <p>Każda z tych dróg zmienia ustalenie z początku projektu: bez kont, logowania i serwera, dane tylko na urządzeniu. W pierwszej dane mogą być szyfrowane na telefonie, więc usługa przechowuje plik, którego nie umie przeczytać.</p>
        <p><b>Co polecam:</b> nic nie zmieniać, dopóki trenujesz z telefonem. Jeśli przy weryfikacji okaże się, że chcesz oglądać wykresy albo trenować z iPada lub komputera, wystarczy pierwsza droga. Druga ma sens dopiero wtedy, gdy naprawdę zapisujesz treningi na dwóch urządzeniach na zmianę.</p>` },

      { id: 'pomoc', tytul: 'Gdy coś nie działa', html: `
        <ul>
          <li><b>Aplikacja nie rusza.</b> Po 15 sekundach pokaże przycisk „Napraw aplikację”. Naprawa pobiera pliki od nowa, a dane zostają.</li>
          <li><b>Ostrzeżenie „Zapis na telefonie się nie udaje”.</b> Dotknij „Ponów teraz”. Jeśli nie znika, dotknij „Zrób kopię danych” i napisz mi o tym.</li>
          <li><b>Ramka „Aplikacja zapisała błąd” w Ustawieniach.</b> Dotknij „Kopiuj opis” i wklej go w rozmowie. Opis zawiera tylko tekst błędu.</li>
          <li><b>Siatka pokazuje dzień jako opuszczony, a trenowałeś.</b> Karta Regularność, „Uzupełnij wcześniejsze dni”, przy tym dniu dotknij właściwego stanu. Dotyczy dni, których aplikacja sama nie zapisała.</li>
          <li><b>Przycisk „Przywróć dane z kopii” jest wyłączony.</b> Pod nim stoi powód: trwa wizyta (dokończ ją albo usuń jej zapis) albo aplikacja działa bez zapisu danych po kłopocie z bazą (zamknij ją i otwórz ponownie).</li>
          <li><b>Aplikacja odrzuca plik kopii.</b> Pod przyciskiem stoi powód. „To nie jest plik kopii z tej aplikacji” znaczy, że wybrałeś inny plik: szukaj nazwy silownia-kopia-…json. „Kopia pochodzi z nowszej wersji” znaczy, że najpierw trzeba włączyć nową wersję aplikacji. Odrzucony plik niczego nie zmienia.</li>
          <li><b>Po „Przywróć dane z kopii” nie otwiera się wybór pliku.</b> Napisz mi, co się dzieje po dotknięciu. Tego miejsca nie mogłem sprawdzić na iPhonie.</li>
          <li><b>Przywróciłeś nie tę kopię.</b> Jeśli przed przywróceniem zrobiłeś kopię obecnych danych, przywróć ją tak samo. Bez niej wpisów, o których ostrzegał arkusz, nie da się odzyskać.</li>
          <li><b>Poziom planu wydaje się za niski.</b> Dotknij daty i tygodnia na górze ekranu Dziś: arkusz wymienia tygodnie, po których poziom został, i powód każdego.</li>
          <li><b>Dnia nie da się zaznaczyć jako wolnego.</b> Pod datą stoi powód: limit 3 dni w tym tygodniu, dzień wolny z planu albo dzień, który ma już zapis. Dnia, który minął, nie ma na liście.</li>
          <li><b>Zaznaczyłeś dzień wolny przez pomyłkę.</b> Ten sam przełącznik go zdejmuje, dopóki dzień nie minął.</li>
          <li><b>Ekran powrotu pojawił się, choć nie było przerwy.</b> Dotknij przycisku: ekran zniknie do następnego dnia. Potem uzupełnij dni, w których trenowałeś bez telefonu, a przerwa zniknie z siatki.</li>
          <li><b>Plan na dziś wygląda inaczej, niż chcesz.</b> „Inny plan na dziś”, potem „Jak w planie”. Jeśli po włączeniu planu 5–16 coś się nie zgadza, „Wyłącz plan 5–16” w Ustawieniach wraca do planu 1–4; zapisane wizyty zostają.</li>
          <li><b>Zniknęła ikona albo zmieniasz telefon.</b> Otwórz adres aplikacji w Safari, dotknij „Udostępnij”, potem „Do ekranu początkowego”. Uwaga: nowa ikona zaczyna od pustych danych.</li>
          <li><b>Chcesz zobaczyć aplikację bez telefonu.</b> Otwórz „Podgląd aplikacji” z działu „Adresy”. Podgląd ma własne, osobne dane, więc możesz w nim bez ryzyka włączyć plan 5–16 i przejść wizytę.</li>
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
        { nazwa: 'Plan, wariant codzienny (brzuch)', adres: 'https://claude.ai/artifact/Gm5SgAcGebG6u4FESsh1Uu', opis: 'Dokument w Claude. Tygodnie 1–4, plan codzienny.' },
        { nazwa: 'Plan podstawowy', adres: 'https://claude.ai/artifact/MopY5G3EDWWvpXR3ijgE2p', opis: 'Dokument w Claude. Tygodnie 1–4, plan powrotu: 3 wizyty w tygodniu.' },
      ] },
      { tytul: 'W Claude', pozycje: [
        ...(TEN_PLIK.length > 'https://claude.ai/artifact/'.length ? [{ nazwa: 'Ten plik', adres: TEN_PLIK, opis: 'Adres jest stały. Po każdym zamkniętym wątku pojawia się tu nowe wydanie.' }] : []),
        { nazwa: 'Podgląd aplikacji', adres: 'https://claude.ai/artifact/YCGt6cFX3GZwoVTAehDmjo', opis: 'Aplikacja w oknie Claude, z osobnymi danymi. Bez filmu, aparatu i pracy bez sieci.' },
        { nazwa: 'System projektowy', adres: 'https://claude.ai/artifact/Uqp6mCohTo3otDFTjVmZNp' },
        { nazwa: 'Design mapa z etapu 1', adres: 'https://claude.ai/artifact/4qKKyr4CdtWcQTZsXXLW2x', opis: '20 decyzji projektowych z wariantami.' },
      ] },
      { tytul: 'GitHub', pozycje: [
        { nazwa: 'Repozytorium', adres: REPO, opis: 'Kod, dane planu i dziennik decyzji. Publiczne. Od 27.12.2026 strona główna repozytorium pokazuje aktualny stan.' },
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
      <p>Dokument planu 5–16 przysłałeś jako plik w rozmowie; nie ma go w repozytorium, bo zawiera dane osobowe. Do repozytorium trafiły tylko dane pochodne: liczby planu i karty ćwiczeń.</p>
      <p>Gdy pojawi się coś do logowania albo token (możliwe przy powiadomieniach w etapie 3), trafi do tego działu z opisem: do czego służy, gdzie go wkleić i jak go wymienić. Tokenów nie zapisuję w repozytorium, bo jest publiczne; ten plik jest prywatny.</p>`,

    wydania: [
      { kiedy: '26.12.2026, wydanie 13', co: 'Wersja 2C.3: domowe wersje sesji A, B, L1 i L2 z dokumentu autora planu, zamiennik domowy z zapamiętaniem, „Dom D” jako krótka sesja, karty i filmy do jedenastu nowych ćwiczeń, poprawki po niezależnym przeglądzie kodu. Doszły trzy pytania o trening w domu; razem osiem. Lista moich wyborów Z121–Z146.' },
      { kiedy: '26.12.2026, wydanie 12', co: 'Twoje „nie będę chodzić na siłownię”: przełącznik „Gdzie trenujesz”, ekran Dziś w domu z godziną startu i końca, kratka sesji zrobionej w domu, prośba do autora planu o wersje domowe, odpowiedzi o seriach do upadku i o zakupach. Lista moich wyborów Z103–Z120.' },
      { kiedy: '25.12.2026, wydanie 11', co: 'Twoje „Zacznij check-in”: niedzielny check-in tygodnia, wykresy w karcie Postęp i przegląd po 2 i 4 tygodniach. Nowe pytanie o regułę talii w przeglądzie; razem pięć. Lista moich wyborów Z73–Z102.' },
      { kiedy: '24.12.2026, wydanie 10', co: 'Poprawki po niezależnym przeglądzie kodu ciężkiej sesji z wyboru: arkusz „Poziom planu” nie pisze już, że kompletu nie będzie, gdy zamykają go tylko dni zaplanowane jako wolne; arkusz dni wolnych liczy dzień wolny z planu jako dzień, w który da się wybrać ciężką sesję; zdanie o jutrze zgadza się z tym, co aplikacja pokaże po zaznaczeniu objawów. Sześć drobiazgów odłożonych.' },
      { kiedy: '24.12.2026, wydanie 9', co: 'Twoje zgłoszenie ze zrzutem arkusza „Plan na dziś”: ciężką sesję z kolejki da się wybrać każdego dnia, także niezgodnie z kalendarzem, i jest wtedy zawsze w całości, niezależnie od oceny porannej. Zmieniona zasada przesuwania sesji z planu 5–16. Lista moich wyborów Z63–Z71.' },
      { kiedy: '24.12.2026, wydanie 8', co: 'Twoje „Poziom i kopia”: arkusz „Poziom planu” z wejściem z nagłówka ekranu Dziś i z karty Regularność, przywracanie danych z pliku kopii, przypomnienie o kopii po wizycie. Nowe pytanie o trening bez telefonu a awans; razem cztery.' },
      { kiedy: '23.12.2026, wydanie 7', co: 'Twoje „Zostaw próg tygodnia”: dzień wolny nie obniża progu tygodnia ukończonego, więc tydzień z trzema dniami wolnymi nie wchodzi do celu „10 z 12”. Pytanie zamknięte; zostały trzy.' },
      { kiedy: '23.12.2026, wydanie 6', co: 'Twoje „możesz dodać planowany dzień wolny”: przycisk i arkusz w karcie Regularność, własna kratka w siatce, limit 3 dni w tygodniu. Ramka z nowościami prowadzi przez uzupełnienie dni i zaznaczenie świąt. Pytanie o dni wolne zamknięte; zostały trzy.' },
      { kiedy: '23.12.2026, wydanie 5', co: 'Karta Regularność z siatką 12 tygodni, passa odporna na jedno potknięcie, tygodnie ukończone, ekran powrotu po dwóch opuszczonych dniach, uzupełnianie dni sprzed aplikacji. Dwa nowe pytania (święta i planowane dni wolne, wieczorny przycisk powrotu) i lista moich wyborów Z31–Z42.' },
      { kiedy: '23.12.2026, wydanie 4', co: 'Twoje „Dodaj hantel”: przy zajętym wyciągu do tricepsa „Zajęta?” proponuje prostowanie ramienia nad głową z hantlem. Zostały dwa pytania.' },
      { kiedy: '23.12.2026, wydanie 3', co: 'Twoje odpowiedzi na osiem pytań: sześć spraw bez zmian, do tego dzień bez sesji na życzenie po przesuniętym treningu i wyłączenie dipów z asystą. Nowe pytanie o zamiennik tricepsa w obecnym planie. Plik napisany prostszym językiem.' },
      { kiedy: '22.12.2026, wydanie 2', co: 'Wersja 2B.1: wybór planu na dziś i plan 5–16. Założenia Z1–Z28 do Twoich poprawek. Zamknięte dwie decyzje z pierwszego wydania: wybór planu jest zbudowany, a odpowiedzią na pytanie o nowe plany wizyt jest plan 5–16.' },
      { kiedy: '22.12.2026, wydanie 1', co: 'Odpowiedź w sprawie krótkiego planu wizyty L1 (to dzień lekki, nie błąd), projekt wyboru planu na dziś, dwie usterki ekranu z Twojego zrzutu, wersja 2A.3 aplikacji.' },
    ],
    stopka: 'Ten plik aktualizuję po każdym zamkniętym wątku pracy. Adres zostaje ten sam, a poprzednie wydanie zastępuje nowe.',
  };
}

/** Zdania o tym, jak wersja została sprawdzona. Liczby uzupełnia się przy wydaniu, po ostatnim przebiegu `npm run sprawdz`. */
const SPRAWDZENIA = {
  testy: 'Komplet testów przechodzi: 259 testów reguł planu, 320 sprawdzeń kolorów i 159 scenariuszy w przeglądarce. Wersji domowych pilnuje 38 testów reguł i ponad 20 scenariuszy. Testy sprawdziłem też celowymi usterkami w kodzie. Przed przeglądem wykryły 63 z 69; do czterech dopisałem brakujące sprawdzenia, piąta była skutkiem błędu w danych, który znalazł sprawdzający, a szósta jest przy obecnych danych nie do odróżnienia od poprawnego kodu. Po poprawkach z przeglądu: 19 z 19 w regułach planu i 13 z 16 w ekranach; do trzech niewykrytych dopisałem sprawdzenia i powtórzona próba wykrywa wszystkie.',
  kryteria: 'Nowe zachowania mają testy: te same sesje w domu z liczbami z tabeli autora planu, taka sama liczba serii na partię w domu i na siłowni w każdym dniu czterech tygodni obu wariantów planu, zamiennik i jego zapamiętanie, krótka sesja „Dom D”, komunikaty bezpieczeństwa i przypomnienie o powolnym wstawaniu, przycisk „Zrobione” na pierwszym ekranie przy każdym ćwiczeniu, wykresy i check-in po ciężkich sesjach, podpowiedź progresji cytująca plan.',
  przeglad: 'Niezależny sprawdzający przejrzał zmianę przed wydaniem. Nie znalazł błędu, który gubi dane albo podaje złą liczbę z planu: porównał dom z siłownią w 336 układach i zasymulował 29 400 dni. Znalazł pięć rzeczy ważnych i poprawiłem wszystkie, każdą z testem, który najpierw nie przechodził: brak przypomnienia o powolnym wstawaniu po sześciu ćwiczeniach domowych, przycisk „Zrobione” zepchnięty za nisko przy pierwszym ćwiczeniu, wynik brzucha mieszający sesję A z lżejszą wizytą L1, „bez przyrostu” po wizycie mimo większej liczby pompek oraz podpowiedź progresji, która w kilku pozycjach źle cytowała plan. Poprawiłem też siedem mniejszych rzeczy, a osiem drobiazgów odłożyłem; są wypisane wyżej.',
  // Uzupełnia się po publikacji, wynikiem `tools/sprawdz-publikacje.mjs` i `tools/przejdz-strone.mjs`; puste zdanie nie trafia do pliku.
  strona: 'Strona projektu podaje wersję 2C.3: wszystkie 85 plików aplikacji zgadza się z wykazem, a przebieg pod prawdziwym adresem (pierwsze uruchomienie, praca bez sieci, sprawdzenie wersji, instrukcja instalacji) przeszedł 20 z 20 sprawdzeń.',
};
