# Preparing images

**Use a PNG with a transparent background.** The app only crops it to the garment, and reduces it if it is larger than 700×860. It is never straightened, retouched, recoloured or enlarged, and it is stored without loss.

If the picture still has a background, the app says so and stores it as it is. *Advanced options* in the form has a plain-background remover, straightening, an eraser and an AI remover (about 40 MB the first time, only if you press the button).

## Clothes
- One front and (optionally) one back image, garment upright and flat, as in a shop photo, no model, no hanger.
- Sleeves slightly away from the body: the app can then see how wide the torso is and draw the piece to scale.
- For exact scale, measure the **chest** (armpit to armpit, laid flat) and type it in. Length (shoulder to hem) is the second best. Without them, usual measurements for type and size are used.

## Shoes
- **Side view, a single shoe, toe pointing right, sole horizontal, no perspective.** If the toe points left, tick "Toe pointing left".
- The EU size sets the real length (about 0.68 cm per size number).
- Shoes added before v14 from above or from the front are marked "Check the photo" until you load a new picture.

## Accessories
- Any view works: they are shown in their own frame, fitted to it.
- A watch can be photographed with the strap laid open, dial in the middle and strap vertical: the app enlarges the dial.

## File names for uploading several at once
`name_front.png` and `name_back.png` (or `_davant` / `_darrere`) become one piece. If the name contains the type (`camisa blava_davant.png`), it is filled in too. Some Android pickers replace file names with numbers: the list then lets you mark a picture as the back of the previous one.

### Prompt for generating a shoe image
```
[Brand and exact model], pure side view (90 degrees), single shoe, toe pointing right,
sole perfectly horizontal, camera at sole height, orthographic (no perspective),
no shadow, transparent background, neutral lighting, centred, high resolution.
```
