import React, { useId, useRef } from "react";
import boundary from "./boundary.json" with { type: "json" };

const bounds = { west: 21.56, north: 52.36, east: 24.19, south: 50.16 };
const w = 360;
const h = 340;
// Przeliczamy współrzędne geograficzne na pozycję na rysunku i odwrotnie.
const project = ({ lat, lng }) => ({
  x: ((lng - bounds.west) / (bounds.east - bounds.west)) * w,
  y: ((bounds.north - lat) / (bounds.north - bounds.south)) * h,
});
const unproject = (x, y) => ({
  lat: bounds.north - (y / h) * (bounds.north - bounds.south),
  lng: bounds.west + (x / w) * (bounds.east - bounds.west),
});
const path = boundary
  .map(
    (ring) =>
      ring
        .map(([lng, lat], i) => {
          const { x, y } = project({ lat, lng });
          return (i ? "L" : "M") + x.toFixed(1) + "," + y.toFixed(1);
        })
        .join(" ") + " Z",
  )
  .join(" ");

const towns = [
  ["Biała Podlaska", 52.032, 23.117, 7, -5],
  ["Łuków", 51.929, 22.38, -7, -6],
  ["Parczew", 51.641, 22.901, 7, -5],
  ["Puławy", 51.416, 21.969, -7, -6],
  ["Lublin", 51.247, 22.568, 7, 0],
  ["Chełm", 51.14, 23.471, 7, -5],
  ["Kraśnik", 50.924, 22.229, -7, 2],
  ["Zamość", 50.717, 23.252, 7, -6],
  ["Biłgoraj", 50.541, 22.724, -7, -6],
  ["Tomaszów Lub.", 50.445, 23.416, 7, 10],
];
const grid = {
  parallels: [50.5, 51, 51.5, 52],
  meridians: [22, 22.5, 23, 23.5, 24],
};
const initialCursor = { lat: 51.3, lng: 22.76 };

function expeditionView(pairs, zoomed) {
  const xs = pairs.flatMap(({ point, target }) => [point.x, target.x]);
  const ys = pairs.flatMap(({ point, target }) => [point.y, target.y]);
  if (!zoomed) {
    xs.push(0, w);
    ys.push(0, h);
  }
  const left = Math.min(...xs);
  const right = Math.max(...xs);
  const top = Math.min(...ys);
  const bottom = Math.max(...ys);
  const width = Math.max(zoomed ? 16 : w, (right - left) * 1.28);
  const height = Math.max(zoomed ? 16 : h, (bottom - top) * 1.28);
  return {
    viewBox: `${(left + right - width) / 2} ${(top + bottom - height) / 2} ${width} ${height}`,
    markerScale: Math.max(width, height) / w,
  };
}

export function GuessMap({
  guess,
  onGuess,
  answer,
  expedition,
  selectedRound,
}) {
  const svgRef = useRef(null);
  const patternId = useId();
  const summary = Boolean(expedition);
  const pairs = (expedition ?? []).map(
    ({ guess, answer, nazwaMiejscowosci }, index) => ({
      point: project(guess),
      target: project(answer),
      nazwaMiejscowosci,
      number: index + 1,
    }),
  );
  const highlighted = pairs[selectedRound];
  const view = summary
    ? expeditionView(highlighted ? [highlighted] : pairs, Boolean(highlighted))
    : { viewBox: `0 0 ${w} ${h}`, markerScale: 1 };
  const markerSize = view.markerScale;
  const orderedPairs = highlighted
    ? [...pairs.filter((pair) => pair !== highlighted), highlighted]
    : pairs;
  const point = guess && project(guess);
  const target = answer && project(answer);

  function pick(event) {
    if (summary || answer) return;
    const transform = svgRef.current.getScreenCTM();
    if (!transform) return;
    const { x, y } = new DOMPoint(event.clientX, event.clientY).matrixTransform(
      transform.inverse(),
    );
    if (x >= 0 && x <= w && y >= 0 && y <= h) onGuess(unproject(x, y));
  }

  function moveCursor(event) {
    if (summary || answer) return;
    const steps = {
      ArrowLeft: [-1, 0],
      ArrowRight: [1, 0],
      ArrowDown: [0, -1],
      ArrowUp: [0, 1],
    };
    const step = steps[event.key];
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      if (!guess) onGuess(initialCursor);
    } else if (step) {
      event.preventDefault();
      const current = guess || initialCursor;
      const delta = event.shiftKey ? 0.15 : 0.025;
      onGuess({
        lat: Math.max(
          bounds.south,
          Math.min(bounds.north, current.lat + step[1] * delta),
        ),
        lng: Math.max(
          bounds.west,
          Math.min(bounds.east, current.lng + step[0] * delta),
        ),
      });
    }
  }

  return (
    <svg
      ref={svgRef}
      className="regional-map"
      viewBox={view.viewBox}
      role={summary ? "img" : "application"}
      aria-label={
        summary
          ? highlighted
            ? `Mapa wyprawy. Runda ${highlighted.number}: ${highlighted.nazwaMiejscowosci}.`
            : "Mapa wyprawy z celami i strzałami wszystkich rund."
          : "Mapa Lubelszczyzny. Kliknij lub użyj klawiszy strzałek, żeby ustawić pinezkę."
      }
      tabIndex={summary || answer ? -1 : 0}
      onClick={pick}
      onKeyDown={moveCursor}
      data-locked={summary || Boolean(answer)}
    >
      <defs>
        <pattern
          id={patternId}
          viewBox="0 0 8 8"
          width="8"
          height="8"
          patternUnits="userSpaceOnUse"
        >
          <circle cx="1" cy="1" r=".7" fill="#d0d6bc" opacity=".25" />
        </pattern>
      </defs>
      <rect width={w} height={h} fill="#202e27" />
      <path d={path} fill="#344c3a" stroke="#81967b" strokeWidth="1.1" />
      <path d={path} fill={`url(#${patternId})`} />
      {!highlighted && (
        <g className="map-grid">
          {grid.parallels.map((lat) => {
            const { y } = project({ lat, lng: 0 });
            return (
              <g key={lat}>
                <path d={`M0 ${y}H${w}`} />
                <text x="7" y={y - 4}>
                  {lat.toFixed(1)}°
                </text>
              </g>
            );
          })}
          {grid.meridians.map((lng) => {
            const { x } = project({ lat: 0, lng });
            return (
              <g key={lng}>
                <path d={`M${x} 0V${h}`} />
                <text x={x + 3} y={h - 7}>
                  {lng.toFixed(1)}°
                </text>
              </g>
            );
          })}
        </g>
      )}
      {!highlighted &&
        towns.map(([name, lat, lng, dx, dy]) => {
          const { x, y } = project({ lat, lng });
          return (
            <g
              key={name}
              className={name === "Lublin" ? "town main-town" : "town"}
            >
              <circle cx={x} cy={y} r="2.4" />
              <text
                x={x + dx}
                y={y + dy}
                textAnchor={dx < 0 ? "end" : "start"}
                dominantBaseline="middle"
              >
                {name}
              </text>
            </g>
          );
        })}
      {orderedPairs.map((pair) => (
        <g
          key={pair.number}
          opacity={highlighted && highlighted !== pair ? 0.24 : 1}
        >
          <title>{`Runda ${pair.number}: ${pair.nazwaMiejscowosci}`}</title>
          <line
            x1={pair.point.x}
            y1={pair.point.y}
            x2={pair.target.x}
            y2={pair.target.y}
            stroke="#edefde"
            strokeWidth={1.5 * markerSize}
            strokeDasharray={`${4 * markerSize} ${3 * markerSize}`}
          />
          <circle
            cx={pair.point.x}
            cy={pair.point.y}
            r={3.4 * markerSize}
            fill="#ffb16f"
            stroke="#18221b"
            strokeWidth={markerSize}
          />
          <circle
            cx={pair.target.x}
            cy={pair.target.y}
            r={6 * markerSize}
            fill="#d5f57b"
            stroke="#18221b"
            strokeWidth={markerSize}
          />
          <text
            x={pair.target.x}
            y={pair.target.y}
            textAnchor="middle"
            dominantBaseline="central"
            fontSize={7.8 * markerSize}
            fontWeight="700"
            fill="#18221b"
          >
            {pair.number}
          </text>
        </g>
      ))}
      {target && point && (
        <line
          x1={point.x}
          y1={point.y}
          x2={target.x}
          y2={target.y}
          stroke="#edefde"
          strokeWidth="1.5"
          strokeDasharray="5 4"
        />
      )}
      {point && (
        <g transform={`translate(${point.x} ${point.y})`}>
          <circle r="8" fill="#ffb16f" opacity=".28" />
          <circle r="4.5" fill="#ffb16f" stroke="#18221b" strokeWidth="1.4" />
        </g>
      )}
      {target && (
        <g transform={`translate(${target.x} ${target.y})`}>
          <circle r="10" fill="#d5f57b" opacity=".27" />
          <circle r="5" fill="#d5f57b" stroke="#18221b" strokeWidth="1.4" />
        </g>
      )}
    </svg>
  );
}
