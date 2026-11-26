# Zrzucony na Lubelszczyznę

Gra w rozpoznawanie miejsc z województwa lubelskiego. W każdej rozgrywce
aplikacja losuje 5 z 14 miejsc. Gracz wskazuje punkt na mapie i otrzymuje wynik
na podstawie odległości od celu. Gra ma tryb fotograficzny oraz tryb Google
Street View po skonfigurowaniu klucza.

## Uruchomienie na komputerze

Zainstaluj Node.js 22.12 lub nowszy. Otwórz terminal w folderze zawierającym
`package.json` i wykonaj:

```sh
npm ci
npm run dev
```

Otwórz adres wyświetlony w terminalu. Bez klucza można od razu rozegrać całą grę
ze zdjęciami i mapą województwa.

## Gdzie jest kod

| Plik | Do czego służy |
| --- | --- |
| `index.html` i `src/main.jsx` | Strona startowa i uruchomienie Reacta |
| `src/Gra.jsx` | Ekran gry oraz stan rundy, np. pinezka, podpowiedź i wynik |
| `src/zasady-gry.js` | Losowanie miejsc, liczenie odległości i punktacja |
| `src/locations.js` | Lista 14 miejsc ze współrzędnymi, zdjęciami i podpowiedziami |
| `src/guess-map.jsx` | Mapa regionu dla trybu bez klucza |
| `src/google-guess-map.jsx` | Mapa Google, pinezka gracza i odkrywanie celu |
| `src/street-view.jsx` i `src/google-maps.js` | Panorama i wczytanie biblioteki Google |
| `src/style.css` | Wygląd strony |
| `public/media/` | Fotografie, których autorzy i licencje są w `public/LICENCJE.txt` |

## Co dzieje się w jednej rundzie

1. `drawRounds()` miesza pulę i wybiera pierwsze pięć miejsc. Przy nowej grze
   pomija miejsca z poprzedniej serii, jeśli zostało co najmniej pięć innych.
2. Kliknięcie mapy zapisuje szerokość i długość geograficzną w stanie Reacta.
   Przed zatwierdzeniem można jeszcze zmienić punkt.
3. Po zatwierdzeniu `getRoundResult()` oblicza odległość w linii prostej
   za pomocą wzoru Haversine. Im dalej od celu, tym mniej punktów.
   Trafienie w punkt daje 5 000 pkt, a podpowiedź kosztuje 500 pkt.
4. Gra pokazuje cel, odległość i ciekawostkę. Po piątej rundzie wyświetla
   podsumowanie.

## Netlify

**Jeżeli chcesz wdrażać z pełnych źródeł:** wgraj zawartość tego folderu do
repozytorium GitHub, tak aby `package.json` i `netlify.toml` były w jego głównym
katalogu. W Netlify wybierz dodanie projektu z istniejącego repozytorium.
Netlify ma już ustawione polecenie `npm run build` oraz folder publikacji
`dist` w pliku `netlify.toml`.

**Jeżeli wolisz Netlify Drop:** wykonaj `npm ci` i `npm run build`, a następnie
przeciągnij wygenerowany folder `dist` na https://app.netlify.com/drop.
Do sprawdzenia kodu udostępnij ten ZIP lub repozytorium ze źródłami.
`dist` to wynik kompilacji używany przez przeglądarkę.

## Mapa Google i Street View

W Google Cloud włącz Maps JavaScript API i rozliczenia. Utwórz klucz
przeglądarkowy ograniczony do Maps JavaScript API i adresu gry, np.
`https://nazwa-gry.netlify.app/*`. Taki klucz jest widoczny w przeglądarce.

- **Netlify z repozytorium** — ustaw zmienną `VITE_GOOGLE_MAPS_KEY` w panelu
  Netlify i wykonaj ponowne wdrożenie.
- **Netlify Drop** — w wygenerowanym folderze `dist` uzupełnij
  `maps-config.json`, np. `{"googleMapsKey": "TWÓJ_KLUCZ"}`, i ponownie
  wgraj `dist` na stronie istniejącego projektu.
- **Lokalnie** — możesz wpisać klucz w grze lub ustawić
  `VITE_GOOGLE_MAPS_KEY` w lokalnym pliku `.env.local`.

Część tras może wyświetlać zdjęcie, gdy Google nie udostępnia panoramy.
