# Pictures in Texture Forge: design spec

## Goal

Take the picture on the main image, in any effect, and open it in Texture Forge, which
warps it, lights it as relief, or blends its own pattern with it. Fluid Lab is the case
that started it: stir something, then carry the result into Texture Forge and keep
exploring it through the ring.

Decided with Pat (2026-10-28 and 29):

- A **right-click menu** on the main image chooses what to do with the picture: Warp,
  Relief or Blend in Texture Forge. **Stir in Fluid Lab** (Texture Forge's look as Fluid
  Lab's dye) joins the menu with Fluid Lab phase 4, which already plans it.
- **Any effect can send a picture; only Texture Forge accepts one.** The plumbing is
  general, so photos ("Open image" on the roadmap) and other effects that accept a picture
  can come later.
- **The picture is carried as a recipe**, the source's full genome, and redrawn into a
  texture at the size each use needs. It stays sharp at 8K, presets stay small, and it
  survives a reload. (Rejected: a pixel snapshot, soft at 8K and too big for
  localStorage; and fusing the two effects' shaders, which Relief would make several
  times as costly per pixel.)

## What you see and do

- **Right-click the main image** (desktop): a small menu, **Open in Texture Forge**, with
  **Warp**, **Relief** and **Blend**. A right-click doesn't stir Fluid Lab or pan the
  picture. Escape, a click elsewhere or a change of effect closes the menu.
- **Landing.** The app switches to Texture Forge, which keeps its current dials and gains
  the picture in the chosen mode. That's one undo step in Texture Forge, so Ctrl+Z there
  takes the picture out again. The source effect isn't touched. The picture is a copy:
  stirring Fluid Lab afterwards doesn't change it.
- **The three modes.** In all three the picture is first pushed through Texture Forge's
  warp field, by Warp and Second warp, scaled by a new **Distortion** dial. At Distortion
  0 (or Warp and Second warp 0) it's undistorted.
  - **Warp**: the picture in its own colors, distorted. Relief lights it with the noise's
    height, as if it were printed on the textured surface.
  - **Relief**: the picture's brightness becomes the height, lit by Relief. **Colors**:
    Gradient (recolored through Contrast, Color cycles and Color phase) or Picture (its
    own colors, embossed). **Grain** presses Texture Forge's pattern into the surface.
  - **Blend**: Texture Forge's pattern, colored and lit as usual, laid over the picture by
    **Blend** (Overlay, Multiply, Screen, Soft light) at **Amount**.
- **The panel.** A **Picture** section at the top of Texture Forge's panel: a thumbnail of
  the source with its effect's name, the Warp / Relief / Blend switch, the dials of that
  mode, and **Remove picture**. Dials that the mode doesn't use (Contrast, Color cycles,
  Color phase and Edges in Warp, or in Relief with Picture colors) are hidden.
- **Moving around.** The picture stays framed as sent. Drag and the wheel move and zoom the
  noise, and so the warp field, not the picture. Endless zoom keeps working.
- **The ring and Randomize** change Texture Forge's dials, the gradient and the mode's
  dials, never the picture or the mode, and never a dial the mode hides.
- **Saving and export**: the Library, ★, ⬇ and PNG up to 8K all work. A preset stores the
  recipe.
- **Layers.** Texture Forge with a picture can send its own picture again, up to three
  layers deep; past that the menu items are greyed out with the reason.
- **Phones** have no right-click: the More sheet gets a **Picture** section with the same
  three buttons, and in Texture Forge with a picture, the mode switch and Remove picture.

## How it works

### The genome

Texture Forge gains these params:

| key | kind | notes |
| --- | --- | --- |
| `picture` | text | the source genome as JSON, or `""` for none |
| `picMode` | choice: Warp, Relief, Blend | kept (see below) |
| `distort` | range 0–2, default 1 | Distortion |
| `picColors` | choice: Gradient, Picture | Relief only |
| `grain` | range 0–1, default 0.25 | Relief only |
| `blend` | choice: Overlay, Multiply, Screen, Soft light | Blend only |
| `amount` | range 0–1, default 0.6 | Blend only |

Three new `ParamDef` fields, generic and usable by any effect:

- `keep: true`: part of the input, not the look. Mutation and Randomize leave it alone, and
  it has no lock. (`picture`, `picMode`.)
- `when(params)`: the param applies only when this holds. Otherwise it's hidden in the
  panel and neither mutated nor randomized. (All the picture dials; Texture Forge's color
  dials in Warp mode or Relief with Picture colors.)
- `group: "picture"`: shown in the Picture section, not the main param list.

An old session or preset without these params loads with no picture. A build from before
this feature keeps the unknown params and shows plain Texture Forge.

### Sending

`useLumen.sendPicture(mode)` switches to Texture Forge and sets its genome to the current
one with `picture` = the current main genome as JSON and `picMode` = mode: one `set`, so
one undo step, in Texture Forge's history. `src/engine/picture.ts` holds the pure helpers:
`sourceOf(g)` (the parsed source, memoized by string; null if empty or corrupt),
`layers(g)` (how many pictures are nested), `stirSource(g)` (the genome of an effect that
stirs inside the chain, if any), `withPicture(target, source, mode)`, and `MAX_LAYERS = 3`.

### Drawing the picture

The picture is the source genome drawn into an offscreen RGBA8 texture, framed exactly as
the source frames itself at that aspect, with mipmaps and `MIRRORED_REPEAT` edges (so a
warp that reaches past an edge sees a mirror image, seamlessly).

- `GpuInfo.picture(source, res)` returns that texture for a draw of size `res`. The
  `textures` hook gains `res` (the full image size of the draw) so Texture Forge can ask.
- **Size.** For a live draw (`res` at most one 1024-px tile: the main view, ring tiles,
  thumbnails) the picture is 1024 px on its long edge at `res`'s aspect rounded to two
  decimals, so the main view and all 12 tiles share one texture. For an export it's the
  export's own size, capped at `MAX_TEXTURE_SIZE`.
- **Cache.** Keyed by the source JSON and the size, plus the flow's generation when the
  chain contains an effect that stirs. The renderer counts generations through
  `FluidHost.onChange`. Up to 6 live pictures are kept, least recently used dropped and
  deleted; export-size pictures are deleted when the export ends.
- **Rendering it.** `draw()` gains a viewport origin, so a picture is drawn into its
  framebuffer tile by tile (1024 px) through the same code path as everything else. The
  renderer restores the framebuffer bound before, so pictures nest: a draw's textures are
  worked out before its viewport is set, and the shared gradient texture is re-uploaded
  after them when the keys differ.
- **Exports** prepare their pictures first, innermost layer first, tile by tile with
  `gl.finish()` and a frame between tiles, counted in the progress bar, so no single GPU
  submission is long and the UI stays alive. Then the tiles render as today and find the
  picture in the cache.

### Fluid Lab as a source

The one live simulation draws Fluid Lab, so it has to hold the source's stir when Texture
Forge shows one. The main image's `sync` targets `effect.stirs ? genome : stirSource(genome)`
(stir, material and the Format's aspect, as now), and the main view and ring redraw on the
flow's changes whenever the chain stirs (`useFlowVersion`). Switching back to Fluid Lab
targets its own genome again; the host's snapshots make the shared start of the two logs
free. `renderTiled` waits for the flow to settle and holds it whenever the chain stirs,
not only when the effect itself does.

### The shader

Texture Forge's fragment source with no picture stays as it is today. A new
`EffectDef.variant(g, textures)`, asked after the `textures` hook has run, returns
`"PICTURE"` when the hook bound a picture; `buildFragment` then adds `#define PICTURE` after
`#version`, and programs are cached per effect and variant. A picture that couldn't be made
therefore draws the plain shader, not a black one.

Under `PICTURE`:

- `height()` also returns its warp displacement, `4 (warp·q + warp2·r)` in texture units, the
  same field that bends the noise. It's turned back into image uv through the inverse of
  main()'s rotation, stretch and scale, and times Distortion (with a tuning constant set by
  eye).
- Each of the (1 or 3) height samples also samples the picture at its warped uv, so Relief
  gets the picture's brightness a pixel away for its normal.
- Warp: the picture's color, lit by the noise's height. Relief: height = luminance +
  grain·(noise − 0.5), colored by the gradient or the picture, lit by that height. Blend:
  the classic colored and lit pattern laid over the picture by the blend formula, mixed in
  by Amount (0 is the bare picture).
- Mode and options are uniforms (`u_picMode` and friends); one variant, not one per mode.

### Pieces

- `src/engine/types.ts`: `keep`, `when` and `group` on params; `variant(g, textures)` on
  effects; `res` for `textures`; `picture` on `GpuInfo`.
- `src/engine/picture.ts` (new): the chain helpers and the live picture size.
- `src/engine/glsl.ts`: `buildFragment(effect, variant)`.
- `src/engine/renderer.ts`: variant programs, the viewport origin, the picture cache and
  renderer, export preparation, and the stirring-chain wait.
- `src/engine/mutate.ts`: `keep` and `when`.
- `src/effects/textures.ts`: the params, the variant, the `textures` hook and the shader.
- `src/useLumen.ts`: `sendPicture`; `removePicture`.
- `src/components/PictureMenu.tsx` (new), `PictureSection.tsx` (new); changes to
  `MainImage`, `ParamPanel`, `Stage`, `DesktopLayout` and `phone/MoreSheet`.
- `scripts/picture-tests.mjs` (new), as `npm run test:picture`; `src/testHook.ts` gains
  `pictures()`, the sizes of the pictures the renderer holds (from `Renderer.heldPictures`).

## Errors and limits

- **A picture that can't be read** (bad JSON, an effect this build doesn't know, such as a
  newer build's, or a gradient that isn't numbers) draws plain Texture Forge. The Picture
  section says so and offers Remove picture (on a phone, the More sheet does). Until it's
  removed the mode's hiding of the gradient dials still applies.
- **A picture that can't be made** (the texture or framebuffer fails, say out of GPU
  memory) is logged once, and the draw shows plain Texture Forge rather than a black
  picture. An export that can't make its picture fails with a message suggesting a smaller
  size, rather than writing a wrong file.
- **Past `MAX_TEXTURE_SIZE`** (16384 on most desktops, 4096 or 8192 on many phones) an
  export's picture is capped and comes out softer than the rest.
- **Memory.** An 8K export holds its picture (about 360 MB with mipmaps) per layer during
  the export. Live pictures cost about 4 MB each.
- **Fluid Lab sources and the one simulation.** Lineage thumbnails and ring tiles whose
  Fluid Lab source differs from the center's draw through the center's flow, as Fluid
  Lab's own tiles do today; phase 3's flow cache fixes both. Each switch between Fluid Lab
  and a Texture Forge holding a different stir replays a stir.
- **Lost context**: pictures go with everything else (no restore, as for every effect).
- **No zoom into the picture.** It's a finite picture framed as sent; zooming moves the
  noise.

## Testing

- **Vitest**: `keep` and `when` in mutation and Randomize; the chain helpers (corrupt JSON,
  layers, the stirring genome inside a chain, `withPicture`); the live picture size.
- **No change to existing looks**: Texture Forge's look without a picture (default, every
  style, relief on and off, zoomed) renders the same pixels as the build before this
  feature. `desktop-baseline compare` passes.
- **`npm run test:picture`** (headless Edge against `dist-web`):
  - right-click opens the menu; a right-drag doesn't pan or stir;
  - Warp from a stirred Fluid Lab lands in Texture Forge with that genome as the picture,
    leaves Fluid Lab's genome alone, and one Ctrl+Z removes it;
  - with Distortion 0 and Relief 0, Warp shows the source's picture (to within resampling);
  - Relief and Blend differ from Warp and from each other; the panel switch changes mode;
  - the ring's 12 tiles render, and a picked tile, Randomize, and Mutate again keep the
    picture and the mode;
  - Remove picture gives back the plain look, pixel for pixel;
  - a reload restores the picture (exactly for a non-stirring source);
  - a 2K export has the right size and no blank tiles;
  - a picture of a picture works, and at three layers the menu items are disabled;
  - on a phone, the More sheet sends a picture;
  - no console errors.
- `npm test`, `npm run smoke`, `npm run test:phone` and `npm run test:fluid` still pass.
