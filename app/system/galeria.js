// System projektowy aplikacji: galeria kolorów, typografii, kontrolek i stanów.
// Strona korzysta z tych samych plików stylów i tego samego zestawu ikon co aplikacja, więc pokazuje stan faktyczny.
import { html, render, nothing } from '../vendor/lit-html/lit-html.js';
import { ikona, IKONY } from '../js/komponenty/ikony.js';

const KOLORY = [
  ['--bg', 'Tło ekranu', '--text'], ['--bg2', 'Tło paska kart', '--text'], ['--surface', 'Karta', '--text'], ['--surface2', 'Przycisk, pole', '--text'],
  ['--line', 'Linia podziału', null], ['--edge', 'Obrys kontrolki i pustej kratki', '--bg'],
  ['--text', 'Tekst', '--bg'], ['--text2', 'Tekst pomocniczy', '--bg'], ['--text3', 'Podpis', '--bg'],
  ['--accent', 'Akcent: główny przycisk (bordo #9F1239)', '--on-accent'], ['--accent-text', 'Akcent w tekście i ikonach', '--bg'],
  ['--fill', 'Wypełnienie: zaliczona kratka, łuk przerwy', '--bg'], ['--second', 'Drugi ton: dom i walking pad', '--bg'],
  ['--warn', 'Ostrzeżenie', '--bg'], ['--cell', 'Pusta kratka', null], ['--setting', 'Znacznik ustawienia maszyny', '--on-setting'],
];
const STANY = [['F', 'pełna'], ['P', 'niepełna'], ['S', 'skrócona'], ['W', 'dom, walking pad'], ['Z', 'odpoczynek z reguły'], ['M', 'opuszczona'], ['R', 'wolne z planu'], ['U', 'wolne zaplanowane'], ['', 'przed nami']];

const rgb = (t) => (t.match(/[\d.]+/g) || []).slice(0, 3).map(Number);
const jasnosc = (c) => { const [r, g, b] = c.map((v) => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; };
const kontrast = (a, b) => { const [x, y] = [jasnosc(a), jasnosc(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };
const hex = (c) => '#' + c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('').toUpperCase();
/** Wartość tokenu koloru tak, jak ją widzi przeglądarka w bieżącym trybie. */
function kolor(nazwa) {
  const p = document.createElement('i'); p.style.color = 'var(' + nazwa + ')'; document.body.appendChild(p);
  const c = rgb(getComputedStyle(p).color); p.remove(); return c;
}

function probka([nazwa, rola, wobec]) {
  const c = kolor(nazwa), k = wobec ? kontrast(c, kolor(wobec)) : null;
  return html`<div class="probka"><i style="background:var(${nazwa})"></i><div><b>${nazwa}</b><span>${rola}</span><small>${hex(c)}${k ? ', kontrast z ' + wobec + ': ' + k.toFixed(1).replace('.', ',') + ':1' : ''}</small></div></div>`;
}
const sekcja = (tytul, opis, tresc) => html`<section class="g-sekcja"><h2 class="t-h2">${tytul}</h2>${opis ? html`<p class="t-sub">${opis}</p>` : nothing}${tresc}</section>`;

function galeria() {
  const tryb = matchMedia('(prefers-color-scheme: light)').matches ? 'jasny' : 'ciemny';
  return html`
    <header class="g-glowa"><a class="chip" href="../">${ikona('left', 18)}Aplikacja</a>
      <h1 class="t-title">System projektowy</h1>
      <p class="t-sub">Kolory, kroje i komponenty aplikacji treningowej. Kod wyboru: 1A 2C 3C 4A 5D 6C 7D 8B 9C 10A 11D 12A 13B 14B 15B 16C 17B 18B 19A 20B, akcent bordo #9F1239.
        Strona pokazuje tryb ${tryb}, bo idzie za ustawieniem urządzenia, tak jak aplikacja.</p></header>

    ${sekcja('Zasady', null, html`<ul class="errs">
      <li><b>Stan nigdy nie jest oddany samym kolorem.</b><span>Kratki siatki różnią się kształtem, wybrana karta ma obrys, a włączony przełącznik przesuniętą gałkę.</span></li>
      <li><b>Każda kontrolka z wypełnieniem ma obrys.</b><span>Bordo na ciemnym tle ma kontrast 2,5:1, dlatego główny przycisk w trybie ciemnym ma jasny obrys.</span></li>
      <li><b>Cel dotyku ma co najmniej 44 × 44 px.</b><span>W trakcie wizyty cały ekran jest powiększony 1,16 raza: patrzysz z odległości ręki i dotykasz spoconą dłonią.</span></li>
      <li><b>Jeden akcent, jedno główne działanie na ekranie.</b><span>Bordo oznacza tylko główny przycisk i zaliczoną pracę. Ostrzeżenia są bursztynowe.</span></li>
      <li><b>Ruch tłumaczy zmianę i trwa 220 ms.</b><span>Systemowe „Ogranicz ruch” wyłącza animacje ozdobne.</span></li>
    </ul>`)}

    ${sekcja('Kolory', 'Wartości i kontrast są liczone w przeglądarce dla bieżącego trybu. Komplet par sprawdza skrypt tools/kontrast.mjs (próg 4,5:1 dla tekstu i 3:1 dla obrysów oraz wypełnień, według WCAG 2.2).',
      html`<div class="g-kolory">${KOLORY.map(probka)}</div>`)}

    ${sekcja('Typografia', 'Barlow Condensed 600 w nagłówkach i liczbach, Barlow 400 i 600 w tekście. Kroje są w aplikacji, nie na obcym serwerze.', html`<div class="stack" style="gap:14px">
      <div><span class="t-cap">Tytuł ekranu, 45 px</span><p class="t-title">Sesja A zrobiona</p></div>
      <div><span class="t-cap">Nagłówek, 27 px</span><p class="t-h2">Wyciskanie na maszynie</p></div>
      <div><span class="t-cap">Nagłówek sekcji, 17 px</span><p class="t-h3">Plan wizyty</p></div>
      <div><span class="t-cap">Tekst, 17 px</span><p>Wypchnij uchwyty do prawie pełnego wyprostu łokci, bez „zamykania” stawu.</p></div>
      <div><span class="t-cap">Tekst pomocniczy, 15 px</span><p class="t-sub">6 ćwiczeń, 12 serii, ok. 65 min</p></div>
      <div><span class="t-cap">Podpis, 13 px</span><p class="t-cap">Ostatnio: 37,5 kg × 10, 10</p></div>
      <div><span class="t-cap">Liczby: ciężar, timer, godziny</span><p class="num" style="font-size:84px;line-height:.9">102,5 <span style="font-size:.36em">kg</span></p><p class="num" style="font-size:56px;line-height:1">1:30 &nbsp; 22:10 &nbsp; 12</p></div>
    </div>`)}

    ${sekcja('Przyciski', 'Główny przycisk jest jeden na ekran. Pozostałe działania są ciche albo drugorzędne.', html`<div class="stack" style="gap:10px">
      <button class="btn btn-primary">Zaczynam wizytę</button>
      <button class="btn btn-primary setbtn">Zrobione<small>przerwa 90 s ruszy sama</small></button>
      <button class="btn btn-second">${ikona('share', 20)}Zrób kopię danych</button>
      <div class="timer-actions"><button class="btn btn-second">+15 s</button><button class="btn btn-second">${ikona('skip', 20)}Pomiń</button></div>
      <button class="btn-quiet">${ikona('undo', 18)}<u>Cofnij zapis serii</u></button>
      <div class="chips"><button class="chip chip-film">${ikona('play', 18)}Film</button><button class="chip chip-setting"><i class="badge">${ikona('seat', 16)}</i>Ustawienie 4</button><button class="chip chip-setting todo"><i class="badge">${ikona('seat', 16)}</i>Ustawienie</button><button class="chip">${ikona('swap', 18)}Zajęta?</button></div>
      <div class="rowx" style="gap:10px"><button class="icon-btn" aria-label="Zamknij">${ikona('x')}</button><button class="icon-btn film" aria-label="Film">${ikona('play', 22)}</button><button class="icon-btn" aria-label="Ustawienia">${ikona('gear')}</button></div>
    </div>`)}

    ${sekcja('Zapis serii', 'Ciężar jest gotowy z poprzedniej sesji, powtórzenia zmienia się minusem i plusem, a zapis to jedno dotknięcie.', html`<div class="stack" style="gap:14px">
      <div class="sets"><span class="setpill done">${ikona('check', 14)}37,5 × 10</span><span class="setpill cur">seria 2</span><span class="setpill">seria 3</span></div>
      <div class="nums"><button class="numbox"><span class="lab">ciężar</span><span class="val num">37,5<small>kg</small></span></button>
        <div class="steprow"><span class="t-label">powtórzenia</span><div class="stepper"><button aria-label="Mniej">${ikona('minus')}</button><span class="val num">10</span><button aria-label="Więcej">${ikona('plus')}</button></div></div></div>
      <div class="rir"><span class="t-label">Ile zostało w zapasie?</span><div class="rir-opts">${[1, 2, 3, 4, 5].map((n) => html`<button class="num" aria-pressed=${n === 3}>${n}${n === 5 ? '+' : ''}</button>`)}</div></div>
      <div class="klaw">${['1', '2', '3', '4', '5', '6', '7', '8', '9', ',', '0'].map((z) => html`<button class="num">${z}</button>`)}<button aria-label="Usuń">${ikona('left')}</button></div>
    </div>`)}

    ${sekcja('Przerwa', 'Pierścień w miejscu przycisku. Czas liczy się z zegara telefonu, więc zgadza się po powrocie z innej aplikacji.', html`<div class="timer"><div class="ring"><svg viewBox="0 0 100 100"><circle class="track" cx="50" cy="50" r="44"/><circle class="arc" cx="50" cy="50" r="44" stroke-dasharray="276.5" stroke-dashoffset="92"/></svg>
      <div class="ring-in"><span class="tval num">1:00</span><span class="tsub">potem seria 2 z 2</span></div></div></div>`)}

    ${sekcja('Kratki dnia', 'Dziewięć stanów, każdy o innym kształcie. Dzisiejszy dzień ma dodatkowy pierścień.', html`<div class="legend">${STANY.map(([k, t]) => html`<span><i class="cell ${k ? 's-' + k : ''}"></i>${t}</span>`)}<span><i class="cell s-F is-today"></i>dziś</span></div>
      <div class="weekstrip" style="margin-top:14px">${['F', 'F', 'M', 'S', '', '', 'R'].map((k, i) => html`<div class="wday ${i === 3 ? 'today' : ''}"><i class="cell ${k ? 's-' + k : ''} ${i === 3 ? 'is-today' : ''}"></i>${['Pn', 'Wt', 'Śr', 'Cz', 'Pt', 'So', 'Nd'][i]}</div>`)}</div>`)}

    ${sekcja('Karty, wiersze i komunikaty', null, html`<div class="stack" style="gap:12px">
      <section class="card hero"><div class="hero-name"><h3 class="t-title">Sesja A</h3><p class="t-sub">6 ćwiczeń, 12 serii, ok. 65 min</p></div>
        <dl class="facts"><div><dt>Wyjście</dt><dd class="num">21:50</dd></div><div><dt>Start</dt><dd class="num">22:10</dd></div><div><dt>Koniec ok.</dt><dd class="num">23:15</dd></div></dl>
        <div class="checks">${[['bag', 'Torba', true], ['drop', 'Woda', false], ['phones', 'Słuchawki', false], ['towel', 'Ręcznik', false]].map(([ik, t, on]) => html`<button class="check" aria-pressed=${on}>${ikona(on ? 'check' : ik, 22)}<span>${t}</span></button>`)}</div></section>
      <ol class="exlist"><li class="exrow"><button class="exrow-main"><span class="exrow-n num">1</span><span class="exrow-t"><b>Spięcia brzucha</b><small>2 serie, 10–15 powt., RIR 3</small></span></button><button class="icon-btn film" aria-label="Film">${ikona('play', 22)}</button></li>
        <li class="exrow done"><button class="exrow-main"><span class="exrow-n num">2</span><span class="exrow-t"><b>Wyciskanie na maszynie</b><small>zrobione</small></span></button><button class="icon-btn film" aria-label="Film">${ikona('play', 22)}</button></li></ol>
      <button class="status"><span class="dot num">3</span><span>Ocena poranna 3, baza 2: <b>plan bez zmian</b></span></button>
      <div class="hint">${ikona('warn')}<span>Wstań powoli: najpierw usiądź na 3–5 s.</span></div>
      <div class="hint first">${ikona('cam')}<span>Pierwszy raz na tej maszynie: zrób zdjęcie z tabliczką i zapisz numer otworu.</span></div>
      <div class="baner">${ikona('warn')}<span>Ostatni zapis się nie udał. Zrób kopię danych w ustawieniach.</span></div>
      <div class="proofline"><span class="t-label">Dowód postępu</span><span class="v num">+2,5 kg</span><span class="t-sub">Wyciskanie na maszynie: 105 kg, ostatnio 102,5 kg</span></div>
      <div class="tiles"><div class="tile"><span class="t-label">Ten tydzień</span><span class="big num">3<small> z 7</small></span><span class="t-cap">zaliczonych dni</span></div><div class="tile"><span class="t-label">Od początku</span><span class="big num">11</span><span class="t-cap">zaliczonych dni</span></div></div>
    </div>`)}

    ${sekcja('Pola i wybory', null, html`<div class="stack" style="gap:12px">
      <div class="seg"><button aria-pressed="true">Codzienny<small>siłownia 7 dni</small></button><button aria-pressed="false">Podstawowy<small>3 wizyty</small></button></div>
      <label class="pole"><span>Uwagi</span><input type="text" placeholder="np. oparcie 3, uchwyty 2"></label>
      <button class="toggle" aria-pressed="true"><span>Mam objawy pogorszenia po wysiłku</span><i class="sw"></i></button>
      <div class="score-grid">${Array.from({ length: 11 }, (_, i) => html`<button class="num" aria-pressed=${i === 3}>${i}</button>`)}</div>
      <nav class="tabbar" style="border-radius:16px">${[['today', 'Dziś', true], ['grid', 'Regularność'], ['chart', 'Postęp'], ['book', 'Ćwiczenia']].map(([ik, t, on]) => html`<a class="tab" href="#" aria-current=${on ? 'page' : nothing} @click=${(e) => e.preventDefault()}><span class="tab-ic">${ikona(ik)}</span>${t}</a>`)}</nav>
    </div>`)}

    ${sekcja('Ikony', 'Jeden zestaw rysowany linią 1,9 px. Ikona nigdy nie jest jedynym opisem przycisku dla czytnika ekranu.', html`<div class="g-ikony">${IKONY.map((n) => html`<div>${ikona(n)}<small>${n}</small></div>`)}</div>`)}`;
}

const korzen = document.getElementById('galeria');
const rysuj = () => render(galeria(), korzen);
rysuj();
matchMedia('(prefers-color-scheme: light)').addEventListener('change', rysuj);
