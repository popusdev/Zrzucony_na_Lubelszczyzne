export const maxPoints = 5000;
export const hintCost = 500;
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

// Większość punktów zależy od dokładności w promieniu kilku kilometrów.
// Mniejsza część daje punkty także za rozpoznanie okolicy.
export function getRoundResult(guess, answer, hintUsed) {
  const distance = distanceBetween(guess, answer);
  const punktyZaPrecyzje = 0.8 * Math.exp(-distance / 4);
  const punktyZaOkolice = 0.2 * Math.exp(-distance / 35);
  const score = Math.round(maxPoints * (punktyZaPrecyzje + punktyZaOkolice));
  const penalty = hintUsed ? hintCost : 0;
  const points = Math.max(0, score - penalty);
  return { distance, points };
}
