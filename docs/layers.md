# Layer Forge and images: design spec

## Goal

A forge that stacks up to six layers, where the richness comes from how the layers act on
each other, not only from piling them up. A layer is a look from any forge or an image
Lumen didn't make: a photo, a scan, your own artwork. Images can also be Texture Forge's
picture, so a photo can be warped, embossed or blended directly.

Decided with Pat (2026-11-05):

- **Interaction: both.** Every layer has a blend mode and an opacity, and any layer can
  also have a job: Bend, Mask, Light or Recolor (and, since 2026-12-20, Material: `docs/alien.md`).
- **A stack with jobs**, not free wiring: order is the wiring, as with Photoshop's
  adjustment layers. (Rejected: any layer targeting any other, which needs pickers or
  wires and gives the ring hard-to-read results; and chaining forges through Texture
  Forge's picture, which limits each step to its modes and renders every step in full.)
- **The ring changes the mixing**, plus the own look of any layer marked "Ring can change
  this layer". Photos never change.
- **A forge layer's dials are edited in place**, in Layer Forge's panel, with the whole
  stack on screen. (A round trip into the layer's own forge can come later.)
- **An image goes anywhere a picture goes**: a layer, or Texture Forge's picture. Recent
  images are offered when adding one; there's no Images tab.
- **Up to 6 layers.** A layer can't be a Layer Forge look. Phones get Layer Forge too.

## What you see and do

### Layer Forge

- **Layer Forge** joins the forge tabs, after Fluid Lab (key 7, or 6 where Fluid Lab can't
  run). It opens on a two-layer example: Gradient Lab underneath, and Texture Forge in
  Soft light at 50% with a Flow bend, so the first visit is alive.
- **The Layers section**, at the top of the inspector (above the gradient), lists the
  stack top layer first. Each row has a thumbnail, the layer's name (the forge's name, a
  saved look's name or the image's file name), its mode and job ("Soft light · Bend"),
  and an eye that hides it. A hidden layer is off: it neither shows nor does its job.
  - Click a row to select it. Drag a row to reorder, or use the ↑ ↓ buttons beside the
    selected row. The newest layer is selected after an add.
  - Below the list, the selected layer's settings: **Blend** (mode), **Opacity**, **Job**
    and, with a job, **Strength** and the job's own setting; then **Position X**,
    **Position Y**, **Scale**, **Rotate** and **Edges** (Mirror, Repeat, Clear: what's
    past the layer's edges once it's moved or shrunk). Every dial has a lock.
  - For a forge layer: **Ring can change this layer** (off to start), and a folding
    **<Forge> dials** section with that forge's dials, which change the layer in place.
    Its gradient isn't editable here.
  - **Remove layer**.
- **+ Add** opens a menu: **Image…** (Open file…, and the 12 most recent images as
  thumbnails), then one item per forge, **Current look of <forge>**. Items that can't be
  added are greyed out with the reason in their title: the stack is full (6), or it would
  hold a second layer that depends on a stir.
- **On the main image**, dragging moves the selected layer and the wheel (or a pinch)
  scales it about the pointer. The hint says so.
- **From elsewhere**: the main image's right-click menu gains **Add to Layer Forge** (not in
  Layer Forge itself), and so does a saved look's ⋯ menu in the Library. Both switch to
  Layer Forge and add the look as the top layer, one undo step there; the sender isn't
  touched. A look sent from the Library keeps its name.
- A layer added on top of others comes in as **Soft light at 70%** with no job, so what's
  below stays visible; the first layer comes in Normal at 100%.
- Undo covers everything: an add, a remove, a reorder or a hide is one step; dial drags
  merge as they do elsewhere. Save, the Library, ★, ⬇ and PNG export up to 8K all work.

### Images

- **Ways in**: + Add → Image… in Layer Forge; **Open image…** in Texture Forge's Picture
  section (**Replace with image…** when it has a picture), which sets the picture in Warp;
  and dropping an image file on the window. A drop in Layer Forge adds a top layer; in
  Texture Forge it sets the picture (Warp); in other forges a small menu at the drop point
  offers **Add to Layer Forge** or Texture Forge's **Warp**, **Relief** and **Blend**.
- **Phones**: Open file… brings up the system picker (photo roll, camera, files).
- **What's read**: whatever the browser decodes: JPEG, PNG, WebP, AVIF, GIF (first frame),
  BMP. iPhones convert HEIC to JPEG when picking from Photos. A file that can't be read, or
  is over 100 MB, gets a note ("Lumen can't read that image" / "That image is over 100 MB")
  and nothing changes.
- **Size**: an image is kept as its file up to 8192 px on the long edge (4096 on phones).
  A bigger one is scaled down once, when it comes in (PNG stays PNG; anything else becomes
  JPEG at quality 0.92). The camera's rotation is respected.
- **Framing**: an image fills the frame, cropped to the Format (centered), like a forge's
  look fills it. Position, Scale, Rotate and Edges take it from there.
- **Missing images** (a look imported without its image, or storage cleared): the layer
  draws as a dim checkerboard, and its row says *Image missing*, with **Replace…** in
  place of the eye. Replacing keeps the layer's settings.
- **Where images live**: in the app, in an IndexedDB database of their own (`lumen-images`),
  separate from the Library's so older builds aren't affected. A look stores only a
  reference (id, name, size). The same file brought in twice is stored once.
- **Cleanup**: an image is kept while the session or any saved look uses it, or while it's
  among the 12 most recently used; others are deleted at the next start.
- **No storage** (IndexedDB unavailable): images work until the app closes, and the first
  one brought in says "Images won't be kept after you close Lumen".
- **The Library**: thumbnails as usual. **Export…** includes the images its looks use and
  says so ("Exported 8 looks · includes 3 images · 14 MB"); **Import** stores them. A file
  from an older build has none, and its looks import as usual.

### Phones

- Layer Forge has its chip. Phones have no dials (docs/mobile.md), so the More sheet gets a
  **Layers** section in Layer Forge: the list (thumbnail, name, mode · job) with ↑ ↓, the
  eye and ✕ on the selected row, and **Add image** (the system picker) and **Add look**
  (a choice of forges' current looks). Dragging the main image moves the selected layer
  and a pinch scales it. The ring and Randomize explore the rest.
- The More sheet's Picture section gains **Open image…** for Texture Forge.
- The Library's action sheet gains **Add to Layer Forge**.

## How layers combine

The stack is built bottom to top over the **Background** color (black to start; the ring
changes it). At each shown layer, its job first acts on what's below, then the layer is
blended on top by its mode and opacity (times its own alpha). At opacity 0 a layer only
does its job.

- **Blend modes**: Normal, Multiply, Screen, Overlay, Soft light, Difference, Add, Color.
  The formulas are the W3C compositing spec's (Add is the sum, clamped); Color takes the
  layer's hue and saturation with the luminosity below.
- **Bend** (setting: **Style**, Glass or Flow): every layer below is sampled at a
  displaced position. Glass pushes along the slope of this layer's brightness, like
  refraction; Flow turns brightness into a direction (two turns over the range), giving
  marbled swirls. Displacements add up, so a Bend above another Bend also bends the
  lower one's pattern and its bending. The scales are tuning constants set by eye.
- **Mask** (setting: **Shows**, Bright or Dark): the layer directly below shows only
  where this layer is bright (or dark); elsewhere the stack under that one shows through.
  Strength fades the mask in. On the bottom layer it does nothing.
- **Light** (setting: **Light from**, an angle): lights everything below as relief,
  using this layer's brightness as height, with a diffuse and a small specular term.
  Strength is the relief's height.
- **Recolor** (setting: **Shift**): runs the luminance of everything below through Layer
  Forge's gradient, shifted by Shift × this layer's brightness, mixed in by Strength.

## The ring and Randomize

- **The ring** mutates every shown layer's Blend, Opacity, Job, Strength, job setting,
  Position, Scale, Rotate and Edges, plus Background, the gradient and the seed, through
  the usual mutation code (locks, `when`). It never changes which layers are in the stack,
  their names, the eye, or "Ring can change this layer".
- **Swaps**: with probability 0.25 × strength², two neighbouring shown layers trade places,
  when neither has a locked dial.
- **Layers the ring may change** (forge layers with the box ticked, and never one that
  depends on a stir) have their own genome mutated as their forge's ring would, at 0.6 ×
  the tile's strength, with none of their own locks.
- **Randomize** rerolls the mixing (and the Background and gradient) and those layers'
  looks, through their forges' own Randomize. It keeps what's in the stack.

## How it works

### Sources

A **source** is a genome as JSON in a text param marked `source: true` (a new `ParamDef`
field). Texture Forge's `picture` and Layer Forge's six `l1`…`l6` are sources.
`src/engine/picture.ts` generalizes from one picture to a tree:

- `sourcesOf(g, effects)`: the parsed sources of g's non-empty source params.
- `stirSource(g, effects)` searches the tree (depth-first, at most `MAX_LAYERS` deep).
- `layers(g, effects)` is the deepest chain's length; `canSend` uses it as now.
- `imageIds(json)`: every image id in a genome's JSON, at any nesting depth (ids look like
  `img-…` and are found by a regular expression, which sees through escaped quotes).

### Images as an effect

An image is drawn by a hidden effect, `image` (`src/effects/image.ts`). It's in `EFFECTS`,
so sources, the renderer, the Library and pictures resolve it, but not in `EFFECT_LIST`,
which every place that means "the forges" uses (tabs, keys, the Library's known forges,
session loading, the reducer's `effect` action). Its genome:
`{ effect: "image", params: { image: "img-…", name: "beach.jpg", w: 4032, h: 3024 }, gradient, seed: 0 }`.

- Its `textures` hook asks `GpuInfo.image(id, res)` for the image cover-cropped to `res`'s
  aspect at the picture size for `res`. Its `uniforms` hook passes `GpuInfo.imageState(id)`
  (0 loading, 1 ready, 2 missing). Variant `IMAGE` samples the texture (with its alpha);
  without it, the shader draws transparent while loading and a dim checkerboard when
  missing.
- The renderer loads image files through a loader set by the app
  (`setImageLoader(id => Promise<Blob | null>)`), so the engine doesn't import storage.
  Decoding uses `createImageBitmap(blob, sx, sy, sw, sh, { resizeWidth, resizeHeight,
  resizeQuality: "high" })` (through a canvas where resizing isn't supported). Decoded
  textures are cached by id and size with the pictures. Each finished load or failure
  bumps `imageGen`, which is part of the key of every picture whose tree holds an image,
  and calls the `onImages` listeners; `GenomeCanvas` listens and redraws.
- `Renderer.imagesReady(g, res)` resolves once every image in g's tree is decoded for a
  draw of size res. Thumbnails (`renderThumb`) await it at their size and `renderTiled`
  at the export's.

### The image store

`src/images/store.ts`: database `lumen-images` v1, store `images` (keyPath `id`):
`{ id, blob, name, type, w, h, used }`. It never rejects; where IndexedDB can't open it's
a memory store. `src/images/importImage.ts` turns a `File` into a stored image and its
image genome: size check, decode (which also reads w and h, rotation applied), the cap and
re-encode, and the id: `img-` + the first 32 hex digits of the SHA-256 of the stored
bytes (`img-` + `newId()` where `crypto.subtle` is missing, on plain-http phones). Adding
an image as a layer or picture touches its `used`. `src/images/images.ts` holds the pure
parts: the cap and crop arithmetic, `imageIds`, and `toDelete(images, referenced, keep=12)`
for cleanup, which runs once the Library has loaded.

### Pictures in the renderer

- **Live picture sizes come in three tiers** by the draw's long edge: 256 px (up to 192),
  512 (up to 384), 1024 (otherwise; still at the draw's aspect, short edge rounded to 16).
  Ring tiles then get small pictures of their own, which keeps a stack whose layers the
  ring changes affordable. The main view's pictures are unchanged.
- **Live pictures are kept within 96 MB** (counting mipmaps), least recently used dropped,
  instead of 6 of them.
- **Exports** prepare every picture in the tree, innermost first, as now for the chain.
  If an export's pictures would pass 1 GB, every picture is drawn smaller by one factor to
  fit (and comes out softer); the Export panel says "Layers are drawn at N px to fit in
  GPU memory" when that will happen.

### The Layer Forge effect

`src/effects/layers.ts`. Params, for each slot k = 1…6 (slots are always packed from 1;
`group: "layer<k>"`; all but the source apply only `when` the slot is filled and shown):

| key | kind | notes |
| --- | --- | --- |
| `l<k>` | text, `source`, `keep` | the layer's genome as JSON, `""` for an empty slot |
| `l<k>Name` | text, `keep` | shown in the list |
| `l<k>Show` | choice Hidden/Shown, `keep` | the eye |
| `l<k>Drift` | choice Off/On, `keep` | Ring can change this layer |
| `l<k>Mode` | choice of the 8 modes | default Normal |
| `l<k>Opacity` | range 0–1 | default 1 |
| `l<k>Job` | choice None/Bend/Mask/Light/Recolor/Material (its dials are in `docs/alien.md`) | default None |
| `l<k>Strength` | range 0–1, default 0.5 | with a job |
| `l<k>Style` | choice Glass/Flow | Bend |
| `l<k>Shows` | choice Bright/Dark | Mask |
| `l<k>LightFrom` | range 0–360, default 135 | Light |
| `l<k>Shift` | range 0–1, default 0.3 | Recolor |
| `l<k>X`, `l<k>Y` | range −1–1, default 0 | in heights |
| `l<k>Scale` | range 0.25–4, default 1 | |
| `l<k>Rotate` | range −180–180, default 0 | degrees |
| `l<k>Edges` | choice Mirror/Repeat/Clear | default Mirror |

Plus `bg`, a color (default black). The gradient is Recolor's.

- **Textures**: `uL1`…`uLn`, each the slot's picture from `GpuInfo.picture` (a 1×1
  transparent texture while it can't be made yet). The variant is `LAYERS n`, the count
  of filled slots, so the shader has exactly n slots.
- **The shader** is generated in TypeScript as straight-line code per slot (no loops, no
  sampler indexing; every branch is on uniforms). A top-down pass works out each layer's
  sampling position (its transform applied to the pixel plus the displacement of the
  Bends above it) and samples it (with explicit gradients from the undisplaced position,
  so mipmaps don't break at Bend edges or wraps), plus the 4 extra samples Glass and Light
  need. A bottom-up pass composites as described above.
- `src/engine/layers.ts` holds the pure stack helpers: `stack(g)` (the filled slots),
  `addLayer(g, source, name, effects)` (null with a reason when full, a Layer Forge look,
  or a second stir), `removeLayer`, `moveLayer`, and the defaults for a new layer.
- **Mutation hooks**: `EffectDef.mutateMore?(g, strength, locked, effects)` and
  `randomizeMore?(g, locked, effects)`, called by `mutate` and `randomize` after the
  generic pass; `MutateOptions` gains `effects`. Layer Forge's do the swaps and the drift.
- **Nav**: `Nav.pan` and `Nav.zoom` take an optional context `{ layer }`; `MainImage` takes
  `navContext`. Layer Forge's nav moves and scales that layer.

### The app

- `useLumen`: `selectedLayer` (UI state, not saved; the top layer after a change of stack),
  `addLayer(source, name)` (switches to Layer Forge first when sent from elsewhere),
  `removeLayer`, `moveLayer`, `setLayerShown`, `replaceLayerImage`, `addImage(file,
  where)`, `recentImages`, and the Texture Forge picture from an image.
- `platform.ts`: `openImageFile()` through a file input (no file-system scope needed, in
  Tauri too). `tauri.conf.json` sets `dragDropEnabled: false` so drops reach the page.
- Components: `LayersSection` and `AddLayerMenu` (new); `PictureMenu`, `PictureSection`,
  `LookMenu`, `DesktopLayout` (inspector, drop), `MainImage`, `GenomeCanvas`, and the phone
  `MoreSheet` change.
- Library files gain an optional `images` map `{ [id]: { name, type, w, h, data } }`
  (data URLs); `version` stays 2.

## Errors and limits

- **A layer that can't be read** (bad JSON, an effect this build doesn't know) is drawn as
  nothing and listed as "Can't be read", with Remove. A Layer Forge source in a hand-edited
  file is treated the same.
- **A picture that can't be made** draws its layer transparent (logged once), as for
  Texture Forge.
- **One stir per stack**: the live simulation can show one stir, so a second layer that
  depends on a stir can't be added.
- **Depth**: pictures nest up to `MAX_LAYERS` (3) levels; Layer Forge's layers are one
  level. Layer Forge can be Texture Forge's picture.
- **Memory**: 6 layers cost about 34 MB live at 1024 px. An 8K export of 6 layers would
  need about 2 GB of pictures, so it's drawn smaller (above).
- **Lost context**: as for everything else, no restore.
- **Older builds** ignore `lumen-images`, show Library Layer Forge looks as unknown (kept,
  hidden), and Texture Forge looks holding an image as "can't be read".

## Testing

- **Vitest**: the stack helpers (add packs and caps, refuses Layer Forge and a second stir;
  remove and move keep slots packed); mutation (sources, names, eyes and drift boxes never
  change; drift mutates only marked forge layers; swaps respect locks; Randomize keeps the
  stack); `sourcesOf`, `stirSource` through layers, `imageIds` through nested JSON; the cap,
  crop and tier arithmetic; `toDelete`; Library files with images round-trip.
- **No change to existing looks**: `BASE_WEB=<0.2.0 build> npm run test:picture` and
  `desktop-baseline compare` (the only DOM change is the new forge tab and the Layers
  section's absence elsewhere).
- **`npm run test:layers`** (headless Edge against `dist-web`):
  - the default stack renders, with a thumbnail per row;
  - adding an image (a PNG made in the test) through the file input and by a drop;
  - each job changes the image from None, and a full-strength Mask over a black layer
    shows the stack under the masked layer; Bend shifts pixels; reorder and the eye change
    the image; Remove; undo;
  - ring tiles render and keep the stack; a drifting layer's source differs between tiles;
    a non-drifting layer's never does; Randomize keeps the stack;
  - dragging the main image moves the selected layer;
  - a reload restores the stack and its image; Library save and open; a library export
    carries the image and imports into a fresh profile;
  - a missing image shows the checkerboard and "Image missing", and Replace… fixes it;
  - Texture Forge's Open image… sets the picture in Warp;
  - a 2K export has the right size and no blank tiles;
  - phone: the More sheet's Layers section adds an image and reorders;
  - no console errors.
- `npm test`, `npm run smoke`, `npm run test:phone`, `npm run test:fluid`,
  `npm run test:picture` and `npm run test:library` still pass.

## Build order

1. Sources as a tree, the picture tiers and memory budget.
2. Images: the image effect, store, import, renderer loading, redraws, thumbnails.
3. Images in Texture Forge: Open image…, drops, the phone's Open image….
4. Images in the Library: export, import, cleanup.
5. Layer Forge: the effect, its shader, the stack helpers and the mutation hooks.
6. The desktop Layers section, + Add, nav, Add to Layer Forge from menus.
7. Phones.
8. Export budget, docs, and the full test pass.
