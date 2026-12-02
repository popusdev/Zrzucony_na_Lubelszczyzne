# Gdzie jestem?

Gra w rozpoznawanie miejsc z województwa lubelskiego. W każdej z pięciu rund
gra losuje miejsce w Street View. Gracz wskazuje lokalizację na Mapie Google
i zdobywa punkty zależnie od odległości od celu.

## Uruchomienie lokalne

1. Zainstaluj Node.js 22.12 lub nowszy.
2. W folderze projektu utwórz plik `.env.local` z wpisem
   `VITE_GOOGLE_MAPS_KEY=TWÓJ_KLUCZ`.
3. Uruchom `npm ci`, potem `npm run dev` i otwórz adres z terminala.

W Google Cloud włącz Maps JavaScript API i rozliczenia. Ogranicz klucz
przeglądarkowy do Maps JavaScript API i adresu, pod którym działa gra.
Klucz przeglądarkowy jest widoczny w przeglądarce.

## Netlify

- **Z repozytorium** — ustaw `VITE_GOOGLE_MAPS_KEY` w konfiguracji projektu
  Netlify i wykonaj ponowne wdrożenie. Polecenie i katalog publikacji są
  ustawione w `netlify.toml`.
- **Netlify Drop** — uruchom `npm ci` i `npm run build` z kluczem w
  `.env.local`. Wgraj wygenerowany folder `dist`.

Ustawienie `googleMapsEnabled` w `public/maps-config.json` pozwala wyłączyć
wczytywanie Google. Gra wymaga aktywnej Mapy Google i Street View. Gdy nie
znajdzie panoramy, wyświetla przycisk ponownego losowania.

## Gdzie jest kod

| Plik | Do czego służy |
| --- | --- |
| `src/Gra.jsx` | Runda, pinezka, podpowiedź, wynik i podsumowanie |
| `src/losowanie-panoramy.js` | Losowanie miejsc w województwie i odrzucanie powtórek |
| `src/street-view.jsx` | Wyświetlanie panoramy |
| `src/google-guess-map.jsx` | Mapa Google, pinezki oraz mapa wyprawy po pięciu rundach |
| `src/zasady-gry.js` | Odległość i punktacja |
| `src/miejscowosci.js` | Najbliższa miejscowość wyznaczana z lokalnych danych GeoNames |
| `src/style.css` | Wygląd i motywy gry |

Podpowiedź kosztuje 500 pkt, a trafienie w punkt jest warte 5000 pkt.
Po piątej rundzie ta sama Mapa Google pokazuje wszystkie strzały i cele.
Wybranie rundy przybliża jej dwa punkty.
