// Kopia zapasowa: wszystkie dane aplikacji w jednym pliku JSON.
// Eksport jest w punkcie kontrolnym 2A; odtwarzanie z pliku (import) dochodzi w kroku C2.

import { dane, stanBazy, wszystkieZdjecia, zapiszUstawienie } from './magazyn.js';

export const FORMAT = 'silownia-kopia';

function naDataUrl(blob) {
  return new Promise((ok, zle) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => zle(r.error); r.readAsDataURL(blob); });
}

/** Buduje obiekt kopii. Zdjęcia maszyn wchodzą opcjonalnie, bo powiększają plik. */
export async function zbudujKopie({ zeZdjeciami = false, wersjaAplikacji = null, teraz = Date.now() } = {}) {
  const kopia = {
    format: FORMAT, wersjaSchematu: stanBazy.wersjaSchematu, utworzono: new Date(teraz).toISOString(), aplikacja: wersjaAplikacji,
    dane: { ustawienia: dane.ustawienia, wizyty: dane.wizyty, serie: dane.serie, oceny: dane.oceny, checkiny: dane.checkiny, maszyny: dane.maszyny, dziennik: dane.dziennik },
    zdjecia: null,
  };
  if (zeZdjeciami) {
    kopia.zdjecia = [];
    for (const z of await wszystkieZdjecia()) if (z.blob) kopia.zdjecia.push({ klucz: z.klucz, dane: await naDataUrl(z.blob) });
  }
  return kopia;
}
export function nazwaPliku(teraz = Date.now()) {
  const d = new Date(teraz), dwa = (n) => String(n).padStart(2, '0');
  return `silownia-kopia-${d.getFullYear()}-${dwa(d.getMonth() + 1)}-${dwa(d.getDate())}.json`;
}

/** Oddaje kopię właścicielowi: arkusz udostępniania (na iPhonie „Zachowaj w Plikach”), a gdzie go nie ma, zwykłe pobranie pliku.
 *  Zwraca 'udostepniono', 'pobrano', 'anulowano' albo 'blad'. Datę ostatniej kopii zapisuje tylko po sukcesie. */
export async function oddajKopie(opcje = {}) {
  const teraz = opcje.teraz || Date.now(), kopia = await zbudujKopie(opcje), tekst = JSON.stringify(kopia, null, 1), nazwa = nazwaPliku(teraz);
  let probowano = false;
  // Telefon przyjmuje do udostępnienia tylko niektóre rodzaje plików. Najpierw próbujemy właściwego (JSON), potem tego samego
  // pliku opisanego jako zwykły tekst; nazwa z końcówką .json zostaje.
  for (const typ of ['application/json', 'text/plain']) {
    let plik;
    try { plik = new File([tekst], nazwa, { type: typ }); } catch (e) { break; }
    if (!(navigator.canShare && navigator.canShare({ files: [plik] }))) continue;
    probowano = true;
    try {
      await navigator.share({ files: [plik], title: 'Kopia danych z aplikacji Siłownia' });
      await zapiszUstawienie('ostatniaKopia', teraz);
      return 'udostepniono';
    } catch (e) {
      if (e && e.name === 'AbortError') return 'anulowano';
    }
  }
  // Telefon ma arkusz udostępniania, ale go nie otworzył. Pobieranie pliku w aplikacji z ikony bywa zawodne, więc zamiast
  // udawać sukces mówimy wprost, że kopia nie powstała.
  if (probowano) return 'blad';
  const url = URL.createObjectURL(new Blob([tekst], { type: 'application/json' })), a = document.createElement('a');
  a.href = url; a.download = nazwa; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
  await zapiszUstawienie('ostatniaKopia', teraz);
  return 'pobrano';
}
