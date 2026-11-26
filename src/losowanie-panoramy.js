import granica from "./boundary.json" with { type: "json" };
import { distanceBetween } from "./zasady-gry.js";

const dlugosci = granica[0].map(([lng]) => lng);
const szerokosci = granica[0].map(([, lat]) => lat);
const zachod = Math.min(...dlugosci);
const wschod = Math.max(...dlugosci);
const poludnie = Math.min(...szerokosci);
const polnoc = Math.max(...szerokosci);
const liczbaProb = 8;
const zasiegSzukania = 2500;
const odstepWKm = 2;

export function czyWLubelskim({ lat, lng }) {
  let wewnatrz = false;
  // Promień poprowadzony od punktu przecina brzeg nieparzystą liczbę
  // razy dokładnie wtedy, gdy punkt leży w wielokącie.
  for (const obrys of granica) {
    for (let i = 0, j = obrys.length - 1; i < obrys.length; j = i++) {
      const [x1, y1] = obrys[i];
      const [x2, y2] = obrys[j];
      if (y1 > lat === y2 > lat) continue;
      const przeciecie = x1 + ((x2 - x1) * (lat - y1)) / (y2 - y1);
      if (lng < przeciecie) wewnatrz = !wewnatrz;
    }
  }
  return wewnatrz;
}

export function losujPunkt() {
  let punkt;
  do {
    punkt = {
      lat: poludnie + Math.random() * (polnoc - poludnie),
      lng: zachod + Math.random() * (wschod - zachod),
    };
  } while (!czyWLubelskim(punkt));
  return punkt;
}

export function podpowiedzDoPanoramy({ lat, lng }) {
  const kierunek = lat >= (poludnie + polnoc) / 2 ? "na północ" : "na południe";
  const bok = lng >= (zachod + wschod) / 2 ? "we wschodniej" : "w zachodniej";
  return `Szukaj ${kierunek} od środka województwa, ${bok} jego połowie.`;
}

export async function znajdzPanorame(maps, wykorzystane, sygnal) {
  const wyszukiwarka = new maps.StreetViewService();
  for (let proba = 0; proba < liczbaProb; proba++) {
    if (sygnal.aborted) return null;
    const wynik = await new Promise((resolve) => {
      wyszukiwarka.getPanorama(
        {
          location: losujPunkt(),
          radius: zasiegSzukania,
          preference: maps.StreetViewPreference.NEAREST,
          sources: [
            maps.StreetViewSource.OUTDOOR,
            maps.StreetViewSource.GOOGLE,
          ],
        },
        (data, status) => resolve({ data, status }),
      );
    });
    if (sygnal.aborted) return null;
    if (wynik.status === maps.StreetViewStatus.ZERO_RESULTS) continue;
    if (
      ["OVER_QUERY_LIMIT", "OVER_DAILY_LIMIT", "REQUEST_DENIED"].includes(
        wynik.status,
      )
    ) {
      throw new Error("GOOGLE_MAPS_ACCESS_BLOCKED");
    }
    if (wynik.status !== maps.StreetViewStatus.OK) return null;

    const miejsce = wynik.data?.location;
    if (!miejsce?.pano || !miejsce.latLng) continue;

    // Sprawdza się pozycję zwróconą przez Google, bo panorama obok
    // wylosowanego punktu może leżeć już po drugiej stronie granicy.
    const punkt = miejsce.latLng.toJSON();
    if (!czyWLubelskim(punkt)) continue;
    const powtorka = wykorzystane.some(
      ({ pano, answer }) =>
        pano === miejsce.pano || distanceBetween(answer, punkt) < odstepWKm,
    );
    if (!powtorka) return { pano: miejsce.pano, answer: punkt };
  }
  return null;
}
