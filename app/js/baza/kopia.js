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

/** Oddaje kopię właścicielowi: arkusz udostępniania (na iPhonie „Zachowaj w Plikach”), a gdy go nie ma, zwykłe pobranie pliku.
 *  Zwraca 'udostepniono', 'pobrano' albo 'anulowano'. */
export async function oddajKopie(opcje = {}) {
  const teraz = opcje.teraz || Date.now(), kopia = await zbudujKopie(opcje), tekst = JSON.stringify(kopia, null, 1), nazwa = nazwaPliku(teraz);
  let wynik = null;
  // Telefon przyjmuje do udostępnienia tylko niektóre rodzaje plików. Najpierw próbujemy właściwego (JSON), potem tego samego
  // pliku opisanego jako zwykły tekst; nazwa z końcówką .json zostaje.
  for (const typ of ['application/json', 'text/plain']) {
    try {
      const plik = new File([tekst], nazwa, { type: typ });
      if (navigator.canShare && navigator.canShare({ files: [plik] })) { await navigator.share({ files: [plik], title: 'Kopia danych z aplikacji Siłownia' }); wynik = 'udostepniono'; break; }
    } catch (e) {
      if (e && e.name === 'AbortError') return 'anulowano';
    }
  }
  if (!wynik) {
    const url = URL.createObjectURL(new Blob([tekst], { type: 'application/json' })), a = document.createElement('a');
    a.href = url; a.download = nazwa; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
    wynik = 'pobrano';
  }
  await zapiszUstawienie('ostatniaKopia', teraz);
  return wynik;
}
