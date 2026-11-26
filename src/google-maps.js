import { useEffect, useState } from "react";

let loadedKey = "";
let mapPromise;

// Mapa i Street View korzystają z jednego skryptu Google.
function loadMaps(key) {
  if (loadedKey === key && mapPromise) return mapPromise;
  if (loadedKey)
    return Promise.reject(
      new Error("Odśwież stronę, aby użyć innego klucza Google."),
    );
  loadedKey = key;
  mapPromise = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    const callback = "lubelszczyznaMapsReady";
    const timeout = window.setTimeout(
      () => fail("Google Maps nie odpowiedziało."),
      15000,
    );

    function fail(message) {
      window.clearTimeout(timeout);
      script.remove();
      delete window[callback];
      loadedKey = "";
      mapPromise = undefined;
      reject(new Error(message));
    }

    window[callback] = () => {
      window.clearTimeout(timeout);
      delete window[callback];
      resolve(window.google.maps);
    };
    script.src =
      "https://maps.googleapis.com/maps/api/js?" +
      new URLSearchParams({
        key,
        callback,
        loading: "async",
        language: "pl",
        region: "PL",
        v: "weekly",
      });
    script.async = true;
    script.onerror = () => fail("Nie udało się pobrać Google Maps.");
    document.head.append(script);
  });
  return mapPromise;
}

export function useGoogleMaps(apiKey) {
  const [state, setState] = useState(null);

  useEffect(() => {
    if (!apiKey) return;
    let active = true;
    let denied = false;
    const previous = window.gm_authFailure;
    const onAuthFailure = () => {
      denied = true;
      if (active)
        setState({
          key: apiKey,
          error:
            "Google odrzuciło klucz. Sprawdź Maps JavaScript API, rozliczenia i dozwoloną domenę.",
        });
    };
    window.gm_authFailure = onAuthFailure;
    loadMaps(apiKey)
      .then((maps) => {
        if (active && !denied) setState({ key: apiKey, maps });
      })
      .catch((error) => {
        if (active && !denied) setState({ key: apiKey, error: error.message });
      });
    return () => {
      active = false;
      if (window.gm_authFailure === onAuthFailure)
        window.gm_authFailure = previous;
    };
  }, [apiKey]);

  return state?.key === apiKey ? state : null;
}
