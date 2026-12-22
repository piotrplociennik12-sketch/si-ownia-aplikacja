// Plik wygenerowany przez tools/build-app.mjs. Nie edytuj go ręcznie.
// Service worker: trzyma komplet plików aplikacji w pamięci telefonu, żeby działała bez sieci.
// Dane właściciela (wizyty, serie) leżą w IndexedDB i ten plik ich nie dotyka.
const WERSJA = "2A.3-967c9cf1";
const PAMIEC = 'silownia-' + WERSJA;
// [ścieżka, skrót SHA-256 zawartości]
const PLIKI = [["css/komponenty.css","a5862d46baad52e8aada8528d274244f65748256d8e2b46adb8c1f91b989e342"],["css/kroje.css","847c5c5f8132da630e32a0c1e363c9cc196f91c78d054b7ed95f1fe31fd357c7"],["css/powloka.css","cceb433d8e5a6f4d373d99b3d5059a4c00bb6bc00619187727eba80c7e8ae340"],["css/tokens.css","b5e94e29d59de140c2784d6ddc6904d7b31ff84efae81f17f5789407f131ec85"],["dane/cwiczenia.json","6b32c1fcfaf50c2745add207fe117de6041d35ace5688fdecc3ad4d8b7c4db9f"],["dane/filmy.json","b4f9700dd3deeb96ae75464eafa50a3a814ab44007add58fd5bea9863c0d5881"],["dane/plan-5-16.json","07dcbbb604b1c8b554c704f0c65a000bd8efbfc9b8a2b457f05314a8dbf48931"],["dane/plan.json","46bb3ee0515b6a431fecf673bea2171ecbac6035ad99aeab6e9844a386980085"],["ikony/ikona-180.png","9f7be533e0a400f877f15f77c6bb8808dedc8bf0423ee7e8454c69506d9982a8"],["ikony/ikona-192.png","a7f456e318a932be4d48a420930d3bb01d0ce7b53d4f0b2c265d5b34bbd1e48b"],["ikony/ikona-512.png","7a74f6e01e7d3b8563c89ad0dc5e9615f7f46bdb4a2618fbb2f025f1c219483a"],["ikony/ikona-maska-512.png","cf76b597eb616a2376baf460bb1d05d4375287105124cc9dfaea24afa2ad0121"],["index.html","90ac2dd7470de907b30190d65ce6c68a5cc6f197bc92d8c903094d5cb08fd4c2"],["js/baza/kopia.js","5ad9d0a23e25e23657fbe6c06d186cdd620a55f58d965a855cc62a7b49f0abba"],["js/baza/magazyn.js","d3917fed95f6e12c5d2e7bac9fedd6cd56c10bb2e6796342b3bcac6f78599bab"],["js/ekrany/cwiczenia.js","f07f431a99448e427bf787f4c02e6e6b3604c57c821374d52fd34526e8b35fd4"],["js/ekrany/dzis.js","95e32d5de1203c82cf1a06ac93ae223782cb26a7aa29f42aa318862566b184ee"],["js/ekrany/instalacja.js","164042450c3ae346fea746e4963db5b365621cef7721d49c2c1ee05db10c7caf"],["js/ekrany/po.js","82ac3812071217ed03208edb1100b866c2781ab03b0a227b2bca4a77f655377b"],["js/ekrany/postep.js","828d3f7609d6e61276ed37c2a60370011c78be442937da94893d4c64d2317bbc"],["js/ekrany/regularnosc.js","e973ff390959a7279255cfa0bf6598b2defe0ec213b4c4dc29a7f8f0853454b2"],["js/ekrany/sesja.js","cb1fdfd5557e23fd546befc05d8c763b5535c330ef3cc327d336061d0eaf39b3"],["js/ekrany/start.js","32b58c46eaf630ad3b4eee9a9dedf391b605bf907346d72a0e695318e91b8fda"],["js/ekrany/ustawienia.js","df4f710bd6d556d526bdc924c3f00b8eab9213f2537f34c075914c1f91c57f2c"],["js/komponenty/arkusze.js","f78816ec013b10077d157db40b20966528414dfc260c5037c0917ef10ee11b98"],["js/komponenty/ikony.js","284246237e6e1d99da2a9f4a433b06022dff3e72ea76f5095a9e605880525388"],["js/komponenty/wspolne.js","46d61e1276b5c6d72f9484b4fa721173034882965d903d95106905eff6599baf"],["js/logika/czas.js","1675f6862c620da03f1c4741244ae682917e269ce88727afe409b5e910e3aa6c"],["js/logika/harmonogram.js","c12605bc04042e790e806f3fe25f66f6fb5bf1f952a401deb162cae7bcdfabcd"],["js/logika/korekty.js","3d7465f3d57dee3166d9f8940e45481946ac64dfdef09381920836837e12782e"],["js/logika/nazwy.js","cb28c6ca61ed5ca0d550a064842e881beacec063913c92945d738441581f1957"],["js/logika/plan516.js","21f4465b5eb985d7b18d0b695e61c65e5b823f19ca819840cb07047e1af17a61"],["js/logika/progresja.js","97d02381a41a458a3af0bb869b3a8cb8c51b3c9c38f9c3cb99ac82020e17538c"],["js/logika/regularnosc.js","352567cf0f040eb1e3391e0d3a876133e89cb3ed847c3a8b112fc8a5ae3fee57"],["js/logika/sesja.js","9dfde84b81d7f837e4d9857dd4063fabdc0cf093de440041e5bdcdc7efff640c"],["js/logika/tekst.js","07adacaff52f94cafad0d7703b75ceca016f07a70e53988ea5bb30ede51687ec"],["js/logika/wybor.js","cee3cc6d56a9bd66bbdd980a668cccab0c1d1f584006dcae3d0bad2fe010da1f"],["js/logika/zamienniki.js","30591af6bf422080199f461a8a8cc5c3363bc883cb05740483b57e0976eb596b"],["js/main.js","2a76e1b5ca927ee500e1162634ee1d97b8f39802cf6e673b6593d8ccfc11a119"],["js/maszyny.js","5e3ee946da6da92d61b3050049369e420828137c0039e32b90c47e1c39d003ae"],["js/platforma/aktualizacja.js","200cdc9d3b844af296c19388f4091287340e33bdc560c3125a6476a301224f51"],["js/platforma/bledy.js","593bf78d56d6fbf8991f6779658c79ca27c5f06da04b433d1e65f03373a2268e"],["js/platforma/urzadzenie.js","2b76401060e29806a3ff70bd84c3bae124ccb7f3368c6f4916f3ddc0397afecd"],["js/platforma/zdjecie.js","cde61362c8533e7e37709fec729e4c98b5ec05f46396343b0f4145d2649e971b"],["js/ratunek.js","a1cc67e8980ebfb4a1c12d470efa588fd7ab8372504ff99522134062e16cf66c"],["js/stan.js","04afc10babf90005635b89129d0857a027fa813b5e2c0ce3f1261a3bfa79db53"],["js/wizyta.js","c14ede1a4a71862bfe0325664326bb614af099c36501464b5e1edca5f0c0a4e4"],["kroje/barlow-400-latin-ext.woff2","704462539d508b7c4c1ed6d9bf07951d51201f39773448c4d42fd2db65edfa1a"],["kroje/barlow-400-latin.woff2","991dee08fe737cc4ecbecb675d9a0605234a39897bd82323c0ef3e1e898925b2"],["kroje/barlow-600-latin-ext.woff2","5b718ba1b2e0d9ba10d0c7ba5e4f8b442432960d9c092fcc8d4890edb882fe3b"],["kroje/barlow-600-latin.woff2","669fdaebd8dc92e5011ff96f50bd025688ac4e7ac8bdcb3dad0a9f6e8fa0102f"],["kroje/barlow-condensed-600-latin-ext.woff2","8a985b93b1e708dc8ac9b94e71d4fc699c67cbf3c5a8bd9523abd455ecfbb998"],["kroje/barlow-condensed-600-latin.woff2","b744310d68070fc40788a60cbae8edd6b735db5fc2f2c535a638471d411bc8fd"],["manifest.webmanifest","53932ca3eec6c207005e10600498b1408157d9208928cc0b996d78d8a1528216"],["vendor/lit-html/directive-helpers.js","784b94f8f7995de124d2f63bc70f8ed8c8ba6731c7e5deeb96176462cc7f4e7b"],["vendor/lit-html/directive.js","28d10666ee53ea4177bd2d5a53e85f0c4b8a09641289f6899206feec12d758df"],["vendor/lit-html/directives/class-map.js","0042b82019b832a2542fd18ab767f7953aa0d3fc7fc175c3d80586ff376fcd7a"],["vendor/lit-html/directives/if-defined.js","bba4582076fe04ca6200e238e13805784337c77b71aa3bd62529da928bb1b056"],["vendor/lit-html/directives/keyed.js","1ecf1d118713dafbd2467bd2198cc0d20a34d58f3881b0939c0bd69e9ef79f02"],["vendor/lit-html/directives/live.js","9072b8f085b32f0ede1add94e7ef8706864bff17cc334c275630b19f48c9e09c"],["vendor/lit-html/directives/repeat.js","34e618f670a0b84d5a012dac581aa9ff48b7f0fc13114abce252e23f75560fc6"],["vendor/lit-html/directives/style-map.js","f011582e2ee158a3bd39e21478b8432d5e9e51f43aa8600f71c0372814e528b1"],["vendor/lit-html/directives/unsafe-html.js","8556079c98858dc1f24f5fa25fddbaafb584bf9d5b36e5a000e890812681c50e"],["vendor/lit-html/directives/unsafe-svg.js","a33bf47730a860050d2eddf0480b633d7c84087253a742cc6cada64ec9b51995"],["vendor/lit-html/lit-html.js","22115ca1002e4afc0dd2cb208f28d9c71a577a8989d4185028e26b29676e7842"],["wersja.json","deba0b30961472f38395278a26b28104d2015a85abeb73a7423c87ce1ac5783b"]];
const ZAKRES = new URL('./', self.location).pathname;

async function pobierz(pamiec, sciezka, skrot) {
  // 'reload' omija pamięć podręczną przeglądarki, żeby nowa wersja nie dostała starych plików.
  const odpowiedz = await fetch(new Request(sciezka, { cache: 'reload' }));
  if (!odpowiedz.ok) throw new Error('Brak pliku ' + sciezka + ' (' + odpowiedz.status + ')');
  const bajty = await odpowiedz.clone().arrayBuffer();
  const mam = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bajty)), (b) => b.toString(16).padStart(2, '0')).join('');
  if (mam !== skrot) throw new Error('Plik ' + sciezka + ' nie należy do wersji ' + WERSJA);
  await pamiec.put(new URL(sciezka, self.location).href, odpowiedz);
}
self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const pamiec = await caches.open(PAMIEC);
    try { await Promise.all(PLIKI.map(([sciezka, skrot]) => pobierz(pamiec, sciezka, skrot))); }
    catch (blad) { await caches.delete(PAMIEC); throw blad; }     // niepełna pamięć nie może zostać: instalacja ponowi się później
  })());
});
self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith('silownia-') && k !== PAMIEC) await caches.delete(k);
    await self.clients.claim();
  })());
});
// Aplikacja prosi o włączenie nowej wersji dopiero po dotknięciu paska „Jest nowa wersja”.
self.addEventListener('message', (e) => { if (e.data === 'aktywuj') self.skipWaiting(); });

self.addEventListener('fetch', (e) => {
  const r = e.request, u = new URL(r.url);
  // Filmy i wszystko spoza aplikacji idzie zwykłą drogą przez sieć.
  if (r.method !== 'GET' || u.origin !== self.location.origin || !u.pathname.startsWith(ZAKRES)) return;
  // Stroną aplikacji jest tylko jej adres główny. Inne strony w tym katalogu (np. system/) mają własne pliki i idą z sieci.
  const stronaAplikacji = r.mode === 'navigate' && (u.pathname === ZAKRES || u.pathname === ZAKRES + 'index.html');
  e.respondWith((async () => {
    const pamiec = await caches.open(PAMIEC);
    const zPamieci = await pamiec.match(stronaAplikacji ? ZAKRES + 'index.html' : u.pathname, { ignoreSearch: true });
    if (zPamieci) return zPamieci;
    try { return await fetch(r); } catch (blad) { return Response.error(); }
  })());
});
