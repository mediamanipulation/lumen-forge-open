# Alien Forge and the Material job: design

## Goal

Two things that came from one prototype (2026-12-20, the "Strange surfaces lab"):

1. **Alien Forge**, the tenth forge: surfaces from unusual mathematics, lit as relief.
2. **The Material job** in Layer Forge: any layer as a bump map for what's below it, the way KPT
   Materializer did it, with its light, gloss, metal, oil film and a reflection.

Pat's words: "flexibility that maximizes output driving rich elements and then some that say
'alien' based on just stranger math", then, after playing with the prototype, "let's integrate".

Decided: the two-part plan, the surfaces and skins of the prototype, and two looks Pat saved in it
(Impossible crystal in its own colors, which the forge opens on, and "wave reflection", Innards in
Bone). Claude's calls, easy to change: the name, key **0**, the tab at the end (so keys 1 to 9 stay
put), shorter tab names on narrower windows, and the values of the quick materials.

Not goals: raymarched 3D, a simulation (reaction and diffusion), endless zoom in these surfaces, and
any change to how a look saved before this draws.

## Approaches

- **One shader that works out the height wherever it needs it.** Lighting at three scales and
  shading the pits takes some twenty heights a pixel, and Zircon alone is 144 steps each. Too slow.
- **The height as a picture, then a light pass** (chosen). The engine already draws a look into a
  mipmapped texture for another look to sample, keeps it, sizes exports, and follows motion. The
  mipmaps *are* the broader scales. Changing a light or a color redraws no height.
- **New styles in Texture Forge.** Quicker, but its styles are octaves of noise under an endless
  zoom, which these aren't.

## Alien Forge

### What you see

- **Surface**: eight thumbnails, each the look as it would be on that surface.
  Zircon (Lyapunov exponents), Seven-sided space (a hyperbolic tiling), Impossible crystal (a
  quasicrystal), Braided roots (Newton's method), Innards (nested gyroids), Twin spiral (the
  Weierstrass function), Singing plate (standing waves) and Bubble lace (an Apollonian packing).
- **Skin**: eight buttons. A skin is only dials and a gradient, so every palette works on every skin
  and the ring explores between them. One undo step; a locked gradient is left alone.
- **Dials**: Strangeness (changes the mathematics), Zoom, Position, Rotation, Peaks (Raised, Sunken),
  Depth, Gloss, Reflection, Metal, Oil film, Translucency, Pit glow and its color, Color by
  (Pattern, Height), Light angle and Light height. Motions: Drift and Light circles.
- Drag the main image to move the light; the wheel zooms about the pointer.
- **Randomize** picks a skin and nudges it, because random dials mostly give gray plastic.

### How it works

- `alien` (the forge) draws from a hidden effect, `alienRelief`, which draws height in red and a
  pattern value in green. `EffectDef.sources` gives it as a source, so exports, motion and nesting
  treat it like any other picture. Its JSON holds only what changes the height.
- **Fine pictures.** `EffectDef.fine(g, key)` asks for a source's picture in 16-bit float
  (RGBA16F): lit 8-bit heights show as steps on a smooth surface. Without float render targets it's
  drawn in 8 bits. A fine picture counts double in both memory budgets, and while playing it keeps
  its full size in the main view (others are halved).
- **Time.** Drift only adds terms that are whole turns at a loop's end and nothing at its start, so
  frame 0 and the end of a loop draw with the plain shader, as in every forge. The seed sets where
  each wobble starts, so "Pattern" locks it.
- Each surface is its own shader variant (`SURFACE n`), so a first visit compiles one, in under 0.1 s.
- **Highlights on ridges thinner than a pixel** broke into dots. Where the normal turns fast from one
  pixel to the next, `lightSurface` widens the highlight and dims it as much.
- `src/engine/surface.ts` holds the lighting both features share: slopes at three scales, pits
  darkened by the broad height around them, a made-up room to reflect, and thin-film colors.

## The Material job

- A sixth Job, **Material**, with **Surface from** (Brightness, Hue, Saturation, Red, Green, Blue),
  **Peaks**, Strength as the depth, Light from, **Light height**, **Gloss**, **Metal**,
  **Reflection**, **Reflects** (Room, Layer below, Layer above), **Oil film** and **Color kept**.
  The layer itself can be blended on top or, at Opacity 0, only lend its relief.
- A reflection map is a layer: put it above at Opacity 0 and choose Layer above.
- A Mask on the layer above holds the material to part of the picture, as it does the layer.
- **Compile time.** The job's code is compiled only for the layers that do it (`COAT<k>`), and reads
  its fourteen heights in one loop whose count (`uTaps`) is known only at run time. Written out, the
  first Material took 1.46 s to appear; now 0.3 s (0.14 s without one). A stack of six with every layer
  on Material still takes about 2.8 s the first time.
- Quick materials set these dials in one undo step: Oil paint, Emboss, Chrome, Foil, Wet stone, Oil
  slick.
- **Existing looks draw as before.** The job's code is behind `#ifdef MATERIAL`, its uniforms are
  declared only there (`ParamDef.only`), and a stack without the job never asks for it.
  `plainShaders.test.ts` keeps the old shaders' fingerprints.

## The prototype

`dist-video/spikes/strange-surfaces/index.html` (git-ignored) and its private page, where Pat saves
presets. A lab preset becomes a look like this: the same dials; Zoom = 3.2 × zoom − 0.8625; the light
point as an angle and a height (`pointToLight`); "Own colors" is the Painted skin; and the seed whose
`start(i)` gives the moment it was saved at, found by search. `dist-video/alien-looks.json` is the
first two as a Library file. Tried there and dropped, both too noisy: a Kali set and a Mandelbox slice.

## Testing

- Vitest: the relief's JSON, skins, the light's drag, Randomize, the variants, the fingerprints.
- `npm run test:alien` (a browser, against `dist-web`): every surface draws and differs, frame 0 and a
  loop's end match, tiles meet, export matches the screen, every channel and reflection does
  something, and looks from before match `BASE_WEB` pixel for pixel.
