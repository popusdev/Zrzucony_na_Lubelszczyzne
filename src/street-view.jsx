import React, { useEffect, useRef } from "react";

export function StreetView({ maps, location, active, onStatus }) {
  const container = useRef(null);
  const viewer = useRef(null);

  useEffect(
    () => () => {
      viewer.current?.setVisible(false);
      viewer.current = null;
    },
    [maps],
  );

  useEffect(() => {
    if (!maps || !active) {
      viewer.current?.setVisible(false);
      return;
    }
    let cancelled = false;
    const search = new maps.StreetViewService();
    const { lat, lng, heading } = location.street;
    const timer = window.setTimeout(() => {
      cancelled = true;
      onStatus({
        error:
          "Street View nie odpowiedziało. Nadal możesz zagrać ze zdjęciem.",
      });
    }, 12000);
    // Szukamy panoramy blisko zapisanego punktu startowego.
    search.getPanorama(
      {
        location: { lat, lng },
        radius: 85,
        sources: [maps.StreetViewSource.OUTDOOR],
      },
      (data, status) => {
        if (cancelled) return;
        window.clearTimeout(timer);
        if (status !== maps.StreetViewStatus.OK || !data?.location?.latLng) {
          onStatus({
            error:
              "Brak dostępnej panoramy. Możesz zagrać w tę rundę ze zdjęciem.",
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
        viewer.current.setPano(data.location.pano);
        viewer.current.setPov({ heading, pitch: 1 });
        viewer.current.setZoom(0);
        viewer.current.setVisible(true);
        onStatus({ location, answer: data.location.latLng.toJSON() });
      },
    );
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [maps, location, active, onStatus]);

  return (
    <div
      ref={container}
      className="street-view"
      aria-label="Interaktywna panorama Google Street View"
    />
  );
}
