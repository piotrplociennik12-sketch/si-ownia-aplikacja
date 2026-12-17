// Dziennik błędów aplikacji. Nie da się podejrzeć konsoli na telefonie właściciela, więc ostatnie błędy są zapisywane
// i widoczne w ustawieniach, skąd można skopiować ich opis. Wpis zawiera tylko tekst błędu, bez danych o wizytach.

import { dane, zapisz, usun, noweId } from '../baza/magazyn.js';

const LIMIT = 20;

export function zapiszBlad(typ, blad) {
  try {
    let tekst = blad && blad.stack ? String(blad.stack) : String((blad && blad.message) || blad || 'nieznany błąd');
    tekst = tekst.replace(/https?:\/\/[^\s)]+\/(app\/[^\s):]+)/g, '$1').slice(0, 600);
    const stare = dane.dziennik.filter((d) => d.typ === 'blad').sort((a, b) => a.czas - b.czas);
    // Ten sam błąd powtarzany w pętli nie może zapchać dziennika.
    if (stare.length && stare[stare.length - 1].tekst === tekst && Date.now() - stare[stare.length - 1].czas < 60000) return;
    stare.slice(0, Math.max(0, stare.length - LIMIT + 1)).forEach((d) => usun('dziennik', d.id));
    zapisz('dziennik', { id: noweId(), typ: 'blad', rodzaj: typ, tekst, czas: Date.now() });
  } catch (e) { /* dziennik błędów nie może sam wywołać błędu */ }
}
export function bledy() { return dane.dziennik.filter((d) => d.typ === 'blad').sort((a, b) => b.czas - a.czas); }
export function wyczyscBledy() { bledy().forEach((d) => usun('dziennik', d.id)); }
