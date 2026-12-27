# The Library: design spec

## Goal

Make saved looks easy to find and use once there are dozens of them, and give the surround
the room the Library column takes today. Today the Library is a 210-px column of 40-px
thumbnails in one list, with a hidden ×; on a phone it's a grid at the bottom of the More
sheet. Saves live in localStorage, which holds about 5 MB and is rewritten whole on every
change.

Decided with Pat (2026-11-02):

- **Tabs**: All, then one per forge. A **★ Favourites** tab sits next to All.
- **Two ways in on the desktop**: a thin rail that opens a **drawer** over the surround,
  for quick picks, and a **Library** button in the top bar that opens a full-screen
  **gallery**, for browsing. (Rejected: keeping the column with tabs, which stays cramped;
  and one drawer that expands into the gallery.)
- **Actions on a look**: open, favourite, rename, export PNG, send to Texture Forge,
  delete. Shown as **icons on hover plus a ⋯ menu**, with right-click opening the same
  menu. (Rejected: select-then-action-bar, which makes opening a double-click; and
  right-click only, which nothing hints at.)
- **Storage moves to IndexedDB** with 256-px thumbnails. (Rejected: staying in
  localStorage at 160 px, which caps the Library at a few hundred looks.)

Mockups from the session are in `.superpowers/brainstorm/` (git-ignored).

Later additions: keep / reject marks, an exported mark, the filter row, the full-screen viewer and
batch stills (2026-11-13, `docs/review-stills.md`); see
[Review marks and batch stills](#review-marks-and-batch-stills) below.

## What you see and do

### Desktop

- **The rail.** The Library column becomes a 40-px rail on the left: a **▦** button with the
  number of saved looks under it, and a **☆** button that saves the main image. The surround
  keeps its size at 1440×900 (it's limited by height) and gains room in wide windows. Any
  save, from the rail, a ring tile's ★ or the **S** key, ticks the count up and pulses ▦
  once, so it's clear where the look went.
- **The drawer.** ▦ or **L** slides the drawer out over the surround (about 46% of the
  window, between 480 and 720 px), with the surround dimmed behind it. **Esc**, **L**, ✕ or
  a click on the dimmed part closes it.
- **The gallery.** A **▦ Library** button in the top bar, left of the forge tabs, swaps the
  surround and the inspector for the gallery: the same header, tabs and grid across the
  full width, with as many columns as fit (each 140–180 px), scrolling. Esc, the button
  again, or a forge tab returns to the surround.
- **Narrow windows** (under 900 px, where the desktop layout stacks) have no rail. ▦ Library
  in the top bar and L both open the gallery, and Save current is in its header.
- **While the drawer or gallery is open**, the surround's keys (Space, R, S, 1–9, Ctrl+Z and
  Ctrl+Y) do nothing, so nothing changes out of sight. L and Esc still work.

### The header, tabs and grid (drawer and gallery alike)

- **Header**: the Library's title, **+ Save current**, **Import…** and **Export…**.
  - Save current saves the main image at once under a default name, with that name open for
    editing at the top of the grid: type a name or just press Enter.
  - Export… writes the looks the grid shows: the current tab, narrowed by the filter row when a
    filter is on. With no filter, All writes every look, including any the Library keeps hidden
    (see Storage). Its note says how many.
- **Tabs**: **All**, **★ Favourites**, then the forges in number-key order, each with its
  count. A forge with no looks keeps its tab, dimmed. The Library opens on the tab used
  last, which starts as All.
- **Grid**: square thumbnails, newest first, with the name and forge under each. A
  favourite shows a gold ★ in its corner all the time.
- **Default names** count within the forge: "Fractal Forge 4" is one more than the
  highest such number already used, so names don't repeat after a delete.

### A look's actions

- **Click** a thumbnail to open the look: the app switches to its forge and loads it as
  one undo step there, and the drawer or gallery closes. Ctrl+Z goes back.
- **Hover** shows **☆** at the top left and **⬇** and **⋯** at the top right.
  - ☆ / ★ favourites or un-favourites the look.
  - ⬇ closes the drawer or gallery and opens the Export menu aimed at the look, as a ring
    tile's ⬇ does. The main image isn't touched.
- **⋯ or right-click** opens a menu:
  - **Rename**
  - **Export PNG…** (the same as ⬇)
  - **Send to Texture Forge**: Warp, Relief, Blend. It works like the main image's
    picture menu, with the saved look as the source. It's greyed out, with the reason, when
    the look already holds three layers of pictures.
  - **Delete**
- **Rename** edits the name in place; a double-click on the name does the same. Enter
  keeps it, Esc cancels, and a blank name keeps the old one. Names are cut at 60
  characters.
- **Delete** takes effect at once. A bar at the bottom of the drawer or gallery says
  "Deleted 'Ember Bulb' · **Undo**" for 6 seconds, or until the next delete or until the
  Library closes. Undo puts the look back in its place. There's no confirm step.
- **Keyboard**: the arrow keys move between thumbnails, Enter opens, F2 renames, Delete
  deletes, K / X / U keep, reject or clear the verdict, and the context-menu key or Shift+F10
  opens the ⋯ menu.
- **A look that can't run here** (Fluid Lab where float render targets are missing) shows
  its thumbnail dimmed with "Can't open on this device". Open, Export PNG and Send are
  disabled; favourite, rename and delete work.
- **A look that depends on a stir** (Fluid Lab, or a picture of it) can't be exported or
  shared from the Library: ⬇, Export PNG… and Share image are disabled with "Open it to
  export: its stir only plays on screen". The one live fluid holds the main view's stir, so
  an export from the Library would draw the wrong flow. Open it, then export. Send works,
  since Texture Forge plays its picture's stir.

### Phone

- **Its own sheet.** The Library leaves the More sheet. A new **▦** button in the bottom
  bar opens a Library sheet: Undo · ☆ · ▦ · Mutate · Share · ⋯.
- **Tabs** are one row of chips that scrolls sideways, in the desktop's order, opening on
  the tab used last.
- **Grid**: three across, with names under the thumbnails and a gold ★ on favourites.
- **Tap** opens the look and closes the sheet.
- **Long-press** opens an in-app list of actions:
  - **★ Favourite** or **Unfavourite**
  - **Rename**: a text field in the list
  - **Share image**: the existing two-step Share, aimed at the look
  - **Send to Texture Forge**: Warp, Relief, Blend
  - **Delete**: done at once, with an Undo toast for 6 seconds
- **☆ in the bottom bar** still saves the main image at once. The toast reads
  "Saved · **Rename**", and Rename opens the Library sheet with the new name in edit mode.
- **Import… and Export…** sit in the Library sheet's header. Export downloads the file, as
  the desktop's browser build does.

## How it works

### Storage

- **IndexedDB** database `lumen`, version 1, with two stores:
  - `looks` (key `id`): `{ id, name, genome, fav, created, thumb, rethumb?, verdict?, exported? }`
    (the last two since batch stills: see below). `thumb` is a
    256×256 JPEG Blob (quality 0.85, about 25 KB), which is smaller than base64 and doesn't
    pass through JSON. `created` is a millisecond time, and the grid sorts by it, newest
    first.
  - `meta` (key `key`): `{ key: "migrated", at }`, and since batch stills
    `{ key: "stillsFolder", value }`, the File System Access folder handle a batch writes into
    (Edge and Chrome), which can't go in localStorage.
- **One record per write.** Save, rename, favourite, delete and undo each put or delete one
  record. Nothing rewrites the list, so looks from a forge this build doesn't know (written
  by a newer build) stay stored. They're hidden from the tabs and counts, and included when
  All is exported.
- **Loading.** IndexedDB is asynchronous: the Library loads just after startup, and the
  rail's count appears once it has. Saves made before then wait for it.
- **Thumbnails** render the look at 256×256 with the renderer, as today's 96-px ones do. The
  rule for every save, import and migration: render from the genome, **unless the look
  depends on a stir** (`stirSource(genome)` isn't null). A stirred look's picture comes from
  the live fluid, which only matches when it's the look on screen, so:
  - a save of the main image, or of a ring tile, renders as today (the fluid on screen is the
    right one);
  - an import or migration of a stir-dependent look keeps the image it came with.
- **Displaying** thumbnails uses object URLs, made when a look is loaded or saved and revoked
  when it's deleted for good.
- **Durability.** After the first save, the app calls `navigator.storage.persist()` once, so
  a browser under storage pressure keeps the Library. The answer is ignored. The Windows
  app's WebView2 profile isn't cleared anyway.
- **The last tab** is `libraryTab` in `lumen.settings`: `"all"`, `"fav"` or an effect id.

### Migration from localStorage

On the first start of this build, with no `migrated` record:

1. Read `lumen.presets` (the old list, newest first) without filtering out unknown effects.
2. Put each as a look: same `id`, `name` and `genome`, `fav: false`, and `created` counting
   down from now so the order stays. The old 96-px data URL becomes the Blob `thumb`, and
   `rethumb: true` marks every look that doesn't depend on a stir and whose forge is known.
3. Write the `migrated` record in the same transaction, so a crash means a clean retry.

Then, once the renderer is ready, looks marked `rethumb` are re-rendered at 256 px in the
background, a few per frame at low priority, and the mark is cleared. An interrupted pass
carries on at the next start.

`lumen.presets` is **left in place**. A rollback to an older build shows the Library as it
was at migration. Saves made in the older build go to localStorage and aren't migrated
again. That's the trade for not deleting the user's data.

### Files

- **Export** writes `{ app: "lumen-forge", version: 2, looks: [{ name, genome, fav, verdict?, thumb }] }`
  with thumbnails as JPEG data URLs, to `lumen-looks.json` (or `lumen-<forge>-looks.json`
  from a forge's tab).
- **Import** reads version 2 and the old version 1 (`presets: [{ name, genome, thumb }]`).
  Imported looks get new ids and go to the top in file order. Thumbnails follow the rule
  above. Looks of forges this build doesn't know are skipped, and the note says how many:
  "Imported 5 · skipped 1 this version can't open". A file that isn't either version says
  "That file isn't a Lumen Forge library".

### Sending and exporting a saved look

- `useLumen.sendPicture(mode, source = genome)` takes an optional source genome. Without one
  it sends the main image, as now. `canSend(source, EFFECTS)` decides whether it's greyed out.
- Export uses the existing `exportTarget` (`setExportTarget(look.genome)`), which already
  shows a preview of a genome that isn't the main image.
- The phone's `share(g)` already takes a genome.

### Pieces

- `src/library/looks.ts`: the `Look` type and the logic that doesn't touch storage: sorting,
  tab filtering and counts, default names, name clamping, reading import files (v1 and v2),
  and turning legacy presets into looks.
- `src/library/store.ts`: `LibraryStore` (`list`, `put`, `remove`, `migrateFrom`) with an
  IndexedDB backend and an in-memory one. `openLibrary()` returns the IndexedDB store, or
  the memory store if IndexedDB can't open.
- `src/library/thumbnail.ts`: renders a genome to a 256-px JPEG Blob, and data URL ↔ Blob.
- `src/library/useLibrary.ts`: the hook that replaces `usePresets` in `useLumen`. It holds
  the looks, object URLs, load state and the pending delete, offers `save`, `rename`,
  `toggleFav`, `remove`, `undoRemove`, `settle`, `importText` and `exportFile`, and runs the
  background re-render.
- `src/components/library/`: `LibraryView` (header, tabs, grid, undo bar; `size` is
  `"drawer"`, `"gallery"` or `"sheet"`), `LookCard` (thumbnail, hover icons or long-press,
  in-place rename), `LookMenu` (the ⋯ and right-click menu, styled like `PictureMenu`, or on
  a phone an action sheet in a portal over the Library sheet) and `LibraryRail`. The drawer
  and the gallery are frames in `DesktopLayout`; the phone's sheet is the existing `Sheet`
  in `PhoneLayout`, which passes its toast in for a delete's Undo.
- Changed: `DesktopLayout` (the rail and the top-bar button; the grid's first column becomes
  40 px; the gallery replaces the workspace and the inspector), `BottomBar` (▦), `MoreSheet`
  (no Library section), `PhoneLayout` (the sheet, and "Saved · Rename"), `settings.ts`
  (`libraryTab`), `icons.tsx` (a Library icon), `styles.css` and `phone.css`.
- Removed: `src/components/Library.tsx`.
- A small desktop toast, for the one message that can come up with the Library closed:
  "Couldn't save to the Library".

## Review marks and batch stills

Added on branch `batch-stills` (2026-11-13/14); the design and its deviations are in
`docs/review-stills.md`, and the user's view in the manual's chapter `review-stills`.

- **The look record** gains `verdict?: "keep" | "reject"` (missing: to review) and
  `exported?: { at, edge, type: "png" | "jpeg", aspect }` (aspect is the `ASPECTS` index). No
  database version change: old looks read as to review and not exported, and an older build keeps
  the fields, since its rename and favourite copy the whole record. `useLibrary` gains
  `setVerdict(id, v | null)` and `setExported(id, mark | null)`, one record put each, and
  `getMeta` / `putMeta` over the `meta` store. Delete's undo puts the marks back with the look.
- **The exported mark** is set by a batch as each file is written, by the Export popover's Render
  PNG when it's aimed at a saved look (`exportLookId`), and on a phone by Share image of a saved
  look and by Share stills once a group's share completes. Exports of the main image or a ring
  tile, and videos, don't set it.
- **Cards** show a green ✓ badge and outline (kept), a red ✕ badge and a dimmed picture
  (rejected), and a label such as "4K PNG" (exported, `markLabel`). Hover (or keyboard focus)
  shows ✓ and ✕ buttons along the bottom in place of the badge and label; on touch screens they
  always show, so the badge and label are hidden there. A look that can't open here shows no
  badge or label, only the outline or dimming.
- **The ⋯ menu** starts with View full screen, Keep, Reject, Clear verdict (a `menuitemradio`
  group: the current one is `aria-checked`, with a ✓ at the item's right end) and, on an exported look, Mark
  as not exported. The phone's long-press list has the same items, its two verdicts reading
  "✓ Keep" and "✕ Reject".
- **The filter row** (`FilterRow.tsx`) sits under the tabs: To review, ✓ Kept, ✕ Rejected (one at a
  time; pressing the lit one clears it) and Not exported (on/off), each with `filterCounts`; then
  Review and Export stills… on the desktop, or Review and Share stills as the row's last chips on
  a phone. The filters are `libraryVerdict` and `libraryNotExported` in `lumen.settings`. Under a
  filter, a look marked with K / X / U or the menu leaves the grid and the keyboard focus moves to
  the card that took its place. An empty grid says `emptyFilterNote` ("Nothing to review in
  Fractal Forge", "No kept looks left to export", …).
- **Library files** carry the verdict (`FileLook.verdict?`, still version 2); import keeps a valid
  one and drops anything else. The exported mark isn't carried: it describes files on one device.

## Errors and limits

- **A write fails** (quota, or the database closed under us): the change is undone in the
  grid and the app says "Couldn't save to the Library".
- **No IndexedDB** (some private windows; sandboxed previews such as claude.ai's): the
  Library runs in memory and its header says "Saved looks can't be kept in this browser.
  Export… keeps a copy."
- **Two windows of the web app** don't see each other's changes until a reload. Writes are
  per look, so neither loses the other's saves. Renaming the same look in both keeps the
  later name.
- **Stir-dependent looks** brought in by migration or import keep the thumbnail they came
  with, 96 px for old presets, until Fluid Lab phase 3 can replay a stir off screen.
- **Thumbnails are square** whatever the Format, as now.
- **A rollback** shows the Library as it was at migration (see Migration).

## Testing

- **Vitest** (`src/library/looks.test.ts`, `store.test.ts` against the memory backend):
  sorting and tab counts with hidden unknown forges; Favourites; default names after
  deletes; name clamping and blank names; v1 and v2 import, garbage, and unknown forges
  skipped; legacy presets to looks, including `rethumb` only for known forges that don't
  depend on a stir; undo putting a look back at its old place.
- **`npm run test:library`** (new, `scripts/library-tests.mjs`, headless Edge on
  `dist-web`), with a helper that reads the `looks` store straight from IndexedDB:
  - migration: a seeded `lumen.presets` (a Gradient Lab look, a stirred Fluid Lab look, a
    look from an unknown forge) migrates once, in order; the Fluid Lab look keeps its
    96-px thumbnail, the others become 256 px; `lumen.presets` is unchanged; a second
    start doesn't migrate again;
  - the drawer: ▦ and L open it, Esc, L and the dimmed area close it; the surround's keys
    are off while it's open;
  - the gallery: the top-bar button opens it, a forge tab closes it, columns fill the width;
  - tabs: counts, the dimmed empty forge, Favourites, the last tab after a reload;
  - opening a look switches forge and loads it, and Ctrl+Z undoes that;
  - hover ☆, rename (double-click, Enter, Esc, blank), delete and Undo back in place,
    delete kept after a reload;
  - ⬇ opens Export aimed at the look without touching the main image;
  - Send to Texture Forge from a saved look holds that look as its picture, and is greyed
    out at three layers;
  - saving: S, the rail's ☆ and a tile's ★ add a look and pulse the rail; Save current
    opens the new name for editing;
  - import of a v1 and a v2 file, export of a tab;
  - with IndexedDB removed by an init script, the Library works in memory and says so;
  - an unknown forge's look survives other saves and deletes;
  - phone: ▦ opens the sheet, chips scroll, tap opens, long-press offers the actions,
    rename, favourite, delete with Undo, and "Saved · Rename" from ☆;
  - no console errors.
- **Existing tests move to IndexedDB**: `smoke.mjs` (a tile's ★ saves) and
  `phone-tests.mjs` (the tile menu's Save, the long-press delete, Save without
  `crypto.randomUUID`) read the `looks` store instead of `lumen.presets` and use the new
  controls.
- **Desktop baseline**: `node scripts/desktop-baseline.mjs save` before the change and
  `compare` after. The main image's pixels must match (the surround's size is set by the
  window's height at 1440×900); the DOM changes only in the Library. Then save the new
  baseline.
