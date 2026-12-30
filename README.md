# ● Outfits

Minimal, Nothing / Teenage-Engineering-inspired web app that shows the weather, keeps your wardrobe from photos, suggests outfits for the day and lets you see them to scale before getting dressed.

Static PWA: no build step, no backend, no accounts. Runs on phone and PC, and on a Raspberry Pi touchscreen later. UI in Catalan (default) and English.

![Outfit drawn to scale](docs/screenshots/360-outfit.webp)

## Screens
- **Today**: current weather and the next hours for up to 3 places. Pick an occasion and a style and get 3 ranked outfits.
- **Outfit**: build or adjust an outfit, with the clothes at real relative scale and a frame each for shoes and accessories. Up to three layers, all optional: 1st (T-shirt, shirt), 2nd (sweater, hoodie) and coat. Switches take off the coat or the 2nd layer to show what is underneath, and "Back" shows the look from behind. Log what you wear.
- **Wardrobe**: All · Closet · Chair · Laundry, search, filters, sorting. Move a piece with one tap, or several at once with *Select*.
- **Log**: calendar of what you wore, ratings, most worn and idle pieces. *Edit* changes an outfit already logged, for example to add the 1st layer you wore.
- **Shop check**: load a picture of something you might buy: similar pieces you own, and outfits it would fit into.

## Adding clothes
Use **PNGs with a transparent background**, front and (optionally) back. They are only cropped: no pixel is retouched. See [docs/IMAGES.md](docs/IMAGES.md).

- **One piece**: three short steps (photos and type, details, use). Only the front photo and the type are required; warmth, occasions, styles, formality and rain protection are deduced from the type, and can be changed.
- **Several at once**: choose all the files. Fronts and backs are paired by name (`shirt_front` / `shirt_back`, or `_davant` / `_darrere`), and a type in the name (`hoodie_front.png`) is recognised. Then fill in type and brand in one list.
- **From another app** (Android, app installed): share an image to Outfits.
- A picture that still has a background is accepted with a warning. *Advanced options* has a plain-background remover, an eraser and an AI remover. The AI downloads about 40 MB and only runs if you press its button.

## Where each piece is
| Place | Meaning | Suggestions |
|---|---|---|
| Closet | clean | yes; rested for 2 days after being worn |
| Chair | worn, can be worn again | yes, even right after being worn |
| Laundry | to wash | never |

You decide where each piece is: every card has the three places, and one tap moves it.

Logging an outfit offers to leave its clothes on the chair (untick it if you don't want that). *Do the laundry* returns everything to the closet.

## Your data
Everything stays on the device. Export a backup from Wardrobe → ⋯ (the app reminds you every 30 days). Files exported by any earlier version can be imported. Details, encryption and what leaves the device: [docs/PRIVACY.md](docs/PRIVACY.md).

## Run locally
```bash
python3 -m http.server 8080 -d web      # then open http://localhost:8080
```

## Test
```bash
npm ci
npm test                                # lint, logic and simulated-browser tests (CI runs this before every deploy)
npm run test:browser                    # real Chrome or Edge, phone and desktop sizes; add "-- folder" to save screenshots
```
Bump the cache name in `web/sw.js` whenever anything under `web/` changes, and list new modules there: that is what makes phones notice the new version.

## Deploy on GitHub Pages
1. Push to `main`.
2. Settings → Pages → Source: **GitHub Actions**. `.github/workflows/pages.yml` tests and publishes `web/`.
3. Open `https://<user>.github.io/<repo>/` on the phone, then *Add to Home Screen*. It works offline after the first load, and shows a notice when there is a new version.

## Raspberry Pi (later)
```bash
sudo apt install chromium-browser python3
./pi/kiosk.sh
```

## Structure
```
web/
  index.html  manifest.webmanifest  sw.js   PWA shell, content security policy, offline cache
  css/style.css                             design tokens and layout
  js/main.js  ui.js  i18n.js                router and updates, dialogs and messages, translations
  js/state.js  store.js  migrate.js         app state, IndexedDB, upgrade of old records
  js/kinds.js                               garment types: everything deduced from the type, sizes and scale
  js/image.js  editor.js                    cropping, measuring; advanced tools for opaque photos
  js/recommend.js  weather.js               stylist rules, weather provider
  js/board.js                               outfit to scale, layer by layer
  js/views/                                 one module per screen, plus the add/edit form and bulk upload
  vendor/                                   the Doto font (OFL), with its licence
tests/   docs/   pi/
```
See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md). License: MIT.
