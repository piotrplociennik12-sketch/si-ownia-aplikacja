// Testy odporności: sytuacje, które wskazała niezależna recenzja punktu kontrolnego 2A.
// Awaria zapisu, błąd otwarcia bazy, podwójne dotknięcie przy usuwaniu, błąd przy rysowaniu ekranu, wizyta przez 4:00.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { otworz, zamknijSrodowisko, ustawCzas, minelo, zrobione, pomin, dokonczSerie, zBazy, naEkran, karta, przezPowrot } from './pomoc.mjs';

after(zamknijSrodowisko);
const tekst = (strona, sel = '.scr') => strona.locator(sel).innerText();

async function doPierwszejSerii(strona) {
  await strona.getByRole('button', { name: 'Zaczynam wizytę' }).click();
  await naEkran(strona, 'sesja');
  await minelo(strona, 600);
  await strona.getByRole('button', { name: 'Bieżnia zrobiona' }).click();
  await zrobione(strona, '25');
  await pomin(strona);
}

test('zapis do bazy przestaje działać w trakcie wizyty: ostrzeżenie na ekranie wizyty, naprawa sama, nic nie ginie', async () => {
  const { strona, kontekst } = await otworz();
  await doPierwszejSerii(strona);
  assert.equal((await zBazy(strona)).serie.length, 1);
  // Awaria: każda transakcja na połączeniu kończy się błędem, tak jak przy zerwanym połączeniu z bazą na iPhonie.
  await strona.evaluate(() => {
    const prawdziwa = IDBDatabase.prototype.transaction;
    window['__awaria'] = true;
    IDBDatabase.prototype.transaction = function (...a) {
      if (window['__awaria']) throw new DOMException('Connection to Indexed Database server lost. Refresh the page to try again', 'UnknownError');
      return prawdziwa.apply(this, a);
    };
  });
  await zrobione(strona);                                          // druga seria: zapis się nie udaje
  await strona.locator('.baner-zapis').waitFor();
  assert.match(await tekst(strona), /Zapis na telefonie się nie udaje\. Nie zamykaj aplikacji/);
  assert.equal(await strona.locator('.scr').getAttribute('data-screen'), 'sesja', 'ostrzeżenie jest tam, gdzie właśnie patrzysz');
  await pomin(strona);
  await zrobione(strona, '40'); await pomin(strona);               // wizyta idzie dalej, dane są w pamięci
  await strona.getByRole('button', { name: 'Ponów teraz' }).click();
  await strona.locator('.toast', { hasText: 'Zapis jeszcze się nie udaje' }).waitFor();
  // Połączenie wraca: naprawa uruchamia się sama (co kilka sekund) i zapisuje wszystko, co było tylko w pamięci.
  await strona.evaluate(() => { window['__awaria'] = false; });
  await minelo(strona, 7);
  await strona.locator('.baner-zapis').waitFor({ state: 'detached' });
  await strona.reload(); await naEkran(strona, 'sesja');
  const b = await zBazy(strona);
  assert.equal(b.serie.length, 3, 'po ponownym uruchomieniu są wszystkie trzy serie');
  assert.deepEqual(b.wizyty.map((w) => [w.stan, w.zr]), [['w-toku', 3]]);
  assert.ok(b.dziennik.some((d) => d.typ === 'blad' && /Connection to Indexed Database/.test(d.tekst)), 'błąd jest w dzienniku do skopiowania z Ustawień');
  await kontekst.close();
});

test('połączenie z bazą zerwane w tle: po powrocie do aplikacji naprawia się, zanim zapiszesz serię', async () => {
  const { strona, kontekst } = await otworz();
  await doPierwszejSerii(strona);
  // System zamyka połączenie, gdy aplikacja jest w tle: od tej chwili stare połączenie odrzuca transakcje.
  await strona.evaluate(() => {
    const prawdziwa = IDBDatabase.prototype.transaction, zepsute = new WeakSet();
    window['__zepsuj'] = true;
    IDBDatabase.prototype.transaction = function (...a) {
      if (window['__zepsuj']) zepsute.add(this);
      if (zepsute.has(this)) throw new DOMException('Connection to Indexed Database server lost', 'UnknownError');
      return prawdziwa.apply(this, a);
    };
  });
  await strona.evaluate(() => { document.dispatchEvent(new Event('visibilitychange')); });      // powrót do aplikacji: sprawdzenie połączenia
  await strona.evaluate(() => { window['__zepsuj'] = false; });
  await minelo(strona, 7);
  await zrobione(strona);
  await strona.waitForTimeout(150);
  assert.equal(await strona.locator('.baner-zapis').count(), 0);
  assert.equal((await zBazy(strona)).serie.length, 2, 'seria zapisana po powrocie trafia na dysk');
  await kontekst.close();
});

test('błąd otwarcia bazy przy starcie: ekran błędu zamiast pustej aplikacji, dane nietknięte', async () => {
  const { strona, kontekst } = await otworz();
  await doPierwszejSerii(strona);
  // Następne uruchomienia: baza nie daje się otworzyć, dopóki w pamięci karty nie pojawi się znacznik „naprawiona”.
  await kontekst.addInitScript(() => {
    if (sessionStorage.getItem('naprawiona')) return;
    IDBFactory.prototype.open = function () {
      const r = /** @type {any} */ ({});
      setTimeout(() => { r.error = new DOMException('The operation failed for reasons unrelated to the database itself', 'UnknownError'); if (r.onerror) r.onerror(); }, 10);
      return r;
    };
  });
  await strona.reload();
  await strona.getByRole('heading', { name: 'Nie udało się otworzyć danych' }).waitFor({ timeout: 20000 });
  const ekran = await tekst(strona);
  assert.match(ekran, /Twoje wizyty i serie są na telefonie i nie zostały zmienione/);
  assert.doesNotMatch(ekran, /Ustaw plan/);
  // Świadomy wybór „bez zapisu” otwiera podgląd i mówi o tym wprost.
  await strona.getByRole('button', { name: /Otwórz bez zapisu danych/ }).click();
  await strona.getByRole('button', { name: 'Gotowe, pokaż dzisiejszy dzień' }).click();
  await naEkran(strona, 'dzis');
  assert.match(await tekst(strona), /Aplikacja działa bez zapisu danych/);
  // Baza znów działa, aplikacja uruchomiona od nowa: wszystko jest na miejscu.
  await strona.evaluate(() => { sessionStorage.setItem('naprawiona', '1'); sessionStorage.removeItem('silownia-bez-zapisu'); });
  await strona.reload(); await naEkran(strona, 'sesja');
  const b = await zBazy(strona);
  assert.deepEqual([b.wizyty.length, b.serie.length, b.ustawienia.some((u) => u.klucz === 'skonfigurowano')], [1, 1, true]);
  await kontekst.close();
});

test('podwójne dotknięcie „Usuń zapis tej wizyty” niczego nie kasuje; usuwa dopiero świadome potwierdzenie', async () => {
  const { strona, kontekst } = await otworz();
  await doPierwszejSerii(strona);
  await strona.locator('.prog').click();
  const usun = strona.getByRole('button', { name: /Usuń zapis tej wizyty/ });
  await usun.scrollIntoViewIfNeeded();
  const p = await usun.boundingBox(), x = p.x + p.width / 2, y = p.y + p.height / 2;
  await strona.mouse.click(x, y);
  await strona.waitForTimeout(180);
  await strona.mouse.click(x, y);                                   // drugie stuknięcie w to samo miejsce
  await strona.waitForTimeout(150);
  let b = await zBazy(strona);
  assert.deepEqual([b.wizyty.length, b.serie.length], [1, 1], 'wizyta i seria zostają');
  // Samo „Usuń zapis” w pierwszej chwili po otwarciu potwierdzenia też nic nie robi.
  if (!(await strona.locator('.sheet[data-typ="usun"]').count())) { await strona.locator('.prog').click(); await usun.click(); }
  await strona.locator('.sheet[data-typ="usun"]').waitFor();
  await minelo(strona, 1);
  await strona.getByRole('button', { name: 'Usuń zapis', exact: true }).click();
  await naEkran(strona, 'dzis');
  b = await zBazy(strona);
  assert.deepEqual([b.wizyty.length, b.serie.length], [0, 0]);
  await kontekst.close();
});

test('uszkodzony zapis wizyty nie zamraża ekranu: aplikacja wraca na Dziś, zapisuje błąd i pozwala usunąć wizytę', async () => {
  const { strona, kontekst } = await otworz();
  await doPierwszejSerii(strona);
  // Rekord wizyty bez pozycji, ale z kolejką ćwiczeń: ekran wizyty nie umie go narysować.
  await strona.evaluate(() => new Promise((ok, zle) => {
    const r = indexedDB.open('silownia');
    r.onsuccess = () => {
      const t = r.result.transaction('wizyty', 'readwrite'), s = t.objectStore('wizyty'), q = s.getAll();
      q.onsuccess = () => { const w = q.result[0]; w.pozycje = []; s.put(w); };
      t.oncomplete = () => { r.result.close(); ok(null); }; t.onerror = () => zle(t.error);
    };
  }));
  await strona.reload();
  await naEkran(strona, 'dzis');
  assert.match(await tekst(strona), /Wracam do wizyty/);
  await strona.getByRole('button', { name: /Usuń zapis tej wizyty/ }).click();
  await minelo(strona, 1);
  await strona.getByRole('button', { name: 'Usuń zapis', exact: true }).click();
  await strona.getByRole('button', { name: 'Zaczynam wizytę' }).waitFor();
  await strona.getByRole('button', { name: 'Ustawienia' }).click();
  await naEkran(strona, 'ustawienia');
  assert.match(await tekst(strona), /Aplikacja zapisała błąd/);
  await kontekst.close();
});

test('wizyta, która kończy się po 4:00, ma podsumowanie i zostaje w poprzednim dniu planu', async () => {
  const { strona, kontekst } = await otworz({ czas: '2026-12-22T03:20:00+01:00' });      // wciąż poniedziałek planu
  assert.equal(await strona.locator('.hero h1').innerText(), 'Sesja A');
  await strona.getByRole('button', { name: 'Zaczynam wizytę' }).click();
  await naEkran(strona, 'sesja');
  await ustawCzas(strona, '2026-12-22T03:50:00+01:00');
  await strona.getByRole('button', { name: 'Bieżnia zrobiona' }).click();
  await zrobione(strona, '25');
  await ustawCzas(strona, '2026-12-22T04:05:00+01:00');            // minęła granica doby planu
  await strona.evaluate(() => { document.dispatchEvent(new Event('visibilitychange')); });
  assert.equal(await strona.locator('.scr').getAttribute('data-screen'), 'sesja', 'trwająca wizyta nie jest domykana o 4:00');
  await dokonczSerie(strona, { ciezar: '30' });
  await strona.getByRole('button', { name: 'Zakończ wizytę', exact: true }).click();
  await naEkran(strona, 'po');
  assert.match(await tekst(strona), /Poniedziałek, 21 grudnia\s+Sesja A zrobiona/);
  const b = await zBazy(strona);
  assert.deepEqual(b.wizyty.map((w) => [w.dzien, w.stan, w.zr]), [['2026-12-21', 'pelna', 12]]);
  await strona.getByRole('button', { name: 'Wróć do ekranu Dziś' }).click();
  await naEkran(strona, 'dzis');
  assert.equal(await strona.locator('.hero h1').innerText(), 'Wizyta L1', 'nowy dzień planu pokazuje swoją wizytę');
  await kontekst.close();
});

test('ocena o 3 powyżej bazy w dzień lekki: sama bieżnia albo odpoczynek, a odpoczynek da się cofnąć', async () => {
  const { strona, kontekst } = await otworz({ czas: '2026-12-14T08:00:00+01:00' });
  for (const [dzien, wartosc] of [['14', 2], ['15', 2], ['16', 2], ['17', 2], ['22', 5]]) {
    await ustawCzas(strona, '2026-12-' + dzien + 'T08:00:00+01:00');
    await przezPowrot(strona);        // od trzeciego poranka bez wizyty aplikacja zaczyna od ekranu powrotu
    await strona.getByRole('button', { name: 'Ocena ' + wartosc, exact: true }).click();
    await strona.getByRole('button', { name: 'Gotowe' }).click();
  }
  assert.equal(await strona.locator('.hero h1').innerText(), 'Sama bieżnia');       // wtorek 22.12: wizyta L1 przy bazie 2 i ocenie 5
  assert.match(await tekst(strona), /Ocena poranna 5, baza 2/);
  await strona.getByRole('button', { name: 'Odpoczywam dziś' }).click();
  assert.equal(await strona.locator('.hero h1').innerText(), 'Odpoczynek, dzień zaliczony');
  await karta(strona, 'Regularność');
  assert.equal(await strona.locator('.weekstrip .cell.s-Z').count(), 1);
  await karta(strona, 'Dziś');
  await strona.getByRole('button', { name: 'Cofnij odpoczynek' }).click();
  assert.equal(await strona.locator('.hero h1').innerText(), 'Sama bieżnia');
  assert.equal((await zBazy(strona)).wizyty.length, 0);
  await kontekst.close();
});

test('kopia danych: gdy telefon nie otworzy arkusza udostępniania, aplikacja nie udaje sukcesu', async () => {
  const { strona, kontekst } = await otworz();
  await strona.evaluate(() => {
    const n = /** @type {any} */ (navigator);
    n.canShare = () => true;
    n.share = () => Promise.reject(new DOMException('Permission denied', 'NotAllowedError'));
  });
  await strona.getByRole('button', { name: 'Ustawienia' }).click();
  await naEkran(strona, 'ustawienia');
  await strona.getByRole('button', { name: 'Zrób kopię danych' }).click();
  await strona.locator('.toast', { hasText: 'Nie udało się przekazać pliku kopii' }).waitFor();
  assert.match(await tekst(strona), /Kopii jeszcze nie było/);
  // Anulowanie arkusza to nie błąd, ale też nie kopia.
  await strona.evaluate(() => { /** @type {any} */ (navigator).share = () => Promise.reject(new DOMException('Share canceled', 'AbortError')); });
  await strona.getByRole('button', { name: 'Zrób kopię danych' }).click();
  await strona.locator('.toast', { hasText: 'Kopia nie została zapisana' }).waitFor();
  assert.match(await tekst(strona), /Kopii jeszcze nie było/);
  await strona.evaluate(() => { /** @type {any} */ (navigator).share = () => Promise.resolve(); });
  await strona.getByRole('button', { name: 'Zrób kopię danych' }).click();
  await strona.locator('.toast', { hasText: 'Kopia przekazana' }).waitFor();
  assert.match(await tekst(strona), /Ostatnia kopia: 21 grudnia/);
  await kontekst.close();
});
