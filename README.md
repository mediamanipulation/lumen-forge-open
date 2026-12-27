<div align="center">

<img src="docs/readme/hero.webp" width="100%" alt="An Alien Forge surface, an impossible crystal, drifting while the light goes round it">

# Lumen Forge

**Generative art from pure math, live on your GPU. No AI inside.**

Ten forges · a ring of twelve mutations · layers and materials · motion · 8K stills, MP4 and GIF

[![Try it live](https://img.shields.io/badge/try_it-live_in_your_browser-ffbf3a?style=for-the-badge)](https://mediamanipulation.com/lumen/)
[![The manual](https://img.shields.io/badge/manual-461_pages-6b3fd4?style=for-the-badge)](https://mediamanipulation.com/lumen/manual/)
[![MIT license](https://img.shields.io/badge/license-MIT-1ec1a4?style=for-the-badge)](LICENSE)

![WebGL2](https://img.shields.io/badge/WebGL2-GLSL_ES_3.0-990000?logo=webgl&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6?logo=typescript&logoColor=white)
![React](https://img.shields.io/badge/React-18-087ea4?logo=react&logoColor=white)
![Tauri](https://img.shields.io/badge/Tauri-v2-24c8db?logo=tauri&logoColor=white)
![Tests](https://img.shields.io/badge/tests-347_unit_·_10_browser_suites-2ea043?logo=vitest&logoColor=white)

</div>

## The ring

<table>
<tr>
<td><img src="docs/readme/app-desktop.webp" width="600" alt="The desktop app: an Alien Forge crystal in the middle, ringed by twelve mutations of it, with its dials on the right"></td>
<td><img src="docs/readme/app-phone.webp" width="174" alt="The phone layout: four mutations above the crystal, with Undo, Save, Library, Play, Mutate, Share and More below"></td>
</tr>
</table>

Your picture sits in the middle, ringed by twelve mutations that run from gentle to wild. Click
one and it takes the middle, and a fresh ring grows around it. Pick, nudge, keep: no drawing, no
prompts. It runs in a browser, on a phone, or as a Windows app.

## Ten forges

<table>
<tr>
<td width="50%"><img src="docs/readme/forge-alien.webp" width="100%" alt="Alien Forge: braided roots in gold, the light going round"><br><b>Alien Forge</b> <code>0</code><br>Surfaces from stranger math, lit as relief: crystals that never repeat, space tiled with seven-sided plates, bubbles packed between bubbles. Eight surfaces, eight skins.</td>
<td width="50%"><img src="docs/readme/forge-gradient.webp" width="100%" alt="Gradient Lab: a twisted spiral sweep in aurora colors, flowing"><br><b>Gradient Lab</b> <code>1</code><br>Linear, radial, angular, diamond, wave and star sweeps, twisted and distorted by noise.</td>
</tr>
<tr>
<td><img src="docs/readme/forge-textures.webp" width="100%" alt="Texture Forge: gold cells lit as relief, evolving"><br><b>Texture Forge</b> <code>3</code><br>Domain-warped noise (clouds, ridged, billow, marble, cells, wood) lit as relief, with an endless zoom.</td>
<td><img src="docs/readme/forge-layers.webp" width="100%" alt="Layer Forge: glass orbs bending a carved star beneath them"><br><b>Layer Forge</b> <code>7</code><br>Up to six layers, each a look or your own photo, blended or set to bend, mask, light, recolor or become a material.</td>
</tr>
<tr>
<td><img src="docs/readme/forge-animate.webp" width="100%" alt="Animation Forge: a Julia set morphing as its two dials sway"><br><b>Animation Forge</b> <code>8</code><br>Any look with its dials swaying, cycling, pulsing or wandering. Here a Julia set's two dials sway a quarter turn apart.</td>
<td><img src="docs/readme/forge-studio.webp" width="100%" alt="Studio Forge: a timeline of looks playing, with cuts and transitions"><br><b>Studio Forge</b> <code>9</code><br>Looks cut together on a timeline: five tracks, nine transitions, up to five minutes, exported as one video.</td>
</tr>
<tr>
<td><img src="docs/readme/forge-fractals.webp" width="100%" alt="Fractal Forge: a neon Julia set, its colors cycling"><br><b>Fractal Forge</b> <code>4</code><br>Mandelbrot, Burning Ship and Tricorn, each with a Julia mode, powers 2 to 6 and orbit traps.</td>
<td><img src="docs/readme/forge-spheroids.webp" width="100%" alt="Spheroid Forge: a cluster of glossy neon orbs floating"><br><b>Spheroid Forge</b> <code>2</code><br>Lit orbs with gloss, rim glow, glass refraction and shadows.</td>
</tr>
<tr>
<td><img src="docs/readme/forge-streaks.webp" width="100%" alt="Signal Rain: falling streaks of light on dark blue"><br><b>Signal Rain</b> <code>5</code><br>Smeared-video streaks over a blotchy backdrop, with pixelate, compression blocks and screen lines.</td>
<td><img src="docs/readme/forge-fluid.webp" width="100%" alt="Fluid Lab: soft green blobs in a slime-colored fluid"><br><b>Fluid Lab</b> <code>6</code><br>A fluid simulated on the GPU that you stir by dragging, in six materials from water to oobleck.</td>
</tr>
</table>

<img src="docs/readme/app-studio.webp" width="100%" alt="Studio Forge in the desktop app: the frame above a timeline of fourteen clips on five tracks">

## Under the hood

```mermaid
flowchart LR
  G["A look: dials, gradient, seed"] --> V["Shader variant: MOTION, PICTURE, LAYERS n, SURFACE n"]
  S["Its sources: looks inside the look"] --> P["Pictures: mipmapped textures, 16-bit for relief"]
  P --> V
  C["The clock: whole cycles per loop"] --> V
  V --> R(("One WebGL2 context"))
  R --> M["Main view and 12 tiles, by priority"]
  R --> T["renderTiled: 1024 px tiles, gl.finish after each"]
  T --> X["PNG or JPEG up to 8K"]
  T --> W["MP4 and WebM through WebCodecs, GIF through gifenc"]
```

Every forge is a list of dials and a fragment shader. Each dial becomes a uniform, and the shader
is compiled in the variant the look needs, so a look that doesn't move, nest or layer runs the
plain shader it always did.

### An endless zoom

<img src="docs/readme/dive.webp" width="512" alt="Texture Forge diving into lagoon-colored noise without end">

Texture Forge zooms without limit. The view's center is a BigInt in fixed point, and the CPU hands
the shader each visible octave's exact lattice offset, so float32 never runs out of digits. The
noise's seed offset is read back from the GPU instead of being re-implemented in JavaScript, so
both sides agree to the bit.

### Any picture, any material

<img src="docs/readme/materials.webp" width="100%" alt="One twisted star as oil paint, emboss, chrome, foil, wet stone and oil slick, the light going round">

Layer Forge's Material job turns one layer into a bump map for everything below it: oil paint,
emboss, chrome, foil, wet stone, oil slick. Heights are drawn as 16-bit float pictures, since 8 bits
show as steps once they're lit, and a highlight widens and dims where the surface turns faster
than a pixel, so it doesn't break into dots.

### Pictures inside pictures

<table>
<tr>
<td><img src="docs/readme/nested-1.webp" width="200" alt="Gradient Lab: a twisted star"></td>
<td><img src="docs/readme/nested-2.webp" width="200" alt="Texture Forge: the star carved as relief"></td>
<td><img src="docs/readme/nested-3.webp" width="200" alt="Layer Forge: glass orbs over the carved star"></td>
<td><img src="docs/readme/nested-4.webp" width="200" alt="Animation Forge: the carved star turning under the orbs"></td>
</tr>
<tr>
<td>Gradient Lab twists a star</td>
<td>Texture Forge carves it</td>
<td>Layer Forge adds glass orbs</td>
<td>Animation Forge turns it</td>
</tr>
</table>

Any look can be drawn inside another, up to three deep, as a mipmapped texture made at the size
it's shown (1024 px for the main view, 512 for the ring's tiles), all within a 96 MB budget.

### 8K without a driver reset

<img src="docs/readme/tiles.webp" width="100%" alt="The crystal with an 8K export's 40 tiles of 1024 pixels drawn over it">

Exports render in 1024-px tiles, each finished with `gl.finish()` before the next, so no GPU
submission runs long enough for Windows to reset the driver. An 8K picture at 16:9 is the 40
tiles above. Videos render every frame the same way, and pictures that don't move are made once.

### Loops that close, and looks that never change

Motion dials are measured in cycles per loop. In Loop mode the speeds round to whole cycles, so a
loop's last frame runs into its first, as every loop on this page does. Time reaches a shader only
through the `MOTION` define, so a look at rest draws with exactly its old shader. Tests fingerprint
every plain shader, and the browser tests draw looks saved by earlier builds and compare them
pixel for pixel.

## Built with Claude Code

| ~65 hours | 26 days | 200+ commits | ~37k lines | 347 unit tests | 10 browser suites | 461-page manual |
|:-:|:-:|:-:|:-:|:-:|:-:|:-:|

Lumen Forge was written by [Claude Code](https://claude.com/claude-code), Anthropic's AI coding
agent, directed by Pat McSpadden, who set the direction, made the design calls, tested on real
devices and decided what shipped. The way it was made is in the repo: `CLAUDE.md` is the agent's
guide to the codebase, `docs/` has a design for each feature, `docs/superpowers/plans/` the plans
they were built from, and `HANDOFF.md` the running status. Even the pictures on this page and in
the manual are rendered by scripts from the real app.

## Using it, building it

<details>
<summary><b>The controls, and phones</b></summary>

- **Click a mutation** to adopt it. To keep one without adopting it, hover it and
  click **★** to save it to the Library or **⬇** to export it. The main image stays
  as it is.
- **1–9** and **0** switch forges, **Space** grows a fresh ring, **R** randomizes everything
  that isn't locked, **S** saves the main image to the Library, **L** opens the
  Library and **P** plays or pauses.
- **Mutation slider** runs from Gentle to Wild and sets how far the ring strays.
- **Lock icons** keep a parameter, the gradient (the gradient lock), or the noise
  pattern (the Pattern lock) fixed while everything else mutates.
- **Drag or scroll the center image.** What this does depends on the forge:
  - Gradient Lab moves the center point.
  - Spheroid Forge moves the light.
  - Texture Forge slides the texture and zooms in or out without limit. New detail
    keeps appearing at every depth, and Scale still sets the base size.
  - Fractal Forge pans and zooms into the cursor.
  - Signal Rain slides and scales the streaks.
  - Fluid Lab: drag to stir, scroll to change the brush; each stroke is one undo step.
    The material buttons above the sliders (on a phone, in More) set all five dials in
    one undo step; the dials can then be moved freely, and the panel names the closest
    material.
  - Layer Forge moves and scales the selected layer.
  - Alien Forge moves the light and zooms.
- **Right-click the center image** to view it full screen, send it to Texture Forge (Warp,
  Relief or Blend), add it to Layer Forge, or Animate it. Right-click a mutation to view it full
  screen, save it or export it. Drop an image file on the window to bring it in.
- **Play** (on the main image) sets looks in motion. Every forge but Fluid Lab and Layer
  Forge has motions of its own in its Motion section, with a loop length.
- **Ctrl+Z / Ctrl+Y** undo and redo. Each forge keeps its own history.
- **Library** keeps your saved looks with thumbnails, in tabs per forge and Favourites,
  and imports or exports them as files.
- **Review and batch stills**: mark saved looks Keep or Reject (✓ / ✕ on a card, or **K**,
  **X**, **U**), filter the Library to what's to review, kept, rejected or not exported yet,
  look through them in a full-screen viewer whose controls fade, and **Export stills…** writes
  every look the grid shows as a PNG or JPEG (1K–8K, any Format), named after the looks, straight
  into a folder. Each look remembers that it's been exported.
- **Format and Export** set the aspect ratio (square through 9:16) and render a PNG
  at 1K–8K, or a moving look as an MP4 or GIF. Large images render in 1024 px tiles,
  which keeps every GPU submission short enough that Windows won't reset the graphics
  driver on heavy shaders.

Your session reopens where you left it.

### On a phone

Phones get a cut-down layout made for exploring: four mutations in a 2×2 grid above
a large main image. Swipe the tiles sideways (or tap the page dots) to page from gentle
to wild, pull them down for a fresh set, tap one to adopt it, or long-press it to save
or share it without adopting. The bottom bar holds Undo, Save, Library, Play, Mutate,
Share and More. More holds Gentle–Wild and Randomize, the Motion dials with Animate,
Share video and Share GIF, the layers in Layer Forge, Fluid Lab's materials, Format,
View full screen, quick palettes, Picture, Settings (where each gesture can be switched off) and
Manual. The Library sheet has the same keep / reject marks and filters, a full-screen viewer
you swipe through, and **Share stills**, which renders a batch (up to 4K) and hands it to the
share sheet in groups.
Tablets keep the full layout, with a **Phone layout** button to switch. Gradient
editing and the full sliders stay on the desktop.

</details>

<details>
<summary><b>Building: the Windows app, the web build, the manual</b></summary>

## Building on Windows

Do this once:

1. Install [Node.js 20+](https://nodejs.org).
2. Install [Rust](https://rustup.rs). Accept the default MSVC toolchain. If it asks,
   also install the "Desktop development with C++" workload from the Visual Studio
   Build Tools.
3. WebView2 already ships with Windows 10 and 11, so there is nothing extra to install.

Then, in this folder:

```powershell
npm install
npm run tauri dev      # run with hot reload
npm run tauri build    # installers land in src-tauri\target\release\bundle\
```

`tauri build` produces both an `.exe` installer (NSIS) and an `.msi`. The first build
takes several minutes while Rust compiles its dependencies. Later builds are quick.

### Building without a local toolchain

Push this folder to a GitHub repo and run the **Windows build** workflow from the
Actions tab. It builds both installers on a Windows runner and attaches them to the
run.

### Browser build

`npm run build:web` writes one self-contained `dist-web/index.html`. Exports there
download through the browser instead of a save dialog.

### Building the manual

The manual's screenshots, dial strips and clips are taken from the web build by a
script, so they can be retaken whenever the app changes. They need Edge or Chromium
(on Windows, set `CHROME_PATH` to Edge's `msedge.exe`):

```powershell
npm run build:web       # the app the screenshots are taken from
npm run manual:shots    # screenshots, dial strips and clips -> manual/shots/ (takes a while)
npm run manual:build    # the web pages -> dist-manual/
npm run manual:check    # checks the built pages: links, phone width, page errors
npm run manual:pdf      # the PDF -> dist-manual/lumen-forge-manual.pdf
```

Open `dist-manual/index.html` to read it. `docs/manual.md` describes how it's made.

### Retaking this page's pictures

```powershell
npm run build:web       # the app the pictures are drawn by
npm run readme:shots    # every picture on this page -> docs/readme/ (ONLY=hero,gallery,screens,under picks some)
```

Each loop is checked to close without a jump, and the pictures are kept under 15 MB in all.

</details>

<details>
<summary><b>The code: its layout, and adding an effect</b></summary>

## Project layout

```
src/
  engine/       renderer (single WebGL2 context, tiled export), shared GLSL,
                gradient math, mutation, render scheduler
  effects/      one file per effect: parameter list + fragment shader
  components/   the surround stage, inspector, gradient editor, library, export
  state.ts      undo/redo, lineage, locks, session persistence
src-tauri/      the Windows shell (Tauri v2): window, dialogs, file access, opening the manual
manual/         the user manual: chapters (Markdown), contents.json, the site's template and styles
scripts/        check-shaders.mjs validates every shader with glslangValidator;
                smoke.mjs and the other *-tests.mjs drive the web build in headless Edge or
                Chromium (npm run smoke, npm run test:phone, ...); manual-*.mjs take the
                manual's screenshots and build its site and PDF
```

### Adding an effect

Create `src/effects/yourEffect.ts` that exports an `EffectDef`, then add it to
`EFFECT_LIST` in `src/effects/index.ts`. Each parameter you declare becomes a
`u_<key>` uniform automatically. Shared helpers are available to every effect:
`aspectUv()`, `grad(t)`, `wrapT()`, `fbm()`, `ridgedFbm()`, `billowFbm()`, `cells()`,
`rot2()`, and the `hash*` functions. Mark pan and zoom parameters with `nav: true` so
mutations leave the framing alone. Then give it a chapter in the manual:
`src/manual.test.ts` fails until every visible dial and option is named there.

Run `npm run check:shaders` (needs `glslangValidator` on your PATH) to catch GLSL
errors before they reach a GPU driver.

</details>

## License

MIT: see [LICENSE](LICENSE). The libraries it uses keep their own licenses; Mediabunny, which
writes the videos, is under the MPL 2.0.
