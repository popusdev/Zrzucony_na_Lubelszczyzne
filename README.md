# Zrzucony na Lubelszczyznę

Gra w rozpoznawanie miejsc z województwa lubelskiego. W każdej rozgrywce
gracz rozgrywa pięć rund. Tryb fotograficzny losuje 5 z 14 miejsc. Tryb Google
Street View losuje punkty w całym województwie i szuka najbliższej panoramy Google.
Gracz wskazuje lokalizację na mapie i otrzymuje wynik na podstawie odległości od celu.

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
| `src/miejscowosci.js` | Wybór najbliższej miejscowości z lokalnych danych GeoNames po zatwierdzeniu strzału |
| `src/losowanie-panoramy.js` | Losowanie z obrysu województwa, wyszukiwanie i odrzucanie powtórek |
| `src/street-view.jsx` i `src/google-maps.js` | Panorama i wczytanie biblioteki Google |
| `src/style.css` | Wygląd strony |
| `public/media/` | Fotografie, których autorzy i licencje są w `public/LICENCJE.txt` |

## Co dzieje się w jednej rundzie

1. W trybie fotograficznym `drawRounds()` wybiera pięć miejsc z puli i pomija
   poprzednią serię, jeśli może. W trybie Street View `znajdzPanorame()` szuka
   panoramy do 2,5 km od losowego punktu. Sprawdza, czy pozycja panoramy jest
   w granicach województwa i co najmniej 2 km od wcześniej pokazanych panoram
   w tej samej karcie od jej otwarcia.
2. Kliknięcie mapy zapisuje szerokość i długość geograficzną w stanie Reacta.
   Przed zatwierdzeniem można jeszcze zmienić punkt.
3. Po zatwierdzeniu `getRoundResult()` oblicza odległość w linii prostej
   za pomocą wzoru Haversine. Im dalej od celu, tym mniej punktów.
   Trafienie w punkt daje 5 000 pkt. Precyzja ma większą wagę niż samo
   rozpoznanie okolicy, a podpowiedź kosztuje 500 pkt.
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

## Tryb konkursowy bez opłat za Google

Aby wyłączyć Google, ustaw `"googleMapsEnabled": false` w `public/maps-config.json`.
Gra pokazuje fotografie i własną mapę regionu. Nie ładuje skryptu Google,
nawet jeśli klucz nadal jest ustawiony w Netlify. Awaria lub brak pliku
konfiguracyjnego także zostawia Google wyłączone.

Jeśli wcześniej opublikowano wersję z aktywnym kluczem, nowy ZIP trzeba
wdrożyć na tym samym adresie. Aby zatrzymać także żądania ze starej wersji
i już otwartych kart, wyłącz klucz przeznaczony dla tej gry albo Maps
JavaScript API w osobnym projekcie Google Cloud.

## Mapa Google i Street View

W paczce `"googleMapsEnabled": true`. Po skonfigurowaniu klucza mapa i panorama uruchamiają się automatycznie.
Tryb Google nie ma gwarantowanego limitu 0 zł. Powrót do zdjęć przy
odmowie dostępu nie wykrywa momentu wyczerpania darmowego progu.

W Google Cloud włącz Maps JavaScript API i rozliczenia. Utwórz klucz
przeglądarkowy ograniczony do Maps JavaScript API i adresu gry, np.
`https://nazwa-gry.netlify.app/*`. Taki klucz jest widoczny w przeglądarce.

- **Netlify z repozytorium** — ustaw zmienną `VITE_GOOGLE_MAPS_KEY` w panelu
  Netlify i wykonaj ponowne wdrożenie.
- **Netlify Drop** — w wygenerowanym folderze `dist` uzupełnij
  `maps-config.json`, np. `{"googleMapsEnabled": true, "googleMapsKey": "TWÓJ_KLUCZ"}`, i ponownie
  wgraj `dist` na stronie istniejącego projektu.
- **Lokalnie** — ustaw `VITE_GOOGLE_MAPS_KEY` w lokalnym pliku `.env.local`.

Przełącznik w górnym pasku zmienia panoramę na zdjęcia i pozwala wrócić do
Street View. Menu konfiguracji klucza nie jest dostępne w grze.

Jeśli po maksymalnie ośmiu próbach nie ma odpowiedniej panoramy albo Google
nie odpowiada, gra pokazuje zdjęcie i pozwala dokończyć rundę.

Po strzale w Street View gra pokazuje najbliższą miejscowość według danych
GeoNames (CC BY 4.0). To przybliżenie na podstawie współrzędnych punktów
miejscowości. Wyznaczenie nazwy nie wysyła dodatkowych zapytań do Google.

Po piątej rundzie mapa wyprawy pokazuje strzały i cele. Wybór rundy przybliża
jej parę punktów, a przycisk „Wszystkie rundy” przywraca cały widok. Mapa
wyprawy jest lokalnym rysunkiem SVG i nie wczytuje kolejnej Mapy Google.
