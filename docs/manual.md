# The user manual: design spec

Pat asked on 2026-11-08 for "a very detailed manual for this app with screen shots and extremely
detailed documents", and then: "very detailed, don't leave anything out". The design below was
agreed section by section the same day.

## Goal

A manual that tells someone who has never used Lumen Forge, or any generative-art app, everything
the app does: every forge, every dial, every button, menu, key, gesture, setting and message, on the
Windows app, in a browser, on a tablet and on a phone. It's illustrated with screenshots and short
clips that a script takes from the real app, so they can be retaken whenever the app changes.

It's published two ways from one source:

- **Web**: HTML pages next to the app, at `mediamanipulation.com/lumen/manual/`, readable on phones.
- **PDF**: the same pages printed by Edge, for reading offline or printing.

It describes Lumen Forge 0.3.0 as built, plus the small app changes under
[App changes](#app-changes): the five planned, and five more that writing the manual showed were
needed. Features that are planned but not built (look links, the home-screen app, Duplicate,
Library search) aren't promised.

## Readers and tone

- **Readers** know nothing about the app or about generative images. Every idea (look, dial, forge,
  ring, mutation, lock, lineage, gradient, loop, aspect ratio) is explained in plain words the first
  time it appears and links to the glossary. Experienced readers skip through the contents, the
  dial tables and the reference chapters.
- **Tone**: plain words, short sentences, addressed to "you". American spelling (color,
  favorite), agreed with Pat; the app's own labels are quoted exactly as shown, even where they
  differ (the Library's "★ Favourites" tab).
- **Steps** are numbered, one action per step, with the exact label of each control in bold.
- **The app's text is quoted exactly**: labels, tooltips and messages are copied from the app, so a
  reader can match what they see.

## What gets made

| Path | What | In git |
|---|---|---|
| `manual/chapters/<id>.md` | the chapters, in Markdown, one per id in `manual/contents.json` | yes |
| `manual/site/` | page template, stylesheet, search and theme scripts, print stylesheet | yes |
| `manual/shots/` | screenshots, dial strips and clips the capture script makes | no (git-ignored) |
| `dist-manual/` | the built site and the PDF | no (git-ignored) |
| `scripts/manual-shots.mjs` | the capture script | yes |
| `scripts/manual-build.mjs` | Markdown to the site | yes |
| `scripts/manual-pdf.mjs` | the site's print page to the PDF | yes |

Commands, in this order:

```bash
npm run build:web       # the app the capture script drives
npm run manual:shots    # screenshots, dial strips and clips -> manual/shots/  (ONLY=<chapter ids> retakes some)
npm run manual:build    # -> dist-manual/ (index.html, a page per chapter, print.html, img/, clips/)
npm run manual:check    # opens the built site from its folder in Edge: links, phone width, page errors
npm run manual:pdf      # -> dist-manual/lumen-forge-manual.pdf
```

`manual:shots` needs the web build; `manual:build` needs the shots; `manual:check` and
`manual:pdf` need the build. The build deletes the previous PDF, so print after every build. The
whole capture takes about seven minutes on the development PC (an RTX 4090). The one new dependency
is `markdown-it` (dev only). Screenshots aren't committed because each retake would add tens of
megabytes to the repo, and GPU rendering makes the bytes differ slightly from run to run.

## Contents

The cover (`index.html`) carries the title, "for Lumen Forge 0.3.0" (read from `package.json`), the
build date and the full contents. Each chapter is one page.

**Part 1: Getting started**

1. **Welcome.** What Lumen Forge makes; the three ways to run it (Windows app, web, phone) and
   tablets; what a computer needs (WebGL 2; float render targets for Fluid Lab); the device badge
   and what its tooltip says.
2. **Installing and opening.** The Windows installers (the setup `.exe` and the `.msi`, and which
   to pick), first launch, the web address, opening it on a phone or tablet, updating, uninstalling,
   and the sandbox case (an embedded preview that can't save files).
3. **A tour of the screen.** The desktop screen with every region marked and named (top bar, Library
   rail, ring, main image, lineage strip, inspector and its sections); the phone screen (forge
   chips, tile pager, main image, bottom bar, sheets); a tablet; a small window (900 px or less).
   Later chapters use these names.
4. **Your first look in ten minutes.** A walk-through: pick a forge, grow the ring, adopt a tile,
   change a dial, lock it, mutate again, save the look, export a PNG. Desktop and phone side by side.

**Part 2: The core ideas**

5. **Looks, dials and forges.** What a look is, what a dial is, how the panel shows dials (sliders,
   segmented buttons, dropdowns, color pickers), dials that appear only in some cases, each forge's
   starting look and palette.
6. **The ring of 12.** Mutation; the Gentle–Wild slider and how intensity grows round the ring (the
   heat bar, the tooltip's percentage); **Mutate again**; adopting a tile; the lineage strip (up to
   24 per forge) and returning to an ancestor; a tile's ★ Save and ⬇ Export.
7. **Locks and Randomize.** A dial's lock, the gradient lock, the Pattern lock (the random seed),
   what Randomize keeps (locked dials, navigation is reset, Motion's loop settings are kept), and
   what lock changes don't do (they aren't undo steps).
8. **Undo and redo.** One history per forge, 100 steps, how drags merge into one step, what isn't an
   undo step (locks, strength, Format, switching forge), no Redo on phones.
9. **Color.** The gradient editor (adding, moving, recoloring and removing stops, Position,
   Remove, the 44 px tear-off), its tools (Random palette and its three kinds, Reverse, Space stops
   evenly, the lock), the eight palettes with their colors, the phone's palette buttons.
10. **Moving around the picture.** Drag, mouse wheel and pinch for each forge (the nav hint of each),
    Texture Forge's endless zoom, Fractal Forge's zoom into the cursor, Layer Forge moving the
    selected layer, Fluid Lab where dragging stirs, the right button.
11. **Format.** The six aspect ratios, where they're set, what they change (views, exports, the
    fluid's grid), and that it isn't an undo step.

**Part 3: The forges.** One chapter each: 12 Gradient Lab, 13 Spheroid Forge, 14 Texture Forge,
15 Fractal Forge, 16 Signal Rain, 17 Fluid Lab, 18 Layer Forge, 19 Animation Forge. Each has:

- what the forge makes, with a gallery of example looks;
- its panel, with every section marked;
- a **dial table**: name, range or options, default, and what it does in one line;
- **every dial in detail**: what it does, when it matters (e.g. Frequency only for the Wave and
  Star shapes), how the ring treats it, and a **dial strip**: the same look drawn at five values
  from low to high (or once per option for a choice), each labelled with its value;
- its navigation (drag, wheel, pinch);
- its own motions, with clips;
- tips.

Forge-specific matter:

- **Texture Forge**: the Picture section and its dials (Mode, Distortion, Colors, Grain, Blend,
  Amount), Dive, the endless zoom.
- **Fractal Forge**: Julia mode and the dials that only matter in it.
- **Fluid Lab**: stirring, the brush, the six materials and their dial values, "Closest:", Clear
  stir, the stir log's limit (about 3 minutes), Randomize picking a material, no motion of its own.
- **Layer Forge**: the stack (six layers), adding layers (images, looks), rows (select, reorder by
  arrows or drag, hide), the Blend modes and Jobs with a strip each, Position, Scale, Rotate, Edges,
  Background, "Ring can change this layer", the layer's own dials, the refusals.
- **Animation Forge**: the held look, Replace…, the five shapes (Still, Sway, Cycle, Pulse, Wander)
  with a clip each, Amount, Speed and Offset, motion locks, what the ring and Randomize do here.

**Part 4: Working across forges**

20. **Pictures.** Sending any forge's image into Texture Forge (Warp, Relief, Blend) from the
    right-click menu, a Library look or the More sheet; nesting to three levels; the Picture
    section; damaged and missing pictures.
21. **Your own images.** Opening, dropping files on the window and the drop menu, the rules (100 MB,
    8192 px, 4096 on phones, which formats are kept as they are), where images are kept and when
    unused ones are cleared.
22. **Motion.** Play and Pause, the one clock, the time bar and seeking, Loop length, Loop and Runs
    free, every forge's motion dials in one table, the ring while playing, Animate, what happens on
    slow devices (tiles drop to fewer frames).

**Part 5: Saving and sharing**

23. **The Library.** The rail, the drawer and the gallery; saving (every way to save) and default
    names; tabs and counts; cards; favorites; renaming; deleting and Undo (6 s); a look's menu and
    every item in it; the phone's action sheet; Import… and Export… of Library files and what they
    contain; looks that can't open on a device; when the Library can't be kept.
24. **Reviewing and exporting stills** (added 2026-11-14 with `docs/review-stills.md`). The marks
    on a look (verdict, exported mark) and how to set them; the filter row and its empty notes;
    Export… following the filters; the full-screen viewer (opening it, its controls, fading, marking
    and its keys, looks it can't draw, one picture, the phone's taps and swipes); Export stills…
    step by step, its progress, end messages, file names, and the folder on each platform; Share
    stills on a phone.
25. **Exporting pictures.** The Export popover's Image tab: Long edge, the size line, Render PNG,
    progress, the messages; exporting a ring tile or a saved look; file names; the Windows Save
    dialog vs browser downloads; the phone's Share image; very large layer stacks.
26. **Exporting videos and GIFs.** The Video tab: Format, Size, Frame rate, Length, the size line,
    the GIF limit, Render video, Cancel, WebM fallback, how long it takes; the phone's Share video
    and Share GIF (60 s at most).

**Part 6: On a phone**

27. **Lumen Forge on a phone.** The forge chips; the tile pager (pages, swiping, pulling for new
    mutations, tap, long-press menu); the bottom bar; sheets; every section of the More sheet;
    phone settings (Swipe pages, Pull to refresh, Mutate button, Shake to mutate, Layout); turning
    the phone sideways; narrow phones; what the phone leaves out; tablets.

**Part 7: Reference**

28. **Keyboard shortcuts and gestures.** Every key, including the Library grid's and menus' keys;
    every mouse, touch and drag gesture.
29. **Settings.** Every setting, where it's changed, its default; what the app remembers between
    sessions and what it doesn't (undo history, lineage, play state).
30. **Messages.** Every message the app can show, word for word, with when it appears and what to do.
31. **Troubleshooting.** No WebGL 2, a graphics driver reset, Fluid Lab missing, slow tiles, an
    export that fails for memory, a Library that can't be kept, a phone stuck in a layout, a
    download reported as saved though it was cancelled.
32. **Where your work is kept.** Session, settings, Library and images, per platform; backing up
    and moving looks with Library Export…; clearing data.
33. **Glossary.**

The chapters are 33 since the batch-stills branch added chapter 24; the list above was 32 when
the manual was first written. The studio-forge branch added a 34th, **Studio Forge**, after
Animation Forge in part 3 (docs/studio.md): the timeline, adding clips, editing, a clip's settings,
the nine transitions, making the video. The alien-forge branch added a 35th, **Alien Forge**, after it
(docs/alien.md), and **The Material job** to Layer Forge's.

## Page design

- **Layout**: a sidebar with the contents (collapsible on phones), the page, and an "In this
  chapter" list at the top of each page; "Related" links and previous/next links at the bottom.
- **Desktop and Phone**: where the two differ, a step shows both, side by side on wide screens and
  one after the other on narrow ones and in the PDF, labelled **Desktop** and **Phone**.
- **Badges** mark what only works in the Windows app, only in a browser, or only on a phone or
  tablet.
- **Boxes**: **Tip** (better results), **Note** (worth knowing), **Careful** (can lose work:
  deleting, Randomize on unlocked dials, clearing site data).
- **Themes**: light and dark, following the system, with a toggle that's remembered.
- **Search**: a box over the sidebar that searches every page's headings and text. The index is a
  script file, not fetched, so search works when the pages are opened from a folder.
- **Phone screenshots** sit in a simple drawn phone outline, so they read as phone screens.
- **Footer**: "Lumen Forge 0.3.0 manual · built <date>".

## Screenshots and clips

`scripts/manual-shots.mjs` drives `dist-web/index.html` in hidden Edge with Playwright, as the test
scripts do.

- **Repeatable.** A fresh browser profile each run; a fixed window (1440×900 desktop; phone
  390×844 with touch); `Math.random` replaced by a seeded generator before the app loads, so the
  ring and every Randomize come out the same each run. The app isn't changed for this.
- **Shot list.** Each shot is an entry: its id, the chapter it belongs to, the steps that set it up
  (through the UI where the manual describes those steps; through the `#test` hook only to reach a
  state quickly), what it captures (the window, or a crop to a selector with a margin), its markers
  and its highlights.
- **Checked state.** Before each capture, the entry's checks confirm the app shows what the picture
  claims (the forge, the open menu, the chosen option, the message text). A failed check stops the
  run and names the shot. Any page error or console error also fails the run.
- **Markers.** Numbered circles drawn in an overlay on the page, placed from each marked element's
  position, so they follow the layout when it changes. The chapter lists what each number is, and
  the build checks that a shot's marker count and its list match.
- **Highlights.** An outline round the control a step talks about.
- **Dial strips.** For each visible dial (nav dials and hidden params excluded), the forge's
  starting look drawn at five values spread over the dial's range, or once per option, with the
  value under each. One image per dial. A dial that only matters in some case (e.g. Frequency) is
  drawn in that case (the Wave shape), and the caption says so. Fluid Lab's five material dials
  get no strip: they only show while stirring, so the material clips show them instead. Motion
  dials get clips, not strips.
- **Clips.** Short looping videos (about 4 s, 720 px) of moving things: each forge's motions,
  the Animation Forge shapes, the Dive, and stirring Fluid Lab in each material. The motions are
  made with the app's own video export through the `#test` hook (MP4). Stirring can't be exported
  (playing doesn't run the simulation), so those clips record the main image's canvas while the
  script stirs it (an MP4 through the app's own encoder). The web shows them muted and looping; the PDF
  shows a still of the clip (the stirred end, for the Fluid Lab clips) with "plays in the online manual".
- **Formats.** UI crops as PNG at twice the size (sharp text); full windows and dial strips as JPEG;
  every clip as an MP4 with a JPEG still beside it. The build reports the site's total size and
  fails if it passes 120 MB, so the upload stays practical.
- **Windows-only pictures** (the installer's pages, the native Save and Open dialogs, the app
  window with its title bar) can't come from hidden Edge. They're taken once on the real app with
  Pat away from the screen, saved under `manual/windows-shots/` and committed, since they rarely
  change.
- `ONLY=<chapter ids>` retakes just those chapters' shots.
- **Over http.** A run whose module sets `http: true` loads the build from a local http server
  (127.0.0.1, one for the whole capture) instead of from its file: the origin-private file system,
  which the stills shots write into through the `#test` hook's `stillsFolder({ hold: true })`, isn't
  there for a `file://` page. Added with the review-stills chapter.

## Building the site and the PDF

- `manual-build.mjs` turns each chapter into a page with markdown-it plus a few small extensions:
  `![alt](shot:id)` for a shot (and its markers), `:::tip`, `:::note`, `:::careful`,
  `:::desktop`/`:::phone` for side-by-side steps, `[[term]]` for a glossary link, `{badge:windows}`
  and the like.
- It fails on: a shot that doesn't exist, a link to a missing page or heading, a chapter that isn't
  in the contents, a marker count that doesn't match its list.
- It writes `print.html`, every chapter in one page, with the print stylesheet: a cover, the
  contents, each chapter on a new page, shots kept whole, Desktop and Phone one after the other.
- `manual-pdf.mjs` prints `print.html` with Edge: A4 paper (agreed with Pat), a footer of
  "Lumen Forge 0.3.0 manual · <page>", and PDF bookmarks for every chapter and section (the
  reader's sidebar shows where you are; Edge's footer can't name the chapter of each page). The
  contents' page numbers come from a first pass that prints the front matter and each chapter on
  its own and counts their pages; each chapter starts on a new page, so the counts add up. The
  numbers are written into the contents and the whole book is printed again. The contents' entries are links.
- **Figures are redrawn smaller for print.** The site's screenshots are sized for screens (a full
  window is 2,880 pixels wide), and the PDF would embed them whole: over 50 MB. Before each pass,
  `manual-pdf.mjs` redraws every figure in the open page as a JPEG (quality 0.8) at most as wide
  as print needs: 1,275 pixels for a figure, 600 for an upright phone, 1,100 for a sideways one and
  765 for a clip's still (about 200 dpi at 160 mm). The site's files are untouched.
- **Limits.** `manual-pdf.mjs` fails if the PDF is over 25 MB, or the folder with it (the upload)
  over 120 MB. The first full PDF was 393 A4 pages and 23 MB, the folder 99 MB.

## Publishing

The web zip gains the manual: `lumen/index.html` as before, plus `dist-manual/` copied to
`lumen/manual/` (the PDF included, linked from the cover). The zip is made in `dist-zip/`
(git-ignored): `dist-zip/lumen/` holds both, and Windows' own `C:\Windows\System32\tar.exe -a -cf
dist-zip/lumen-forge-web.zip -C dist-zip lumen` zips it (Git Bash's `tar.exe` is GNU tar, which
writes a plain tar under the `.zip` name; check with `unzip -t`). Pat uploads it as now; the manual appears at
`mediamanipulation.com/lumen/manual/`. CLAUDE.md's deploy notes say so.

## App changes

Five small changes were planned, each its own commit with its own test, made before the
screenshots are taken:

1. **A phone can't get stuck in the desktop layout.** The desktop layout shows the **Phone layout**
   button on any touch device (phone or tablet), not only on tablets.
2. **The Export popover closes** on Esc and on a press outside it, as other menus do. The Library
   gallery gets a ✕ button.
3. **A saved look's PNG** is named `lumen-<forge>-<time>.png`; only a ring tile's export says
   `-mutation`.
4. **The Video tab keeps its choices** (Format, Size, Frame rate, Length) until the app reloads, as
   the Image tab's Long edge does.
5. **A ? button opens the manual**: in the desktop top bar next to Export (tooltip "Manual"), and
   as **Manual** in the phone's More sheet. On the web it opens `manual/` beside the app in a new
   tab. In the Windows app it opens `https://mediamanipulation.com/lumen/manual/` in the default
   browser through Tauri's opener plugin, with a capability allowing that address only (the "no
   static fs scope" rule is untouched). This changes the desktop screen, so the desktop baseline is
   saved again deliberately at this step. It's the last step, once the manual exists. A page
   opened from a file (not over http or https) opens the online manual too. To keep every forge
   tab in view at the default 1,440-pixel window (the Windows app's badge, "Windows app", is the
   widest), the ? costs the bar nothing: the spacer before **Undo** became an auto margin (one gap
   fewer), Export and ? sit 6 pixels apart, and the forge tabs' side padding went from 12 to 10
   pixels. The tabs start to scroll below about 1,395 pixels in a browser and 1,423 in the
   Windows app.

Writing the manual showed five more, each its own commit with its checks:

6. **The phone's main image fills its box** at the Format's aspect, instead of showing the left
   part of a wide drawing.
7. **The desktop forge tabs scroll sideways** in windows narrower than the bar, so **Undo**, the
   Format and **Export** (and now **?**) stay on screen; a mouse wheel over them scrolls them, and
   an edge fades where more tabs hide. At 900 pixels or less the bar still folds onto two rows.
8. **Desktop shortcuts work right after using a slider, list or color**; only text fields keep
   their keys.
9. **A Library card's buttons (☆ ⬇ ⋯) show all the time on touch screens**, as ring tiles' do, so
   tablets can reach them.
10. **The phone's page dots turn the tile pages**, so all twelve tiles stay in reach with **Swipe
    pages** off.

Two test-only commits made `test:layers` wait for the session to hold the new layers, and poll its
panel checks, instead of fixed delays.

`README.md` is brought up to date (all eight forges, keys 1–8, the phone bar) and points to the
manual.

## Testing

- **Vitest**: `src/manual.test.ts` reads every forge in `EFFECT_LIST` and fails if a visible dial's
  label (not hidden, not text) is missing from that forge's chapter, or a choice option is missing
  from the chapter. The app changes with pure logic have Vitest tests too (the video choices kept,
  the Phone layout button's condition). Since the review-stills chapter, it also fails if that
  chapter misses a label a reader meets (the filter chips, Review, Export stills…, View full screen,
  Keep, Reject, Clear verdict, Mark as not exported, Share stills, Change…, "All reviewed", "Open it
  to see it full size"), or `shortcuts.md` misses K, X and U under Keys in the Library, or the
  viewer's keys under Keys in the full-screen viewer.
- **Browser**: the capture run is itself a test (checked state, no console errors). `npm run smoke`
  and `npm run test:phone` gain checks for Esc closing the Export popover, the gallery's ✕, and the
  ? button. The export name is checked in the browser too: `npm run smoke` checks that a ring
  tile's PNG is named a mutation, and `npm run test:library` that a saved look's isn't.
- **Desktop baseline**: `desktop-baseline.mjs save` before the app changes; `compare` after changes
  1–4 shows the desktop screen unchanged; after change 5 it's saved again on purpose.
- **By eye**: every shot and clip is looked at; the whole PDF is paged through; the site is viewed
  at desktop and phone widths in both themes.
- **All suites** (`npm test`, smoke, phone, picture, library, layers, motion, video) pass after the
  app changes.
- **The PDF** is rendered page by page and looked at, and `manual:pdf` checks its size limits.

## Not in this

No printed index (the website's search and the PDF reader's search cover it), no translations, no
video in the PDF, no manual for developers (the specs in `docs/` stay that), and nothing about
features that aren't built.

## Build order

1. The five app changes except the ? button, with tests; the full suites.
2. The site machinery: build script, template, styles, search, themes, the print page, the PDF.
3. The capture script, then the shots for each part as its chapters are written.
4. The chapters, part by part, each with its shots, checked by eye.
5. The Vitest coverage test, passing.
6. The Windows-only pictures, with Pat away from the screen.
7. The ? button, the new desktop baseline, the README, CLAUDE.md's deploy notes, a last full
   capture, build, check and PDF, and the zip.
