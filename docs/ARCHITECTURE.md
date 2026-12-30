# Architecture

Vanilla ES modules, no bundler. Each concern is one small module with a narrow interface so it can be replaced alone.

| Module | Responsibility | Replace it to... |
|---|---|---|
| `store.js` | IndexedDB, encryption of records, pictures as Blobs | sync to a server / cloud later |
| `migrate.js` | old record → current shape; pure and synchronous | - |
| `kinds.js` | garment types and everything deduced from them; real sizes; layers (`layerOf`, `choices`, `relayer`) | add a type (also in `i18n.js`) |
| `image.js` | crop, measure the silhouette, thumbnail; tools for opaque photos | use another background remover |
| `weather.js` | `providers[id].forecast(lat,lon)` returns `{now,hours[]}` | add a provider (register + set `settings.provider`) |
| `recommend.js` | `recommend(items, {feels,pop,last}, occasion, n, must, style)` | use ML or richer style rules |
| `board.js` | `layout(set)`: every piece placed in cm; `board(set)`: HTML, with a frame each for shoes and accessories | - |
| `views/*` | `mount(el,{go})` returns optional cleanup | add screens (register in `main.js` and `sw.js`) |

## Data model (database version 4)
Item: `{id, name, cat: top|bottom|outer|shoes|acc, kind, sub, brand, size, len, chest, flip, view, place: closet|chair|laundry, warmth: 1-5, formality: 1-5, occ: [], looks: [], rain, added, cut, cutB, thumb: Blob, color, colorB: {hex,h,s,l}, m}`

- `name` may be empty: the app then shows type and brand.
- `len` and `chest` are in cm and optional. `view` only exists on old shoes that were not photographed from the side.
- `m = {ar, hood, hem, chest, opaque}` are proportions measured on the picture (see Scale).

Outfit (`ids`): `{top, mid, outer, bottom, shoes, acc1, acc2, acc3}`, slot → item id, all optional. `top` is the 1st layer, `mid` the 2nd and `outer` the coat. Items in `top` and `mid` both have `cat: top`; `layerOf(item)` tells the usual slot from the type.

Log: `{id: date|slot, date, slot, ids, template: occasion, look, rating}`. In outfits logged before `mid` existed, a lone sweater in `top` is read as the 2nd layer (`relayer()`); nothing is rewritten in the database. Settings (localStorage): provider, places, occ, look, toChair.

### Migration from version 3
Done inside the database upgrade; encrypted records are converted after unlocking. The first start then crops the old pictures and makes their thumbnails, once. Imported files go through the same function.

| Before | After |
|---|---|
| `dirty: true` / anything else | `place: laundry` / `closet` |
| tags `casual, work, sport, night` | occasions `daily, work, sport, out` (none → deduced from the type) |
| template `casual, work, training, night, travel` | occasion `daily, work, sport, out, travel` |
| - | `formality` from the type |
| boots, always "not water-resistant" | rainproof; every other value is kept |
| shoes with `view: side` | no `view` |
| shoes with `top`, `front` or no view | kept, marked "Check the photo" until a new one is loaded |
| pictures as data URLs, 700×860 frame | Blobs, cropped tight, plus a 360 px thumbnail |

### Why Blobs
Data URLs live in JavaScript memory; Blobs stay on disk and are decoded when shown. With 80 pieces (the demo set ten times, Edge on a PC): start 3.1 s → 0.4 s, JavaScript heap 22.6 MB → 1.0 MB.

## Scale
Everything is drawn in cm. The size of a piece comes from, in this order:
1. **Chest** (armpit to armpit), if given: the torso in the picture is made that wide.
2. **Length**, if given: shoulder to hem in the picture is made that long.
3. Neither: the usual length for type and size. If the silhouette says the piece is boxy, the scale is the geometric mean of the ones given by the usual length and the usual chest, never larger than the first.

`measure()` finds in the picture where the hood ends, where the body ends (sleeves can hang lower) and the torso width below the armpits. Long sleeves lying against the body cannot be told apart from it: if the measured torso is over 72% of the width, 60% is assumed.

**Why T-shirts looked too big (up to v13).** The usual length was applied to the whole picture height, hood and hanging sleeves included, so hooded and long-sleeved pieces shrank and a T-shirt, whose picture is all body, did not. Torso width obtained with the demo pictures:

| Piece | v13 cm/px → chest | now cm/px → chest | usual M |
|---|---|---|---|
| T-shirt | 0.217 → 59 cm | 0.207 → 56 cm | 51 |
| Hoodie | 0.162 → 39 cm | 0.224 → 54 cm | 56 |
| Hooded jacket | 0.184 → 41 cm | 0.263 → 58 cm | 57 |
| Sweatshirt | 0.194 → 45 cm | 0.214 → 50 cm | 56 |

The T-shirt was 1.5 times as wide as the hoodie; now they match. The size label was not the cause: a US M is, if anything, larger than a European one.

Default sizes: T-shirt M 51 × 72 cm and hoodie/sweatshirt M 56 × 69 cm follow published flat measurements (Gildan 5000: 20 × 29 in; 18500 and 18000: 22 × 27-28 in), jackets M 57 × 69 cm general jacket guides (55-59 × 69-70 cm). The other types are estimates from those. One letter size changes the chest by 7% and the length by 3.5%: between European grading (about 5%) and US grading (10%). Shoes: EU size × 0.68 cm.

## Frames
The layers, the bottom and the coat share a stage at real scale, because how they look together depends on their proportions. Shoes are photographed from the side and accessories in any way, so next to clothes seen from the front they look wrong, and at real scale a watch is a dot. Each group has its own frame and fills it. A watch with its strap laid open (width under 0.4 of the height) is enlarged around the dial. The frames go below in a tall space and beside in a wide one (container query).

## Movement
`glide()` in `ui.js` slides a marker under the active button (places, bottom bar, form steps); `anim()` runs short transitions. Both, and the CSS ones, stop with `prefers-reduced-motion`.

## Layers
Up to three: 1st, 2nd and coat. Each outer one is drawn in front, aligned at the shoulders, with a soft shadow; the inner ones show through the opening, at the neck and below a shorter hem. Only the torso of an inner layer is drawn, a little narrower than the one over it, because sleeves spread flat would stick out. Trousers hang from the waist whatever the length of the coat. The switches that take a layer off are checkboxes and CSS, so they work in every screen without code; the outermost layer left is drawn whole.

`board(set, {back: true})` uses the back photos of the clothes, where there are any. Shoes and accessories keep their only picture.

**Why there is no 3D view (removed in v16).** Clothes are photographed from the front and shoes from the side, so they cannot share one rotatable figure without reconstructing each piece with a heavy model on a server. Taking layers off and the back view cover what it was used for, without 1.3 MB of three.js.

## Recommendation logic
Everything outside the laundry is combined: 1st and/or 2nd layer, optional coat, bottom and shoes. Upper halves (layers and coat) and lower halves (bottom and shoes) are ranked separately, the best 150 of each are combined and scored as a whole, and the best 3 outfits that differ in at least two pieces are returned.

- Warmth: distance to the warmth wanted for the feels-like temperature (all the upper layers together, and bottom). A 1st layer under a 2nd one counts half.
- Layers: the 1st and 2nd count as one piece, with their average score, so that a layer is added for warmth and not to collect points. −1.5 for a 2nd layer with nothing underneath.
- Occasion: +3 per piece tagged for it, −2 if not (−6 for sport), −1 per formality level outside its range.
- Formality: −5 per level when the most and the least formal pieces are more than 2 levels apart (a blazer, 4, with tracksuit trousers, 1). Streetwear accepts any mix.
- Rain (50% or more): +3 rainproof coat, +2 rainproof shoes. Rain protection comes from the type and can be changed per piece.
- Rotation: −3 if worn in the last 2 days, +1 if idle for 30. A piece on the chair skips the −3: it is there to be worn again.
- Colour: −2 per pair of clashing hues, plus the rule of the chosen style.

| Occasion | Formality range |
|---|---|
| Everyday, travel | 1-4 |
| Work, going out | 2-5 |
| Sport | 1-2 |
| Formal | 4-5 |
| Home, outdoors | 1-3 |

| Style (+3 per tagged piece) | Formality | Colour rule |
|---|---|---|
| Classic | 2-5 | one coloured piece; −2 for each other |
| Minimalist | 2-4 | neutrals; −3 per coloured piece |
| Old money | 3-5 | muted; −3 per saturated piece (over 45%) |
| Smart casual | 2-4 | one coloured piece; −1.5 for each other |
| Streetwear | 1-3, any mix | +1 per coloured piece |
| Sporty | 1-2 | none |
| Workwear | 2-3 | earth and denim; −2 per piece of another hue |
| Preppy | 3-4 | one or two coloured pieces (+1 each); penalised from three on |
| Vintage | 2-4 | +1 per warm-hued piece; −2 per very saturated one (over 65%) |
| Gorpcore / techwear | 1-3 | exactly one accent (+2); −2 per coloured piece from the third on |

"Coloured" means saturation of 20% or more, front and back.

## Updates and offline
`sw.js` stores the whole app when a version is installed and serves it from there. A new version waits: the page shows a notice, and changes when the user accepts or closes the app. Versions up to 13 had no notice and refreshed file by file, so they are replaced at once and their page reloaded.

## Design
Doto (dot matrix) only for titles and large figures, from 26 px up; monospace for labels and controls; the system font for text. `--ac` is the red for shapes, `--ac-t` the variant with AA contrast for text. Touch targets are 44 px or more, except calendar days, whose width depends on the screen.

## Roadmap
- Multi-day trips (outfit per day), packing list
- Optional sync/backend; per-user profiles
- Pi: on-screen keyboard, auto-start service
