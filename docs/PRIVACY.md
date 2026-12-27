# Privacy and security

## Model
Static app (GitHub Pages) with **no backend and no accounts**. Data lives in each person's browser (IndexedDB + localStorage) and is private to that browser profile. The repository contains code only.

## What data exists
| Data | Where | Leaves the device? |
|---|---|---|
| Garment photos (cut-outs), names, tags | IndexedDB | No |
| Outfit log (date, occasion, rating) | IndexedDB | No |
| Saved places (rounded to ~1 km) | localStorage | Sent to Open-Meteo to get the weather |
| Theme, language, occasion, style | localStorage | No |
| Body measurements | not stored any more | n/a |

Photos are re-encoded without loss through a canvas, which drops EXIF (GPS, camera, time). AI background removal is optional and runs in the browser (`@imgly/background-removal`): the library and model are only downloaded when its button is pressed.

Third parties see your **IP address**: Open-Meteo (weather) and, only if you use the AI background removal, jsDelivr (library) and IMG.LY (model files). three.js and the Doto font are served from this repo (`web/vendor`), not a CDN.

## Protections
- **Import validation** (`js/validate.js`): imported files are untrusted; only known fields with strict shapes are kept (blocks HTML/attribute injection).
- **Content-Security-Policy** in `index.html`: only this site, jsDelivr, IMG.LY and Open-Meteo can be contacted; no inline scripts except the hashed import map. If you change the import map, recompute its `sha256-` hash.
- **No-referrer** policy: your Pages URL is not sent to Open-Meteo or CDNs.
- **Optional encryption at rest** (`js/crypto.js`): AES-256-GCM, key from PBKDF2-SHA256 (310k iterations), password never stored. Weak passwords can be brute-forced by someone who copies the browser profile: use a long passphrase.
- **Delete everything** button wipes IndexedDB, localStorage, caches and the service worker.

## Not covered
- Someone using your unlocked device, or malware/extensions in your browser.
- Exported backups are plain files.
- A lost password cannot be recovered.
- Location is still sent (rounded) to Open-Meteo; IP is visible to the third parties above.

## Sharing with friends and family
Everyone opens the same URL and gets an independent, private wardrobe on their own device. To share pieces, export/import a file. Syncing across devices would need a backend; if added, encrypt on the device first (key from the user's password) so the server only stores ciphertext, and use per-user auth with row-level rules.

## Repository hygiene
Keep the repo free of personal photos and exports (`.gitignore` covers `wardrobe*.json`). GitHub Pages sites are public; that is fine because the site holds no data.

## Licences
`@imgly/background-removal` is offered under AGPL-3.0 (commercial licence otherwise). It is loaded unmodified at runtime. If you publish this project, consider AGPL-3.0 for your own code, or replace the library, and check with a lawyer for anything commercial. three.js is MIT (`web/vendor/LICENSE-three`). Doto is under the SIL Open Font License 1.1 (`web/vendor/fonts/LICENSE-doto.txt`).
