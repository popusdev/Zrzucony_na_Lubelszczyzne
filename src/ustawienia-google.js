// Błędny lub niepełny plik konfiguracji nigdy sam nie uruchamia Google.
export function odczytajUstawieniaGoogle(plik, kluczZNetlify = "") {
  if (plik?.googleMapsEnabled !== true) {
    return { wlaczone: false, klucz: "" };
  }

  const kluczZPliku =
    typeof plik.googleMapsKey === "string" ? plik.googleMapsKey.trim() : "";
  return { wlaczone: true, klucz: kluczZPliku || kluczZNetlify };
}
