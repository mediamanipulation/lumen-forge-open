# Handoff: Lumen Forge

Status as of 2026-12-27. This project was built in a Claude cloud session that had
no Windows machine, then verified and extended on Windows 11 (WebView2 155, RTX 4090)
from 2026-10-20. Everything is on `main` and pushed, and no other branches are left: 0.3.0
(tagged `v0.3.0`, 2026-11-07: the Windows verification, the phone layout, Fluid Lab phases 1 and
2, pictures in Texture Forge, the Library, Layer Forge and imported images, Motion and video
export), then the user manual, review and batch stills, Studio Forge (merged 2026-12-05) and Alien
Forge with Layer Forge's Material job (merged 2026-12-21). The version label is still 0.3.0; a bump
is Pat's call. The sections below keep each part's history under its old branch name.

The code is under the MIT license (`LICENSE`, 2026-12-27). `npm run public:export` makes the public
copy, a separate repo with no history from this one (`CLAUDE.md` says what it leaves out and why).

The live site (<https://mediamanipulation.com/lumen/>, the manual at `/lumen/manual/`) was last
checked on 2026-12-04, with the manual and batch stills. The zip of 2026-12-21,
`dist-zip/lumen-forge-web.zip`, adds Studio Forge and Alien Forge, for Pat to upload. Neither has
been tried in the Windows app or on a real phone yet.

## What exists

Four generator effects, each colored through one shared gradient:

- **Gradient Lab**: 7 shapes, plus twist, noise distortion, and repeats.
- **Spheroid Forge**: lit orbs with gloss, rim glow, glass refraction, and shadows.
- **Texture Forge**: 6 domain-warped noise styles with relief lighting.
- **Fractal Forge**: Mandelbrot, Burning Ship, and Tricorn, each with a Julia mode and
  orbit-trap coloring.

Around them:

- **The surround.** The main image sits in the center, ringed by 12 mutations that
  run gentle to wild. Click a tile to adopt it; the old center goes into a lineage
  strip.
- **Mutation controls.** A Gentle–Wild strength slider, plus locks for any parameter,
  the gradient, and the noise pattern.
- **Gradient editor.** Add stops by clicking the bar, drag them, or pull one off to
  remove it. Eight built-in palettes.
- **Direct manipulation** of the center image: drag, mouse wheel, and pinch.
- **History.** Undo and redo for each effect (Ctrl+Z / Ctrl+Y). Keyboard: 1–4 switch
  effects, Space mutates, R randomizes.
- **The Library** of saved looks, with a tab per forge and Favourites, plus JSON import and export.
- **PNG export** at 1K–8K in six aspect ratios, rendered in tiles.
- **Device detection**, which drives render resolution, export availability, and a
  status chip in the top bar.
- **Windows packaging**: an NSIS and MSI config, plus a GitHub Actions workflow
  (`.github/workflows/windows-build.yml`) that builds both installers.

## Added since the first handoff

- **Phone layout** (`docs/mobile.md`, phases 1–2): App state lives in `useLumen`;
  `DesktopLayout` is the unchanged desktop screen and `components/phone/` the phone
  one (2×2 tile pager with swipe, pull and long-press; bottom bar; More sheet;
  Settings). `npm run test:phone` drives it with touch; `npm test` runs Vitest. Look
  links and the home-screen app (phases 3–4) are not built yet.
- **Signal Rain** (`src/effects/streaks.ts`, key 5): a smeared-video streak texture
  built from a photo Pat shared, with its own navy-to-lavender starting gradient.
  Number keys now cover every effect (1–9).
- **Save or export a mutation without adopting it.** Hovering a ring tile shows ★
  (save to the Library) and ⬇ (open Export aimed at that tile). The center, lineage
  and undo history are left alone.
- **Endless zoom in Texture Forge.** The wheel zooms in or out without limit. The view
  center is kept as BigInt fixed point (`src/engine/deep.ts`), the CPU sends each
  visible octave's exact lattice offset, and the octave window slides with the zoom.
  `seedOff()` is read back from the GPU so existing looks are unchanged at zoom 0.
- **Exports are written in 8 MB chunks.** One big `writeFile` made WebView2 copy the
  file between processes several times (4–5 GB peak and a 4 s freeze for a 150 MB PNG);
  chunks bring that to 1.8 GB and 0.27 s.
- **File access is limited to files picked in a dialog.** The static `$HOME/**` fs scope
  is gone; each save or open dialog grants its one file.
- **Fluid Lab, phase 1** (`docs/fluid-lab.md`, key 6): soft gradient blobs in a GPU
  fluid. Drag the main image to stir it, on the desktop or a phone; the wheel or a pinch
  sets the brush, and Thickness runs from water to honey. Each stroke is one undo step.
  The stir is saved in the genome as a log of the pointer at every 1/60 s tick, and a
  reload replays it: normally bit-exact within a page, and to the eye after a reload (see Known
  limits). **Clear stir** starts over; Randomize and picking a mutation keep the stir.
  Ring tiles and thumbnails still show the live fluid, not their own replays (phase 3);
  the tiles redraw once it settles. Fluid Lab is hidden where float render targets are
  missing.
- **Fluid Lab, phase 2**: the non-Newtonian dials and six materials. Stir response, Memory,
  Yield and Springiness join Thickness; each is a `Material` field (`src/engine/material.ts`),
  and with all four at 0 the simulator runs phase 1's passes unchanged. Six buttons (Water,
  Honey, Ketchup, Oobleck, Toothpaste, Slime; `src/effects/materials.ts`) set all five dials
  in one undo step and ignore locks; the nearest material shows as pressed, with a
  "Closest: …" caption when the dials sit between. On a phone the buttons are in the More
  sheet and are the only fluid control. Randomize in Fluid Lab picks one of the six materials and
  jitters its dials by up to 5% of their ranges (a locked dial keeps its value), since random
  dials usually gave a stiff or rubbery fluid. Replays and undo snapshots are keyed by material.
- **Pictures in Texture Forge** (`docs/pictures.md`): right-click the main image of any effect
  (on a phone, the More sheet's Picture section) and choose **Warp**, **Relief** or **Blend**.
  Texture Forge opens holding that picture, keeps its own dials, and the ring explores how it
  treats the picture. Warp bends the picture through the noise's warp field (Distortion scales
  it), Relief lights the picture's brightness (Colors: Gradient or Picture; Grain adds the
  pattern), Blend lays the pattern over it (Overlay, Multiply, Screen, Soft light; Amount). The
  Picture section shows the source and has Remove picture. The picture is the source's genome,
  redrawn at whatever size is needed, so it's sharp at 8K and survives reloads and presets; a
  stirred Fluid Lab keeps its stir even if Fluid Lab is changed afterwards. Pictures nest three
  deep. A right-drag no longer pans or stirs.
- **The new Library** (`docs/library.md`). The Library column is now a 40-px rail: ▦ (or **L**)
  opens a drawer over the surround, ☆ (or **S**) saves the main image, and the count pulses on
  every save. A **Library** button in the top bar opens a full-screen gallery instead. Both have
  tabs for All, ★ Favourites and each forge, with counts, and open on the tab used last. A click
  opens a look in its forge (one undo step). Hovering a look shows ☆ (favourite), ⬇ (Export
  aimed at it) and ⋯; ⋯ or a right-click offers Rename, Export PNG, Send to Texture Forge (Warp,
  Relief, Blend) and Delete, which can be undone for 6 s. Double-click or F2 renames; the arrow
  keys, Delete and Shift+F10 work on the grid. On a phone the Library has its own sheet (▦ in
  the bottom bar), three across, with a long-press action sheet; the save toast offers Rename.
  Looks are kept in IndexedDB with 256-px thumbnails (`src/library/`), one record per write.
  The old `lumen.presets` are copied over once, in order, and left in place; their thumbnails
  are redrawn at 256 px in the background, except stirred Fluid Lab looks, which keep theirs.
  Looks of a forge this build doesn't know are kept, hidden. Without IndexedDB the Library runs
  in memory and says so.
- **Imported images** (`docs/layers.md`). Texture Forge's Picture section has **Open image…**
  (Replace with image… once it holds one), and an image dropped on the window becomes its
  picture; elsewhere a drop asks Add to Layer Forge, Warp, Relief or Blend. An image is a look
  of a hidden `image` effect (`src/effects/image.ts`), so pictures, the Library and exports hold
  one like any look. Files live in their own IndexedDB database, `lumen-images`
  (`src/images/`), capped at 8192 px (4096 on phones); JPEGs and other formats besides PNG,
  WebP and GIF are re-encoded as JPEG 0.92 so their camera rotation is baked in. Library files
  carry the images their looks use. Images that no session look or saved look uses, past the
  12 most recently used, are deleted at the next start.
- **Layer Forge** (`docs/layers.md`, key 7): up to six layers, each a forge's look or an image,
  blended by Normal, Multiply, Screen, Overlay, Soft light, Difference, Add or Color, and each
  with a job that acts on what's below: Bend (Glass or Flow), Mask (the layer under it shows
  where this one is bright or dark), Light (relief) or Recolor (through Layer Forge's gradient).
  The Layers section lists the stack top first: thumbnails, the eye, drag or ↑ ↓ to reorder,
  the selected layer's dials, a forge layer's own dials in place, and **Ring can change this
  layer**. **+ Add** takes an image or any forge's current look; the right-click menu, a
  saved look's menu and drops add layers too. The main image moves and scales the selected
  layer. The ring varies the mixing, swaps neighbours (never past a locked dial) and changes
  the looks of layers marked for it. On phones the More sheet lists the stack, without dials.
  The shader is generated per slot in `src/effects/layers.ts`; the stack helpers are in
  `src/engine/layers.ts`. Pictures became a tree of sources (any text param marked `source`),
  ring tiles and panel thumbnails draw smaller pictures, and live pictures are kept within
  96 MB; an export whose pictures would pass 1 GB draws them all smaller and says so.
- **Motion** (`docs/animation.md`, part 1 of 4).
  - **Play and the clock.** **Play** (on the main image, or **P**) runs one clock for the
    whole app. While a look moves, a time bar on the main image shows the loop and picks a
    frame, and PNG export saves the frame on screen.
  - **Each forge's Motion section** has Loop length (2 s–5 min), **Loop / Runs free**, and the
    forge's own motions:
    - Gradient Lab: Flow, Evolve;
    - Fractal Forge: Color flow, Orbit;
    - Spheroid Forge: Float, Light circles;
    - Signal Rain: Fall, Flicker;
    - Texture Forge: Evolve, Color flow, and Dive, an endless zoom into the center (running
      free it dives on; in Loop mode it starts again at each loop's end);
    - Fluid Lab and Layer Forge: none of their own.
  - **Frame 0 is the look as set**, and loops close exactly, except Dive's. In Loop mode speeds
    round to whole cycles of the outermost look's loop.
  - **Animation Forge** (key 8) is reached by **Animate** in the right-click menu, a saved look's
    menu and the phone's More sheet.
    - Its panel lists every dial of its look, edited in place. Each dial gets a motion: Sway,
      Cycle, Pulse or Wander, with Amount, Speed, Offset and a lock.
    - Its ring varies only the motion.
  - **While playing**, the ring's tiles play, and a ring grown while playing varies the forges'
    own motions too.
  - **Layers and pictures** of moving looks move. An export while playing is one moment.
  - **Phones:** ▶ is in the bottom bar.
- **Video export** (`docs/video.md`, part 2 of 4).
  - **Export's Video tab** (beside Image): MP4 (WebM where H.264 can't be encoded) or GIF;
    720p, 1080p or 4K (GIF 480, 640, 800); 24, 30 or 60 fps (GIF 25); 1, 2 or 4 loops, or 10,
    30 or 60 s running free. It counts frames as it renders, with Cancel, then saves as PNG
    export does. A look that doesn't move gets a hint instead.
  - **Every frame is drawn on its own** through `renderTiled`, from frame 0, so nothing drops
    and loops close (a player on repeat shows no jump, except Dive's). Playback pauses while it
    renders. Pictures that don't move are made once per video (`renderTiled`'s `hold`,
    `endExport()`).
  - **Encoding:** WebCodecs through Mediabunny (about 260 kB of the web build) at a target
    bitrate (32 Mbit/s for 1080p30, at most 100), written as Blob parts; GIFs through gifenc,
    a palette a frame with an ordered dither.
  - **Phones:** Share video (1080p, 30 fps, half the bitrate) and Share GIF in the More sheet's
    Motion section; the toast counts with Cancel, then a "Share video" button opens the share
    sheet.

## The user manual (branch `manual`)

Spec `docs/manual.md`; plan `docs/superpowers/plans/2026-11-08-manual.md`; controls inventory
`manual/inventory.md`.

- **What it is.** 32 chapters in seven parts (`manual/contents.json`, `manual/chapters/`): getting
  started, the core ideas, one chapter per forge (every dial in a table, in detail and in a dial
  strip), working across forges, saving and sharing, the phone, and reference (keys and gestures,
  settings, every message, troubleshooting, where your work is kept, a glossary of 73 terms).
  `npm run manual:build` makes the site (`dist-manual/`: a page per chapter, search, light and
  dark themes, phone widths); `npm run manual:pdf` prints it to an A4 PDF with page numbers in
  the contents and bookmarks. The commands, in order, are in CLAUDE.md.
- **Screenshots** come from `scripts/manual-shots.mjs`: hidden Edge on the web build, a seeded
  `Math.random`, one shot module per chapter (`scripts/manual/shots/`). Every shot has a check of
  what the picture claims, and numbered markers placed from the elements they point at. Dial
  strips draw each dial low to high; clips (MP4) show every forge motion, the Animation Forge
  shapes and stirring each Fluid Lab material. Shots are git-ignored and retaken after app
  changes (`ONLY=<chapter ids>`).
- **The ? button.** In the desktop top bar after Export (tooltip "Manual"), and **Manual** at the
  end of the phone's More sheet. On the web it opens `manual/` beside the app in a new tab; in the
  Windows app (and from a `file://` page) it opens <https://mediamanipulation.com/lumen/manual/>,
  through Tauri's opener plugin, whose permission is scoped to that address only. To keep every
  forge tab in view at 1,440 px, the bar lost the spacer's extra gap, Export and ? sit 6 px
  apart, and the tabs' side padding is 10 px (was 12); the tabs now scroll below about 1,395 px
  in a browser and 1,423 px in the Windows app (1,403 and 1,431 before).
- **App changes made for the manual** (each its own commit, with checks):
  - The planned ones: the Phone layout button on any touch device (fd69c8e);
    the Export popover closes on Esc and a press outside, and the gallery gets ✕ (83fb5bd); a
    saved look's PNG isn't named `-mutation` (4d66666); the Video tab keeps its choices until
    reload (6df3375).
  - Found while writing: the phone main image fills its box (d91c258); the desktop forge tabs
    scroll sideways with a wheel and edge fades (d98cdda, da35c24); shortcuts work right after a
    slider, list or color (5338450); Library card buttons always shown on touch screens
    (046dd8f); the phone's page dots turn the pages (501d483).
  - The ? button (this branch's last commit).
  - Test-only: `test:layers` waits for the session instead of fixed delays (8300b45, c236402).
- **Last full run** (2026-11-09):
  - `npm run manual:shots`, every module, strips and clips: 278 shots, every check passed (about
    seven minutes). Six modules were then retaken (43 shots) after their crops grew to include
    the ? beside Export.
  - After the Windows screenshots and the final fix wave: `npm run manual:build`: 34 pages, 308
    shot files, 77.1 MB (limit 120). `npm run manual:check`: all passed, 5,307 links on 34
    pages.
  - `npm run manual:pdf`: 398 A4 pages, 23.6 MB (limit 25); the folder with it 100.7 MB (limit
    120).
  - The zip: 106.5 MB, 352 entries.

### Open items for Pat

- **Version.** The manual and the build say 0.3.0, but they describe ten changes the released
  v0.3.0 doesn't have (the ? button and the nine app changes above). Recommended: bump to 0.3.1
  in `package.json`, `src-tauri/tauri.conf.json` and `src-tauri/Cargo.toml` (and the installer
  file names in `manual/chapters/install.md`), then rebuild the manual, the PDF, the zip and the
  installers, and retake the installer screenshots, which show the version (the Already
  Installed page names it). This is Pat's call, so it hasn't been done.
- **Done 2026-11-13: the web upload.** `dist-zip/lumen-forge-web.zip` (`lumen/index.html` and
  `lumen/manual/`, the PDF included) was extracted over the live `lumen/` folder. A read-only
  check found the live app, and all 347 of the manual's files, identical in size to the builds
  (the app, the manual's home page, print page and PDF by hash), with MP4 clips served as
  `video/mp4` with byte ranges. The first try failed: the 2026-11-09 zip was a plain tar made by
  Git Bash's GNU `tar.exe`, so it was rebuilt with `C:\Windows\System32	ar.exe` and tested
  with `unzip -t` (CLAUDE.md now says so). The live app from before is kept as
  `dist-zip/lumen-forge-web-rollback.zip`. Still to do: try the live app on a real phone (see
  Before the next web deploy).
- **Done 2026-11-09: the Windows screenshots and the ? click.** In a session with Pat away from
  the screen, the installer's pages (including Already Installed), the native Save and Open
  dialogs and the app's window were captured from the real app into `manual/windows-shots/`
  (committed; the build reads it when it exists), and the install, export, video and Library
  chapters show them. The dialogs' navigation panes and folder paths, and the account name in
  the installer's folder page, are pixelated for privacy. Pressing ? in the installed app opened
  <https://mediamanipulation.com/lumen/manual/> in a new Edge tab. The MSI and the SmartScreen
  warning weren't seen (a locally built exe doesn't trigger SmartScreen), so the install chapter
  words them generically.

### Oddities found while writing the manual (not fixed)

The chapters describe the app as it is, and note its oddities where a reader meets them (search
the chapters for `:::note`). Each one is a product call, listed here for Pat to decide which to
fix; if one gets fixed, the chapter's note about it has to change too. The chapters that mention
each are in brackets.

#### Likely worth fixing

- **Phone: Library write failures are silent.** On a phone, a rename, favorite or delete that
  can't be stored, or a failed **Save current**, is undone or dropped with no message.
  PhoneLayout never shows `library.error`. (messages.md, library.md)
- **Every Fluid Lab look counts as "stirred", even an unstirred one.** So it can't be exported
  from the Library ("Open it to export: its stir only plays on screen"), only one can go in a
  layer stack, and it gets no "Ring can change this layer" box. The cause is that `stirSource()`
  matches any Fluid Lab look without checking whether it was stirred. (fluid-lab.md,
  layer-forge.md, library.md)
- **Phone: in Animation Forge the Palettes buttons change a gradient that is never drawn.** The
  picture doesn't change, but each tap still adds an undo step. On desktop, the Gradient editor
  edits the held look's gradient. (color.md)
- **Animation Forge's Gradient lock does nothing.** This was already a known limit.
- **Loop mode: speeds 0.25 and 0.5 play the same as 1.** Speeds are rounded to whole cycles of
  the loop, but the sliders offer quarter steps. (motion.md, the forge chapters)
- **Runs free: pressing the time bar sends the clock back into the first loop.** The bar always
  spans one Loop length. (motion.md)
- **Pressing Play doesn't regrow the ring,** so the tiles don't vary motions until you press
  **Mutate again**. (motion.md)

#### Inconsistencies

- **Gradient Lab's wheel and pinch work the opposite way to every other forge.** Wheeling away
  makes the sweep smaller. (navigating.md, gradient-lab.md)
- **Layer Forge's Rotate turns counterclockwise,** while Texture Forge's Rotation turns
  clockwise. (layer-forge.md)
- **Cycle jumps on some dials that "wrap".** Signal Rain's Angle (−90 vs 90), Gradient Lab's
  Offset, and Color phase on Mirror or Clamp all have ends that don't match, so Animation Forge's
  Cycle jumps once per cycle. The ring also stops these dials at their ends instead of going
  round. (animation-forge.md, the forge chapters)
- **Signal Rain's drag ignores Angle.** Fractal Forge's center can also be dragged past its
  sliders' range. (navigating.md)
- **Two dials do nothing in some cases.** Warp does nothing to the texture when Second warp is 0.
  Turbulence does nothing for the Clouds, Ridged and Billow styles. The ring still varies both,
  so a tile can look the same as the main image. (texture-forge.md, looks-dials-forges.md)
- **A picture that can't be read leaves Texture Forge's color dials hidden,** even though the
  plain texture is still drawn in the gradient's colors. (texture-forge.md)
- **Screen lines are always 3 drawn pixels apart,** so they look different in tiles, the main
  image and large exports. (signal-rain.md)
- **Fluid Lab tiles draw through the main image's fluid,** so a tile's own material only shows
  once you adopt it. (fluid-lab.md)
- **An identical image opened under a new file name keeps its first name.** (images.md)
- **A stack can go inside another stack by way of Animation Forge.** "A Layer Forge look can't
  be a layer" never actually shows. (layer-forge.md)

#### Small or cosmetic

- **An Animation Forge layer's dials heading opens onto nothing.** (layer-forge.md)
- **The phone's grayed-out send buttons give no reason.** (pictures.md, phone.md)
- **Desktop layout on a phone:** the Play button covers the start of the hint, and sideways
  phones wider than 900 px don't show the hint by themselves. (phone.md)
- **The phone action sheet shows a filled star next to "Favourite"** for a look that isn't a
  favorite. Its star icon is inverted.
- **Right-click on the gradient bar adds a stop.** This comes from reading the code. A tiny
  negative value shows as "-0.000".
- **The Replace… and drop menu items wrap raggedly.**
- **Space on a focused button triggers Mutate again instead of pressing the button.** Enter
  still works.
- **Desktop tab strip:** a mouse wheel that reports in lines (Firefox) scrolls the tabs only a
  few pixels per notch.

## Review and batch stills (branch `batch-stills`)

Spec `docs/review-stills.md` (marked "as built", with a list of deviations at its end); the
manual's chapter `manual/chapters/review-stills.md`, "Reviewing and exporting stills" (part 5, after
the Library).

- **What it adds.**
  - **Marks on a saved look**: a verdict (Keep, Reject, or none: to review) and an exported mark
    (long edge, file type, shape, date), kept on the look record; Library files carry the
    verdict. Cards show a green ✓ and outline, a red ✕ and dimming, and a label such as "4K PNG";
    hover ✓ / ✕ buttons, **K** / **X** / **U** on a focused card, and the ⋯ menu's View full screen,
    Keep, Reject, Clear verdict and Mark as not exported.
  - **The filter row** under the Library's tabs (To review, ✓ Kept, ✕ Rejected, Not exported, with
    counts), remembered in `lumen.settings`; Review and Export stills… (Share stills on a phone)
    act on exactly the looks shown, and the Library's Export… follows the filters too.
  - **The full-screen viewer**: Review (or a card's View full screen) steps through the grid's
    looks with ← →, Home / End, a strip, ‹ ›, and K / X / U that move on to the next look to
    review; controls float over the picture and fade after 2 s. View full screen on the main
    image (right-click menu), a ring tile (a new right-click menu: View full screen, Save to
    Library, Export PNG…) or the phone's More › View shows one picture.
  - **Export stills…** (desktop): long edge 1K–8K, PNG or JPEG, a Format, and a folder; files named
    after the looks (cleaned for Windows, never overwriting), progress and Cancel in the filter
    row, each look marked as its file is written. Windows app: the folder dialog, once per session
    (`fs:allow-exists` added to the capability; still no static fs scope). Edge and Chrome: the
    File System Access folder picker, its handle kept in IndexedDB. Other browsers: downloads.
  - **Share stills** (phone): 1K–4K, rendered first, then shared through the share sheet in
    groups of at most 10 files / 100 MB, marking each group when its share completes.
  - Single exports of a saved look (desktop PNG, phone Share image) set its exported mark.
- **How it was verified so far.** Each task of the plan
  (`docs/superpowers/plans/`, tasks 1–10) ran its own tests: Vitest for the pure logic
  (`src/library/looks.test.ts`, `store.test.ts`, `src/stills/plan.test.ts`, `folder.test.ts`,
  `src/settings.test.ts`); the new `npm run test:library` sections `marks`, `filters`, `folder`,
  `batch`, `stills` and `viewer` (the OPFS ones over a local http server); and a new block in
  `npm run test:phone`. The docs task (2026-11-14) ran `npx vitest run` (29 files, 281 tests,
  all passing) and `npx tsc --noEmit` (clean), retook every chapter module's screenshots (174,
  every check passing; strips and clips weren't retaken), and built the manual: 35 pages and 316
  shot files, 78.8 MB; `manual:check` passed (5,694 links on 35 pages); the PDF is 423 A4 pages,
  24.6 MB, against its 25 MB limit. The full suites' final counts are filled in by the branch's
  last task.
- **Open items.**
  - **In the Windows app**: done 2026-11-14; see the next entry.
  - **On a real phone**: Share stills' group limits (10 files, 100 MB) are guesses; measure what
    iOS and Android share sheets take and adjust `shareGroups`. Also check the viewer's swipes,
    and that it fills the page on an iPhone, where Safari has no element full screen.
  - **The PDF is near its limit**: 25,977,870 bytes of 26,214,400 after the Windows folder shot
    (236,530 bytes, about 231 KiB, left). Anything more needs smaller figures (`SHRINK` in
    `scripts/manual-pdf.mjs`) or a higher limit, which is Pat's call.
  - **Oddities found while documenting** (described in the manual as they are; see the spec's
    deviations): the phone viewer's Share draws the main image at frame 0; Save to Library in a
    tile's menu doesn't light the tile's ★; and on tablets the always-shown ✓ / ✕ hide the badge
    and the exported label. (The missing visible tick, the main image exported from the viewer as
    a "-mutation", and the touch-screen computer's viewer acting as a tablet's were fixed by the
    review fixes below.)
  - **The viewer draws at most 1,024 px** on the long edge and enlarges it to the screen, so it's a
    little soft on big screens; a full-resolution (tiled) draw is a later improvement.
  - **The version label** (0.3.0, or a bump) is Pat's call, as for the manual.
- **Review fixes (2026-11-14).** A whole-branch review's findings, fixed in one wave: the viewer
  stretched pictures that aren't square (it now draws within one 1,024-px tile, in the Format's
  shape); a cancel between a picture's export tiles leaked its texture (now freed;
  `Renderer.pictureTextures` counts them); the Windows app's Folder line showed the whole path
  (`folderLabel` takes backslashes); a computer whose screen takes touch got the tablet viewer
  (the viewer now follows the last pointer, and only the phone layout says "Share"); the viewer's
  ⬇ on the main image exported it as a mutation (now as itself, by `ViewerOpen.source`); Save
  current and the phone's Rename dead-ended under a verdict filter (the filter now clears); and
  smaller ones: a visible ✓ on the current verdict in both menus, `con.x` → `con_.x.png`, a
  stored 8K brought down to 4K on phones, the Library inert behind the viewer (`aria-modal`), a
  subfolder's name counted as taken, folder errors shown in the popover, the phone's sheet closed
  mid-render doing nothing further, and the viewer's genome given to the `#test` hook
  (`viewerGenome`) instead of a `data-genome` attribute. Docs: the manual's chapters, the spec's
  deviations and a troubleshooting entry for downloads marked exported but blocked. Verified with
  `npx vitest run` (29 files, 286 tests), `tsc`, `test:library` (marks, filters, folder, batch,
  stills, viewer, drawer, gallery, actions, touch: 224 checks), `test:phone` (111), `test:video`
  (panel, decode: 35), `test:layers` (texture, library: 31), `smoke` (46),
  `desktop-baseline.mjs compare` (DOM and pixels unchanged), the shots of review-stills, library,
  phone, ring and pictures retaken (36), `manual:build` (35 pages, 316 shot files, 78.8 MB),
  `manual:check` (5,706 links on 35 pages) and `manual:pdf` (424 pages, 24.6 MB of 25: about
  390 KB left when written; superseded by the 267 KiB figure in the verification entry below).
- **Whole-branch verification (2026-11-14).** After three carried fixes: the phone sheet's `gone`
  flag is reset on mount and the viewer's full-screen effect counts live runs, so React StrictMode's
  double effect (`npm run dev`, `tauri dev`) no longer leaves Share stills dead or closes the viewer
  at once (both checked on the Vite dev server with Edge: Share stills offered its button and shared
  4 files; the viewer was still open, in full screen, after 1 s); and three manual wording slips
  (Tab, the Firefox and Safari downloads lists, "can't remember the folder" shown after Change...).
  `scripts/picture-tests.mjs` now expects "View full screen" first in the main image's menu (the
  check was stale). Results: `tsc` clean; `npx vitest run` 29 files, 286 tests; `smoke` 46;
  `test:library` 246; `test:phone` 111; `test:picture` 41; `test:layers` 92; `test:motion` 122;
  `test:video` 45; `test:fluid` 63 (all checks, none failing); `desktop-baseline.mjs compare` DOM and
  pixels unchanged; `npm run build` ok; `manual:build` (35 pages, 78.8 MB), `manual:check` passed,
  `manual:pdf` 424 pages, 24.7 MB (25,940,387 bytes of the 26,214,400-byte limit: 274,013 bytes, about 267 KiB, left), `src/manual.test.ts` 18 tests.
  - **Done 2026-11-14: the Windows app.** `npm run tauri dev` as a test copy (its own WebView2
    profile, a red banner, driven over CDP, the dialogs through Win32 messages):
    - **Change…** opens Windows' "Select Folder" dialog.
    - A batch of three looks at 2K PNG wrote 2048 × 2048 files into the picked folder and marked
      each look exported.
    - A second batch didn't ask, and the names already there got " (2)".
    - The Folder line showed only "Lumen stills", the full path in its tooltip.
    - After the app was relaunched, the first batch asked again, opening at that folder, and wrote
      " (3)".
    - **Fixed: the viewer filled only the window.** WebView2 refuses the page's
      `requestFullscreen` ("not granted"), so `src/components/viewer/fullscreen.ts` now sets the
      window's full screen in the Windows app (`core:window:allow-set-fullscreen` added to the
      capability). Review and View full screen (main image, ring tile) now cover the monitor
      (2560 × 1440), and Esc puts the window back where it was, maximized or not.
    - The folder dialog is in the manual as `manual/windows-shots/win-stills-folder.png`
      (navigation pane and path pixelated). A Windows viewer shot wasn't added: it would look the
      same as `stills-viewer`, which the capture takes.
    - Afterwards: `tsc` clean; `npx vitest run` 286; `test:library` `viewer` section; `smoke`;
      `desktop-baseline.mjs compare` unchanged; `npm run build`; `manual:build`, `manual:check`
      and `manual:pdf` (425 pages) passed; `src/manual.test.ts` 18.
  - **Still open**: phone share limits (10 files, 100 MB) are to be measured on a real phone. The
    version label is Pat's call.
  - **Parked papercuts**: on a touch-screen computer the first touch on a viewer control after
    using the mouse is lost (the second works); a stirred main image is drawn in the viewer as it
    was when the viewer opened.

## Studio Forge (branch `studio-forge`)

Built 2026-12-04, after Pat asked for a "studio forge" with clips on a timeline, six or seven basic
transitions, clips made longer or shorter in the timeline, five layers and renders of up to 5
minutes. Pat handed the design over, so the choices are Claude's: they're listed in
`docs/studio.md` under Decisions, for Pat to redirect.

- **What it is.** The ninth forge (key 9), in the desktop layout only. No ring: the picture at the
  playhead over a timeline of five tracks, and a panel for the selected clip. A clip is any forge's
  look or an image, with a start, a length, a speed, its look's own start time, an opacity, a blend
  and a way of arriving and of leaving: Cut, Crossfade, Dip to black, Dip to white, Wipe, Push,
  Zoom, Iris or Blur. Drag to move (across tracks too), drag an end to trim, Split (B), Duplicate
  (Ctrl+D), Delete, Close gaps, a dot to switch a track off, zoom. Clips come from + Add clip (a
  forge's current look, an image file, saved looks, All ✓ Kept looks) or Add to Studio Forge in
  the right-click menus.
- **The video** needs nothing new: the timeline is the look's loop (at most 300 s), so the Video
  tab's 1 loop is the whole thing.
- **How it's built**: `docs/studio.md`, and the Studio Forge paragraph of `CLAUDE.md`. The renderer
  gained per-source clocks (`GpuInfo.picture`'s third argument, `EffectDef.sourceClock`), sources
  that aren't params (`EffectDef.sources`), and `dropUnused` between the frames of a held export.
- **The top bar** was tightened so nine tabs fit at 1,440 px (tab padding 10 → 5 px, tab gap 2 → 1,
  bar gap 12 → 10). The desktop baseline therefore differs from before in its DOM and top bar.
- **Tests.** `src/engine/studio.test.ts` (34 tests) and `npm run test:studio` (8 sections; all
  pass). `ONLY=long npm run test:studio` rendered a 5-minute timeline of 60 clips with every kind
  of transition at 1280 × 720 and 30 fps: 9,000 frames in 152 s, a 194 MB MP4 that plays to its
  end, with no export-sized picture left behind.
- **The manual**: chapter `studio-forge` (the 34th), five shots, glossary entries (Clip, Playhead,
  Timeline, Track, Transition), and mentions in the chapters that list forges, menus and keys.
  All 179 shots were retaken (the top bar changed): `manual:build` 70.9 MB, `manual:check` passed,
  `manual:pdf` 438 pages. The PDF came to 25.3 MB, over its 25 MB limit, so the figures' JPEG
  quality in `scripts/manual-pdf.mjs` (`SHRINK.quality`) went from 0.8 to 0.76: 23.6 MB.
- **Elsewhere.** A Studio look can be Texture Forge's picture or a Layer Forge layer (both in
  `test:studio`'s `nest`), and Layer Forge's + Add lists it. It can't be animated ("A Studio Forge
  look has no dials to animate"): Animation Forge's Replace… leaves it out.
- **The other suites on this branch** (2026-12-04): unit 322, smoke, motion, layers, picture,
  library, phone and fluid pass (picture's and fluid's counts of menu items and forges were
  updated; one fluid run reported a single failed check that a rerun didn't repeat, and its name
  wasn't captured). The desktop baseline was saved again: its DOM gained the tab, the main image's
  pixels are unchanged.
- **`npm run test:video` fails 2 checks, and did before this branch**: "frame 0 is the look at
  t = 0" (mean diff 6.90, limit 4) and "frame 24 is the look at t = 1" (7.06, limit 7). The build
  from before Studio Forge (`dist-zip/lumen/index.html`, the live one) gives the same numbers, so
  it's Edge's H.264 encoder since these last passed on 2026-11-14, not the app. The frames are the
  right ones (34.6 from three frames on). The margins are left as they were; whether to widen them
  or raise the bitrate is open.

### Open for Pat

- **Merge, push, version label, upload**: none done. The branch sits on `manual`, which is itself
  not merged into `main`.
- **The Windows app** hasn't been run with Studio Forge.
- **A 5-minute video above 720p** wasn't rendered. At 1080p it would be over 1 GB, held as Blob
  parts until it's saved; whether WebView2 and a browser hold that is unmeasured.
- **Stirred Fluid Lab clips** have the refusal rule unit-tested (one stir per timeline) but no
  browser test.
- **Not built**: sound, picture-in-picture, keyframes, Studio Forge on phones.

## Alien Forge (branch `alien-forge`)

Built 2026-12-20 from a prototype Pat played with first (`docs/alien.md` has the design, what was
decided and how it works). Eight surfaces, eight skins, 18 dials and two motions; Layer Forge's Material
job with six quick materials.

- **Looks from before draw the same**: 22 of them, pixel for pixel, against the build of 2026-12-05
  (`BASE_WEB=… ONLY=stable npm run test:alien`), and the fingerprints in `plainShaders.test.ts` hold.
- **Passing on the RTX 4090**: Vitest (336), `test:alien`, smoke, layers, picture, library, phone,
  studio, fluid and motion. Zircon drifting and Animation Forge turning Strangeness both play at 60
  frames a second there.
- **Failing, and not from this branch**: `test:video`'s decode section, two checks of how close a
  video's frames are to the look (mean difference 6.9 and 7.1). The build of 2026-12-05 gives the same
  numbers, so it's Edge's encoder: given a target bitrate, its hardware H.264 now spends about a fifth
  of it on busy pictures. A constant quality gives clean ones (measured for the sizzle reel,
  `scripts/video/sizzle.html`).
- **To do**: the Windows app, a real phone (speed above all), and a weaker GPU.

## Verified

In the cloud session:

- All 5 shaders compiled with glslangValidator, and the Rust shell passed `cargo check`
  on Linux.
- A 2K export showed no seams at tile boundaries.

On Windows 11:

- `npm run build`, `npm run build:web` and `npm run tauri build` pass. The NSIS and MSI
  installers build, locally and in the GitHub Actions workflow (first run on 2026-10-21,
  manual dispatch on `main`, succeeded).
- `npm run smoke` passes 28 checks. On Windows, point it at Edge with
  `CHROME_PATH="C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"`.
  - all 6 effects render, and each shows 12 mutations;
  - a drag stirs Fluid Lab;
  - picking a mutation updates the lineage and enables undo;
  - the wheel zooms Texture Forge 40 doublings deep with detail intact;
  - a tile's ★ saves it without touching the center;
  - a 1K PNG exports at the right size;
  - the device is detected correctly on desktop and phone;
  - the Honey button sets Thickness to Honey's value;
  - there's no sideways scroll at phone width;
  - pinch zoom gains exactly log2(finger spread);
  - there are no console errors.
- In the real app over WebView2: all effects render, picking, undo and the wheel work,
  and the device chip reads "Windows app".
- Save and open dialogs write and read files on another drive (`E:\`) with the
  dialog-only fs scope. Writes without a dialog are refused everywhere.
- Worst-case 8K exports on the RTX 4090: Fractal Forge (Power 6, 1500 iterations,
  all-interior view) and Texture Forge (Cells, 8 octaves, relief 3). Neither caused a
  driver reset or context loss, and the progress bar never stalled. Exports also keep
  going while the window is minimized.
- Texture Forge's endless zoom: 18 existing looks render the same as before at zoom 0
  (mean difference ≤ 0.5/255). Crossing each doubling is as smooth as any other zoom
  step, at depths from 2^-4 to 2^301. A drag at 2^415 is pixel-exact.
- Fluid Lab (`npm run test:fluid`, 63 checks on the RTX 4090 in headless Edge):
  - the simulator: a still fluid stays still, replays are bit-identical, honey moves
    less than water (5.2× less far at 128 cells, 3.3× at 512) but still flows, and violent flicks stay finite;
  - the host: a live stroke replays identically, undo resumes from a snapshot exactly,
    thickness and Format changes re-simulate, recording stops at the cap, and a held
    host stays still; a replay's ticks per frame start at 8 and follow the frame time;
    idle ticks on a still fluid are skipped with a bit-identical result (a log with a
    180-tick gap steps 220 of its 400 ticks, an empty log none);
  - stirring in the app: a drag stirs and enables Undo; Ctrl+Z restores the pre-stroke
    picture byte for byte; a reload replays the stir to within the GPU's last-bit drift
    (see Known limits), and a different stir fails that comparison; a stroke's end
    doesn't re-simulate, and a change mid-stroke waits for the stroke to end; a
    pointercancel or a switch of effect mid-drag still commits the stroke; Ctrl+Z waits
    while a stroke is drawn; Clear stir gets the unstirred picture back; the wheel sets
    the brush without regrowing the ring, and a picked mutation keeps it; a pick right
    after a stroke keeps the stroke; Randomize keeps the stir and the brush; a full log
    says so and takes no more strokes; on a phone a one-finger drag stirs without turning
    the tile pages, and a pinch sets the brush; the fluid's grid follows the Format, not
    the window, so resizing never re-simulates; an export waits for the fluid to settle,
    and no stroke starts while it renders; ring tiles show the settled flow after a
    reload, a Format change and a stroke, on the desktop and a phone; a lost GL context
    stops Fluid Lab without a tick into it, and the app keeps working;
  - phase 2, the simulator: Newtonian materials run phase 1's 56 passes and the switch is
    continuous (a dial at 1e-7 matches 0); non-Newtonian replays are bit-identical and snapshots
    keep λ and e; a dial turned off leaves its field at rest; extreme dials stay finite; λ breaks
    down under stirring and rebuilds; Thickness works across its range and the other dials
    respond gradually near 0;
  - phase 2, the materials (displacement at 512 cells): Ketchup thins when stirred fast,
    Oobleck stiffens, Toothpaste needs a push, Slime springs back, and jammed fluids come to rest;
  - phase 2, the host and app: a dial change re-simulates in that material, snapshots never
    cross materials, and old sessions without the new dials load Newtonian;
  - phase 2, the buttons: a material button sets all five dials and one Undo restores them;
    the panel names the closest material ("Closest: …"); buttons ignore locks while mutation
    doesn't (Thickness locked and checked, 24 tiles, with an unlocked control); on a phone the
    More sheet sets the material;
  - Randomize in Fluid Lab picks a material (within the jitter of one of the six) and a locked
    dial keeps its value;
  - without float render targets, or if the simulation can't start, Fluid Lab is
    hidden and the other effects work.
- Pictures (`npm run test:picture`, headless Edge on the RTX 4090; see `docs/pictures.md`):
  - every effect's default look, and Texture Forge without a picture in all six styles, at
    Relief 0 and zoomed in, render pixel-identical to the build before (`BASE_WEB`), and
    `desktop-baseline compare` passes;
  - Warp at Distortion 0 and Relief 0 shows the source to within 0.15/255; Warp, Relief and
    Blend each render and differ; a reload restores the picture;
  - a 2K export is 2048×2048 with no blank tiles and framed like the view (0.7/255 at Relief
    0), a ring tile exports at 16:9 framed like the tile, and the full-size picture is freed;
  - the right-click menu sends a stirred Fluid Lab; Fluid Lab is untouched; one Ctrl+Z takes
    the picture out; after Clear stir in Fluid Lab the sent picture is unchanged (0.00/255); a
    Format change redraws it at 16:9; three layers render and then the menu is disabled;
  - the Picture section hides the dials a mode doesn't use, a mode change is one undo step,
    Randomize, Mutate again and a picked tile keep the picture and mode, and Remove picture
    gives the plain look back;
  - on a phone the More sheet sends a picture and switches the mode;
  - a picture that can't be read (bad JSON, an unknown effect, a damaged gradient) draws plain
    Texture Forge with no console errors, the Picture section says so, and Remove picture
    clears it; a picture five layers deep renders (the innermost draw plain).
- The Library (`npm run test:library`, 86 checks in headless Edge, and the Library section of
  `test:phone`; 2026-11-02, on `library`):
  - old presets migrate once, in order, unknown forges kept, thumbnails redrawn at 256 px
    except a Fluid Lab look's; `lumen.presets` is left alone; a save survives a reload;
  - with a foreign `lumen` database or no IndexedDB, the Library works in memory and says so;
    a failed write is undone and reported; a save pressed straight after loading lands;
  - the drawer and the gallery open and close by button, L, Esc and the dimmed area, the
    surround's keys are off while either is open, tabs count and filter and are remembered,
    and a look opens in its forge as one undo step;
  - favourite, rename (Enter, Esc, blank), delete with Undo in place (and only the last of two),
    the Delete key, the arrow keys and Shift+F10, ⬇ export, Send in three modes up to three
    layers, import of version 1 and 2 files and export of a tab;
  - a Fluid Lab look where floats are missing is dimmed and offers only what works, and a look
    that depends on a stir can be sent but not exported from the Library;
  - presets and files with a genome the renderer can't draw are skipped, not fatal;
  - on a phone: the sheet, three across, sideways tabs, long-press actions with no native
    dialog, Undo in the toast, "Saved · Rename" from any tab, and a rename field with Save that
    keeps the name on leaving it;
  - `desktop-baseline compare`: the main image is pixel-identical and the DOM differs only by
    the Library. Vitest 49, smoke 29, phone 72, picture 41 and fluid 63 checks pass.
- Layer Forge and images (`npm run test:layers`, 2026-11-06, on `layer-forge`, in headless Edge):
  - images: Open image… and drops in Texture Forge, the drop menu elsewhere, a text file
    refused, a reload restoring the image, a missing image's note, and the phone's Open image…;
  - the Library: a look saved straight after an image comes in has it in its thumbnail; Export…
    carries the image and a fresh profile's Import brings it back and draws it; cleanup keeps
    the 12 most recent and what's in use; an export with an image lost from storage still works;
  - combining: every job changes the image; Bend at Strength 0, opacity 0 with no job, and a
    hidden layer each leave the image pixel-identical, and a black Bright Mask hides the layer
    under it exactly;
  - the desktop panel: rows, + Add (file, forge look), the eye, ↑, dragging a row, Remove and
    undo, the selection after removes and undos, moving and scaling with the main image, a
    forge layer's dials in place, the drift box with tiles at Wild, Randomize, Add to Layer
    Forge from the right-click menu, the Library and drops, the full stack's reasons, and a
    missing image's Replace…;
  - phones: the chip, the More sheet's list, Add image, Add look, ↑, the eye, ✕, a drag on the
    main image and the Library's action sheet;
  - exports: a 2K export straight after an image comes in has it and no black tile; six layers
    at 8K say they'll be drawn smaller.
  - a missing image settles (no redraws) and draws as soon as a Library import brings it back.
  - Existing looks render pixel-identical to 0.2.0 (`BASE_WEB` in `test:picture`), and the
    desktop DOM differs from before only by the Layer Forge tab. Vitest 81, smoke 29, phone 72,
    fluid 63, picture 56, library 86 and layers 92 checks pass.
- Motion (`npm run test:motion`, 2026-11-07, on `animation`, in headless Edge):
  - **Every forge's own motion:** frame 0 is pixel-identical to the look without it. A hair
    past 0 the moving shader draws frame 0. The step across a loop's end is no bigger than one
    mid-loop, and mid-loop it moves.
  - **A moving shader that won't compile** draws the still look and warns once.
  - **Dive:** each moment is pixel-identical to the look zoomed that deep into its center:
    frame 0, half a loop in, five loops in running free, and climbing out. In Loop mode it's
    back at frame 0 after each loop. Five doublings deep, a drag moves the texture exactly with
    the pointer.
  - **Play, Pause and the P key.** The time bar shows only for a moving look, and dragging it
    pauses and sets the clock. Paused, nothing redraws, and neither does a look that doesn't
    move. Loop length works at 2 s and 300 s while playing.
  - **Animation Forge:**
    - Animate works from the right-click menu and from a Library card, and an Animation Forge
      look opens as it is.
    - A dial's Shape can be set and undone, and the look's dials edit in place.
    - Adopting ring tiles never changes the look's dials.
    - Moves for missing dials, and moves that can't be read, are ignored.
  - **The ring:** paused rings keep the center's motion; rings grown while playing vary it.
    Tiles play.
  - **Pictures and layers:** an Animation Forge layer and an evolving picture move, redrawn in
    place with no new textures. An export while playing is one moment with no seam, and the
    Export button works while playing.
  - **Phones:** ▶ in the bottom bar fits at 360 and 390 px, with the time bar, the More sheet's
    Motion and Animate, and the note on a still look.
  - **0.2.0** (`BASE_WEB`) shows a moving look as its frame 0 and hides Animation Forge looks.
  - **Speed:** 60 frames a second on the RTX 4090 for Texture Forge Evolve, for a dive 4,000
    doublings deep, and for six evolving layers, each with the ring.
  - **Unchanged:** existing looks render as before against 0.2.0, and every plain shader's
    source is unchanged (`plainShaders.test.ts`). The desktop DOM differs only by the new tab,
    Play and the Motion section, and the main image's pixels are unchanged.
  - **Review:** a fresh review found 5 important problems, and one minor one was promoted.
    Each was fixed with a check that failed first:
    - a still look left at half resolution;
    - Signal Rain's ties at the loop seam;
    - a saved look exporting at the clock's moment;
    - caches thrashing in big rings;
    - phones playing off-screen tiles;
    - shedding misreading 30 Hz screens.
  - **Counts:** Vitest 142, smoke 29, phone 72, fluid 63, picture 56, library 86, layers 92 and
    motion 126 checks pass.
- Video export (`npm run test:video`, 2026-11-07, on `animation`, in headless Edge):
  - **The files:** an MP4 of an evolving Texture Forge decodes at its size and length; frame 0
    matches the look at t = 0 (mean error 3.0 of 255), a mid-loop frame its moment (6.5, and
    35 from three frames on). A GIF decodes with 50 frames of 40 ms, frame 0 matching (2.8).
    Running free, 1 s at 30 fps is 30 frames; 3:2 at 720p encodes at 1280 × 854.
  - **The Video tab:** the hint on a still look, the dims line, Render downloads an `.mp4`
    (playback paused while it renders and playing after), Cancel stops it with no download,
    GIF downloads a `.gif`, and the Image tab still renders PNGs.
  - **Pictures:** 48 frames of a Texture Forge picture of a still look made the picture once,
    and the video let its full-size pictures go.
  - **Phones:** Share video waits for a look that moves, counts in the toast, then hands the
    share sheet an MP4 from the tap; Cancel in the toast stops it; Share GIF hands over a GIF.
  - **Bitrate:** measured on a busy Texture Forge at 1080 px (see `docs/video.md`); the
    target sits at the knee of error against bitrate.
  - **Limits and failures:** a 30 s loop's GIF stops at 20 s and says so; a lost context
    mid-video stops it with "the graphics driver reset" (before the fix it saved the last good
    frame over and over); 4K at 60 fps encodes as MP4 and decodes.
  - **Unchanged:** the desktop DOM and main image match the baseline from before the tab. An 8K
    PNG export with tiles slowed to 40 ms still paints all 64 steps of its progress bar.
  - **Review:** a fresh review found 2 important problems, each fixed with a check that failed
    first: a lost context saved a broken video as a success, and a long loop's GIF grew one
    buffer past a gigabyte (GIFs now stop at 20 s and phone videos at 60 s, and GIF frames are
    Blob parts). Its minors are under Known limits.
  - **Counts:** Vitest 174, smoke 29, phone 72, fluid 63, picture 56, library 86, layers 92,
    motion 126 and video 43 checks pass.
- The smoke test's Honey check needed its second page brought to the front and given time to
  start listening for keys (it failed the same way on the build before this branch).
- The user manual's branch (`manual`, 2026-11-09, in headless Edge on the RTX 4090), after
  the ? button: Vitest 243, smoke 45, phone 81, picture 41, library 88, layers 92, motion 122
  and video 44 checks pass (picture's comparison with an older build, and motion's, run only
  with `BASE_WEB`, and weren't). `test:layers` passes completely
  now that it waits for the session. The desktop baseline was saved again on purpose for the ?
  button. `npm run tauri build` builds both installers with the opener plugin. After the final
  fix wave: Vitest 248 and smoke 46 pass, and the desktop baseline compares unchanged.

## Not yet verified

1. **An integrated GPU.** All Windows testing used an RTX 4090.
2. **Fluid Lab on a phone or an integrated GPU: replay frame time.** A tick is 56 passes
   over a 512² grid for Newtonian materials and up to 61 otherwise, and the variable-ν
   diffusion reads about twice the texels of DIFFUSE, which matters on phones. Replays run
   on every reload, Format change, any of the five dials, a material press, pick
   and deep undo. They now step 8 ticks in their first frame and adapt to the frame time
   (up to 120), and skip idle ticks while the fluid is still untouched, but nobody has
   measured a replay on a weak GPU. A browser that runs frames at 30 Hz (some phones in
   power saving) never grows the batch past 8, so a long stir replays slowly there.

## Before the next web deploy

- **Measure Fluid Lab on a real phone first.** Open a long stir (a minute or more), reload,
  and change the Format: the page must stay responsive while it replays.
- **A rollback shows the Library as it was at the switch to IndexedDB.** This build copies
  `lumen.presets` into IndexedDB once and never writes it again. An older build reads that key,
  so after a rollback it shows the looks saved before the switch, not those saved since (they
  stay in IndexedDB), and what it saves stays in localStorage: coming back to this build doesn't
  copy those again. The build live now (before Fluid Lab) also drops presets of effects it
  doesn't know from `lumen.presets` on its next Library change; the copies in IndexedDB are
  untouched.

## Open items

- **Fluid Lab after a lost GL context.** It stops (no ticks, strokes or replays, one
  console error) and its picture freezes like every other effect's; the rest of the app
  keeps working. The spec's Errors and limits promise a rebuild by replaying the stir on
  `webglcontextrestored`; that isn't built. The five other effects don't handle a restore
  either.
- **Replay cost on weak GPUs** (see Not yet verified). If a phone struggles: a 256-cell
  grid on phones (which would change how the materials behave, not just what they cost: see
  the grid-dependence item below), creating the host only when Fluid Lab is first shown, and moving the
  tick budget into the scheduler (before phase 3's ring replays).
- **Fluid material behaviour depends on the grid (a risk for phase 3).** Twenty Jacobi sweeps
  of viscous diffusion under-converge at 512 cells, so a yield stress gives way much sooner
  there than at 128. The materials are tuned and tested at the main view's 512 cells, so
  128-cell ring tiles would misrepresent yield and thickness.
  - At 128, Toothpaste's strong stroke moves 0.06 of Water's displacement (0.20 at 512), and
    Oobleck's fast-to-slow ratio is 1.40× Water's (0.63×).
  - Phase 3 must either simulate tiles at the main grid or upgrade the viscous solver
    (multigrid is the likely fix). See docs/fluid-lab.md, Errors and limits.

## Known limits

- Pictures: lineage thumbnails and ring tiles whose Fluid Lab picture differs from the center's
  draw through the center's flow (as Fluid Lab's own tiles do; phase 3's flow cache fixes both),
  and switching between Fluid Lab and a Texture Forge holding a different stir replays a stir
  each way. An 8K export holds its picture (about 360 MB with mipmaps) per layer while it runs;
  past `MAX_TEXTURE_SIZE` the picture is capped and comes out softer. The picture doesn't
  zoom: Texture Forge's zoom moves the noise. Nothing measured yet on a phone or an
  integrated GPU.
- Layer Forge: one layer per stack can hold a stir (the one live simulation), and a Fluid Lab
  layer is drawn through it like any Fluid Lab picture. Phones have no dials for layers, as for
  every forge. A layer's own gradient can't be edited in place. Layers the ring may change get
  their own small pictures in every tile, so six of them make the ring slow to fill. Tuning
  constants (Glass, Flow, Light) were set by eye on an RTX 4090. Nothing measured on a phone.
  Locks on a layer's dials move with it when it's moved or removed, but an undo of that move
  doesn't move them back (locks aren't in the history). A stack whose shown layers are all in
  Soft light, Overlay or Multiply over the black background draws black, as the formulas say;
  Pat calls it an edge case to fix later (bottom layer always Normal, or a grey background).
- Motion:
  - Speed on a phone or an integrated GPU is unmeasured. On the RTX 4090, Texture Forge Evolve
    and six evolving layers both play at 60 frames a second with the ring.
  - Fluid Lab has no motions of its own, and playing never runs its simulation: a stirred fluid
    holds still.
  - Dive goes straight into the view's center and stops at the deepest zoom (4096 doublings,
    hours in). A dive that steers is part 3, journeys. A dive can't loop seamlessly, so in Loop
    mode it jumps back at each loop's end.
  - A Julia set changes by whole regions for a slight move of its point near the Mandelbrot
    edge, so Orbit on Fractal Forge's default point races near its start.
  - While playing, the page is busy enough that the 400-ms session write can land a second or
    more late.
  - Exports made while playing can differ from paused ones by a level in a few pixels (rounding
    when a tile is copied out of WebGL).
  - At 360 px the phone's bar shows Mutate as an icon alone, to make room for ▶.
  - The tiles' and main view's shedding thresholds (20 ms, 33 ms) were set by eye.
  - Left from the review:
    - Animation Forge counts dials at speed or amount 0 as moving, and keeps moves for dials
      its look lacks until the next Replace.
    - Pulse starts each cycle at full slope.
    - The phone's time bar is thin, and its readout shows on hover only.
    - A time-bar seek in Runs free goes to the first loop.
    - Dragging an Animation Forge look that holds a stack does nothing.
    - Animation Forge's Gradient lock does nothing.
    - A lock on a dial set back to Still is invisible.
    - A paused view can keep an export's moment in a picture.
    - Fractal Palette interior at Color phase 1.0 jumps once per loop.
    - The phone bar's buttons are 40 px.
  - Journeys, and sound and live, are parts 3–4.
- Video export (more in `docs/video.md`):
  - GIFs of busy looks are big (about 9 MB for 2 s of Texture Forge at 480 px), and hardware
    H.264 overshoots a busy look's bitrate by about half.
  - While the window shows, a video renders at most one frame per screen frame.
  - At 4K, aspects other than 16:9 and 9:16 need H.264 level 6, which hardware encoders may
    refuse; those come out as WebM (VP9 in software, slower).
  - GIFs stop at 20 s, and phone videos at 60 s.
  - Nothing measured on a phone, an integrated GPU or in the Windows app's own WebView2 yet
    (the tests ran in headless Edge, which has the same encoder). A minimized Windows app may
    hold a render until it's shown again, as it would a PNG export.
  - Left from the review:
    - Cancel pressed during the last frame or while the file is finished is ignored, and the
      video saves.
    - After a ring tile's video, closing the popover over a still main look hides the progress
      and Cancel (the render goes on and saves).
    - Switching to the desktop layout during a phone's Share video doesn't cancel it.
    - During a long render, live pictures of imported images keep their export-time keys, so a
      Layer Forge look opened then can stay blank until the next change.
    - Phones say "Couldn't make the video" without the reason (such as no encoder).
- Images: JPEGs are re-encoded once when they come in (quality 0.92). A Library file with
  images can be large. Older builds ignore `lumen-images`, hide Layer Forge looks, and show a
  Texture Forge picture of an image as one that can't be read.
- Fractal zoom stops around 2^17 because shaders use 32-bit floats. Fine detail starts
  to block up near 2^15 on screen, and about 3 doublings sooner in 8K exports. Deeper
  zoom needs emulated doubles or perturbation theory.
- Fluid Lab replays are normally bit-exact within a page, but between page loads the GPU
  occasionally differs in the last bit: about 60,000 of 524,288 flow values off by
  ≤ 6e-7 in 2 of 6 runs, already at the old drag. A lively stir can grow that into a
  few pixels (5–13 bytes of a 327² view), so a reload can very rarely look 1 level
  different in a handful of pixels. Within a page it happens too, in the full
  `test:fluid` run: the app's live flow (ticked frame by frame) sometimes comes out up to
  4e-6 off a pumped replay of its stir in the same page, with the stir, thickness and tick
  count identical. In the resize check that was 1 of 5 runs at 3e30772 and 6 of 9 after the
  final fix pass, but 0 of 24 with the page run on its own on either build; pumped replays
  always agree with each other. Tests that replay twice in a page compare exactly; tests of
  the app's live flow against a replay allow 1e-4, and check the logical state exactly.
- Phase-1 Fluid Lab looks replay visibly differently after phase 2 (the Thickness remap and
  the κ warm start), and an old preset's stored thumbnail no longer matches what it loads as.
  Phase 1 was never deployed, so only local sessions and presets are affected.
- Saved looks live in IndexedDB. In the Windows app that's WebView2's profile directory, so
  they don't travel; Export… writes a file that does. A folder of looks on disk would be better.
- A saved look that depends on a stir can't be exported or shared from the Library (open it,
  then export): the one live fluid plays only the main view's stir. Fluid Lab phase 3's flow
  cache would lift this.
- Two browser windows of the web app don't see each other's Library changes until a reload
  (nothing is lost: every write is one look).
- On a 390×844 phone in headless Edge the main canvas came out 720×360 at the Square Format,
  so the main view may be drawn stretched (seen while checking Library thumbnails, which are
  right; not investigated).
- The browser preview on claude.ai runs in a sandbox and can't save files. The app
  says so instead of failing.

## Suggested next work, in priority order

1. **Finish verification**: the items above, especially Fluid Lab on a real phone, and Motion's
   speed on one.
2. **Animation, parts 3–4** (`docs/animation.md`; part 1, Motion, and part 2, video export,
   are built):
   - journeys from look to look, and dives that steer through the endless zoom (Dive goes
     straight in);
   - sound and a live mode. Sound is always optional.
3. **Fluid Lab, phases 3–5** (phases 1–2 are built): ring replays, stirring other effects,
   and Keep flowing. The full spec, with physics, architecture, phases and tests, is in
   `docs/fluid-lab.md`; each phase gets its own plan in `docs/superpowers/plans/`.
4. **More for images.** Images can now be opened, kept and layered (`docs/layers.md`). Filter
   effects that take one as a texture are next: Twirl, Glass Lens (refraction through a bump
   map), Page Curl. Fluid Lab phase 4 adds **Stir in Fluid Lab** to the picture menu, which an
   image can use as its dye. A round trip from a Layer Forge layer into its own forge (with that
   forge's ring) was set aside for now.
5. **More generators**: flame fractals (iterated function systems, which need
   accumulation buffers, so plan a ping-pong framebuffer), plus kaleidoscope,
   interference, and star or lens-flare fields.
6. **Mutation ergonomics**: right-click a tile to lock what made it different. Add
   "breed" (pick two tiles and cross their genomes) and an animated morph between the
   center and a hovered tile.
7. **Looks as files**: a folder of `.lumen.json` files on disk, plus drag-and-drop
   import.
8. **Later**: a 64-bit `.8bf` Photoshop/Affinity filter that reuses the same GLSL. This
   was the "hybrid" option discussed at the start. It's a separate C++ project and
   should not happen before the standalone app is solid.

## Commands

See `CLAUDE.md`.
