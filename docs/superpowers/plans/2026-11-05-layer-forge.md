# Layer Forge and Images Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A seventh forge that stacks up to six layers (forge looks or imported images) which bend, mask, light and recolor each other, plus imported images as Texture Forge pictures.

**Architecture:** Sources become a tree (any param marked `source` holds a genome as JSON). An imported image is a hidden `image` effect, so pictures, the Library and exports handle it through the existing picture machinery; files live in a separate IndexedDB database. Layer Forge is an ordinary `EffectDef` with six packed slots of params and a fragment shader generated as straight-line code per slot; mutation hooks add swaps and drifting layers.

**Tech Stack:** TypeScript, React 18, WebGL2 (GLSL ES 3.00), IndexedDB, Vitest, Playwright with headless Edge, Tauri v2.

**Spec:** `docs/layers.md`

## Global Constraints

- Branch `layer-forge` (from main at 0.2.0). Don't push, merge or publish without Pat.
- Existing looks render identically: `BASE_WEB=<0.2.0 dist-web> npm run test:picture` passes; `desktop-baseline compare` differs only by the new forge tab and Layer Forge's own panel. Save the baseline and a copy of the 0.2.0 `dist-web/index.html` before Task 1.
- Anything Vitest imports must not import `src/device.ts`.
- Shader loops: none in Layer Forge's shader (straight-line per slot); bounded by run-time values elsewhere.
- Working files are CRLF; normalize `\r\n` in scripted multi-line edits.
- Ids: Layer Forge `layers` ("Layer Forge", blurb "Stack looks and images that bend, mask, light and recolor each other"); the hidden image effect `image`.
- `MAX_STACK = 6`. Modes in order: Normal, Multiply, Screen, Overlay, Soft light, Difference, Add, Color. Jobs: None, Bend, Mask, Light, Recolor. Bend styles Glass, Flow; Mask Shows Bright, Dark; Edges Mirror, Repeat, Clear; Show Hidden, Shown; Drift Off, On.
- Slot keys `l<k>`, `l<k>Name`, `l<k>Show`, `l<k>Drift`, `l<k>Mode`, `l<k>Opacity`, `l<k>Job`, `l<k>Strength`, `l<k>Style`, `l<k>Shows`, `l<k>LightFrom`, `l<k>Shift`, `l<k>X`, `l<k>Y`, `l<k>Scale`, `l<k>Rotate`, `l<k>Edges`; ranges and defaults as in the spec's table; plus `bg` (color, black).
- New layers: the first Normal at 1; later ones Soft light (4) at 0.7, no job. Default genome: l1 Gradient Lab's default (Normal, 1); l2 Texture Forge's default (Soft light, 0.5, Bend, Flow, Strength 0.5).
- Ring: swap probability 0.25 × strength², never with a locked dial in either layer; drift at 0.6 × strength; drift never for a layer that depends on a stir.
- Picture sizes: live edge 1024 by default, 512 for ring tiles, 256 for panel thumbnails; live pictures kept within 96 MB (w·h·4·4/3 bytes each); exports within 1 GB.
- Images: ids `img-` + 32 hex digits of SHA-256 (`img-` + `newId()` without `crypto.subtle`); cap 8192 (4096 on phones); re-encode PNG→PNG, else JPEG 0.92; files over 100 MB refused; 12 recent; database `lumen-images` v1, store `images`, keyPath `id`.
- Copy: "Lumen can't read that image" · "That image is over 100 MB" · "Images won't be kept after you close Lumen" · "Image missing" · "Replace…" · "Can't be read" · "Add to Layer Forge" · "Open image…" · "Replace with image…" · "Ring can change this layer" · "+ Add" · "Image…" · "Open file…" · "Current look of <forge>" · "Remove layer" · "Layer Forge holds 6 layers at most" · "Only one layer can hold a stir" · "A Layer Forge look can't be a layer" · hint "Drag to move the selected layer · scroll to scale it" · "Layers are drawn at N px to fit in GPU memory" · export note "Exported N" + " · includes M images · X MB" when it has images.

## Review Focus

1. An image still decoding when a look is saved, a thumbnail drawn or an export started: the result shows the image, never transparent or a checkerboard. (Task 4 and Task 8 tests.)
2. The selected layer after a remove, an undo or an adopted tile that shrinks or reorders the stack: selection stays on an existing layer, and a drag never writes to an empty slot. (Task 6 test.)
3. Cleanup when an image is referenced only deep inside a saved look (a Texture Forge picture inside a Layer Forge layer): it's kept. (Task 4 test.)
4. Dropping a non-image or several files: a non-image gives the note and changes nothing; in Layer Forge each image becomes a layer up to 6; elsewhere the first image is used. (Tasks 3 and 6.)
5. A Library export when one of its images is missing from storage: it still exports, leaves that image out and counts only what's included. (Task 4 test.)

---

### Task 1: Sources as a tree, picture edges and the live budget

**Files:**
- Modify: `src/engine/types.ts`, `src/engine/picture.ts`, `src/effects/textures.ts` (`picture` gets `source: true`), `src/engine/renderer.ts`, `src/components/GenomeCanvas.tsx`, `src/components/Stage.tsx`
- Test: `src/engine/picture.test.ts`

**Interfaces:**
- Produces: `ParamCommon.source?: boolean`; `sourceKeys(effect: EffectDef): string[]`; `sourcesOf(g: Genome, effects): { key: string; json: string; genome: Genome }[]` (non-empty, readable, in param order); `stirSource` and `layers` over the whole tree (`layers` = deepest branch); `imageIds(json: string): string[]` (unique, `/img-[0-9a-z]+(?:-[0-9a-z]+)*/g`); `pictureSize(res, maxTexture, liveEdge = 1024)`; `Renderer.renderTo(target, g, liveEdge = 1024)`; `GenomeCanvas` prop `pictureEdge?: number`; renderer's export preparation walks the tree (`pictureTree`), not a chain.

- [ ] **Step 1: Write the failing tests** in `picture.test.ts`, with a fake effect holding two source params `a` and `b`:
  - `sourcesOf reads every source param in order` → keys `["a", "b"]`; an empty or unreadable one is left out.
  - `stirSource finds a stirrer in any branch` → `a` plain, `b` stirrer → the stirrer.
  - `layers is the deepest branch` → `a` = nested(2), `b` plain → 3.
  - `imageIds finds ids at any depth, once` → an image genome `{effect:"image",params:{image:"img-abc123"}}` as JSON inside a picture inside `a`, and again in `b` → `["img-abc123"]`.
  - `pictureSize uses the live edge it's given` → `([377,212],16384,512)` → `[512,288]`; `([150,150],16384,256)` → `[256,256]`. The existing 1024 and export cases stay.
- [ ] **Step 2: Run** `npx vitest run src/engine/picture.test.ts`. Expected: FAIL (no `sourcesOf`, `imageIds`; `pictureSize` ignores the edge).
- [ ] **Step 3: Implement** in `picture.ts`; `renderer.ts` keeps `liveEdge` for the draw in progress (pictures drawn inside inherit it), replaces `LIVE_PICTURES` with a 96 MB byte budget (LRU, live pictures only), and builds `pictureTree(g, res)` from `sourcesOf` at each level for `renderTiled`. `Stage` tiles pass `pictureEdge={512}`; `PictureSection`'s thumbnail passes 256.
- [ ] **Step 4: Run** `npm test`, then `npm run build:web && npm run test:picture && npm run smoke`. Expected: all pass.
- [ ] **Step 5: Commit** "Read pictures as a tree of sources, and size live pictures by where they're shown".

### Task 2: Images as a hidden effect, their store and the renderer's loading

**Files:**
- Create: `src/effects/image.ts`, `src/images/images.ts`, `src/images/store.ts`, `src/images/importImage.ts`, `src/images/useImages.ts`, `src/components/useImagesVersion.ts`
- Modify: `src/effects/index.ts` (`EFFECTS` gains `image`, `EFFECT_LIST` doesn't), `src/state.ts` (session loading and the `effect` action use `EFFECT_LIST`), `src/library/useLibrary.ts` (`KNOWN` from `EFFECT_LIST`), `src/engine/types.ts`, `src/engine/renderer.ts`, `src/components/GenomeCanvas.tsx`, `src/library/thumbnail.ts`, `src/useLumen.ts`, `src/testHook.ts`
- Test: `src/images/images.test.ts`, `src/images/store.test.ts`, `src/state.test.ts`

**Interfaces:**
- Consumes: Task 1's `imageIds`, `pictureSize(…, liveEdge)`, `pictureTree`.
- Produces:
  - `images.ts`: `MAX_FILE = 100 * 1024 * 1024`, `RECENT = 12`, `capEdge(phone: boolean): number`, `fitWithin(w, h, cap): [number, number]`, `coverCrop(w, h, aspect): { sx; sy; sw; sh }`, `toDelete(images: { id: string; used: number }[], referenced: Set<string>, keep = RECENT): string[]`, `referencedIds(genomes: Genome[]): Set<string>`, `imageGenome({ id, name, w, h }): Genome` (black-to-white gradient, seed 0), `IMAGE_NOTES = { unreadable, tooBig, notKept }`.
  - `store.ts`: `StoredImage { id; blob: Blob; name; type; w; h; used }`, `ImageStore { persistent; get(id); put(img); list(); touch(id, at); remove(id) }`, `memoryImageStore()`, `openImages(idb?)` (never rejects), `IMAGES_DB = "lumen-images"`.
  - `importImage(file: File, store: ImageStore, cap: number): Promise<{ genome: Genome; image: StoredImage } | { error: string }>`.
  - `GpuInfo.image(id, res): WebGLTexture | null`, `GpuInfo.imageState(id): 0 | 1 | 2` (loading, ready, missing), `GpuInfo.blank: WebGLTexture` (1×1 transparent).
  - `Renderer.setImageLoader(fn: (id: string) => Promise<Blob | null>)`, `onImages(cb): () => void`, `imagesReady(g, res, liveEdge?): Promise<void>`, `heldImages: [number, number][]`.
  - `useImages()` as `lumen.images`: `{ persistent; recent: StoredImage[]; add(file): Promise<{ genome } | { error }>; touch(id); get(id); put(img); cleanup(referenced: Set<string>) }`; it registers the renderer's loader.
  - `useImagesVersion(): number`, used by `GenomeCanvas` to redraw when images arrive.
  - `window.__lumenTest.images()`: `heldImages`.

- [ ] **Step 1: Write the failing tests:**
  - `fitWithin`: `(9000,3000,8192)` → `[8192,2731]`; `(800,600,8192)` → `[800,600]`.
  - `coverCrop`: `(4000,3000,1)` → `{sx:500,sy:0,sw:3000,sh:3000}`; `(3000,4000,16/9)` → `{sx:0,sy:1156,sw:3000,sh:1688}`.
  - `toDelete` keeps referenced ids and the 12 most recently used: 15 unreferenced with `used` 1…15 plus one referenced with `used` 0 → deletes the three with `used` 1, 2, 3.
  - `referencedIds` finds an id inside a Texture Forge picture inside a layer's JSON.
  - `imageGenome` → `effect: "image"`, params `image`, `name`, `w`, `h`.
  - `memoryImageStore` puts, gets, touches (updates `used`), lists and removes; `openImages()` without IndexedDB → `persistent: false`.
  - `state.test.ts`: `the reducer won't switch to the hidden image effect` → `reducer(initialState(), { type: "effect", id: "image" }).effectId` stays the first forge.
- [ ] **Step 2: Run** `npm test`. Expected: FAIL (modules missing; the reducer accepts `image`).
- [ ] **Step 3: Implement.** The image effect's `uniforms` gives `uState` from `imageState`; `textures` binds `uImage` from `gpu.image(id, res)`; variant `IMAGE` samples it at `fragUv()` with alpha; otherwise the shader draws transparent (`uState` 0 or 1) or a dim checkerboard (2). The renderer decodes with `createImageBitmap(blob, sx, sy, sw, sh, { resizeWidth, resizeHeight, resizeQuality: "high" })` (a canvas where that throws), uploads with mipmaps and `CLAMP_TO_EDGE`, caches by id and size within the live budget, bumps `imageGen` (part of the picture key whenever `imageIds` of the source is non-empty) and calls listeners. `imagesReady` walks `pictureTree` and awaits the decode of every image node at `pictureSize(node.size, …)`. `renderThumb` awaits `imagesReady(g, [256, 256], 512)` and renders with live edge 512. `renderTiled` awaits `imagesReady(g, [W, H])` first.
- [ ] **Step 4: Run** `npm test`, `npm run build:web && npm run smoke && npm run test:picture`. Expected: all pass.
- [ ] **Step 5: Commit** "Draw imported images through a hidden image effect, kept in their own database".

### Task 3: Images in Texture Forge, drops, and the browser test script

**Files:**
- Create: `src/components/DropMenu.tsx`, `scripts/layer-tests.mjs`, `scripts/images-db.mjs` (reads `lumen-images` without creating it, like `looks-db.mjs`)
- Modify: `src/platform.ts`, `src/useLumen.ts`, `src/components/PictureSection.tsx`, `src/components/DesktopLayout.tsx`, `src/components/phone/MoreSheet.tsx`, `src-tauri/tauri.conf.json` (`"dragDropEnabled": false` on the window), `package.json` (`"test:layers": "node scripts/layer-tests.mjs"`), `src/styles.css`

**Interfaces:**
- Consumes: Task 2's `lumen.images.add`, `imageGenome`, `withPicture`.
- Produces: `openImageFile(): Promise<File | null>` (a file input, `accept="image/*"`, everywhere); `lumen.addImage(file: File, to: "layer" | "picture", mode = 0): Promise<string | null>` (the note to show, or null; `"layer"` arrives in Task 6); `lumen.note` and `lumen.setNote(text)` (the desktop toast shows `library.error || note`, 4 s); `DropMenu { x; y; items: { label: string; disabled?: string; run: () => void }[]; onClose }`.

- [ ] **Step 1: Write the failing browser checks** in `layer-tests.mjs` (structure as `library-tests.mjs`: `ONLY` sections, `check`, `desktop()`, a phone context like `phone-tests.mjs`). A `png(page, w, h)` helper makes a PNG in the page: left half red, right half blue. Section `texture`:
  - Texture Forge's Picture section has **Open image…**; choosing `test.png` (300×200) through the file chooser sets `picture` to an image genome (`name` "test.png", `w` 300, `h` 200) with `picMode` 0, and the section says "From test.png".
  - With Distortion 0 and Relief 0, the main image has a red pixel (r > 200, b < 60) and a blue one.
  - `lumen-images` holds one image; a reload restores the picture and the colors.
  - Dropping the PNG on the window in Texture Forge sets the picture; dropping a `.txt` shows "Lumen can't read that image" and changes nothing.
  - A drop in Gradient Lab opens a menu with Warp, Relief and Blend; Relief lands in Texture Forge with `picMode` 1.
  - A session whose picture names an unknown image id: the section says "Image missing" with **Replace with image…**, and no console errors.
  - Phone: the More sheet's **Open image…** in Texture Forge sets the picture.
- [ ] **Step 2: Run** `npm run build:web && npm run test:layers`. Expected: FAIL (no Open image…).
- [ ] **Step 3: Implement.** Drops: `dragover` prevents the default only when the drag carries files; `drop` takes image files (by `type` starting `image/`, else the note). In Texture Forge the first image becomes the picture (Warp); elsewhere (not Layer Forge) `DropMenu` at the drop point offers Warp, Relief, Blend.
- [ ] **Step 4: Run** `npm run build:web && npm run test:layers && npm run smoke && npm run test:phone`. Expected: all pass.
- [ ] **Step 5: Commit** "Open or drop an image as Texture Forge's picture".

### Task 4: Images in the Library, cleanup, and thumbnails that wait

**Files:**
- Modify: `src/library/looks.ts`, `src/library/useLibrary.ts`, `src/components/library/LibraryView.tsx`, `src/useLumen.ts`, `scripts/layer-tests.mjs`
- Test: `src/library/looks.test.ts`

**Interfaces:**
- Consumes: Task 2's `ImageStore`, `StoredImage`, `referencedIds`, `toDelete`.
- Produces: `FileImage { name; type; w; h; data: string }`; `libraryFile(looks, images?: Record<string, FileImage>)`; `parseLibraryFile` returns `{ looks, skipped, images: Record<string, FileImage> }` (entries without a `data:` URL dropped); `useLibrary(images?: { get(id): Promise<StoredImage | null>; put(img: StoredImage): Promise<void> })`; `exportFile(tab)` returns `{ name, text, count, images: number, bytes: number }`; the export note appends " · includes M images · X MB" (X = bytes / 1e6 rounded, at least 1) when M > 0; `useLumen` runs `images.cleanup(referencedIds([...session genomes, ...library.all genomes]))` once after the Library loads.

- [ ] **Step 1: Write the failing tests:**
  - Vitest `library files carry their images`: `parseLibraryFile(libraryFile(looks, { "img-a": img }), known).images` equals `{ "img-a": img }`; a version 2 file without `images` → `{}`; an entry whose `data` isn't a data URL is dropped.
  - Browser section `library`: right after Open image… in Texture Forge, **S** saves a look whose 256-px thumbnail isn't flat (pixel variance) and shows red and blue; **Export…** writes a file whose `images` holds the id; a fresh context imports it, and opening the look draws red and blue; with the image deleted from `lumen-images`, Export… still succeeds and its note has no "includes"; 13 unreferenced images with old `used` plus the referenced one → after a reload 12 unreferenced remain and the referenced one stays.
- [ ] **Step 2: Run** `npm test` and `npm run build:web && ONLY=library npm run test:layers`. Expected: FAIL.
- [ ] **Step 3: Implement.** Import stores each file image (`used` now) before adding looks.
- [ ] **Step 4: Run** `npm test`, `npm run build:web && npm run test:layers && npm run test:library`. Expected: all pass.
- [ ] **Step 5: Commit** "Carry images in Library files and clean up unused ones".

### Task 5: The Layer Forge effect, its shader, the stack helpers and mutation hooks

**Files:**
- Create: `src/engine/layers.ts`, `src/effects/layers.ts`
- Modify: `src/effects/index.ts` (`EFFECT_LIST` adds `layers` last; `defaultGenome("layers")` fills l1, l2 as the constraints say), `src/engine/types.ts` (`mutateMore?`, `randomizeMore?`), `src/engine/mutate.ts` (`MutateOptions.effects?`; `randomize(effect, g, locked, effects?)`), `src/useLumen.ts` (passes `EFFECTS`), `scripts/layer-tests.mjs`
- Test: `src/engine/layers.test.ts`, `src/engine/mutate.test.ts`

**Interfaces:**
- Consumes: Task 1's `sourcesOf`, `stirSource`, `source` flag; Task 2's `GpuInfo.blank`.
- Produces:
  - `engine/layers.ts`: `LAYERS_ID = "layers"`, `MAX_STACK = 6`, `MODES`, `JOBS`, `slot(k: number, suffix = ""): string`, `SUFFIXES` (every slot key suffix), `stackSize(g): number`, `layerSource(g, k, effects): Genome | null`, `addRefusal(g, source, effects): string | null` (the three copy strings), `addLayer(g, source, name, effects): Genome | null`, `removeLayer(g, k): Genome`, `moveLayer(g, from, to): Genome`, `swapLayers(g, a, b): Genome`, `newLayerParams(k, first: boolean): ParamValues`.
  - `EffectDef.mutateMore?(g, strength, locked: Set<string>, effects): Genome`, `EffectDef.randomizeMore?(g, locked, effects): Genome`; `mutate` and `randomize` call them after the generic pass when `effects` is given.
  - `effects/layers.ts`: `layers: EffectDef` with params (slot params `group: "layer<k>"`, Show and Drift `group: "layer<k>-state"`, `when` filled and shown), `textures` (`uL1`…`uLn`, `gpu.blank` when a picture can't be made), `variant` `LAYERS n`, `frag` generated per slot.

- [ ] **Step 1: Write the failing tests:**
  - `layers.test.ts`: adding to a two-layer stack fills slot 3; a seventh is refused with "Layer Forge holds 6 layers at most"; a Layer Forge source with "A Layer Forge look can't be a layer"; a second layer whose tree stirs with "Only one layer can hold a stir"; the first layer comes in Normal at 1 and later ones Soft light at 0.7; `removeLayer(g, 2)` moves slot 3's every key into slot 2 and empties slot 3; `moveLayer(g, 1, 3)` carries each layer's own params; `swapLayers` exchanges all keys.
  - `mutate.test.ts` with the real `EFFECTS`: over 100 mutations at strength 1, sources, names, eyes and drift boxes never change; with l1 drifting and l2 not, l1's source changes in some and l2's in none; with `l1Mode` locked, l1's source never leaves slot 1; a hidden layer's dials never change; `randomize` keeps every source in its slot.
  - Browser section `combine` (stacks set through the session): the default stack renders, not flat, with no console errors; l2's job Bend, Mask, Light and Recolor each change the image from None; Bend at Strength 0 and opacity 0 equals l1 alone exactly; a layer at opacity 0 with no job, or hidden, equals the stack without it; a black l3 at opacity 0 as a full-strength Bright Mask over l2 equals l1 alone (within 2/255).
- [ ] **Step 2: Run** `npm test` and the `combine` section. Expected: FAIL.
- [ ] **Step 3: Implement.** The shader: a top-down pass computes each layer's position (`aspectUv()` minus X/Y, rotated by −Rotate, divided by Scale, back to uv, plus the summed Bend displacement of shown layers above), applies Edges by hand, and samples with `textureGrad` (the transform's linear part applied to `dFdx`/`dFdy` of `fragUv()`); Glass and Light take 4 more samples at ±0.002 uv; Flow's angle is 2 turns × brightness; Glass and Flow scales are constants tuned by eye. The bottom-up pass starts at `bg`; per shown layer: Light or Recolor on what's below, then the blend (W3C formulas, Color by SetLum/ClipColor) at opacity × alpha × the Mask factor of the layer above (`mix(1, m, strength)`, m = brightness or 1 − brightness).
- [ ] **Step 4: Run** `npm test`, `npm run build:web && ONLY=combine npm run test:layers && npm run smoke`. Expected: all pass.
- [ ] **Step 5: Commit** "Add Layer Forge: a stack whose layers bend, mask, light and recolor each other".

### Task 6: The desktop Layers section, + Add, moving layers, and Add to Layer Forge

**Files:**
- Create: `src/components/LayersSection.tsx`, `src/components/AddLayerMenu.tsx`, `src/components/layers.css`
- Modify: `src/useLumen.ts`, `src/engine/types.ts` (`Nav.pan(p, dx, dy, ctx?)`, `Nav.zoom(p, f, at, ctx?)`, `NavContext { layer: number }`), `src/effects/layers.ts` (nav), `src/components/MainImage.tsx` (`navContext` prop), `src/components/Stage.tsx`, `src/components/DesktopLayout.tsx` (Layers section above the gradient in Layer Forge; drops), `src/components/ParamPanel.tsx` (`noLocks`), `src/components/PictureMenu.tsx`, `src/components/library/LookMenu.tsx`, `src/components/library/LibraryView.tsx`, `src/components/DropMenu.tsx` use, `scripts/layer-tests.mjs`

**Interfaces:**
- Consumes: Task 5's helpers and `layers` effect; Task 3's `addImage`, `DropMenu`, `openImageFile`.
- Produces: in `useLumen`: `selectedLayer: number` (1-based; kept within 1…stack size, the top after any change of size), `setSelectedLayer`, `addLayerReason(source: Genome): string | null`, `addLayer(source, name): void` (switches to Layer Forge when needed; one undo step), `removeLayer(k)`, `moveLayer(from, to)`, `setLayerShown(k, shown)`, `setLayerSource(k, source, key?)`, `replaceLayerImage(k, file): Promise<string | null>`; `addImage(file, "layer")` adds a layer.

- [ ] **Step 1: Write the failing browser checks**, section `panel`:
  - Layer Forge shows two rows, top first: "Texture Forge" ("Soft light · Bend") and "Gradient Lab".
  - **+ Add** → **Open file…** adds a top row "test.png", selected, Soft light at 0.7; **Current look of Fractal Forge** adds another.
  - The eye hides a layer (`Show` 0) and changes the image; ↑ moves the selected layer; dragging a row onto another reorders; **Remove layer** removes and Ctrl+Z restores.
  - Removing the selected top layer selects the new top; after an undo, dragging the main image changes an existing layer's X and creates no keys for an empty slot.
  - Dragging the main image moves the selected layer (X, Y change); the wheel changes its Scale.
  - **Texture Forge dials** → its Scale slider changes l's source params; one undo reverts it.
  - **Ring can change this layer** sets Drift 1; adopting three tiles at Wild leaves the other layers' sources unchanged and changes the drifting one in at least one; Randomize keeps every source.
  - The right-click menu in Gradient Lab has **Add to Layer Forge**, which switches and adds "Gradient Lab" on top; a Library look's ⋯ → **Add to Layer Forge** adds a row with the look's name.
  - At 6 layers the + Add items are disabled with "Layer Forge holds 6 layers at most".
  - Dropping two PNGs in Layer Forge adds two layers; the drop menu in Gradient Lab offers **Add to Layer Forge**.
  - A layer naming a missing image shows "Image missing" and **Replace…**; replacing keeps its Mode and draws the image.
- [ ] **Step 2: Run** `npm run build:web && ONLY=panel npm run test:layers`. Expected: FAIL.
- [ ] **Step 3: Implement.** Rows show a `GenomeCanvas` thumbnail (`pictureEdge` 256, `maxPixels` 64); the selected layer's settings are `ParamPanel group="layer<k>"`, the Drift checkbox (forge layers that don't stir), a folding `<details>` with the layer's forge `ParamPanel noLocks`, and Remove layer. The nav hint is the constraint's copy.
- [ ] **Step 4: Run** `npm run build:web && npm run test:layers && npm run smoke && npm run test:library && npm run test:picture`; then `node scripts/desktop-baseline.mjs compare`. Expected: tests pass; the baseline differs only by the new tab.
- [ ] **Step 5: Commit** "Edit Layer Forge's stack on the desktop, and add looks and images to it from anywhere".

### Task 7: Phones

**Files:**
- Modify: `src/components/phone/MoreSheet.tsx` (Layers section in Layer Forge), `src/components/phone/PhoneLayout.tsx` (`navContext`), `src/components/library/LookMenu.tsx` (ActionSheet item), `src/components/phone/phone.css`, `scripts/layer-tests.mjs`

**Interfaces:**
- Consumes: Task 6's `useLumen` layer actions and `selectedLayer`.

- [ ] **Step 1: Write the failing checks**, section `phone`: the Layer Forge chip exists; More → Layers lists two rows; **Add image** adds a row; ↑ reorders; the eye hides; ✕ removes; **Add look** with Fractal Forge adds a row; the Library's action sheet has **Add to Layer Forge**; dragging the main image moves the selected layer; no console errors.
- [ ] **Step 2: Run** `npm run build:web && ONLY=phone npm run test:layers`. Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** `npm run build:web && npm run test:layers && npm run test:phone`. Expected: all pass.
- [ ] **Step 5: Commit** "Stack layers on phones from the More sheet".

### Task 8: The export budget, docs and the full pass

**Files:**
- Modify: `src/engine/picture.ts` (`budgetScale`), `src/engine/renderer.ts` (`exportPictureScale(g, res): { scale: number; edge: number }`, applied while exporting), `src/components/ExportMenu.tsx` (the note), `CLAUDE.md`, `HANDOFF.md`, `scripts/layer-tests.mjs`
- Test: `src/engine/picture.test.ts`

**Interfaces:**
- Produces: `budgetScale(sizes: [number, number][], budget: number): number` (1 when they fit, else the largest k with Σ w·h·k²·16/3 ≤ budget).

- [ ] **Step 1: Write the failing tests:** `budgetScale` → 1 for six 1024² pictures within 1 GB; six 7680×4320 pictures → k < 1 that fits; browser section `export`: right after adding an image layer, a 2048-wide export of Layer Forge is 2048 px wide, has no black tile and shows red and blue; the Export panel at 8K with six layers says "Layers are drawn at".
- [ ] **Step 2: Run** them. Expected: FAIL.
- [ ] **Step 3: Implement**, then update CLAUDE.md (architecture: sources, images, Layer Forge; `test:layers` command) and HANDOFF.md (feature, verified list, limits).
- [ ] **Step 4: Run** every suite: `npm test`, `npm run build:web`, `npm run smoke`, `npm run test:phone`, `npm run test:fluid`, `BASE_WEB=<0.2.0 copy> npm run test:picture`, `npm run test:library`, `npm run test:layers`, `node scripts/desktop-baseline.mjs compare`. Expected: all pass; the baseline differs only by the new tab (then re-save it).
- [ ] **Step 5: Commit** "Fit big Layer Forge exports in GPU memory, and document Layer Forge".
