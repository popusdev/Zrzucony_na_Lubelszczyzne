import React, { useCallback, useEffect, useRef, useState } from "react";
import { GoogleGuessMap } from "./google-guess-map";
import { useGoogleMaps } from "./google-maps";
import { StreetView } from "./street-view";
import { najblizszaMiejscowosc } from "./miejscowosci";
import { odczytajUstawieniaGoogle } from "./ustawienia-google";
import { podpowiedzDoPanoramy } from "./losowanie-panoramy";
import {
  getRoundResult,
  formatNumber,
  formatDistance,
  hintCost,
} from "./zasady-gry";

const icons = {
  pin: (
    <>
      <path d="M20 10c0 5-8 10-8 10S4 15 4 10a8 8 0 1 1 16 0Z" />
      <circle cx="12" cy="10" r="2.5" />
    </>
  ),
  help: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M9 9a3 3 0 1 1 4.5 2.6c-1.5.7-1.5 1.4-1.5 2.4m0 3h.01" />
    </>
  ),
  trophy: (
    <>
      <path d="M8 21h8m-4-4v4M7 4h10v5c0 5-2.5 7-5 7s-5-2-5-7V4Zm0 2H3v2a5 5 0 0 0 5 5m9-7h4v2a5 5 0 0 1-5 5" />
    </>
  ),
  moon: <path d="M20.5 14.5A8.8 8.8 0 0 1 9.5 3.5a8.8 8.8 0 1 0 11 11Z" />,
  sun: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5" />
    </>
  ),
  close: <path d="m6 6 12 12M18 6 6 18" />,
  check: <path d="m5 12 4 4L19 6" />,
};

function Icon({ name, size = 19 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {icons[name]}
    </svg>
  );
}

const presetKey = import.meta.env.VITE_GOOGLE_MAPS_KEY?.trim() || "";
const base = import.meta.env.BASE_URL;
const themeKey = "gdzie-jestem:theme";

const roundsPerGame = 5;

export default function Gra() {
  // Stan gry zmienia się po kliknięciu mapy, zatwierdzeniu strzału lub rozpoczęciu nowej serii.
  const [index, setIndex] = useState(0);
  const [panoramaRequest, setPanoramaRequest] = useState(0);
  const [guess, setGuess] = useState(null);
  const [results, setResults] = useState([]);
  const [hintUsed, setHintUsed] = useState(false);
  const [finished, setFinished] = useState(false);
  const [selectedRound, setSelectedRound] = useState(null);
  const [apiKey, setApiKey] = useState(null);
  const [mapReady, setMapReady] = useState(false);
  const [streetStatus, setStreetStatus] = useState(null);
  const [mapFailed, setMapFailed] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem(themeKey) === "dark" ? "dark" : "light";
    } catch {
      return "light";
    }
  });
  const modal = useRef(null);
  const darkTheme = theme === "dark";
  const themeLabel = darkTheme ? "Włącz jasny motyw" : "Włącz ciemny motyw";

  const result = results[index];
  const google = useGoogleMaps(apiKey && !mapFailed ? apiKey : "");
  const maps = google?.maps;
  const total = results.reduce((sum, round) => sum + round.points, 0);
  const serviceUnavailable = apiKey === "" || Boolean(google?.error) || mapFailed;
  const roundReady = Boolean(maps && mapReady && streetStatus?.answer);
  const handleMapError = useCallback(() => setMapFailed(true), []);
  const handleMapReady = useCallback(() => setMapReady(true), []);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem(themeKey, theme);
    } catch {
      // Motyw działa także wtedy, gdy przeglądarka blokuje zapis ustawień.
    }
  }, [theme]);

  // Po wejściu na stronę odczytujemy jednorazowo konfigurację Map Google.
  useEffect(() => {
    const controller = new AbortController();
    async function loadSettings() {
      try {
        const response = await fetch(base + "maps-config.json", {
          signal: controller.signal,
          cache: "no-store",
        });
        if (!response.ok) throw new Error();
        const settings = await response.json();
        const { klucz } = odczytajUstawieniaGoogle(settings, presetKey);
        if (!controller.signal.aborted) setApiKey(klucz);
      } catch {
        if (!controller.signal.aborted) setApiKey("");
      }
    }
    loadSettings();
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (helpOpen && !modal.current.open) modal.current.showModal();
    if (!helpOpen && modal.current.open) modal.current.close();
  }, [helpOpen]);

  function submitGuess() {
    if (!guess || result || !roundReady) return;
    const { answer } = streetStatus;
    setResults([
      ...results,
      {
        guess,
        answer,
        nazwaMiejscowosci: najblizszaMiejscowosc(answer),
        ...getRoundResult(guess, answer, hintUsed),
      },
    ]);
  }

  function loadPanorama() {
    setGuess(null);
    setHintUsed(false);
    setStreetStatus(null);
    setPanoramaRequest((request) => request + 1);
  }

  function goNext() {
    if (index + 1 === roundsPerGame) {
      setFinished(true);
    } else {
      setIndex(index + 1);
      loadPanorama();
    }
  }

  function replay() {
    setResults([]);
    setIndex(0);
    setFinished(false);
    setSelectedRound(null);
    loadPanorama();
  }

  return (
    <>
      <header className="topbar">
        <div className="topbar-inner">
          <a
            className="brand"
            href="./"
            aria-label="Gdzie jestem? — strona startowa"
          >
            <span className="brand-mark">
              <Icon name="pin" size={20} />
            </span>
            <span>Gdzie jestem?</span>
          </a>
          <div className="top-actions">
            <button
              type="button"
              className="quiet-button theme-button"
              aria-label={themeLabel}
              title={themeLabel}
              onClick={() => setTheme(darkTheme ? "light" : "dark")}
            >
              <Icon name={darkTheme ? "sun" : "moon"} />
            </button>
            <button className="mode-button replay-button" onClick={replay}>
              Zagraj ponownie
            </button>
            <button
              className="quiet-button how"
              onClick={() => setHelpOpen(true)}
            >
              <Icon name="help" /> <span>Jak grać</span>
            </button>
          </div>
        </div>
      </header>
      <main className="shell">
        <section className="intro">
          <div>
            <h1>
              {finished
                ? "Mapa wyprawy"
                : result
                  ? "Miejsce odkryte"
                  : "Zgadnij miejsce"}
            </h1>
            <p className="intro-text">
              {finished
                ? "Wybierz rundę, żeby przybliżyć cel i swój strzał."
                : result
                  ? "Zobacz poprawną lokalizację i porównaj ją ze swoim trafieniem."
                  : "Rozejrzyj się i wskaż miejsce w województwie lubelskim."}
            </p>
          </div>
          <div className="score" aria-label={`Łączny wynik ${total} punktów`}>
            <span className="score-icon">
              <Icon name="trophy" size={22} />
            </span>
            <span>
              <span className="score-label">Wynik</span>
              <strong>
                {formatNumber(total)} <small>pkt</small>
              </strong>
            </span>
          </div>
        </section>
        <div className="game-grid">
          <section className="scene" aria-label="Widok miejsca">
            {maps && (
              <div
                className="live-layer"
                data-visible={!finished && Boolean(streetStatus?.answer)}
              >
                <StreetView
                  maps={maps}
                  active={!finished}
                  request={panoramaRequest}
                  onStatus={setStreetStatus}
                  onGoogleBlocked={handleMapError}
                />
              </div>
            )}
            {finished ? (
              <div className="expedition-controls">
                <button
                  className="expedition-all"
                  type="button"
                  aria-pressed={selectedRound === null}
                  onClick={() => setSelectedRound(null)}
                >
                  Wszystkie rundy
                </button>
                <ol className="recap">
                  {results.map((entry, nr) => (
                    <li key={nr}>
                      <button
                        type="button"
                        className="recap-round"
                        aria-pressed={selectedRound === nr}
                        onClick={() => setSelectedRound(nr)}
                      >
                        <span
                          className="recap-number"
                          aria-label={`Runda ${nr + 1}`}
                        >
                          {nr + 1}
                        </span>
                        <span className="recap-place">
                          <strong>{entry.nazwaMiejscowosci}</strong>
                          <small>
                            {formatDistance(entry.distance)} od celu
                          </small>
                        </span>
                        <b>{formatNumber(entry.points)} pkt</b>
                      </button>
                    </li>
                  ))}
                </ol>
                <button type="button" className="primary" onClick={replay}>
                  Zagraj ponownie
                </button>
              </div>
            ) : (
              <>
                <div className="scene-top">
                  <span className="scene-chip">Street View</span>
                  <span className="scene-round">
                    Runda {index + 1} z {roundsPerGame}
                  </span>
                </div>
                {(serviceUnavailable || !streetStatus?.answer) && (
                  <div className="street-status" role="status">
                    {serviceUnavailable
                      ? "Street View jest teraz niedostępne."
                      : streetStatus?.error || (maps
                          ? "Losowanie panoramy w województwie lubelskim…"
                          : "Ładowanie Street View…")}
                    {serviceUnavailable ? (
                      <button
                        className="quiet-button"
                        onClick={() => window.location.reload()}
                      >
                        Odśwież stronę
                      </button>
                    ) : streetStatus?.error && (
                      <button className="quiet-button" onClick={loadPanorama}>
                        Wylosuj ponownie
                      </button>
                    )}
                  </div>
                )}
              </>
            )}
          </section>

          <aside className="panel" aria-label="Mapa i wynik rundy">
            <div className="panel-head">
              <div className="panel-mark">
                <Icon name="pin" size={21} />
              </div>
              <div>
                <h2>Mapa Google</h2>
                <p>{finished ? "Strzały i cele z wyprawy" : "Przybliż mapę i wskaż dokładne miejsce"}</p>
              </div>
            </div>
            <div className="atlas">
              {maps ? (
                <GoogleGuessMap
                  maps={maps}
                  round={panoramaRequest}
                  guess={guess}
                  onGuess={setGuess}
                  answer={result?.answer}
                  canGuess={roundReady && !result && !finished}
                  expedition={finished ? results : null}
                  selectedRound={selectedRound}
                  onReady={handleMapReady}
                  onError={handleMapError}
                />
              ) : (
                <div className="map-placeholder">
                  {serviceUnavailable ? "Mapa jest teraz niedostępna." : "Ładowanie mapy…"}
                </div>
              )}
              {finished && (
                <div className="expedition-legend" aria-label="Legenda mapy">
                  <span><i className="legend-target" /> Cel</span>
                  <span><i className="legend-guess" /> Twój strzał</span>
                </div>
              )}
            </div>
            {!finished && (
              <>
                {result ? (
                  <div className="answer" aria-live="polite">
                    <div className="answer-heading">
                      <span>
                        <strong>{result.nazwaMiejscowosci}</strong>
                        <small>Najbliższa miejscowość</small>
                      </span>
                      <b>+{formatNumber(result.points)} pkt</b>
                    </div>
                    <p>{formatDistance(result.distance)} od celu.</p>
                    <a
                      href={`https://www.google.com/maps/search/?api=1&query=${result.answer.lat},${result.answer.lng}`}
                      target="_blank"
                      rel="noreferrer"
                    >
                      Otwórz punkt w Mapach Google
                    </a>
                    <button className="primary" onClick={goNext}>
                      {index + 1 < roundsPerGame
                        ? "Następna runda"
                        : "Zobacz podsumowanie"}
                    </button>
                  </div>
                ) : (
                  <div className="controls">
                    <p className="pin-state" aria-live="polite">
                      <span className={guess ? "small-dot set" : "small-dot"} />
                      {guess
                        ? "Pinezka ustawiona. Możesz ją przesunąć."
                        : roundReady
                          ? "Kliknij mapę, aby ustawić pinezkę."
                          : "Runda rozpocznie się po wczytaniu panoramy i mapy."}
                    </p>
                    <button
                      className="primary"
                      disabled={!guess || !roundReady}
                      onClick={submitGuess}
                    >
                      <Icon name="pin" /> Zatwierdź strzał
                    </button>
                    {hintUsed ? (
                      <div className="round-hint" role="status">
                        <Icon name="help" size={17} />
                        <div>
                          <strong>
                            Podpowiedź <small>−{hintCost} pkt</small>
                          </strong>
                          <p>{podpowiedzDoPanoramy(streetStatus.answer)}</p>
                        </div>
                      </div>
                    ) : (
                      <button
                        className="hint-button"
                        disabled={!roundReady}
                        onClick={() => setHintUsed(true)}
                      >
                        <Icon name="help" size={17} />
                        Pokaż podpowiedź <small>−{hintCost} pkt</small>
                      </button>
                    )}
                  </div>
                )}
              </>
            )}
            <div
              className="panel-footer"
              aria-label={`Runda ${index + 1} z ${roundsPerGame}`}
            >
              <span>{finished ? "Ukończono" : "Postęp"}</span>
              <div className="segments">
                {Array.from({ length: roundsPerGame }, (_, i) => (
                  <i
                    key={i}
                    data-state={
                      results[i] ? "done" : i === index ? "active" : "pending"
                    }
                  />
                ))}
              </div>
              <span>
                {results.length}/{roundsPerGame}
              </span>
            </div>
          </aside>
        </div>
        <footer className="footer">Igor Popek 5T</footer>
      </main>
      <dialog ref={modal} onClose={() => setHelpOpen(false)} className="modal">
        <button
          className="close"
          aria-label="Zamknij"
          onClick={() => setHelpOpen(false)}
        >
          <Icon name="close" />
        </button>
        <h2>Jak grać</h2>
        <ol>
          <li>Rozejrzyj się w panoramie Street View.</li>
          <li>Postaw pinezkę na mapie i zatwierdź strzał.</li>
          <li>
            Im bliżej celu, tym więcej punktów. Podpowiedź kosztuje {hintCost}{" "}
            pkt.
          </li>
        </ol>
        <p>
          Użyj przycisków + i −, żeby zobaczyć ulice. Pinezkę możesz przeciągnąć lub ponownie kliknąć mapę.
        </p>
        <button className="primary" onClick={() => setHelpOpen(false)}>
          Wracam do gry
        </button>
      </dialog>
    </>
  );
}
