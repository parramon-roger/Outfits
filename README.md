# ● Outfits

Minimal, Nothing / Teenage-Engineering-inspired web app that shows the weather (here + destination, 7-day forecast), manages your wardrobe from photos, suggests outfits, and lets you preview them on a 3D mannequin before getting dressed.

Static PWA: no build step, no backend, no accounts. Runs on PC and phone, and on a Raspberry Pi touchscreen later.

## Features
- **Today**: current weather and 7-day forecast for your location and a destination. Pick a place + day, pick a template (Casual, Work, Training, Going out, Travel), get 3 ranked outfits.
- **Wardrobe**: add / edit / delete items with photo, type, warmth (1-5), styles, water-resistance. JSON export/import for backup and sharing. Data stays on each device (IndexedDB).
- **Studio**: 3D mannequin (male/female, height, weight, build). Pick or auto-suggest an outfit and orbit around it. Photos become stylised 3D garments: parametric shell in the photo's colour plus the background-removed photo wrapped on the front.

## Run locally
```bash
python3 -m http.server 8080 -d web      # then open http://localhost:8080
```
Open the folder in VS Code and use the *Live Server* extension if you prefer.

## Deploy on GitHub Pages (so your sister can use it)
1. Create a repo and push this project to `main`.
2. Settings → Pages → Source: **GitHub Actions**. The workflow in `.github/workflows/pages.yml` publishes `web/`.
3. Open `https://<user>.github.io/<repo>/` on phone, then *Add to Home Screen* (installable PWA, works offline after first load).

Each person has their own private wardrobe on their own device.

## Raspberry Pi (later)
```bash
sudo apt install chromium-browser python3
./pi/kiosk.sh
```
Serves locally and opens Chromium fullscreen. If geolocation is unavailable, type your city in the *Here* search.

## Structure
```
web/
  index.html  manifest.webmanifest  sw.js   PWA shell + offline cache
  css/style.css                            design tokens and layout
  js/main.js                               router
  js/state.js  store.js                    app state, IndexedDB wardrobe
  js/weather.js                            provider registry (Open-Meteo)
  js/recommend.js                          stylist rules and templates
  js/body.js  garments.js  image.js        mannequin, photo to 3D, image helpers
  js/views/{today,wardrobe,studio}.js      one module per screen
docs/ARCHITECTURE.md                       design notes and extension points
pi/kiosk.sh  .github/workflows/pages.yml
```
See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md). License: MIT.

## Tips for good 3D results
Photograph each garment flat or on a hanger against a plain, contrasting background, filling most of the frame.

## Wardrobe photos (v2)
- One **front photo** per piece is enough for the 2D outfit board and the 3D view. A back photo is only worth adding if you later want exact 3D.
- On upload the photo is cleaned in the browser (AI background removal via `@imgly/background-removal`, downloaded once, ~40 MB, then cached), cropped and centred on a fixed frame. If it fails, a simple colour-key fallback is used.
- Hangers attached to the garment may survive the cut. Best results: garment laid flat on a plain floor or bed, or on a plain wall without hanger.
- **Shop check**: upload a photo of an online item; it shows similar pieces you own and outfits it would fit into.

## Language, styles, accessories (v3)
- UI in **Catalan** (default) and **English**; toggle with the CA/EN button. Strings live in `web/js/i18n.js`; a new language is one more column.
- **Styles** (Classic, Minimalist, Old money, Streetwear, Sporty, Smart casual): tag each piece, then pick a style on Today/Outfit. Each style also applies a colour-palette rule (e.g. Minimalist penalises bold colours, Old money penalises very saturated ones).
- **Accessories** (watch, scarf, gloves, cap, bag, earrings, bracelet, ring, piercing, sunglasses...): up to 3 are added to a suggestion by weather (cold: scarf/gloves/cap; rain: bag; warm and dry: sunglasses/cap) and style. The 3D view ignores accessories for now.

## Outfit view, 3D, log (v4)
- **2D outfit** is a stacked flat-lay: sweatshirt, trousers, shoes (+ accessories strip).
- **3D** is a free "ghost mannequin": every cut-out is inflated into a shell from its own silhouette (`js/garments.js`), stacked and rotatable. No avatar; `js/body.js` (parametric mannequin) is parked for later.
- **Eraser** in the item form removes leftover hanger/background after the automatic cut-out.
- **Log** (calendar): log an outfit for a date from the Outfit screen, rate it 1-5, see most-worn and idle pieces. Wear counts feed the stats; they do not change suggestions yet.
- Studio backdrop and size-accurate 2D board (v5): pieces are cropped tight and scaled by real relative heights.

## Front/back photos, several outfits a day (v6)
- Each piece can have a **front** and an optional **back** photo (both cleaned and erasable). The 3D view shows the back photo on the reverse side; "Front / back" flips the outfit. Back colours also count in colour-clash and style rules.
- The log accepts **several outfits per day** (work, gym, going out, home, other). Old entries were migrated as "other".
- Suggestions avoid pieces worn in the last 2 days and slightly favour those idle for 30+ days.
- Backup export now includes the log; importing an old wardrobe-only file still works.

## Privacy and security (v7)
See [docs/PRIVACY.md](docs/PRIVACY.md): local-only data, strict import validation, CSP, rounded location, local three.js, optional encrypted lock, delete-all. Entry point in the app: Wardrobe → Privacy & data.
- v8: detailed garment types (js/kinds.js: sweatshirt, hoodie, sweater, shirt, jeans, joggers, tracksuit, shorts, coat...). Accessory type is only asked if the item is marked as accessory. Fixed a missing import that blanked the app.

## Capture, real sizes, accessories (v9)
- Upload clean cut-outs (PNG with transparent background, e.g. AI-generated shop-style images): they are kept as they are, only straightened if clearly tilted and framed. Opaque photos get the background removed in the browser (AI), with manual "Plain bg" / "AI" retry buttons. Per piece: brand, name, size and optional length in cm; defaults come from type and size (`kinds.js`). The 2D board scales pieces by real length.
- Accessories have their own tab and their own "+ Accessory" form; clothing forms never show accessory types.
- **Android share target**: install the PWA, then Share an image from the browser or a store app -> Outfits opens the add form with it.
- Storage is requested as persistent; the wardrobe page reminds you to back up after 30 days.
- `npm test` runs lint (undefined identifiers) and a browser-like smoke test; CI runs it before every deploy.

## Demo wardrobe (v10)
"Load demo items" loads 8 sample pieces from `web/demo/` (cut-outs with front and back photos). Shoes have a photo view (from above / side / front) so their scale follows the real height of what the photo shows.
- v11: camera is its own modal dialog above the form (it was inert behind it); background removal first peels plain shop backdrops, then AI (isnet_fp16); manual buttons 'Plain bg' / 'AI' to retry.

- v12: camera feature removed. Transparent PNGs are no longer flattened onto black before processing (that wrecked dark garments). Light garments on light backdrops are no longer eaten by the plain-background mode.

- v13: shoes are first-class in 2D: view (side/top/front), toe direction flip, scale from the real shoe length via the image width. Images that already have a transparent background are never put through background removal. See docs/IMAGES.md.
