# Lumen Forge on phones: design spec

Status: approved 2026-10-21. Phases 1–2 built (plan: `docs/superpowers/plans/2026-10-21-mobile-phases-1-2.md`); phases 3–4 not started.
Branch: `mobile-ui`.

## Goal

A cut-down Lumen Forge for phones, used for exploring: flip through mutations,
adopt the ones you like, save favorites, share and export. Deep editing (gradient
stops, every slider, locks, preset files) stays on the desktop. It installs to the
Home Screen as a web app that opens full screen and works offline, on iPhone and
Android alike, for Pat and for other people.

Decided with Pat:

- Four mutations in a 2×2 grid above a large main image (Pat's sketch).
- More than four: swipe through pages, a Mutate button, pull to refresh, and an
  optional shake. A Settings screen turns each on or off.
- Effect chips at the top, a bottom bar, and a More sheet for the rest.
- Delivery: a home-screen web app. Hosting is chosen later, and nothing is
  published without Pat's say-so.
- Both iPhone and Android: share sheet where it exists, download otherwise.
- Looks travel between devices as **look links**: no accounts, nothing stored on a
  server.
- Built as two layouts over one shared state hook.

## What you see and do

### When the phone layout is used

`Settings → Layout` is Automatic (default), Phone or Desktop. Automatic means the
phone layout when `DEVICE.kind === "phone"`, and the desktop layout everywhere else,
tablets included.

### Main screen, upright

The phone layout fills the screen exactly; the page itself never scrolls, so the main
image is always in view. From top to bottom:

1. **Effect chips**: Gradient, Spheroid, Texture, Fractal, Signal Rain. One row that
   scrolls sideways, with a fade at whichever edge has more. The current effect is
   highlighted; tapping a chip switches effect.
2. **Four mutations, 2×2**, with no icons on the tiles.
   - **Tap** adopts the tile, as on the desktop.
   - **Long-press** (450 ms without moving more than 8 px) opens a menu: Save to
     Library, Share, Adopt.
   - **Swipe sideways** pages through the desktop's 12 mutations in order: page 1 is
     ring tiles 1–4 (gentle), page 2 tiles 5–8, page 3 tiles 9–12 (wild). Three dots
     below the grid show the page. A swipe counts past 20% of the width or above
     0.3 px/ms.
   - **Pull down** on the grid past 70 px grows a fresh set.
3. **The main image**, as large as fits. Drag to pan and pinch to zoom, the same as
   on the desktop, so Texture Forge's endless zoom works by pinching. The gesture
   hint shows once, then fades.
4. **Bottom bar**: ↶ Undo · ☆ Save · **Mutate** (large, centered) · ⇪ Share · ⋯ More.
   Save adds the main image to the Library and briefly says "Saved".

### Share (⇪)

A small sheet offers:

- **Share image**: renders at 2048 px on the long edge in the current Format and
  hands it to the phone's share sheet (Save Image, Messages, AirDrop and so on).
  Without a share sheet, it downloads.
- **Copy look link**: a link carrying the whole look (below), passed to the share
  sheet, or copied to the clipboard when there isn't one.
- **More sizes**: 1K, 2K, 4K or 8K, using the same tiled export as the desktop.

A tile's long-press Share does the same for that tile, leaving the main image alone.

### More sheet (⋯)

A panel slides up over at most 60% of the screen, so the main image stays visible.
It closes with a tap outside or a swipe down. It holds:

- **Gentle–Wild** slider and **Randomize**.
- **Format**: Square, 16:9, 3:2, 4:3, 4:5, 9:16.
- **Quick palettes**: the eight built-in gradients as swatches. Each tap is one undo
  step.
- **Library**: saved looks as a 3-column thumbnail grid. Tap loads; long-press
  deletes after a confirm.
- **Settings**: Swipe pages (on), Pull to refresh (on), Mutate button (on), Shake to
  mutate (off; switching it on asks for motion permission where the phone requires
  it), and Layout (Automatic, Phone, Desktop). A shake is acceleration, without
  gravity, above 15 m/s², counted at most once a second. With the Mutate button off,
  the bar spaces out its other four buttons.

### On its side

The 2×2 grid sits on the left, the main image on the right, and the bottom bar
becomes a narrow column along the right edge. The chips stay at the top. Everything
else behaves the same.

### Look links

A look link is the app's address with the look's settings written after `#look=`.
Browsers never send that part to a server.

- Opening one shows the look in the center as a new undo step, so your previous
  image is one Undo away, then removes the `#look=` part so a reload doesn't apply it
  again.
- A broken link shows "That link didn't work" and changes nothing.
- On the desktop, the Library gets **Paste look link**: it reads the clipboard, or
  offers a field to paste into when the clipboard can't be read. Once the web app is
  hosted, the desktop Library also gets **Copy look link**. Until then that button is
  hidden, because a link needs an address to open.

### Home-screen app

Added to the Home Screen, Lumen Forge opens full screen with its own icon and a dark
splash, and works offline after the first visit. The bottom bar and chips stay clear
of the notch and the home indicator. Saved looks and settings stay on each device.

### Review and Share stills (added 2026-11-13)

Built on branch `batch-stills` (design in `docs/review-stills.md`). The Library has its own sheet
by now (`docs/library.md`), and it gains:

- **Filter chips**: To review, ✓ Kept, ✕ Rejected and Not exported, after the tab chips in a second
  row that scrolls sideways, with **Review** and **Share stills** as its last two chips. Cards show
  the same badges, outline, dimming and "2K JPEG"-style exported label as the desktop's.
- **Long-press**: the action list starts with View full screen, ✓ Keep, ✕ Reject and Clear verdict
  (the current verdict ticked at the right), and Mark as not exported on an exported look.
- **The viewer**: Review, or View full screen in the list, opens the full-screen viewer. A tap
  shows or hides its controls (no fading timer), a quick sideways swipe (60 px within 600 ms)
  steps, vertical moves are ignored, and ✕ Reject, ✓ Keep, Share (this look, as Share image does,
  at frame 0), Open and ✕ (close) are buttons; there are no ‹ › arrows (a mouse moved over it
  brings the desktop's ‹ › and fading controls, until the next touch). Element full screen is
  asked for and the viewer simply fills the page where it's refused (iPhone Safari). **More ›
  View › View full screen** shows the main image.
- **Share stills**, a sheet over the Library, in two steps because a share must start straight
  from a tap: choose Long edge (1K, 2K or 4K: no 8K, which a phone canvas can't hold), File (PNG or
  JPEG) and Shape (default 2K JPEG at the current Format, remembered in `lumen.settings`), and tap
  **Render 12 stills**, which keeps the stills in memory with "Rendering 3 of 12 · name" and Cancel
  in the toast; then one button per group of at most 10 files and 100 MB ("Share 1–10",
  "Share 11–12", or "Share 12 stills" for one group). A group's looks are marked exported when its
  share completes; a cancelled share marks nothing and keeps its button. Where the browser can't
  share files, the stills are downloaded one by one ("Saved 12 stills"). Closing the sheet mid-render
  stops it, with nothing offered, downloaded or marked. A stored 8K choice (from the desktop layout
  on a tablet) comes down to 4K.
- **Share image** of a saved look (long-press list or the viewer) marks it exported (2K PNG).

### Not on the phone

Gradient stop editing, the full parameter sliders, locks, the lineage strip,
preset file import and export, and keyboard shortcuts.

## How it's built

### One state hook, two layouts

- `src/useLumen.ts`: everything `App.tsx` manages today (the reducer state, ring
  generation, presets, the export target, locks) and its actions (adopt, set params,
  set gradient, undo, redo, mutate again, randomize, strength, Format, switch
  effect, lock). Both layouts call these and nothing else, so they can't behave
  differently.
- `src/components/DesktopLayout.tsx`: today's screen, moved unchanged.
- `src/components/MainImage.tsx`: the pan, pinch and wheel handling taken out of
  `Stage.tsx`. Stage keeps the ring and renders `MainImage` in the middle.
- `src/App.tsx`: picks `DesktopLayout` or `PhoneLayout` from Settings and the device.

The refactor ships first and must change nothing visible on the desktop.

### Phone pieces

| Unit | Job |
| --- | --- |
| `components/phone/PhoneLayout.tsx` | Arranges chips, tiles, image and bar, upright and on its side |
| `components/phone/EffectChips.tsx` | The scrolling effect row |
| `components/phone/TilePager.tsx` | 2×2 pages, swipe, pull to refresh, long-press menu |
| `components/phone/BottomBar.tsx` | Undo, Save, Mutate, Share, More |
| `components/phone/Sheet.tsx` | Generic slide-up panel |
| `components/phone/MoreSheet.tsx` | Gentle–Wild, Randomize, Format, palettes, Library, Settings |
| `components/phone/ShareSheet.tsx` | Share image, Copy look link, More sizes |
| `src/settings.ts` | Per-device preferences in `localStorage` key `lumen.settings`, with defaults |
| `src/engine/lookLink.ts` | Encode and decode look links |
| `src/platform.ts` | `shareImage(blob, name)` and `shareText(text)`, falling back to download and clipboard |

### Look link format

`#look=` + base64url of `deflate-raw(JSON.stringify({ v: 1, g: genome }))`, using the
browser's `CompressionStream`. Decoding rejects anything longer than 16 000
characters, an unknown effect, or a gradient with fewer than two stops. It merges the
params with that effect's defaults, as loading a session does.

### Home-screen app files

- `public/manifest.webmanifest`: name "Lumen Forge", short name "Lumen", start URL
  `./`, display `standalone`, background and theme `#121214`. Icons at 192 and 512 px
  plus a 512 px maskable one, all made from `app-icon.png`, and a 180 px
  `apple-touch-icon`.
- `public/sw.js`: pre-caches the single-file page, the manifest and the icons under
  a cache named for the build, and serves cache-first. A new version takes over on
  the next launch. It's registered only in the web build, never in the Windows app,
  and only over `https` or on `localhost`.
- `index.html`: `viewport-fit=cover`; the phone layout pads by
  `env(safe-area-inset-*)`.

Installing needs `https`, so it can only be tried on a real phone once the web app
is hosted. Choosing a host is a later step, decided with Pat.

## Errors and limits

- **No share sheet** (most desktop browsers): downloads instead, and the clipboard
  stands in for sharing a link.
- **Clipboard blocked**: Paste look link offers a text field instead.
- **Motion permission refused**: Shake to mutate switches itself back off and says
  why.
- **Long look links**: deep Texture Forge zooms carry their exact position, which
  makes links longer. They are capped at 16 000 characters; past that, Copy look link
  is disabled with a note. Image sharing still works.
- **Offline**: everything works except anything that needs a connection, which today
  is nothing.

## Testing

Simulated phones in hidden Edge on the real GPU: an iPhone-sized screen
(390 × 844) and an Android-sized one (412 × 915), upright and on their side, with
touch.

- **The desktop is unchanged.** The existing smoke test passes, and the desktop
  page's DOM structure and center image match before and after the refactor.
- **Layout.** A phone gets the phone layout, a tablet and the desktop get the
  desktop layout, and the Layout setting overrides both. No sideways scroll at any
  of the four sizes.
- **Tiles.** Four tiles show; swipes move between three pages in gentle-to-wild
  order; pull to refresh grows a new set; a tap adopts and enables Undo; a long-press
  menu saves to the Library without changing the main image.
- **Bar and sheets.** Undo, Save, Mutate, Share and More each do their job; the More
  sheet leaves the main image visible; palettes, Format and Randomize work; Library
  tap loads and long-press deletes.
- **Settings.** Turning off swipe, pull or the Mutate button disables that gesture
  or hides the button, and the choices survive a reload.
- **Look links.** Encode then open gives the identical genome, and the identical
  center pixels, for every effect, including a Texture Forge view 100 doublings
  deep. A tampered link shows the error and changes nothing. Paste look link works
  on the desktop layout.
- **Sharing.** Without a share sheet, Share image downloads a 2048 px PNG of the
  current Format.
- **Review and Share stills** (a block of `scripts/phone-tests.mjs`, with twelve looks and
  `navigator.share` stubbed to capture the files): the chip row is one sideways row ending in
  Review and Share stills; the long-press list's marks set the stored verdict; Review opens the
  viewer, a swipe steps either way, a vertical drag doesn't, a tap hides and shows the controls,
  Keep and Reject mark and move on, the close button closes; Share stills starts at 2K JPEG,
  renders twelve into Share 1–10 and Share 11–12, marks a group only when its share completes
  (a cancelled share keeps its button); Mark as not exported clears the mark and a single Share
  image sets it; More › View full screen shows the main image alone.
- **Home-screen app.** The manifest is valid and its icons load; the service worker
  registers on `localhost` and serves the page with the network off.

Unit tests (Vitest) cover look-link encoding and decoding and the settings defaults.

## Phases

Each phase ends usable and tested, and gets its own implementation plan.

1. **Shared state.** `useLumen`, `DesktopLayout`, `MainImage`. No visible change.
2. **Phone layout.** Chips, tiles with swipe, pull and long-press, the main image,
   the bottom bar, the More sheet, Settings, and the sideways layout.
3. **Sharing and look links.** The Share sheet, look links on the phone, and Paste
   look link on the desktop.
4. **Home-screen app.** Manifest, icons, service worker and safe areas, then the
   hosting decision with Pat and a check on a real phone.

## Later

Automatic sync between devices (it needs accounts, so it's a separate project);
tablet-specific layouts; haptics; Fluid Lab on phones once it exists.
