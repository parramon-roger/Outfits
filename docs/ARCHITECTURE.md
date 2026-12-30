# Architecture

Vanilla ES modules, no bundler. Each concern is one small module with a narrow interface so it can be replaced alone.

| Module | Responsibility | Replace it to... |
|---|---|---|
| `store.js` | wardrobe CRUD (IndexedDB) | sync to a server / cloud later |
| `weather.js` | `providers[id].forecast(lat,lon)` returns `{now,days[]}` | add OpenWeatherMap etc. (register + set `settings.provider`) |
| `recommend.js` | `recommend(items, {feels,pop}, template)` | use ML or richer style rules |
| `kinds.js` | garment types, real sizes and layers (`layerOf`, `choices`, `relayer`) | add types or change which layer they belong to |
| `board.js` | `board(set, back?)` returns the 2D outfit as HTML | change how an outfit is drawn |
| `views/*` | `mount(el,{go})` returns optional cleanup | add screens (register in `main.js`) |

## Data model
Item: `{id,name,cat:top|bottom|outer|shoes,warmth:1-5,styles:[casual|work|sport|night],rain:bool,photo:dataURL,color:{hex,h,s,l}}`.
Outfit: `{top,mid,outer,bottom,shoes,acc1,acc2,acc3}` -> item id, every slot optional. `top` = 1st layer, `mid` = 2nd layer, `outer` = jacket. Both `top` and `mid` hold items with `cat:top`; `layerOf(item)` tells the usual one from its `kind`.
Log entry: `{id:date|slot,date,slot,ids:<outfit>,template,look,rating}`. Entries from before `mid` existed are read through `relayer()`; nothing is migrated in the database.
Settings (localStorage): provider, places, active, template, look.

## Recommendation logic
Feels-like temperature maps to a target warmth for all upper layers together (a 1st layer under a 2nd one counts half) and for the bottom. Score = warmth fit + style-tag match (averaged over the upper layers) + rain gear bonus - colour clash penalty. Upper halves (1st + 2nd + jacket) and lower halves (bottom + shoes) are ranked separately and only the best 120 of each are combined, so large wardrobes stay fast. The top 3 outfits that differ in at least two slots are returned.

## Roadmap
- Multi-day trips (outfit per day), packing list
- Better background removal (segmentation model in-browser)
- Optional sync/backend; per-user profiles
- Pi: on-screen keyboard, larger touch targets, auto-start service
