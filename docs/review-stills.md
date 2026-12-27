# Review and batch stills: design spec

> **As built** on branch `batch-stills` (2026-11-13/14). The sections below are the design as
> agreed; where the build differs, [As built: deviations](#as-built-deviations) at the end says
> how. The user's view is the manual's chapter `review-stills` ("Reviewing and exporting stills").

## Goal

Turn a Library of dozens or hundreds of saved looks into finished still images without
exporting them one at a time, and keep track of two things for every look: **whether you've
judged it** (keep or reject) and **whether its still has been made**. Any picture in the app
can also be seen full screen from its right-click menu.

Today a still is made by opening the Export popover for one look, picking a size, pressing
Render PNG and choosing a file name. Nothing records which looks have been exported, and the
only mark a look can carry is ★ favourite.

Decided with Pat (2026-11-13), with mockups in `.superpowers/brainstorm/` (git-ignored):

- **Track both**: a verdict on each look (keep, reject, or none yet, which means "to review"),
  and an exported mark. Both separate from ★ favourites.
- **Size and file type chosen per batch**: 1K, 2K, 4K or 8K, PNG or JPEG, remembering the last
  choice.
- **Review in two places**: filters and K / X keys in the Library grid for quick sorting, and a
  full-screen viewer for close calls (option C; rejected: only one of the two).
- **A batch is what the grid shows**: set the tab and filters, and Export stills… exports
  exactly those looks (option A; rejected: a separate "which looks" choice in the panel).
- **The viewer's controls float over the picture and fade** (option A; rejected: fixed bars
  that shrink the picture).
- **Every right-click menu gets View full screen**: the main image, Library cards, and the ring
  tiles, which get a right-click menu for it.
- **Files go straight into a folder** (approach 1; rejected: one ZIP, which holds the whole
  batch in memory, about 2 GB for 50 looks at 8K; and a save dialog per file).
- **Phones share through the share sheet**, which reaches iCloud Drive, Google Drive,
  Dropbox, OneDrive and Photos through the apps installed. Rejected for now: signing in to
  cloud providers from the app (an app registration with each provider, a privacy policy, and
  tokens kept in the browser).
- **All docs and the manual are updated** with the new features (see Docs and manual).

## What you see and do

### Marks on a look

- **Verdict**: **Keep**, **Reject**, or none. A look with no verdict is **to review**. Every
  look starts that way, including all existing ones.
- **Exported**: set when a still of the look is written, by a batch or by exporting that one
  look from the Library or the viewer. It remembers the last export's long edge, file type,
  shape and date. Exports of the main image don't set it (the main image isn't a saved look).
- **In the grid** (drawer, gallery and phone sheet alike):
  - kept: a green ✓ badge at the bottom left of the thumbnail and a green outline;
  - rejected: a red ✕ badge there, the thumbnail dimmed;
  - exported: a small label at the bottom right of the thumbnail, such as "⬇ 4K PNG";
  - ★ favourites keep their gold star at the top left, unchanged.
  - On a look that can't open on this device, the "Can't open on this device" note keeps the
    bottom edge; its verdict still shows as the outline or dimming.
- **Marking with the mouse**: hovering a card shows **✓** and **✕** buttons at its bottom
  left, in the badge's place (as the hover ☆ takes the ★'s place), the set one lit. Pressing
  the one that's already set clears the verdict.
- **Marking with the keyboard**, on the focused card: **K** keep, **X** reject, **U** clear.
- **On touch screens** (tablets with the desktop layout) the ✓ and ✕ buttons always show, as
  the card's other buttons do.
- **The ⋯ menu** (and right-click) gains, at the top, **View full screen**, then **Keep**,
  **Reject** and **Clear verdict** with the current one ticked, and, on an exported look,
  **Mark as not exported** (for when the files were deleted and the look should count again).

### The filter row

A row under the forge tabs, in the drawer, the gallery and the phone sheet:

- **To review**, **✓ Kept**, **✕ Rejected**: at most one is on; pressing the one that's on
  turns it off, which shows every look. Each shows its count within the current tab.
- **Not exported**: an on/off chip with its count, combined with the verdict filter.
- **Review** and **Export stills…** at the right end of the row (desktop), acting on exactly
  the looks shown. Both are disabled, with a reason in the tooltip, when nothing is shown. In
  a narrow drawer the two buttons wrap onto their own line, still at the right.
- The filters persist, like the last tab (`lumen.settings`).
- **Under To review** a card leaves the grid as soon as it's marked, and focus moves to the
  card that took its place, so the grid works as a queue.
- **The empty note** names the filter: "Nothing to review in Fractal Forge" or "No kept looks
  left to export".
- **Export…** (the Library file) writes what the grid shows, so a filtered Library exports
  just those looks. With no filter on, it's as before: All still includes looks this build
  hides.

### The viewer

One full-screen viewer, opened two ways:

- **Review** in the filter row opens it on the looks the grid shows, at the focused card (or
  the first). **View full screen** on a Library card opens it on that card, with the grid's
  looks around it to step through.
- **View full screen** on the main image or a ring tile opens it on that one picture.

It fills the monitor (the browser's full-screen mode; in the Windows app the window's, see
How it works) on a black background, and draws the picture live at the screen's size in its
shape: a saved look as its still will come out (frame 0, as cards and exports show it), the
main image or a ring tile as it is on screen (moving, if it's playing).

- **Controls float over the picture**: at the top, the verdict and "7 / 31 · Kept · Not
  exported" (the position and the filters it was opened with) and ✕; at the bottom, a dark
  fade with the name and forge, **✕ Reject**, **✓ Keep**, **⬇** (export this one), **Open**
  (load it in its forge, closing the viewer and the Library), and a strip of the looks with a
  green or red bar under each decided one. ‹ and › at the sides.
- **They fade** after 2 s without the mouse moving, leaving only the picture; moving the mouse
  brings them back. The cursor hides with them.
- **Keys**: **← →** step; **K**, **X**, **U** mark and then move on to the next look still to
  review (after the last one: "All reviewed", staying put); **Home** / **End**; **Esc** closes.
  When marking, a large ✓ or ✕ flashes in the middle for 400 ms.
- **The list doesn't shrink while you mark**: it's the looks the grid showed when the viewer
  opened, so ← goes back over looks already decided. The grid catches up when the viewer
  closes.
- **From the main image or a ring tile**: no strip, no stepping, no verdict. **☆** saves it to
  the Library (S works too) and **⬇** opens the Export popover aimed at it.
- **While a look is being drawn** its thumbnail shows, scaled up, so stepping feels instant.
- **A stirred Fluid Lab look** (anything that depends on a stir) is shown as its saved
  thumbnail with "Open it to see it full size": its stir only plays in the main view.

### Export stills (desktop)

**Export stills…** opens a popover under the button:

- **"Export 12 stills"** and the filters in words ("Kept · Not exported · Fractal Forge").
- **Long edge**: 1K, 2K, 4K, 8K. **File**: PNG, JPEG (quality 0.92). **Shape**: the six Formats
  (Square, 16:9, 3:2, 4:3, 4:5, 9:16), starting at the app's current Format. All three are
  remembered.
- **Folder**: the folder's name and **Change…**. In the Windows app it shows the last folder;
  the first batch after a start asks again, opening at that folder (see How it works).
- **Export 12 stills**. Looks that can't be exported from the Library (a stirred Fluid Lab, or a
  forge this device can't run) are counted out first: "Export 11 stills · 1 can't be
  exported here".
- **While it runs**, the progress sits in the filter row: the current look's thumbnail,
  "Exporting 3 of 12 · Dusk Fold", the time left, and **Cancel**. The popover can close, and
  the Library can be browsed, marked and reviewed meanwhile. Opening a look or closing the
  Library doesn't stop it; the drawer and gallery show the progress when opened again.
- **Each look is marked exported as its file is written**, so a cancelled or failed batch
  leaves the right looks marked, and pressing Export stills again does the rest (when Not
  exported is on).
- **File names** are the look's name, cleaned for Windows (characters `< > : " / \ | ? *`
  and trailing dots and spaces become nothing, reserved names such as CON get a `_`), plus
  `.png` or `.jpg`: `Prism Bloom 3.png`. A name already in the folder, or already used in this
  batch, becomes `Prism Bloom 3 (2).png`. Nothing is ever overwritten.
- **At the end**: "Saved 12 stills to Lumen stills" or "Saved 11 · 1 skipped: Swirl 2 depends
  on a stir; open it to export". Cancel says "Cancelled after 3 of 12". A failure (a full
  disk, a lost folder permission) stops the batch with the reason and what was saved.
- **Only one batch at a time**, and not while a single export or a video is running (the
  buttons are disabled with a reason).
- **In a sandboxed preview** that can't save files, the popover says so, as Export does.

### Phones

- **The Library sheet** gets the filter row as one row of chips that scrolls sideways (after
  the tab chips), and the same badges and labels.
- **Long-press** a look: the action list gains **View full screen**, then **✓ Keep**, **✕
  Reject** and **Clear verdict** (the current one ticked), and **Mark as not exported** on an
  exported look.
- **Review** and **Share stills** are buttons at the end of the chip row.
- **The viewer**: a tap shows or hides the controls; a swipe left or right steps; **✓**, **✕**,
  **Share** (this one) and ✕ (close) are buttons. The More sheet gets **View full screen** for
  the main image.
- **Share stills**, two steps, because a share must start straight from a tap:
  1. Choose long edge, file and shape (default 2K JPEG on phones, remembered), and press
     **Render 12 stills**. Progress and Cancel as on the desktop.
  2. **Share 12 stills** hands them all to the share sheet at once. A large batch is split into
     groups, each its own button ("Share 1–10", "Share 11–20"), so a share stays under about
     10 files or 100 MB.
  Looks are marked exported when their group's share completes; a cancelled share marks
  nothing and its button stays.
- Where the browser can't share files, Share stills downloads them instead, one by one.

## How it works

### Storage

- **The look record** (`looks` store, `docs/library.md`) gains two optional fields:
  - `verdict?: "keep" | "reject"`; missing means to review;
  - `exported?: { at: number; edge: number; type: "png" | "jpeg"; aspect: number }` (aspect is
    the `ASPECTS` index).

  Records are plain objects, so no database version change and no migration: old looks read
  as to review and not exported. An older build ignores the fields and keeps them, since its
  rename and favourite copy the whole record (`{ ...l, name }`).
- **Library API** (`useLibrary`): `setVerdict(id, verdict | null)` and
  `setExported(id, info | null)`, each one record put, like `toggleFav`. Delete's undo puts
  the whole record back, marks included.
- **Library files** carry the verdict (`FileLook.verdict?`), still version 2; older builds
  ignore it. The exported mark isn't carried: it describes files on this computer. Import
  keeps a valid verdict and drops anything else.
- **Settings** (`lumen.settings`), parsed defensively like `libraryTab`:
  - `libraryVerdict: "" | "review" | "keep" | "reject"` and `libraryNotExported: boolean`;
  - `stills: { edge, type, aspect }`, defaulting to 4096 / PNG / the current Format on desktops
    and 2048 / JPEG on phones;
  - `stillsFolder?: string`, the Windows app's last folder path (shown and used as the
    dialog's starting point; it grants nothing by itself).
- **The browser's folder handle** (File System Access) is kept in the `lumen` database's `meta`
  store under `stillsFolder`, since handles can't go in localStorage.

### Pure logic (Vitest)

`src/library/looks.ts` gains `inFilter(look, filter)` and `filterCounts(looks, tab)`.
`src/stills/plan.ts` holds the rest, with no DOM or WebGL:

- `stillSize(edge, aspect)`: the same width and height as the Export popover gives;
- `stillName(name, ext, taken)`: the cleaned, de-duplicated file name;
- `exportable(look, canOpen, effects)`: why a look can't be exported, or null;
- `shareGroups(sizes, maxFiles, maxBytes)`: the phone's groups;
- `nextToReview(list, verdicts, i)`: where K / X move to.

### Writing files (`src/stills/folder.ts`)

One interface, `StillsFolder { label; has(name); write(name, blob) }`, with three makers,
picked by platform:

- **Windows app**: `open({ directory: true, defaultPath: settings.stillsFolder })` from the
  dialog plugin. Picking a folder adds that folder (not its subfolders) to the fs scope until
  the app closes, so writing files in it needs no static scope. `has` uses `exists`, which
  needs `fs:allow-exists` added to `src-tauri/capabilities/default.json` (still limited to
  picked paths by the scope). `write` uses the same 8 MB `writeFile` + `append` chunks as
  `saveBytes`, moved into a shared helper. The picked path stays in memory for the session, so
  later batches don't ask again.
- **Edge and Chrome** (File System Access): `showDirectoryPicker({ mode: "readwrite", id:
  "lumen-stills" })`. The handle is stored; the next batch calls `requestPermission` from the
  button's click, which may show one browser prompt. `has` tries `getFileHandle(name)`.
- **Other browsers**: no folder. Each still is a download (`saveBytes`), one after another; the
  browser may ask once to allow several downloads. `has` is always false, and the browser
  renames duplicates itself. The popover's Folder line says "Your downloads folder".

### Running a batch (`src/stills/render.ts`)

`renderStills(looks, choice, folder, { onProgress, signal })`, like `renderVideo`:

1. Takes the list as it was when the button was pressed (later marks and filters don't change
   it). Looks deleted meanwhile are skipped quietly.
2. For each look: `renderTiled(canvas, genome, progress, 0)` at `stillSize`, so pictures and
   images are prepared and released per look as single exports are; then PNG or JPEG
   encoding; then `folder.write`; then `setExported`. One canvas at a time, so memory stays at
   one still (an 8K 16:9 canvas is about 150 MB).
3. Cancel aborts between tiles (the `AbortSignal` that video export checks) and between looks.
4. The job state lives in a `useStills` hook held by `useLumen`, so it survives the popover and
   the Library closing, as the video job lives in the Export button.

### The viewer (`src/components/viewer/`)

- `useLumen` holds `viewer: { looks?: Look[]; index; genome?; frame0 } | null` and
  `openViewer(...)`, so both layouts render one `<Viewer>` above everything.
- Full screen: `document.documentElement.requestFullscreen()` on open, `exitFullscreen` on close
  (and closing when the browser leaves full screen, for example with F11 or the Esc the browser
  catches). **In the Windows app** WebView2 refuses the page's request ("not granted", checked on
  the real app on 2026-11-14), so `src/components/viewer/fullscreen.ts` calls
  `getCurrentWindow().setFullscreen(true)` instead, and `false` on close, which needs
  `core:window:allow-set-fullscreen` in the capability (this window only). The calls are chained,
  so StrictMode's enter, leave, enter arrive in order, and only a full screen the viewer made is
  undone; a maximized window comes back maximized. Nothing fires `fullscreenchange` there, so the
  viewer closes only by its own means (Esc, ✕, Open, ⬇).
- The picture is a `GenomeCanvas` at priority 0 sized to the screen in device pixels (`fps` 0
  for saved looks, the main view's for the main image), within the main view's `maxPixels`
  budget. While the viewer is open, the main view and ring tiles don't draw (they're covered).
- Keys are caught before the app's shortcuts and the Library's, and marked handled, so Esc
  doesn't also close the drawer.

### Right-click menus

- **The main image**: `PictureMenu` gains **View full screen** at the top.
- **Library cards**: `LookMenu` gains the items in Marks on a look.
- **Ring tiles**: a new right-click menu (in the `PictureMenu` style): **View full screen**,
  **Save to Library**, **Export PNG…**. Ring tiles have no right-click menu today; their ★
  and ⬇ buttons stay.

## Errors and limits

- **Permission lost** (the browser's folder permission refused, or the folder deleted or
  renamed): the batch stops before the first write with "Can't write to Lumen stills: choose
  the folder again", and Change… is focused.
- **Disk full or a write error**: the batch stops, keeps what was written (and marked), and
  says which look failed and why.
- **A render fails** on one look (a shader that won't compile, GPU memory): that look is
  skipped and listed; the batch goes on. A lost WebGL context stops the batch.
- **8K on weak GPUs**: renders as single exports do (tiled, with pictures scaled to fit, and
  the note when they are).
- **Phones**: share groups keep each share under about 10 files and 100 MB; the real limits
  of iOS and Android share sheets are to be measured on Pat's phone and the numbers adjusted.
- **"Open folder" at the end isn't offered** in the Windows app: opening a folder needs the
  opener plugin's path permission, and the opener is kept to the manual's address only.

## Testing

- **Vitest**: `inFilter` and `filterCounts`; everything in `plan.ts` (sizes match the Export
  popover's, names cleaned and de-duplicated, reserved names, groups, next to review); a
  library file round trip with verdicts (and a bad verdict dropped); settings parsing of the
  new keys, including corrupt values.
- **`npm run test:library`** gains sections:
  - `marks`: K / X / U and the ✓ / ✕ buttons set the stored verdict; badges, labels and
    outlines; the filter chips and their counts; the To review queue; filters persist across
    a reload; the ⋯ menu items; Mark as not exported.
  - `viewer`: Review opens full screen on the shown looks; ← → and the strip; K / X move to the
    next to review; Esc closes and the grid catches up; View full screen from the main image,
    a ring tile's new menu and a card; a stirred look shows its thumbnail.
  - `stills`: a batch of mixed looks (with a picture, an imported image and a stirred Fluid
    Lab look) written through a test folder (`__lumenTest.stillsFolder()` swaps in one backed
    by the origin-private file system), with every file decoded and checked for size, type and
    content; names and duplicates; exported marks; Cancel partway; a second run doing only the
    rest.
- **`npm run test:phone`**: the sheet's chips, long-press items, the viewer's swipe and buttons,
  and Share stills up to the share call (with `navigator.share` stubbed to capture the files).
- **`npm run smoke`** and **`desktop-baseline.mjs compare`**: the desktop screen with the
  Library closed must stay identical.
- **By hand in the Windows app** (with Pat away from the screen first): the folder dialog,
  writing, a second batch without asking, a restart asking again at the same folder, and the
  viewer's full screen.

## Docs and manual

Everything that describes the Library, exporting, the right-click menus, phones or storage is
brought up to date in the same branch:

- **Project docs**:
  - `docs/library.md`: the look record's new fields, the filter row, the card's new buttons
    and menu items, and Library files carrying the verdict.
  - `docs/mobile.md`: the sheet's chips, the long-press items, the viewer and Share stills.
  - `docs/manual.md`: the new chapter (33 chapters) and its shot module.
  - `CLAUDE.md`: an architecture paragraph for review and stills (`src/stills/`, the viewer,
    `useStills`), the new test sections, the capability changes in Platform, and the chapter
    count.
  - `HANDOFF.md`: what this branch adds, how it was verified, and open items.
  - `README.md`: the feature list.
  - The capability file's description string, for `fs:allow-exists` (and full screen if added).
- **The manual** (every changed screen retaken with `ONLY=`, and `src/manual.test.ts` kept
  green):
  - **New chapter** `review-stills`, "Reviewing and exporting stills", in Saving and sharing
    after `library`: the marks, the filter row, Review and the viewer, Export stills step by
    step, file names, the folder on each platform, and Share stills on phones. Its own shot
    module, `scripts/manual/shots/review-stills.mjs`.
  - `library`: the badges, the filter row, the new buttons and menu items, and Export… following
    the filters.
  - `export-images`: a pointer to batches, and the exported mark from a single export.
  - `ring` and `pictures` (or wherever the main image's menu is described): View full screen and
    the ring tiles' new menu.
  - `phone`: the chips, long-press items, the viewer and Share stills.
  - `shortcuts`: K, X, U in the grid, and the viewer's keys.
  - `storage`: the new fields and settings, and the stored folder.
  - `messages`: every new message, word for word.
  - `troubleshooting`: the browser asking to allow several downloads, folder permission after
    a restart, a phone share that fails with a big group.
  - `glossary`: verdict, to review, kept, rejected, still, batch.
  - `welcome` and `tour`, if they list what the Library does.
  - **Windows-only shots**, taken by hand into `manual/windows-shots/` with personal details
    pixelated: the folder dialog and the viewer in full screen.

## As built: deviations

Decisions taken while building, and differences found in the code when the docs were written (the
whole-branch review's fixes, 2026-11-14, are folded in):

- **Phones offer 1K, 2K and 4K** (no 8K: a phone's canvas can't hold one). Desktops offer 1K–8K.
  Defaults are 4K PNG on desktops and 2K JPEG on phones, at the app's current Format; the choice
  is one `stills` value in `lumen.settings`, parsed at use (`parseStills`), which brings a stored
  8K down to 4K on a phone (a tablet that chose 8K in the desktop layout, then switched).
- **Reserved names**: the `_` goes before the first dot, where Windows still sees the reserved name:
  `CON_.png`, and `con_.x.png` for a look named "con.x".
- **A folder that can't be had** (the picker or `requestPermission` throws) says "Couldn't use that
  folder: reason" in the popover, and nothing starts; a browser folder handle that can't be stored
  in IndexedDB says "This browser can't remember the folder: the next batch asks for it again", and
  the batch still uses it. `handleFolder`'s `has` counts a subfolder of that name as taken.
- **Downloads mark every look** as its download is handed over, even one the browser then blocks
  (a page can't tell); the manual's troubleshooting says how to put those looks back (Mark as not
  exported on each, or export again with Not exported off).
- **The menus' verdict labels**: the phone's long-press list reads "✓ Keep" and "✕ Reject", the
  desktop menu "Keep" and "Reject".
- **The current verdict's tick** sits at the right end of its item, in the desktop menu and the
  phone's list: CSS `::after` on `[role=menuitemradio][aria-checked="true"]`, with empty alternative
  text, since `aria-checked` already tells screen readers (Clear verdict is never checked).
- **The exported label** reads "4K PNG" (`markLabel`), without the "⬇" the design showed.
- **On touch screens in the desktop layout** (tablets) the always-shown ✓ and ✕ buttons cover the
  badge and the exported label, which are hidden there; the outline, dimming and lit button
  still show the verdict.
- **Export… (the Library file) follows the filters**; with no filter on it's as before (All still
  includes looks this build hides). Its file name still comes from the tab alone.
- **While the viewer is open, the app's keyboard shortcuts do nothing** (nothing changes out of
  sight); the viewer handles its own keys in the capture phase and marks only those handled.
  Everything outside it is `inert` meanwhile (and it's `aria-modal`), so Tab can't reach the
  Library behind it, and the grid's key handler ignores keys while it's open.
- **The viewer draws at most 1,024 px on the long edge** (the design said "within the main view's
  `maxPixels` budget" at the screen's size): `renderTo` draws one tile, so `maxPixels` is the screen's
  long edge in device pixels capped at 1,024, which keeps the Format's shape, and the canvas is
  enlarged to fill the screen. A full-resolution draw (tiled, like an export) is a later
  improvement.
- **The viewer's top line** is the verdict as a ✓ or ✕ symbol, then "2 / 3 · To review": the
  position and `describeFilter` of the filters and tab it opened with (just the tab's name with no
  filter in a forge's tab, nothing with no filter in All).
- **The viewer's ⬇ knows what it showed** (`ViewerOpen.source`: "main", "tile" or "look"): on the
  main image it clears the export target and opens the Export popover on the main image itself
  (`ExportMenu`'s `openNonce`), so it's named as the main image; a ring tile's is aimed at the tile
  as a mutation; a saved look's at its frame 0, marking it.
- **The phone viewer's Share** draws at frame 0 even for the main image (`share(g, 0, id)`),
  though the viewer itself shows the main image moving when it plays.
- **A look that can't open here** shows its thumbnail in the viewer, with ⬇ and Open disabled
  (the design only covered stirred looks).
- **The viewer's touch behavior follows the last pointer**, not the device: it starts with touch
  behavior in the phone layout, or when a finger opened it; a touch on it switches to touch (taps
  toggle the controls, swipes step, no timer, no ‹ ›, finger-sized buttons) and a mouse or pen
  movement back to mouse behavior (the 2 s fade, ‹ ›). So a computer whose screen takes touch,
  used with a mouse, works as a desktop. ⬇ reads "Share" only in the phone layout (the `share`
  prop); in the desktop layout it's always ⬇ and opens the Export popover.
- **Save to Library in a ring tile's menu** saves through `useLumen.saveLook`, so the tile's ★
  doesn't light as it does when clicked.
- **Clicking ✓ or ✕ on a card** marks it but leaves the focus where it is; only K / X / U and the
  menu move the focus to the card that took a marked card's place under a filter.
- **The phone's batch** renders every still into memory first; Cancel (or an error) still offers
  the stills already rendered for sharing, with "Cancelled after 3 of 12" (or "Stopped after …")
  in the toast. Closing the sheet mid-render stops it and does nothing further: nothing is
  offered, downloaded or marked, and the toast clears. Its progress reads "Rendering 3 of 12 · name"; "Rendered 11 · 1 skipped" follows a
  skip.
- **Looks that can't be exported** (a stir, or a forge this device can't run) are left out before
  a batch starts and counted on its button; so a batch's "skipped" list in practice names looks
  whose render failed, with the renderer's message as the reason.
- **Running a batch**: `renderStills(renderer, looks, choice, { sink, alive, blocker, onLook, onTile,
  signal })`; `useStills` names the files (`stillName` against `folder.has`), writes them and
  marks each look. A failure outside the render and write steps ends with "Stopped: reason". When a
  batch ends on a refused or vanished folder, the popover opens again with Change… focused.
- **Library logic names**: `inFilter(look, filter)`, `filterCounts(looks, tab, filter)` (each chip
  counted with the other filter applied), `describeFilter`, `emptyFilterNote`, and
  `exportBlocker(look, canOpen, effects)` for the design's `exportable`. The viewer's state is
  `{ looks?, index, genome?, label?, source }`, without `frame0` (a list always draws frame 0).
- **The capability**: `src-tauri/capabilities/default.json` gained `fs:allow-exists` (still no
  static fs scope; its description says so). Whether the Windows app's full screen needs
  `core:window:allow-set-fullscreen` is left to the hands-on check in the Windows app; it hasn't
  been added.
- **Tests**: browser tests that need the origin-private file system load the build over a local
  http server (`httpUrl()` in `scripts/library-tests.mjs`); the `test:library` sections are
  `marks`, `filters`, `folder`, `batch`, `stills` and `viewer`, and `test:phone` has a block for
  the phone's chips, long-press items, viewer and Share stills. The manual's capture gained a
  per-run `http: true` option for the same reason. The `#test` hook gives the viewer's genome
  (`viewerGenome()`) rather than a `data-genome` attribute in production, and `cancelledAt` also
  reports picture textures alive outside the cache (`Renderer.pictureTextures`), so a cancel
  between a picture's tiles is checked not to leak one.

## Out of scope

- Signing in to cloud providers from the app.
- Exporting batches as video, or a batch of one look at several sizes.
- Undo for marks (U and the menu reverse them).
- Ratings beyond keep and reject, and marks on looks that aren't saved.
