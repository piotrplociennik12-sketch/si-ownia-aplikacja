// Plik wygenerowany przez tools/build-app.mjs. Nie edytuj go ręcznie.
// Service worker: trzyma komplet plików aplikacji w pamięci telefonu, żeby działała bez sieci.
// Dane właściciela (wizyty, serie) leżą w IndexedDB i ten plik ich nie dotyka.
const WERSJA = "2B.3-9837e0c7";
const PAMIEC = 'silownia-' + WERSJA;
// [ścieżka, skrót SHA-256 zawartości]
const PLIKI = [["css/komponenty.css","8abc0df1713a3a67389e3c07a5f63652876f64b2e4043dbafd0f653565cdb8ef"],["css/kroje.css","847c5c5f8132da630e32a0c1e363c9cc196f91c78d054b7ed95f1fe31fd357c7"],["css/powloka.css","cceb433d8e5a6f4d373d99b3d5059a4c00bb6bc00619187727eba80c7e8ae340"],["css/tokens.css","b5e94e29d59de140c2784d6ddc6904d7b31ff84efae81f17f5789407f131ec85"],["dane/cwiczenia.json","6b32c1fcfaf50c2745add207fe117de6041d35ace5688fdecc3ad4d8b7c4db9f"],["dane/filmy.json","b4f9700dd3deeb96ae75464eafa50a3a814ab44007add58fd5bea9863c0d5881"],["dane/plan-5-16.json","0cdfc29b41a469c53e201da6e9c89468af52b6f0f2fbce00c080c5ef00728d8c"],["dane/plan.json","46bb3ee0515b6a431fecf673bea2171ecbac6035ad99aeab6e9844a386980085"],["ikony/ikona-180.png","9f7be533e0a400f877f15f77c6bb8808dedc8bf0423ee7e8454c69506d9982a8"],["ikony/ikona-192.png","a7f456e318a932be4d48a420930d3bb01d0ce7b53d4f0b2c265d5b34bbd1e48b"],["ikony/ikona-512.png","7a74f6e01e7d3b8563c89ad0dc5e9615f7f46bdb4a2618fbb2f025f1c219483a"],["ikony/ikona-maska-512.png","cf76b597eb616a2376baf460bb1d05d4375287105124cc9dfaea24afa2ad0121"],["index.html","90ac2dd7470de907b30190d65ce6c68a5cc6f197bc92d8c903094d5cb08fd4c2"],["js/baza/kopia.js","5ad9d0a23e25e23657fbe6c06d186cdd620a55f58d965a855cc62a7b49f0abba"],["js/baza/magazyn.js","d3917fed95f6e12c5d2e7bac9fedd6cd56c10bb2e6796342b3bcac6f78599bab"],["js/ekrany/cwiczenia.js","8306d3e08e46f4cb3c30c8cfceac77303b5a76d23e68d4f733041fda2188343c"],["js/ekrany/dzis.js","e19217a446e27ea098d3cba35ce24e22d4a38f48f001ff88794f194281be8779"],["js/ekrany/instalacja.js","164042450c3ae346fea746e4963db5b365621cef7721d49c2c1ee05db10c7caf"],["js/ekrany/po.js","032d9aa7cf4961a56c6cb5a1b8368d7ea83f9f8d31cdf79caad573411891d7af"],["js/ekrany/postep.js","828d3f7609d6e61276ed37c2a60370011c78be442937da94893d4c64d2317bbc"],["js/ekrany/powrot.js","756f5f9c024e1cc63e3b64c496989d3a91aba3379b03859330486de36f104678"],["js/ekrany/regularnosc.js","ba3b6fc874c3a57115be1247ebca3c25c5d0c79ed791fc6f17c9dbf51ad9bb57"],["js/ekrany/sesja.js","dc5c1a15604b03290fcc64ee355a42f6ce2fb6ced319a6fb74c04816069a8159"],["js/ekrany/start.js","6179de3fdf870a15003840bc35e484ccea1f8d76a3864acd14d7eadd2267d355"],["js/ekrany/ustawienia.js","0c76be4de10222d4364d69726bbab4b2075871888fef99d037576e1daa015cc4"],["js/komponenty/arkusz-planu.js","ca714146f9ce6a51d56b5e6bbb58f8d343a2f79666c9b8ba53c80fc9169d0b3c"],["js/komponenty/arkusz-wsteczny.js","89e3e276d955dd26b30a5f6d57f629c5136dd0dfe5a0554d68c6f3b17a6e4900"],["js/komponenty/arkusze.js","c040598ba3c8c31c311de60c0d60fd22dc39cf28f4f19aeedf32413a8a81fff4"],["js/komponenty/ikony.js","284246237e6e1d99da2a9f4a433b06022dff3e72ea76f5095a9e605880525388"],["js/komponenty/wspolne.js","800c187ca4fb27a23d1a83b3a8040c3a3dc243499da3ff46dd94842118c003ad"],["js/logika/czas.js","1675f6862c620da03f1c4741244ae682917e269ce88727afe409b5e910e3aa6c"],["js/logika/harmonogram.js","c12605bc04042e790e806f3fe25f66f6fb5bf1f952a401deb162cae7bcdfabcd"],["js/logika/historia.js","e7325bd63c99b114427218d6938856b0b73e1f3dd3432c365d7637a04398ef28"],["js/logika/korekty.js","3d7465f3d57dee3166d9f8940e45481946ac64dfdef09381920836837e12782e"],["js/logika/nazwy.js","b670315e2e210105c7e15b7691636fb85fab3617f71e2f6487b0ab76180a3cf9"],["js/logika/plan516.js","9c9ad7f8afaee10c34a8e17051359c950f4017f602335a4e3b9e1015b15fe667"],["js/logika/progresja.js","00ad47ed0ad79c7260040356a591bc45918c46d5716b85512d84089e1182efd7"],["js/logika/regularnosc.js","ce0d6ec5b88c692ed7f5bcbb55bff80b0366b98ea32535bd712870c7560eecb0"],["js/logika/sesja.js","53d0bb9f13a6122a4236f3dc3b66287bdef9384a532ba117bf952621af231027"],["js/logika/tekst.js","07adacaff52f94cafad0d7703b75ceca016f07a70e53988ea5bb30ede51687ec"],["js/logika/wybor.js","5c0af27118e3e9336a074cc49670368c071bb417cd4a98869e33eedd094b8ae5"],["js/logika/zamienniki.js","53dcf37a05505959ffbc64076cd7087acb2e9fba34f7364bb2200ac1ccedd771"],["js/main.js","573ed56bdbbfb529759a5652ec62f75f5cffaf110ec94fcaea9ea18f465e69ec"],["js/maszyny.js","5e3ee946da6da92d61b3050049369e420828137c0039e32b90c47e1c39d003ae"],["js/platforma/aktualizacja.js","200cdc9d3b844af296c19388f4091287340e33bdc560c3125a6476a301224f51"],["js/platforma/bledy.js","593bf78d56d6fbf8991f6779658c79ca27c5f06da04b433d1e65f03373a2268e"],["js/platforma/urzadzenie.js","2b76401060e29806a3ff70bd84c3bae124ccb7f3368c6f4916f3ddc0397afecd"],["js/platforma/zdjecie.js","cde61362c8533e7e37709fec729e4c98b5ec05f46396343b0f4145d2649e971b"],["js/ratunek.js","a1cc67e8980ebfb4a1c12d470efa588fd7ab8372504ff99522134062e16cf66c"],["js/stan.js","ad0cc61135aa2e45f0c60fcc0c63b5357112eaf9f4716de2e9fbe4449a2abcdd"],["js/wizyta.js","2a08135f952e790f94ff3fded164f71430c70727ca518d7a21040d6107431e37"],["kroje/barlow-400-latin-ext.woff2","704462539d508b7c4c1ed6d9bf07951d51201f39773448c4d42fd2db65edfa1a"],["kroje/barlow-400-latin.woff2","991dee08fe737cc4ecbecb675d9a0605234a39897bd82323c0ef3e1e898925b2"],["kroje/barlow-600-latin-ext.woff2","5b718ba1b2e0d9ba10d0c7ba5e4f8b442432960d9c092fcc8d4890edb882fe3b"],["kroje/barlow-600-latin.woff2","669fdaebd8dc92e5011ff96f50bd025688ac4e7ac8bdcb3dad0a9f6e8fa0102f"],["kroje/barlow-condensed-600-latin-ext.woff2","8a985b93b1e708dc8ac9b94e71d4fc699c67cbf3c5a8bd9523abd455ecfbb998"],["kroje/barlow-condensed-600-latin.woff2","b744310d68070fc40788a60cbae8edd6b735db5fc2f2c535a638471d411bc8fd"],["manifest.webmanifest","53932ca3eec6c207005e10600498b1408157d9208928cc0b996d78d8a1528216"],["vendor/lit-html/directive-helpers.js","784b94f8f7995de124d2f63bc70f8ed8c8ba6731c7e5deeb96176462cc7f4e7b"],["vendor/lit-html/directive.js","28d10666ee53ea4177bd2d5a53e85f0c4b8a09641289f6899206feec12d758df"],["vendor/lit-html/directives/class-map.js","0042b82019b832a2542fd18ab767f7953aa0d3fc7fc175c3d80586ff376fcd7a"],["vendor/lit-html/directives/if-defined.js","bba4582076fe04ca6200e238e13805784337c77b71aa3bd62529da928bb1b056"],["vendor/lit-html/directives/keyed.js","1ecf1d118713dafbd2467bd2198cc0d20a34d58f3881b0939c0bd69e9ef79f02"],["vendor/lit-html/directives/live.js","9072b8f085b32f0ede1add94e7ef8706864bff17cc334c275630b19f48c9e09c"],["vendor/lit-html/directives/repeat.js","34e618f670a0b84d5a012dac581aa9ff48b7f0fc13114abce252e23f75560fc6"],["vendor/lit-html/directives/style-map.js","f011582e2ee158a3bd39e21478b8432d5e9e51f43aa8600f71c0372814e528b1"],["vendor/lit-html/directives/unsafe-html.js","8556079c98858dc1f24f5fa25fddbaafb584bf9d5b36e5a000e890812681c50e"],["vendor/lit-html/directives/unsafe-svg.js","a33bf47730a860050d2eddf0480b633d7c84087253a742cc6cada64ec9b51995"],["vendor/lit-html/lit-html.js","22115ca1002e4afc0dd2cb208f28d9c71a577a8989d4185028e26b29676e7842"],["wersja.json","7dde03631295a2b97e7ed125cdae09e8455f7a6058105072a74d80c748100ed1"]];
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
