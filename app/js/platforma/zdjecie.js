// Zdjęcie z aparatu albo z galerii: zmniejszenie przed zapisem.
// Zdjęcie z iPhone'a ma kilka megabajtów; do rozpoznania maszyny i tabliczki wystarcza 1600 px na dłuższym boku.
// Mniejsze pliki to mniejsza baza na telefonie i mniejsza kopia zapasowa.

const DLUZSZY_BOK = 1600, JAKOSC = 0.82;

/** Zwraca zmniejszoną kopię zdjęcia w formacie JPEG. Gdy przeglądarka nie umie odczytać pliku, oddaje go bez zmian. */
export async function zmniejszZdjecie(plik, maks = DLUZSZY_BOK) {
  const url = URL.createObjectURL(plik);
  try {
    const img = new Image();
    img.decoding = 'async'; img.src = url;
    await img.decode();
    const w = img.naturalWidth, h = img.naturalHeight;
    if (!w || !h) return plik;
    const k = Math.min(1, maks / Math.max(w, h));
    const plotno = document.createElement('canvas');
    plotno.width = Math.max(1, Math.round(w * k)); plotno.height = Math.max(1, Math.round(h * k));
    plotno.getContext('2d').drawImage(img, 0, 0, plotno.width, plotno.height);
    const blob = await new Promise((ok) => plotno.toBlob(ok, 'image/jpeg', JAKOSC));
    return blob || plik;
  } catch (e) {
    return plik;
  } finally {
    URL.revokeObjectURL(url);
  }
}
