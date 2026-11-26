import { locations } from "./locations.js";

export const maxPoints = 5000;
export const hintCost = 500;
const roundsPerGame = 5;

// Mieszamy miejsca, których gracz nie widział w poprzedniej serii.
export function drawRounds(previousPhotos = []) {
  const previous = new Set(previousPhotos);
  const fresh = locations.filter((location) => !previous.has(location.photo));
  const next = fresh.length >= roundsPerGame ? fresh : [...locations];
  // Zamieniamy każde miejsce z jednym losowym miejscem przed nim lub z nim samym.
  for (let i = next.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [next[i], next[j]] = [next[j], next[i]];
  }
  return next.slice(0, roundsPerGame);
}

// Wzór Haversine daje odległość w linii prostej między dwoma punktami na Ziemi.
export function distanceBetween(a, b) {
  const rad = (degrees) => (degrees * Math.PI) / 180;
  const h =
    Math.sin(rad(b.lat - a.lat) / 2) ** 2 +
    Math.cos(rad(a.lat)) *
      Math.cos(rad(b.lat)) *
      Math.sin(rad(b.lng - a.lng) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(Math.min(1, h)));
}

export const formatNumber = new Intl.NumberFormat("pl-PL").format;
export function formatDistance(km) {
  if (km < 1) return formatNumber(Math.round(km * 1000)) + " m";
  return (
    new Intl.NumberFormat("pl-PL", { maximumFractionDigits: 1 }).format(km) +
    " km"
  );
}

// Im dalej od celu, tym szybciej spada wynik. Podpowiedź odejmuje punkty po obliczeniu wyniku.
export function getRoundResult(guess, answer, hintUsed) {
  const distance = distanceBetween(guess, answer);
  const score = Math.round(maxPoints * Math.exp(-distance / 25));
  const penalty = hintUsed ? hintCost : 0;
  const points = Math.max(0, score - penalty);
  return { distance, points };
}
