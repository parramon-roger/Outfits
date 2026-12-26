# Preparing images

**Best input: a PNG with a transparent background.** If the picture is already transparent the app never runs background removal on it (it only crops, centres and, if clearly tilted, straightens it). Opaque photos get the background removed in the browser (AI); you can retry with the "Plain bg" / "AI" buttons or clean up with the eraser.

## Clothes
- One front and (optionally) one back image, garment upright and flat, as in a shop photo, no model, no hanger.
- Per piece also fill in type, size and, if you know it, the length in cm: the outfit is drawn at real relative scale.

## Shoes
- **Side view, a single shoe, toe pointing right, sole horizontal, no perspective.** Choose "De costat" in "Vista de la foto". If the toe points left tick "Punta cap a l'esquerra".
- The size (EU) sets the real length (about 0.68 cm per size number), and the image is scaled by its width.
- Other views are supported: "Des de dalt" (pair or single, toes up, scaled by length) and "De davant" (scaled by shoe height).

### Prompt for generating a shoe image
```
[Brand and exact model], pure side view (90 degrees), single shoe, toe pointing right,
sole perfectly horizontal, camera at sole height, orthographic (no perspective),
no shadow, transparent background, neutral lighting, centred, high resolution.
```
