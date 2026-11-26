import React, { useCallback, useEffect, useRef, useState } from "react";
import { GuessMap } from "./guess-map";
import { GoogleGuessMap } from "./google-guess-map";
import { useGoogleMaps } from "./google-maps";
import { StreetView } from "./street-view";
import { najblizszaMiejscowosc } from "./miejscowosci";
import { odczytajUstawieniaGoogle } from "./ustawienia-google";
import { podpowiedzDoPanoramy } from "./losowanie-panoramy";
import { photoSource, photoLicenseUrl } from "./locations";
import {
  drawRounds,
  getRoundResult,
  formatNumber,
  formatDistance,
  hintCost,
} from "./zasady-gry";

const icons = {
  compass: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="m15.5 8.5-2 5-5 2 2-5 5-2Z" />
    </>
  ),
  pin: (
    <>
      <path d="M20 10c0 5-8 10-8 10S4 15 4 10a8 8 0 1 1 16 0Z" />
      <circle cx="12" cy="10" r="2.5" />
    </>
  ),
  layers: (
    <>
      <path d="m12 3 9 5-9 5-9-5 9-5Z" />
      <path d="m3 12 9 5 9-5M3 16l9 5 9-5" />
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
  photo: (
    <>
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <circle cx="9" cy="9" r="1.5" />
      <path d="m3 17 5-4 3 2 4-4 6 6" />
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
const lastRoundsKey = "lubelszczyzna:last-rounds";
const base = import.meta.env.BASE_URL;

function initialRounds() {
  try {
    const previous = JSON.parse(sessionStorage.getItem(lastRoundsKey));
    return drawRounds(Array.isArray(previous) ? previous : []);
  } catch {
    return drawRounds();
  }
}

export default function Gra() {
  // Stan gry zmienia się po kliknięciu mapy, zatwierdzeniu strzału lub rozpoczęciu nowej serii.
  const [rounds, setRounds] = useState(initialRounds);
  const [index, setIndex] = useState(0);
  const [guess, setGuess] = useState(null);
  const [results, setResults] = useState([]);
  const [hintUsed, setHintUsed] = useState(false);
  const [finished, setFinished] = useState(false);
  const [selectedRound, setSelectedRound] = useState(null);
  const [googleAllowed, setGoogleAllowed] = useState(false);
  const [apiKey, setApiKey] = useState("");
  const [liveMode, setLiveMode] = useState(false);
  const [streetStatus, setStreetStatus] = useState(null);
  const [mapFailed, setMapFailed] = useState(false);
  const [dialog, setDialog] = useState(null);
  const [showPhoto, setShowPhoto] = useState(false);
  const modal = useRef(null);

  const current = rounds[index];
  const result = results[index];
  const google = useGoogleMaps(googleAllowed && !mapFailed ? apiKey : "");
  const maps = google?.maps;
  const hasGoogleMap = Boolean(maps);
  const total = results.reduce((sum, round) => sum + round.points, 0);
  const wantsStreet =
    googleAllowed && !mapFailed && (result ? result.street : liveMode);
  const liveReady =
    wantsStreet &&
    Boolean(maps) &&
    streetStatus?.location === current &&
    Boolean(streetStatus.answer);
  const streetError = wantsStreet && (google?.error || streetStatus?.error);
  const loading = wantsStreet && !showPhoto && !liveReady && !streetError;
  const useStreet = liveReady && !showPhoto;
  const displayPhoto = !useStreet;
  const changeStreetStatus = useCallback(setStreetStatus, []);
  const handleMapError = useCallback(() => setMapFailed(true), []);

  // Po wejściu na stronę odczytujemy jednorazowo konfigurację Map Google.
  useEffect(() => {
    const controller = new AbortController();
    async function loadSettings() {
      try {
        const response = await fetch(base + "maps-config.json", {
          signal: controller.signal,
          cache: "no-store",
        });
        if (!response.ok) return;
        const settings = await response.json();
        const { wlaczone, klucz: key } = odczytajUstawieniaGoogle(
          settings,
          presetKey,
        );
        if (controller.signal.aborted || !wlaczone) return;
        setGoogleAllowed(true);
        if (key) {
          setApiKey(key);
          setLiveMode(true);
        }
      } catch {
        // Photo mode remains available when the configuration file is missing.
      }
    }
    loadSettings();
    return () => controller.abort();
  }, []);

  useEffect(() => {
    try {
      sessionStorage.setItem(
        lastRoundsKey,
        JSON.stringify(rounds.map(({ photo }) => photo)),
      );
    } catch {
      // Rounds remain randomized if browser storage is unavailable.
    }
  }, [rounds]);

  useEffect(() => {
    if (dialog && !modal.current.open) modal.current.showModal();
    if (!dialog && modal.current.open) modal.current.close();
  }, [dialog]);

  function submitGuess() {
    if (!guess || result || loading) return;
    const answer = useStreet ? streetStatus.answer : current;
    const roundResult = getRoundResult(guess, answer, hintUsed);
    const nazwaMiejscowosci = useStreet
      ? najblizszaMiejscowosc(answer)
      : current.city;
    setResults([
      ...results,
      {
        location: current,
        guess,
        answer,
        street: useStreet,
        nazwaMiejscowosci,
        ...roundResult,
      },
    ]);
  }

  function resetRound() {
    setGuess(null);
    setHintUsed(false);
    setShowPhoto(false);
  }

  // Ostatnia runda otwiera podsumowanie. Przed każdą inną rundą zdejmujemy pinezkę.
  function goNext() {
    if (index + 1 === rounds.length) {
      setFinished(true);
    } else {
      resetRound();
      setStreetStatus(null);
      setIndex(index + 1);
    }
  }

  function replay() {
    setStreetStatus(null);
    setRounds(drawRounds(rounds.map(({ photo }) => photo)));
    setResults([]);
    setIndex(0);
    setFinished(false);
    setSelectedRound(null);
    resetRound();
  }

  function activateStreet(event) {
    event.preventDefault();
    const key = new FormData(event.currentTarget).get("googleKey").trim();
    if (!googleAllowed || mapFailed || google?.error || !key) return;
    setStreetStatus(null);
    setShowPhoto(false);
    if (key !== apiKey) setMapFailed(false);
    setApiKey(key);
    setLiveMode(true);
    setDialog(null);
  }

  return (
    <>
      <header className="topbar">
        <div className="topbar-inner">
          <a
            className="brand"
            href="./"
            aria-label="Zrzucony na Lubelszczyznę, strona startowa"
          >
            <span className="brand-mark">
              <Icon name="compass" size={26} />
            </span>
            <span>
              ZRZUCONY<span className="brand-detail"> NA LUBELSZCZYZNĘ</span>
            </span>
          </a>
          <div className="top-actions">
            <button className="mode-button replay-button" onClick={replay}>
              Zagraj ponownie
            </button>
            <button
              className="quiet-button how"
              onClick={() => setDialog("help")}
            >
              <Icon name="help" /> <span>Jak grać</span>
            </button>
            {googleAllowed && !mapFailed && !google?.error && (
              <button className="mode-button" onClick={() => setDialog("view")}>
                <Icon name="layers" /> <span>Mapa i Street View</span>
              </button>
            )}
          </div>
        </div>
      </header>
      <main className="shell">
        <section className="intro">
          <div>
            <p className="region">
              <Icon name="pin" size={16} /> WOJEWÓDZTWO LUBELSKIE
            </p>
            <h1>
              {finished
                ? "Mapa wyprawy"
                : result
                  ? "Miejsce odkryte"
                  : "Gdzie Cię zrzucono?"}
            </h1>
            <p className="intro-text">
              {finished
                ? "Wybierz rundę, żeby przybliżyć cel i swój strzał."
                : result
                  ? "Zobacz poprawną lokalizację i porównaj ją ze swoim trafieniem."
                  : "Wypatrz wskazówki i zaznacz miejsce na mapie."}
            </p>
          </div>
          <div className="score" aria-label={`Łączny wynik ${total} punktów`}>
            <span className="score-icon">
              <Icon name="trophy" size={22} />
            </span>
            <span>
              <span className="score-label">ŁĄCZNY WYNIK</span>
              <strong>
                {formatNumber(total)} <small>pkt</small>
              </strong>
            </span>
          </div>
        </section>
        <div className="game-grid">
          <section className="scene" aria-label="Widok miejsca">
            <img
              className="scene-photo"
              key={current.photo}
              src={`${base}media/field-${current.photo}.jpg`}
              alt="Widok miejsca do odgadnięcia"
            />
            {maps && (
              <div className="live-layer" data-visible={useStreet}>
                <StreetView
                  maps={maps}
                  active={wantsStreet && !finished}
                  location={current}
                  onStatus={changeStreetStatus}
                  onGoogleBlocked={handleMapError}
                />
              </div>
            )}
            {displayPhoto && (
              <>
                <div className="photo-shade" />
                <div className="reticle" aria-hidden="true">
                  <i />
                  <i />
                  <i />
                  <i />
                </div>
              </>
            )}
            <div className="scene-top">
              <span className="scene-chip">
                <span className="status-dot" />
                {useStreet ? "Street View" : "Tryb fotograficzny"}
              </span>
              <span className="scene-round">
                RUNDA {String(index + 1).padStart(2, "0")} /{" "}
                {String(rounds.length).padStart(2, "0")}
              </span>
            </div>
            {hintUsed && !finished && (
              <div className="scene-hint" role="status">
                <Icon name="help" />
                <span>
                  {useStreet
                    ? podpowiedzDoPanoramy(streetStatus.answer)
                    : current.hint}
                </span>
              </div>
            )}
            {(loading || (streetError && !showPhoto)) && !finished && (
              <div className="street-status" role="status">
                {loading
                  ? "Losowanie panoramy w województwie lubelskim…"
                  : streetError}
                {loading && (
                  <button
                    className="quiet-button"
                    onClick={() => setShowPhoto(true)}
                  >
                    Graj ze zdjęciem
                  </button>
                )}
              </div>
            )}
            {displayPhoto && (
              <div className="photo-credit">
                <Icon name="photo" size={14} /> {current.author} ·{" "}
                <a
                  href={photoLicenseUrl(current)}
                  target="_blank"
                  rel="noreferrer"
                >
                  {current.license}
                </a>{" "}
                · pomniejszone
                {result && (
                  <>
                    {" "}
                    ·{" "}
                    <a
                      href={photoSource(current)}
                      target="_blank"
                      rel="noreferrer"
                    >
                      Wikimedia Commons
                    </a>
                  </>
                )}
              </div>
            )}
            {finished && (
              <div className="expedition-map">
                <GuessMap expedition={results} selectedRound={selectedRound} />
                <div className="expedition-legend" aria-label="Legenda mapy">
                  <span>
                    <i className="legend-target" /> Cel
                  </span>
                  <span>
                    <i className="legend-guess" /> Twój strzał
                  </span>
                </div>
              </div>
            )}
          </section>

          <aside className="panel" aria-label="Mapa i wynik rundy">
            <div className="panel-head">
              <div className="panel-mark">
                <Icon name={finished ? "trophy" : "pin"} size={21} />
              </div>
              <div>
                <h2>
                  {finished
                    ? "Twoje trafienia"
                    : hasGoogleMap
                      ? "Mapa Google"
                      : "Mapa regionu"}
                </h2>
                <p>
                  {finished
                    ? "Podsumowanie pięciu rund"
                    : hasGoogleMap
                      ? "Przybliż mapę i wskaż dokładne miejsce"
                      : "Wskaż położenie na mapie"}
                </p>
              </div>
            </div>
            <div className="atlas" hidden={finished}>
              {hasGoogleMap ? (
                <GoogleGuessMap
                  maps={maps}
                  round={current}
                  guess={guess}
                  onGuess={setGuess}
                  answer={result?.answer}
                  onError={handleMapError}
                />
              ) : (
                <>
                  <GuessMap
                    guess={guess}
                    onGuess={setGuess}
                    answer={result?.answer}
                  />
                  <span className="north" aria-hidden="true">
                    N <span>▲</span>
                  </span>
                </>
              )}
            </div>
            {!finished && !hasGoogleMap && (
              <div className="map-note">
                {google?.error || mapFailed ? (
                  "Usługi Google są niedostępne. Możesz zagrać ze zdjęciami i mapą regionu."
                ) : !googleAllowed ? (
                  "Tryb fotograficzny · usługi Google wyłączone"
                ) : apiKey ? (
                  "Ładowanie mapy Google…"
                ) : (
                  <button type="button" onClick={() => setDialog("view")}>
                    Włącz mapę Google z widokiem ulic
                  </button>
                )}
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
                    <li key={entry.location.photo}>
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
                {result ? (
                  <div className="answer" aria-live="polite">
                    <div className="answer-heading">
                      <span>
                        <strong>{result.nazwaMiejscowosci}</strong>
                        <small>
                          {result.street
                            ? "Najbliższa miejscowość"
                            : current.name}
                        </small>
                      </span>
                      <b>+{formatNumber(result.points)} pkt</b>
                    </div>
                    <p>
                      {formatDistance(result.distance)} od celu.{" "}
                      {!result.street && current.fact}
                    </p>
                    {result.street && (
                      <a
                        href={`https://www.google.com/maps/search/?api=1&query=${result.answer.lat},${result.answer.lng}`}
                        target="_blank"
                        rel="noreferrer"
                      >
                        Otwórz punkt w Mapach Google
                      </a>
                    )}
                    {!result.street && current.source && (
                      <a href={current.source} target="_blank" rel="noreferrer">
                        Dowiedz się więcej
                      </a>
                    )}
                    <button className="primary" onClick={goNext}>
                      {index + 1 < rounds.length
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
                        : "Kliknij mapę, aby ustawić pinezkę."}
                    </p>
                    <button
                      className="primary"
                      disabled={!guess || loading}
                      onClick={submitGuess}
                    >
                      <Icon name="pin" /> Zatwierdź strzał
                    </button>
                    <button
                      className="hint-button"
                      disabled={hintUsed || loading}
                      onClick={() => setHintUsed(true)}
                    >
                      <Icon name="help" size={17} />
                      {hintUsed
                        ? "Podpowiedź wykorzystana"
                        : "Pokaż podpowiedź"}
                      {!hintUsed && <small>−{hintCost} pkt</small>}
                    </button>
                  </div>
                )}
              </>
            )}
            <div
              className="panel-footer"
              aria-label={`Runda ${index + 1} z ${rounds.length}`}
            >
              <span>{finished ? "Ukończono" : "Postęp"}</span>
              <div className="segments">
                {rounds.map((location, i) => (
                  <i
                    key={location.city}
                    data-state={
                      results[i] ? "done" : i === index ? "active" : "pending"
                    }
                  />
                ))}
              </div>
              <span>
                {results.length}/{rounds.length}
              </span>
            </div>
          </aside>
        </div>
        <footer className="footer">
          <span>
            <Icon name="compass" size={17} /> Zrzucony na Lubelszczyznę
          </span>
          <a
            href="https://github.com/ppatrzyk/polska-geojson"
            target="_blank"
            rel="noreferrer"
          >
            Dane granic województwa
          </a>
        </footer>
      </main>
      <dialog ref={modal} onClose={() => setDialog(null)} className="modal">
        <button
          className="close"
          aria-label="Zamknij"
          onClick={() => setDialog(null)}
        >
          <Icon name="close" />
        </button>
        {dialog === "help" ? (
          <>
            <h2>Jak grać</h2>
            <ol>
              <li>Obejrzyj zdjęcie lub rozejrzyj się w panoramie.</li>
              <li>Postaw pinezkę na mapie i zatwierdź strzał.</li>
              <li>
                Im bliżej celu, tym więcej punktów. Podpowiedź kosztuje{" "}
                {hintCost} pkt.
              </li>
            </ol>
            <p>
              {hasGoogleMap
                ? "Użyj przycisków + i −, żeby zobaczyć ulice. Pinezkę możesz przeciągnąć lub ponownie kliknąć mapę."
                : "Mapę regionu obsłużysz też strzałkami. Aby przybliżyć konkretne ulice, włącz mapę Google."}
            </p>
            <button className="primary" onClick={() => setDialog(null)}>
              Wracam do gry
            </button>
          </>
        ) : (
          <>
            <h2>Mapa Google i Street View</h2>
            <p>
              Ten sam klucz Google Maps JavaScript API włącza mapę z ulicami i
              panoramy 360°. Projekt Google Cloud musi mieć włączone
              rozliczenia, a klucz dostęp dla tej domeny.
            </p>
            <p>
              <a
                href="https://developers.google.com/maps/documentation/javascript/get-api-key?hl=pl"
                target="_blank"
                rel="noreferrer"
              >
                Jak utworzyć i ograniczyć klucz Google Maps
              </a>
            </p>
            {liveMode ? (
              <button
                className="primary"
                onClick={() => {
                  setLiveMode(false);
                  setDialog(null);
                }}
              >
                Przełącz na zdjęcia
              </button>
            ) : apiKey ? (
              <button
                className="primary"
                onClick={() => {
                  setStreetStatus(null);
                  setLiveMode(true);
                  setDialog(null);
                }}
              >
                Włącz panoramy Google
              </button>
            ) : (
              <form onSubmit={activateStreet}>
                <label htmlFor="googleKey">Klucz Google Maps</label>
                <input
                  id="googleKey"
                  name="googleKey"
                  type="password"
                  autoComplete="off"
                  spellCheck={false}
                  defaultValue={apiKey}
                  required
                />
                <button className="primary" type="submit">
                  {hasGoogleMap
                    ? "Włącz panoramy Google"
                    : "Włącz mapę i panoramy Google"}
                </button>
              </form>
            )}
            {liveReady && !result && (
              <button
                className="hint-button"
                onClick={() => {
                  setShowPhoto(!showPhoto);
                  setDialog(null);
                }}
              >
                {showPhoto
                  ? "Pokaż panoramę w bieżącej rundzie"
                  : "Pokaż zdjęcie w bieżącej rundzie"}
              </button>
            )}
          </>
        )}
      </dialog>
    </>
  );
}
