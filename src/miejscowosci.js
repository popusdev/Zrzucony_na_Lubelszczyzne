import miejscowosci from "./miejscowosci-lubelskie.json" with { type: "json" };
import { distanceBetween } from "./zasady-gry.js";

// Panorama podaje współrzędne. Z lokalnej listy wybieramy najbliższą
// miejscowość. Punkt może leżeć między miejscowościami lub poza zabudową.
export function najblizszaMiejscowosc(punkt) {
  let nazwa = "";
  let najlepszaOdleglosc = Infinity;

  for (const [miejscowosc, lat, lng] of miejscowosci) {
    const odleglosc = distanceBetween(punkt, { lat, lng });
    if (odleglosc < najlepszaOdleglosc) {
      najlepszaOdleglosc = odleglosc;
      nazwa = miejscowosc;
    }
  }

  return nazwa;
}
