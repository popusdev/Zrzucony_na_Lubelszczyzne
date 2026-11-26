import React, { useEffect, useRef } from "react";
import { znajdzPanorame } from "./losowanie-panoramy";

export function StreetView({
  maps,
  location,
  active,
  onStatus,
  onGoogleBlocked,
}) {
  const container = useRef(null);
  const viewer = useRef(null);
  const wykorzystane = useRef([]);
  const aktualnaPanorama = useRef(null);

  useEffect(
    () => () => {
      viewer.current?.setVisible(false);
      viewer.current = null;
      aktualnaPanorama.current = null;
    },
    [maps],
  );

  useEffect(() => {
    if (!maps || !active) {
      viewer.current?.setVisible(false);
      return;
    }

    // Powrót ze zdjęcia w tej samej rundzie pokazuje tę samą panoramę.
    if (viewer.current && aktualnaPanorama.current?.location === location) {
      viewer.current.setVisible(true);
      onStatus(aktualnaPanorama.current);
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      controller.abort();
      onStatus({
        error: "Google nie odpowiedziało na czas. Zagraj ze zdjęciem.",
      });
    }, 12000);

    // Obiekt panoramy pozostaje ten sam, a w kolejnych rundach zmienia się jej pozycja.
    async function pokazPanorame() {
      try {
        const miejsce = await znajdzPanorame(
          maps,
          wykorzystane.current,
          controller.signal,
        );
        if (controller.signal.aborted) return;
        if (!miejsce) {
          onStatus({
            error:
              "Nie znaleziono nowej panoramy. W tej rundzie zagraj ze zdjęciem.",
          });
          return;
        }
        if (!viewer.current) {
          viewer.current = new maps.StreetViewPanorama(container.current, {
            addressControl: false,
            showRoadLabels: false,
            fullscreenControl: false,
            enableCloseButton: false,
          });
        }
        viewer.current.setPano(miejsce.pano);
        viewer.current.setPov({
          heading: Math.floor(Math.random() * 360),
          pitch: 0,
        });
        viewer.current.setZoom(0);
        viewer.current.setVisible(true);
        wykorzystane.current.push(miejsce);
        aktualnaPanorama.current = { location, answer: miejsce.answer };
        onStatus(aktualnaPanorama.current);
      } catch (error) {
        if (controller.signal.aborted) return;
        if (error.message === "GOOGLE_MAPS_ACCESS_BLOCKED") {
          onGoogleBlocked();
        } else {
          onStatus({
            error: "Street View nie jest teraz dostępne. Zagraj ze zdjęciem.",
          });
        }
      } finally {
        window.clearTimeout(timer);
      }
    }

    pokazPanorame();
    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [maps, location, active, onStatus, onGoogleBlocked]);

  return (
    <div
      ref={container}
      className="street-view"
      aria-label="Interaktywna panorama Google Street View"
    />
  );
}
