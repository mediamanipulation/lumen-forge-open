# Lumen Forge

A generative-image app for Windows, the web and phones, in the spirit of the 1990s
plug-in suites that made image effects feel like play. Every effect runs as a GPU
shader, so tweaks are instant and exports go up to 8K. Looks can move, too, and export
as videos and GIFs. Every picture is computed from math, live on your graphics chip: there's no
AI model inside, and nothing leaves your device.

Try it in a browser, nothing to install: <https://mediamanipulation.com/lumen/>

The heart of it is **the surround**. Your current image sits in the center, ringed by
twelve mutations of it. They start gentle at the top-left and get wilder as you go
clockwise. Click one and it takes the center, a fresh ring grows around it, and its
ancestor drops into the lineage strip so you can always step back.

**The manual** tells everything the app does, with screenshots. Read it at
<https://mediamanipulation.com/lumen/manual/> (there's a PDF there too), or click **?**
at the right end of the app's top bar (**More › Manual** on a phone).

## The forges

| Key | Forge | What it makes |
|---|---|---|
| 1 | **Gradient Lab** | Linear, radial, angular, diamond, wave and star sweeps, with twist and noise distortion |
| 2 | **Spheroid Forge** | Lit orbs with gloss, rim glow, glass refraction and drop shadows, in scatter, grid, orbit or cluster layouts |
| 3 | **Texture Forge** | Domain-warped noise in clouds, ridged, billow, marble, cells and wood styles, with relief lighting and an endless zoom. It can also warp, light or blend a picture of another forge's look, or an image of your own |
| 4 | **Fractal Forge** | Mandelbrot, Burning Ship and Tricorn, each with Julia mode, powers 2–6 and orbit-trap coloring |
| 5 | **Signal Rain** | Smeared-video streaks: dashed, ragged, haloed lines over a blotchy backdrop, with pixelate, compression blocks, posterize and screen lines |
| 6 | **Fluid Lab** | Soft gradient blobs in a fluid you stir. Six material buttons (Water, Honey, Ketchup, Oobleck, Toothpaste, Slime) set five dials: Thickness, Stir response, Memory, Yield and Springiness |
| 7 | **Layer Forge** | Up to six layers, each a forge's look or an image, blended and set to bend, mask, light or recolor what's below, or to turn it into a material (oil paint, chrome, wet stone and more) |
| 8 | **Animation Forge** | Any look with its dials set in motion: each dial can sway, cycle, pulse or wander |
| 9 | **Studio Forge** | Looks cut together on a timeline: five tracks, nine transitions, up to 5 minutes, exported as one video (desktop only) |
| 0 | **Alien Forge** | Surfaces from unusual mathematics, lit as relief: Zircon, Seven-sided space, Impossible crystal, Braided roots, Innards, Twin spiral, Singing plate and Bubble lace, with eight skins to dress them |

The forges color through one shared gradient editor. Click the bar to add a stop, drag
a stop to move it, or pull it down off the bar to remove it. Eight palettes are a click
away.

## Controls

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

## How it was built

Lumen Forge was written by [Claude Code](https://claude.com/claude-code), Anthropic's AI coding
agent, directed by Pat McSpadden, who set the direction, made the design calls, tested on real
devices and decided what shipped. It took about 65 hours of working sessions over 26 days, from
October to December 2026.

The way it was made is in the repo. `CLAUDE.md` is the agent's guide to the codebase, `docs/` has a
design for each feature, `docs/superpowers/plans/` the plans they were built from, and `HANDOFF.md`
the running status. The work is held to its tests: Vitest unit tests, and browser tests that drive
the real app in headless Edge on desktop and phone layouts. One rule runs through all of it: looks
saved with an earlier version must draw pixel for pixel the same.

## License

MIT: see [LICENSE](LICENSE). The libraries it uses keep their own licenses; Mediabunny, which
writes the videos, is under the MPL 2.0.
