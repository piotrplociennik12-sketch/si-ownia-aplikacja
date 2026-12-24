// Opis poziomu planu 1–4: skąd się wziął i czego trzeba do awansu. Reguły awansu są w logika/harmonogram.js i się nie
// zmieniają; ten plik pilnuje, żeby wyjaśnienie zawsze zgadzało się z silnikiem planu.
import test from 'node:test';
import assert from 'node:assert/strict';
import { plan, plan516, codzienny, podstawowy, puste, ciezka, lekka, ocena } from './pomoc.mjs';
import { dodajDni } from '../../app/js/logika/czas.js';
import { poziomTygodnia } from '../../app/js/logika/harmonogram.js';
import { opisPoziomu, POZIOM_MAKS } from '../../app/js/logika/poziom.js';

const START = '2026-12-21';                                       // poniedziałek tygodnia 1 (codzienny: ciężkie w pon., śr., pt.)
const dzienT = (tydzien, dzienTyg) => dodajDni(START, (tydzien - 1) * 7 + dzienTyg);   // dzienTyg: 0 = poniedziałek
/** Komplet ciężkich sesji planu codziennego w danym tygodniu. */
const komplet = (tydzien) => [ciezka(dzienT(tydzien, 0), 0), ciezka(dzienT(tydzien, 2), 1), ciezka(dzienT(tydzien, 4), 0)];
const wst = (dzien, stan) => ({ id: 'wst-' + dzien, dzien, wsteczny: true, stan, nazwa: 'Wpis wsteczny', rodzaj: 'wsteczny', kolejka: null, plan: null, zr: 0, ws: 0, start: null, koniec: null, pozycje: [], kolej: [] });

test('tydzień 1 bez historii: poziom 1, do awansu trzy ciężkie sesje', () => {
  const o = opisPoziomu(plan, codzienny, puste(), START);
  assert.equal(POZIOM_MAKS, 4);
  assert.deepEqual({ tydzien: o.tydzien, poziom: o.poziom, maks: o.maks, historia: o.historia }, { tydzien: 1, poziom: 1, maks: 4, historia: [] });
  const caly = [0, 1, 2, 3, 4, 5, 6].map((n) => dzienT(1, n));
  assert.deepEqual(o.biezacy, { ciezkieZrobione: 0, ciezkiePlan: 3, brakuje: 3, flaga: false, pozostale: [dzienT(1, 0), dzienT(1, 2), dzienT(1, 4)], doWyboru: caly, wolneDoWyboru: [], zamkniete: [], stan: 'mozliwy' });
});

test('komplet ciężkich sesji bez objawów daje awans od następnego tygodnia', () => {
  const dane = { ...puste(), wizyty: [...komplet(1), lekka(dzienT(1, 1))] };
  // W piątek po trzeciej sesji: komplet, awans pewny, o ile do niedzieli nie będzie objawów.
  const pt = opisPoziomu(plan, codzienny, dane, dzienT(1, 4));
  assert.deepEqual([pt.poziom, pt.biezacy.ciezkieZrobione, pt.biezacy.stan, pt.biezacy.pozostale.length], [1, 3, 'komplet', 0]);
  const pon = opisPoziomu(plan, codzienny, dane, dzienT(2, 0));
  assert.equal(pon.poziom, 2);
  assert.deepEqual(pon.historia, [{ tydzien: 1, poziom: 1, ciezkieZrobione: 3, ciezkiePlan: 3, flaga: false, awans: true, sprzedAplikacji: null }]);
});

test('tydzień bez kompletu albo z objawami powtarza poziom', () => {
  const dwie = { ...puste(), wizyty: komplet(1).slice(0, 2) };
  const a = opisPoziomu(plan, codzienny, dwie, dzienT(2, 0));
  assert.equal(a.poziom, 1);
  assert.deepEqual([a.historia[0].ciezkieZrobione, a.historia[0].flaga, a.historia[0].awans], [2, false, false]);
  // Komplet sesji, ale w tygodniu zaznaczone objawy pogorszenia po wysiłku.
  const zObjawami = { ...puste(), wizyty: komplet(1), oceny: [ocena(dzienT(1, 3), 4, true)] };
  const b = opisPoziomu(plan, codzienny, zObjawami, dzienT(2, 0));
  assert.equal(b.poziom, 1);
  assert.deepEqual([b.historia[0].ciezkieZrobione, b.historia[0].flaga, b.historia[0].awans], [3, true, false]);
  // Objawy w bieżącym tygodniu zamykają awans, nawet przy komplecie.
  assert.equal(opisPoziomu(plan, codzienny, zObjawami, dzienT(1, 5)).biezacy.stan, 'flaga');
});

test('do awansu nie liczą się sesja przerwana ani wpis wsteczny', () => {
  const przerwana = { ...puste(), wizyty: [ciezka(dzienT(1, 0), 0), ciezka(dzienT(1, 2), 1, { stan: 'niepelna', zr: 8, ws: 12 }), ciezka(dzienT(1, 4), 1)] };
  assert.equal(opisPoziomu(plan, codzienny, przerwana, dzienT(2, 0)).historia[0].ciezkieZrobione, 2);
  const wsteczny = { ...puste(), wizyty: [ciezka(dzienT(1, 0), 0), wst(dzienT(1, 2), 'pelna'), ciezka(dzienT(1, 4), 1)] };
  const o = opisPoziomu(plan, codzienny, wsteczny, dzienT(2, 0));
  assert.deepEqual([o.poziom, o.historia[0].ciezkieZrobione], [1, 2]);
});

test('bieżący tydzień: co jeszcze przed nami, co już zamknięte i dlaczego', () => {
  // Czwartek: poniedziałek zrobiony, środa bez sesji, piątek przed nami. Z harmonogramu została jedna sesja, a brakuje
  // dwóch: komplet jest możliwy tylko z ciężką sesją z własnego wyboru (decyzja właściciela z 24.12.2026).
  const tylkoPon = { ...puste(), wizyty: [ciezka(dzienT(1, 0), 0)] };
  const czw = opisPoziomu(plan, codzienny, tylkoPon, dzienT(1, 3));
  assert.deepEqual(czw.biezacy, { ciezkieZrobione: 1, ciezkiePlan: 3, brakuje: 2, flaga: false, pozostale: [dzienT(1, 4)],
    doWyboru: [dzienT(1, 3), dzienT(1, 4), dzienT(1, 5), dzienT(1, 6)], wolneDoWyboru: [], zamkniete: [{ dzien: dzienT(1, 2), powod: 'minal' }], stan: 'z-wyboru' });
  // Środa: poniedziałek zrobiony, czwartek, piątek i sobota zaplanowane jako dni wolne. Zostają środa i niedziela:
  // dwie brakujące sesje jeszcze się mieszczą, ale tylko z wyborem w niedzielę.
  const zWolnym = { ...codzienny, dniWolne: [dzienT(1, 3), dzienT(1, 4), dzienT(1, 5)] };
  const sr = opisPoziomu(plan, zWolnym, tylkoPon, dzienT(1, 2));
  assert.deepEqual(sr.biezacy.pozostale, [dzienT(1, 2)]);
  assert.deepEqual(sr.biezacy.zamkniete, [{ dzien: dzienT(1, 4), powod: 'wolny' }]);
  assert.deepEqual([sr.biezacy.doWyboru, sr.biezacy.wolneDoWyboru, sr.biezacy.stan], [[dzienT(1, 2), dzienT(1, 6)], [dzienT(1, 3), dzienT(1, 4), dzienT(1, 5)], 'z-wyboru']);
  // Czwartek (dzień wolny), środa minęła bez sesji: poza dniami wolnymi zostaje sama niedziela, a brakuje dwóch sesji.
  // Wizyta w dniu wolnym liczy się normalnie i ciężką sesję da się w nim wybrać, więc komplet nie jest stracony:
  // jest możliwy tylko z treningiem w dniu zaplanowanym jako wolny (ustalenie z przeglądu kodu 24.12.2026).
  const czwWolny = opisPoziomu(plan, zWolnym, tylkoPon, dzienT(1, 3)).biezacy;
  assert.deepEqual([czwWolny.brakuje, czwWolny.doWyboru, czwWolny.wolneDoWyboru, czwWolny.stan], [2, [dzienT(1, 6)], [dzienT(1, 3), dzienT(1, 4), dzienT(1, 5)], 'z-wolnymi']);
  // Po czwartkowej sesji zrobionej mimo dnia wolnego brakuje jednej, a niedziela wystarcza.
  const poCzwartku = opisPoziomu(plan, zWolnym, { ...puste(), wizyty: [ciezka(dzienT(1, 0), 0), ciezka(dzienT(1, 3), 1, { reczna: true })] }, dzienT(1, 3)).biezacy;
  assert.deepEqual([poCzwartku.brakuje, poCzwartku.doWyboru, poCzwartku.wolneDoWyboru, poCzwartku.stan], [1, [dzienT(1, 6)], [dzienT(1, 4), dzienT(1, 5)], 'z-wyboru']);
  // Kompletu naprawdę nie będzie dopiero wtedy, gdy dni nie starcza nawet razem z dniami wolnymi: sobota, brakują dwie
  // sesje, niedziela jest zaplanowana jako wolna, a sobotnia wizyta już się skończyła.
  const poSobocie = { ...puste(), wizyty: [ciezka(dzienT(1, 0), 0), lekka(dzienT(1, 5))] };
  const bezDni = opisPoziomu(plan, { ...codzienny, dniWolne: [dzienT(1, 6)] }, poSobocie, dzienT(1, 5)).biezacy;
  assert.deepEqual([bezDni.brakuje, bezDni.doWyboru, bezDni.wolneDoWyboru, bezDni.stan], [2, [], [dzienT(1, 6)], 'brak-sesji']);
  // „Odpoczywam dziś” zamyka dzisiejszy dzień tak samo jak skończona wizyta: jedna wizyta dziennie.
  const odpoczynek = { ...puste(), wizyty: [ciezka(dzienT(1, 0), 0), ciezka(dzienT(1, 2), 1), { id: 'odp', dzien: dzienT(1, 6), rodzaj: 'odpoczynek', stan: 'odpoczynek', kolejka: null, zr: 0, ws: 0, rozgrzewka: null }] };
  const poOdpoczynku = opisPoziomu(plan, codzienny, odpoczynek, dzienT(1, 6)).biezacy;
  assert.deepEqual([poOdpoczynku.brakuje, poOdpoczynku.doWyboru, poOdpoczynku.stan], [1, [], 'brak-sesji']);
  // Sesja zrobiona mimo dnia wolnego liczy się jak każda inna.
  const mimoWolnego = { ...puste(), wizyty: komplet(1) };
  assert.equal(opisPoziomu(plan, zWolnym, mimoWolnego, dzienT(1, 4)).biezacy.stan, 'komplet');
  // Dziś ciężki dzień z wizytą w toku: sesja jest jeszcze przed nami.
  const wToku = { ...puste(), wizyty: [ciezka(START, 0, { stan: 'w-toku', zr: 3 })] };
  assert.deepEqual(opisPoziomu(plan, codzienny, wToku, START).biezacy.pozostale, [dzienT(1, 0), dzienT(1, 2), dzienT(1, 4)]);
  // Dziś ciężki dzień, a wizyta skończyła się jako wersja skrócona: tej sesji w całości już dziś nie będzie.
  const skrot = { ...puste(), wizyty: [lekka(START, 'CODZ_A', { stan: 'skrocona', zr: 2, ws: 2 })] };
  assert.deepEqual(opisPoziomu(plan, codzienny, skrot, START).biezacy.zamkniete, [{ dzien: START, powod: 'minal' }]);
  // Dziś ciężka sesja przerwana przed końcem: da się do niej wrócić („Wróć do wizyty”), więc jest jeszcze przed nami.
  const przerwanaDzis = { ...puste(), wizyty: [ciezka(START, 0, { stan: 'niepelna', zr: 8, ws: 12 })] };
  const pd = opisPoziomu(plan, codzienny, przerwanaDzis, START).biezacy;
  assert.deepEqual([pd.pozostale, pd.zamkniete, pd.stan], [[dzienT(1, 0), dzienT(1, 2), dzienT(1, 4)], [], 'mozliwy']);
  // Ta sama sesja przerwana wczoraj jest już zamknięta.
  assert.deepEqual(opisPoziomu(plan, codzienny, przerwanaDzis, dzienT(1, 1)).biezacy.zamkniete, [{ dzien: START, powod: 'minal' }]);
  // Dziś reguła oceny porannej skraca plan z harmonogramu: z harmonogramu pełnej ciężkiej sesji dziś nie będzie.
  // Dzień zostaje dniem, w który można ją wybrać samemu, więc komplet jest możliwy tylko z własnego wyboru.
  const zReguly = opisPoziomu(plan, codzienny, puste(), START, { dzisBezPelnej: true }).biezacy;
  assert.deepEqual([zReguly.pozostale, zReguly.zamkniete, zReguly.doWyboru.length, zReguly.stan], [[dzienT(1, 2), dzienT(1, 4)], [{ dzien: START, powod: 'regula' }], 7, 'z-wyboru']);
  // W dniu lekkim ta informacja niczego nie zmienia.
  assert.deepEqual(opisPoziomu(plan, codzienny, puste(), dzienT(1, 1), { dzisBezPelnej: true }).biezacy.zamkniete, [{ dzien: START, powod: 'minal' }]);
  // Bieżący tydzień częściowo sprzed instalacji aplikacji: dni sprzed niej mają własny powód.
  const poInstalacji = opisPoziomu(plan, codzienny, puste(), dzienT(1, 3), { pierwszyDzien: dzienT(1, 2) }).biezacy;
  assert.deepEqual(poInstalacji.zamkniete, [{ dzien: START, powod: 'sprzed' }, { dzien: dzienT(1, 2), powod: 'minal' }]);
  // Wizyta zaczęta i zamknięta bez niczego nie zamyka dnia.
  const pusta = { ...puste(), wizyty: [ciezka(START, 0, { stan: 'niepelna', zr: 0 })] };
  assert.deepEqual(opisPoziomu(plan, codzienny, pusta, START).biezacy.zamkniete, []);
});

test('ciężka sesja z wyboru: komplet po sesji zrobionej dzień przed terminem i komplet możliwy tylko z wyboru', () => {
  // Poniedziałek i środa z harmonogramu, czwartek z wyboru (dzień lekki): trzy z trzech.
  const zCzwartkiem = { ...puste(), wizyty: [ciezka(dzienT(1, 0), 0), ciezka(dzienT(1, 2), 1), ciezka(dzienT(1, 3), 0, { reczna: true })] };
  const czw = opisPoziomu(plan, codzienny, zCzwartkiem, dzienT(1, 3)).biezacy;
  assert.deepEqual([czw.ciezkieZrobione, czw.brakuje, czw.stan, czw.pozostale, czw.zamkniete], [3, 0, 'komplet', [], []]);
  // Piątek po tej sesji nie jest dniem ciężkim z harmonogramu: nie jest „do zrobienia” ani, gdy minie, „bez pełnej sesji”.
  const sob = opisPoziomu(plan, codzienny, zCzwartkiem, dzienT(1, 5)).biezacy;
  assert.deepEqual([sob.pozostale, sob.zamkniete, sob.stan], [[], [], 'komplet']);
  assert.equal(opisPoziomu(plan, codzienny, zCzwartkiem, dzienT(2, 0)).poziom, 2, 'komplet z sesją z wyboru daje awans');
  // Poniedziałek zrobiony, wtorek z wyboru (sesja ze środy zrobiona dzień wcześniej): w środę z harmonogramu wypada
  // wizyta lekka, więc do zrobienia zostaje piątek, a komplet nadal wychodzi z samego harmonogramu.
  const zWtorkiem = { ...puste(), wizyty: [ciezka(dzienT(1, 0), 0), ciezka(dzienT(1, 1), 1, { reczna: true })] };
  const sr = opisPoziomu(plan, codzienny, zWtorkiem, dzienT(1, 2)).biezacy;
  assert.deepEqual([sr.ciezkieZrobione, sr.brakuje, sr.pozostale, sr.zamkniete, sr.stan], [2, 1, [dzienT(1, 4)], [], 'mozliwy']);
  // Sobota: jedna sesja z trzech, harmonogram tygodnia już żadnej nie przewiduje. Sobota i niedziela wystarczą na dwie.
  const tylkoPon = { ...puste(), wizyty: [ciezka(dzienT(1, 0), 0)] };
  const sobota = opisPoziomu(plan, codzienny, tylkoPon, dzienT(1, 5)).biezacy;
  assert.deepEqual([sobota.brakuje, sobota.pozostale, sobota.doWyboru, sobota.stan], [2, [], [dzienT(1, 5), dzienT(1, 6)], 'z-wyboru']);
  // Niedziela: jeden dzień na dwie brakujące sesje to za mało.
  const niedziela = opisPoziomu(plan, codzienny, tylkoPon, dzienT(1, 6)).biezacy;
  assert.deepEqual([niedziela.brakuje, niedziela.doWyboru, niedziela.stan], [2, [dzienT(1, 6)], 'brak-sesji']);
  // Dzień z wizytą skończoną inaczej niż ciężką sesją nie jest już dniem do wyboru (jedna wizyta dziennie);
  // wizyta w toku i ciężka sesja przerwana dziś dnia nie zamykają.
  const poLekkiej = { ...puste(), wizyty: [ciezka(dzienT(1, 0), 0), lekka(dzienT(1, 5))] };
  assert.deepEqual(opisPoziomu(plan, codzienny, poLekkiej, dzienT(1, 5)).biezacy.doWyboru, [dzienT(1, 6)]);
  const wToku = { ...puste(), wizyty: [ciezka(dzienT(1, 0), 0), lekka(dzienT(1, 5), 'CODZ_L1', { stan: 'w-toku', zr: 1 })] };
  assert.deepEqual(opisPoziomu(plan, codzienny, wToku, dzienT(1, 5)).biezacy.doWyboru, [dzienT(1, 5), dzienT(1, 6)]);
  // Dzień, w którym ciężka sesja jest już zrobiona, nie jest dniem na drugą.
  const dzisZrobiona = { ...puste(), wizyty: [ciezka(dzienT(1, 0), 0), ciezka(dzienT(1, 5), 1, { reczna: true })] };
  const poSobocie = opisPoziomu(plan, codzienny, dzisZrobiona, dzienT(1, 5)).biezacy;
  assert.deepEqual([poSobocie.ciezkieZrobione, poSobocie.brakuje, poSobocie.doWyboru, poSobocie.stan], [2, 1, [dzienT(1, 6)], 'z-wyboru']);
});

test('poziom 4 jest najwyższy; plan podstawowy liczy swoje ciężkie dni', () => {
  const cztery = { ...puste(), wizyty: [1, 2, 3, 4].flatMap(komplet) };
  const t4 = opisPoziomu(plan, codzienny, cztery, dzienT(4, 0));
  assert.deepEqual([t4.poziom, t4.biezacy.stan], [4, 'najwyzszy']);
  const t6 = opisPoziomu(plan, codzienny, cztery, dzienT(6, 0));
  assert.deepEqual([t6.poziom, t6.historia.map((h) => h.poziom), t6.historia.map((h) => h.awans)], [4, [1, 2, 3, 4, 4], [true, true, true, false, false]]);
  // Plan podstawowy: ciężkie sesje w poniedziałek, czwartek i sobotę.
  const p = opisPoziomu(plan, podstawowy, puste(), START);
  assert.deepEqual(p.biezacy.pozostale, [dzienT(1, 0), dzienT(1, 3), dzienT(1, 5)]);
});

test('bez poziomów: rozruch i plan 5–16; tygodnie sprzed aplikacji są oznaczone', () => {
  assert.equal(opisPoziomu(plan, codzienny, puste(), dodajDni(START, -3)), null, 'rozruch');
  const u5 = { ...codzienny, plan516Start: dzienT(5, 0), plan516Tryb: '3x' };
  assert.equal(opisPoziomu(plan, u5, puste(), dzienT(5, 1), { p516: plan516 }), null, 'plan 5–16');
  assert.notEqual(opisPoziomu(plan, u5, puste(), dzienT(4, 6), { p516: plan516 }), null, 'dzień przed startem planu 5–16');
  // Aplikacja zainstalowana w środę tygodnia 2: tydzień 1 jest cały sprzed aplikacji, tydzień 2 częściowo.
  const o = opisPoziomu(plan, codzienny, puste(), dzienT(3, 0), { pierwszyDzien: dzienT(2, 2) });
  assert.deepEqual(o.historia.map((h) => h.sprzedAplikacji), ['caly', 'czesc']);
});

test('opis zawsze zgadza się z silnikiem planu (próba losowa)', () => {
  let ziarno = 20261224;
  const los = () => { ziarno = (ziarno * 1103515245 + 12345) % 2147483648; return ziarno / 2147483648; };
  for (let proba = 0; proba < 200; proba++) {
    const u = los() < 0.5 ? codzienny : podstawowy, dane = puste();
    for (let d = 0; d < 56; d++) {
      const dzien = dodajDni(START, d), x = los();
      if (x < 0.35) dane.wizyty.push(ciezka(dzien, d % 2));
      else if (x < 0.45) dane.wizyty.push(ciezka(dzien, d % 2, { stan: 'niepelna', zr: 7, ws: 12 }));
      else if (x < 0.6) dane.wizyty.push(lekka(dzien));
      else if (x < 0.65) dane.wizyty.push(wst(dzien, 'pelna'));
      if (los() < 0.04) dane.oceny.push(ocena(dzien, 5, true));
    }
    for (let t = 1; t <= 8; t++) {
      const o = opisPoziomu(plan, u, dane, dzienT(t, Math.floor(los() * 7)));
      assert.equal(o.poziom, poziomTygodnia(plan, u, dane, t), 'poziom bieżący, próba ' + proba + ', tydzień ' + t);
      o.historia.forEach((h) => assert.equal(h.poziom, poziomTygodnia(plan, u, dane, h.tydzien), 'poziom w historii'));
      assert.equal(o.historia.length, t - 1);
    }
  }
});

test('ostatni tydzień przed planem 5–16 nie obiecuje poziomu, którego nie będzie', () => {
  // Plan 5–16 zaczyna się w poniedziałek tygodnia 3; w tygodniu 2 komplet ciężkich sesji nie daje już awansu.
  const u = { ...codzienny, plan516Start: dzienT(3, 0), plan516Tryb: '3x' }, o = { p516: plan516 };
  const zKompletem = { ...puste(), wizyty: [...komplet(1), ...komplet(2)] };
  assert.deepEqual([opisPoziomu(plan, u, zKompletem, dzienT(2, 4), o).poziom, opisPoziomu(plan, u, zKompletem, dzienT(2, 4), o).biezacy.stan], [2, 'ostatni']);
  assert.equal(opisPoziomu(plan, u, puste(), dzienT(2, 0), o).biezacy.stan, 'ostatni');
  // Tydzień wcześniej wszystko jest jak zwykle.
  assert.equal(opisPoziomu(plan, u, { ...puste(), wizyty: komplet(1) }, dzienT(1, 4), o).biezacy.stan, 'komplet');
  // Bez danych planu 5–16 (plan wyłączony) stan liczy się jak zawsze.
  assert.equal(opisPoziomu(plan, codzienny, zKompletem, dzienT(2, 4)).biezacy.stan, 'komplet');
});
