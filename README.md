# Kolekcja Pawła Pecuszoka

Minimalistyczna strona kolekcji sztuki: obrazy, rzeźby i obiekty. Zbudowana w Astro.

## Prawa autorskie

Wszystkie prawa zastrzeżone. Publiczny kod nie oznacza zgody na użycie, kopiowanie ani publikację zdjęć i tekstów. Obecne grafiki są zastępcze i nie są pracami wymienionych artystów.

## Uruchomienie na komputerze

```
npm install
npm run dev
```

## Testy e2e

```
npm run e2e
```

Playwright przechodzi stronę w Chrome w rozmiarze komputera i telefonu: podstrony, odnośniki, języki, karty prac, menu i spacer po galerii. Te same testy działają na GitHubie przed każdą publikacją. Gdy któryś nie przejdzie, na stronie zostaje poprzednia wersja.

## Podmiana prac

1. Wstaw zdjęcie do `public/img/` (JPG, dłuższy bok około 1600 px).
2. W `src/data/prace.js` popraw wpis: `plik`, `tytul`, `autor`, `technika`, `rok`, `wymiary`, `pochodzenie`, `wystawy`, `alt`.
3. Dopisz `zastepcza: false`. Gdy żadna praca nie będzie zastępcza, dopisek zniknie ze strony.

E-mail jest w `src/pages/[...jezyk]/kontakt.astro`, biogram i wystawy w `src/pages/[...jezyk]/o-kolekcji.astro`.

## Galeria 3D

Strona główna to spacer po galerii w Three.js (`src/scripts/spacer.js`). Sale mają światło wypalone wcześniej w Blenderze, pliki są w `public/3d/`. Prace pochodzą z `src/data/prace.js`:

- pierwszy obraz z folderu „Obrazy” zamyka oś galerii, kolejne pięć wisi w pierwszej sali,
- trzy pierwsze prace z „Obrazów z kolekcji” wiszą w ciemnej sali,
- cztery pierwsze rzeźby i sześć pierwszych obiektów stoi na postumentach jako bryły (`model`) albo zdjęcia (bez `model`).

Przycisk „Wejdź” na drzwiach sam przewija za drzwi, a pasek sal na dole przenosi do wybranej sali. Menu i stopka są w `src/layouts/Baza.astro`. Rzeźby mają drugą, prostszą siatkę (`*-d.glb`) do rysowania z daleka.

Wejście to kompozycja z wizytówki (`public/3d/wejscie.webp`), a zielone pole jest drzwiami. Bez WebGL strona pokazuje samą kompozycję z linkiem do obrazów.

## Kod QR

`public/qr.svg` prowadzi do `https://jbkonstant.github.io/pecuszok/`. Po podpięciu własnej domeny wygeneruj go na nowo, zanim wizytówki pójdą do druku.

## Języki

Polski jest pod głównym adresem, angielski pod `/en/`, ukraiński pod `/uk/`. Napisy interfejsu są w `src/data/jezyki.js`, a teksty prac w `src/data/prace.js`. Gdy brakuje tłumaczenia, strona pokazuje polską wersję.

## Publikacja na GitHub Pages

1. Utwórz repozytorium `pecuszok` i wyślij do niego te pliki (gałąź `main`).
2. Settings, Pages, Source: wybierz **GitHub Actions**.
3. Po kilku minutach strona działa pod adresem `https://jbkonstant.github.io/pecuszok/`.

## Własna domena

1. Settings, Pages, Custom domain: wpisz domenę i zapisz. Zrób to przed zmianą DNS.
2. U sprzedawcy domeny dodaj rekordy:

| Typ | Nazwa | Wartość |
|---|---|---|
| A | @ | 185.199.108.153 |
| A | @ | 185.199.109.153 |
| A | @ | 185.199.110.153 |
| A | @ | 185.199.111.153 |
| CNAME | www | jbkonstant.github.io |

3. Gdy domena się potwierdzi (do 24 godzin), włącz Enforce HTTPS i uruchom ponownie zadanie Strona w zakładce Actions.

Plik CNAME nie jest potrzebny, bo stronę buduje GitHub Actions.
