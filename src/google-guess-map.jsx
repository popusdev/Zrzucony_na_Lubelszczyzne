import React, { useEffect, useRef, useState } from "react";

const region = { north: 52.31, south: 50.22, west: 21.57, east: 24.15 };

function makeMarker(AdvancedMarkerElement, PinElement, title, background) {
  const marker = new AdvancedMarkerElement({ title });
  marker.append(
    new PinElement({
      background,
      borderColor: "#fff",
      glyphColor: "#fff",
    }),
  );
  return marker;
}

function makeRoundPins(mapLib, markerLib) {
  const { AdvancedMarkerElement, PinElement } = markerLib;
  return {
    player: makeMarker(AdvancedMarkerElement, PinElement, "Twój strzał", "#bd601f"),
    target: makeMarker(AdvancedMarkerElement, PinElement, "Właściwa lokalizacja", "#244d72"),
    line: new mapLib.Polyline({
      clickable: false,
      geodesic: true,
      strokeColor: "#41576b",
      strokeWeight: 3,
    }),
  };
}

function showRoundPins({ player, target, line }, map, guess, answer) {
  if (guess) player.position = guess;
  player.map = guess ? map : null;
  if (answer) target.position = answer;
  target.map = answer ? map : null;
  if (guess && answer) line.setPath([guess, answer]);
  line.setMap(guess && answer ? map : null);
}

export function GoogleGuessMap({
  maps,
  round,
  guess,
  answer,
  onGuess,
  canGuess,
  expedition,
  selectedRound,
  onReady,
  onError,
}) {
  const container = useRef(null);
  const [controls, setControls] = useState(null);

  useEffect(() => {
    let active = true;
    let created;
    const element = container.current;
    Promise.all([maps.importLibrary("maps"), maps.importLibrary("marker")])
      .then(([mapLib, markerLib]) => {
        if (!active) return;
        const map = new mapLib.Map(element, {
          mapId: "DEMO_MAP_ID",
          center: { lat: 51.27, lng: 22.85 },
          zoom: 7,
          maxZoom: 20,
          clickableIcons: false,
          streetViewControl: false,
          mapTypeControl: false,
          fullscreenControl: true,
          zoomControl: true,
          gestureHandling: "cooperative",
        });
        const pins = makeRoundPins(mapLib, markerLib);
        created = { map, pins, mapLib, markerLib };
        setControls(created);
        onReady();
      })
      .catch(() => {
        if (active) onError();
      });

    return () => {
      active = false;
      if (created) showRoundPins(created.pins, null);
      element.replaceChildren();
    };
  }, [maps, onReady, onError]);

  useEffect(() => {
    if (!controls || expedition) return;
    controls.map.fitBounds(region, 14);
  }, [controls, round, expedition]);

  useEffect(() => {
    if (!controls) return;
    const { map, pins } = controls;
    pins.player.gmpDraggable = canGuess;
    if (!canGuess) return;
    // Kliknięcie i przeciągnięcie pinezki podają dokładne współrzędne.
    const choose = (event) => {
      if (event.latLng) onGuess(event.latLng.toJSON());
    };
    const click = map.addListener("click", choose);
    const drag = pins.player.addListener("dragend", choose);
    return () => {
      click.remove();
      drag.remove();
    };
  }, [controls, canGuess, onGuess]);

  useEffect(() => {
    if (!controls) return;
    const { map, pins, mapLib, markerLib } = controls;
    const bounds = new maps.LatLngBounds();

    if (expedition) {
      // Podsumowanie dodaje pinezki do tej samej mapy, która służyła do gry.
      showRoundPins(pins, null);
      const rounds =
        selectedRound === null ? expedition : [expedition[selectedRound]];
      const recapPins = rounds.map(({ guess, answer }) => {
        const pair = makeRoundPins(mapLib, markerLib);
        showRoundPins(pair, map, guess, answer);
        bounds.extend(guess);
        bounds.extend(answer);
        return pair;
      });
      map.fitBounds(bounds, 40);
      return () => recapPins.forEach((pair) => showRoundPins(pair, null));
    }

    showRoundPins(pins, map, guess, answer);
    if (guess && answer) {
      bounds.extend(guess);
      bounds.extend(answer);
      map.fitBounds(bounds, 40);
    }
  }, [controls, maps, guess, answer, expedition, selectedRound]);

  return (
    <div
      ref={container}
      className="google-guess-map"
      aria-label={expedition ? "Mapa wyprawy w Mapach Google" : "Interaktywna mapa Google do wskazania miejsca"}
    />
  );
}
