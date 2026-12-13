# Architecture

Vanilla ES modules, no bundler. Each concern is one small module with a narrow interface so it can be replaced alone.

| Module | Responsibility | Replace it to... |
|---|---|---|
| `store.js` | wardrobe CRUD (IndexedDB) | sync to a server / cloud later |
| `weather.js` | `providers[id].forecast(lat,lon)` returns `{now,days[]}` | add OpenWeatherMap etc. (register + set `settings.provider`) |
| `recommend.js` | `recommend(items, {feels,pop}, template)` | use ML or richer style rules |
| `body.js` | `dims(body)` and `figure(dims)` | use a real rigged avatar (glTF) |
| `garments.js` | `garments(dims, outfit)` returns a THREE.Group | plug in true photo-to-3D reconstruction |
| `views/*` | `mount(el,{go})` returns optional cleanup | add screens (register in `main.js`) |

## Data model
Item: `{id,name,cat:top|bottom|outer|shoes,warmth:1-5,styles:[casual|work|sport|night],rain:bool,photo:dataURL,color:{hex,h,s,l}}`.
Settings (localStorage): provider, home, dest, template, body `{sex,height,weight,build}`.

## Recommendation logic
Feels-like temperature maps to a target warmth for top+outer and for the bottom. Score = warmth fit + style-tag match + rain gear bonus - colour clash penalty. The top 3 outfits that differ in at least two slots are returned.

## Photo-to-3D
Corner-colour keying removes the background, the average colour tints a parametric shell (torso, sleeves, legs, shoes), the cut-out photo is wrapped on the front. Stylised, not metric. A server-side reconstruction model can replace `garments.js` without touching views.

## Roadmap
- Multi-day trips (outfit per day), packing list
- Better background removal (segmentation model in-browser)
- Optional sync/backend; per-user profiles
- Pi: on-screen keyboard, larger touch targets, auto-start service
