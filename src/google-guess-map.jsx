import React, { useEffect, useRef, useState } from "react";

const region = { north: 52.31, south: 50.22, west: 21.57, east: 24.15 };

function makeMarker(AdvancedMarkerElement, PinElement, title, background) {
  const marker = new AdvancedMarkerElement({ title });
  marker.append(
    new PinElement({
      background,
      borderColor: "#203225",
      glyphColor: "#203225",
    }),
  );
  return marker;
}

export function GoogleGuessMap({
  maps,
  round,
  guess,
  answer,
  onGuess,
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
        const { AdvancedMarkerElement, PinElement } = markerLib;
        const player = makeMarker(
          AdvancedMarkerElement,
          PinElement,
          "Twój strzał",
          "#ffb16f",
        );
        const target = makeMarker(
          AdvancedMarkerElement,
          PinElement,
          "Właściwa lokalizacja",
          "#dcf78c",
        );
        const line = new mapLib.Polyline({
          clickable: false,
          geodesic: true,
          strokeColor: "#314f37",
          strokeWeight: 3,
        });
        created = { map, player, target, line };
        setControls(created);
      })
      .catch(() => {
        if (active) onError();
      });

    return () => {
      active = false;
      if (created) {
        created.player.map = null;
        created.target.map = null;
        created.line.setMap(null);
      }
      element.replaceChildren();
    };
  }, [maps, onError]);

  useEffect(() => {
    controls?.map.fitBounds(region, 14);
  }, [controls, round]);

  useEffect(() => {
    if (!controls) return;
    const { map, player } = controls;
    player.gmpDraggable = !answer;
    if (answer) return;
    // Kliknięcie i przeciągnięcie pinezki podają dokładne współrzędne.
    const choose = (event) => {
      if (event.latLng) onGuess(event.latLng.toJSON());
    };
    const click = map.addListener("click", choose);
    const drag = player.addListener("dragend", choose);
    return () => {
      click.remove();
      drag.remove();
    };
  }, [controls, answer, onGuess]);

  useEffect(() => {
    if (!controls) return;
    const { map, player, target, line } = controls;
    if (guess) player.position = guess;
    player.map = guess ? map : null;
    if (answer) target.position = { lat: answer.lat, lng: answer.lng };
    target.map = answer ? map : null;
    if (answer && guess) {
      const correctPoint = { lat: answer.lat, lng: answer.lng };
      line.setPath([guess, correctPoint]);
      line.setMap(map);
      const bounds = new maps.LatLngBounds();
      bounds.extend(guess);
      bounds.extend(correctPoint);
      map.fitBounds(bounds, 48);
    } else {
      line.setMap(null);
    }
  }, [controls, maps, guess, answer]);

  return (
    <div
      ref={container}
      className="google-guess-map"
      aria-label="Interaktywna mapa Google do wskazania miejsca"
    />
  );
}
