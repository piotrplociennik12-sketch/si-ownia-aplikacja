// Kopia zapasowa: wszystkie dane aplikacji w jednym pliku JSON i ich przywracanie z takiego pliku.
// Plik sprawdza logika/kopia.js (czyste funkcje); tu jest to, co dotyka bazy i telefonu.

import { dane, stanBazy, wszystkieZdjecia, zapiszUstawienie, zastapWszystko, sprawdzPolaczenie } from './magazyn.js';
import { FORMAT_KOPII, bajtyZDataUrl } from '../logika/kopia.js';

export const FORMAT = FORMAT_KOPII;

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
  // Jedna chwila dla pliku i dla „Ostatniej kopii”: po przywróceniu z tego pliku telefon pokaże dokładnie tę samą datę.
  const teraz = opcje.teraz || Date.now(), kopia = await zbudujKopie({ ...opcje, teraz }), tekst = JSON.stringify(kopia, null, 1), nazwa = nazwaPliku(teraz);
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

/** Zastępuje dane w telefonie zawartością kopii, która przeszła `odczytajKopie`. Zdjęcia maszyn wracają, gdy kopia je
 *  zawiera; gdy nie zawiera, zdjęcia w telefonie zostają. Rekord maszyny, dla której po przywróceniu nie ma zdjęcia,
 *  traci znacznik zdjęcia, żeby karta ćwiczenia nie pokazywała pustej ramki. „Ostatnia kopia” dostaje datę tej kopii.
 *  Gdy zapis się nie uda, funkcja zgłasza błąd, a dane w telefonie i w pamięci zostają takie jak były. */
export async function przywrocKopie(kopia) {
  // Przywracanie ma sens tylko wtedy, gdy telefon naprawdę zapisuje dane: sprawdzamy połączenie z bazą, a zaległy zapis
  // (naprawa w toku) odkłada przywracanie, zamiast się z nim ścigać.
  if (!stanBazy.trwale) throw new Error('Aplikacja działa bez zapisu danych');
  if (!(await sprawdzPolaczenie()) || stanBazy.zalegle) throw new Error('Zapis danych w telefonie teraz nie działa');
  let zdjecia = null;
  if (kopia.zdjecia) {
    zdjecia = kopia.zdjecia.map((z) => {
      const b = bajtyZDataUrl(z.dane);
      if (!b) throw new Error('Zdjęcie w kopii jest uszkodzone: ' + z.klucz);
      return { klucz: z.klucz, blob: new Blob([b.bajty], { type: b.typ }) };
    });
  }
  const zeZdjeciem = new Set(zdjecia ? zdjecia.map((z) => z.klucz) : (await wszystkieZdjecia()).filter((z) => z.blob).map((z) => z.klucz));
  const nowe = JSON.parse(JSON.stringify(kopia.dane));
  nowe.maszyny = nowe.maszyny.map((m) => (m.zdjecie && !zeZdjeciem.has(m.klucz) ? { ...m, zdjecie: false } : m));
  if (kopia.utworzono) nowe.ustawienia.ostatniaKopia = kopia.utworzono;
  await zastapWszystko(nowe, zdjecia);
}
