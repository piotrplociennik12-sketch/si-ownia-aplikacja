// Ustawienia planu obowiązujące danego dnia.
//
// Zmiana wariantu planu albo planu 5–16 (start, tryb, wyłączenie) działa od dnia, w którym właściciel ją zrobił.
// Wcześniejsze dni zostają przy ustawieniach, które wtedy obowiązywały: inaczej jedno dotknięcie w Ustawieniach
// przepisywałoby siatkę wstecz (wolna środa planu podstawowego stawałaby się dniem opuszczonym planu codziennego),
// zerowało passę i wywoływało ekran powrotu z wierszami, które nie były w planie.
//
// Historia leży w ustawieniu `historiaPlanu`: [{ od, wariant, miejsce, plan516Start, plan516Tryb, plan516Tryby }], rosnąco
// po `od`. Wpis sprzed wersji z miejscem treningu nie ma pola `miejsce`: czyta się go jako siłownię.
// Wpis obowiązuje od dnia `od` do dnia przed następnym wpisem. Pierwszy wpis (od '0000-00-00') pamięta stan sprzed
// pierwszej zapisanej zmiany. Bez historii wszystkie dni czyta się bieżącymi ustawieniami, tak jak przed tą wersją.
// Data startu planu 1–4 (`dataStartu`) do historii nie należy: jej zmiana świadomie przenumerowuje tygodnie.

const POCZATEK = '0000-00-00';
const WARIANTY = ['codzienny', 'podstawowy'];
const poprawny = (z) => !!z && typeof z === 'object' && typeof z.od === 'string' && WARIANTY.includes(z.wariant);
const poKolei = (h) => (Array.isArray(h) ? h : []).filter(poprawny).sort((a, b) => (a.od < b.od ? -1 : a.od > b.od ? 1 : 0));

/** Miejsce treningu z ustawień: 'dom' albo 'silownia' (domyślnie i przy każdej innej wartości). To miejsce, w którym
 *  aplikacja układa dzień, gdy właściciel nie wybrał innego na ten jeden dzień (decyzja z 26.12.2026). */
export function miejsceZ(u) { return u && u.miejsce === 'dom' ? 'dom' : 'silownia'; }

/** Część ustawień, którą pamięta historia. */
export function migawkaPlanu(u) {
  return { wariant: u.wariant, miejsce: miejsceZ(u), plan516Start: u.plan516Start || null, plan516Tryb: u.plan516Tryb || null, plan516Tryby: Array.isArray(u.plan516Tryby) ? u.plan516Tryby : [] };
}

/** Historia po zmianie zrobionej dnia `dzien`; `przed` i `po` to ustawienia planu sprzed zmiany i po niej.
 *  Druga zmiana tego samego dnia zastępuje pierwszą. */
export function historiaPoZmianie(historia, przed, po, dzien) {
  let h = poKolei(historia);
  if (!h.length) h = [{ od: POCZATEK, ...migawkaPlanu(przed) }];
  return poKolei(h.filter((z) => z.od !== dzien).concat([{ od: dzien, ...migawkaPlanu(po) }]));
}

/** Ustawienia, którymi czyta się podany dzień: od ostatniej zmiany bieżące (ten sam obiekt), wcześniej z wpisu historii,
 *  który wtedy obowiązywał. Pola spoza historii (godzina wyjścia, dni bez sesji z wyboru, data startu) są zawsze bieżące. */
export function ustawieniaDnia(u, dzien) {
  const h = poKolei(u && u.historiaPlanu);
  if (!h.length || dzien >= h[h.length - 1].od) return u;
  let wpis = h[0];
  for (const z of h) if (z.od <= dzien) wpis = z;
  return { ...u, ...migawkaPlanu(wpis) };
}
