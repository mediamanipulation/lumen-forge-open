<!-- The coverage checklist the chapters are written against: every control, dial, key, gesture, setting and message in Lumen Forge 0.3.0, gathered from the code on 2026-11-08. file:line refs are as of commit e9b273c; check the code when a ref has drifted. -->

# Lumen Forge: user-facing inventory (coverage checklist)

**File index.** All refs are `file:line`. Paths are under `e:\lumen-forge\lumen-forge\`:
- Layouts: `src\App.tsx`, `src\components\DesktopLayout.tsx`, `src\components\phone\{PhoneLayout,BottomBar,TilePager,Sheet,MoreSheet,EffectChips,PhoneLayers}.tsx`
- Shared UI: `src\components\{Stage,MainImage,ExportMenu,VideoPanel,PictureMenu,DropMenu,PictureSection,ParamPanel,GradientEditor,MaterialPicker,LayersSection,AddLayerMenu,AnimateSection,MotionSection,PlayButton,TimeBar,exportName}.ts(x)`
- Library: `src\components\library\{LibraryView,LookCard,LookMenu,LibraryRail}.tsx`, `src\library\{useLibrary,looks,store,thumbnail}.ts`
- Effects: `src\effects\{index,gradientLab,spheroids,textures,fractals,streaks,fluid,materials,layers,animate,image}.ts`
- Engine: `src\engine\{types,motion,mutate,gradient,picture,playback,renderer,scheduler,stir,fluidHost,material}.ts`, `src\engine\layers.ts` (cited as engine/layers.ts)
- Other: `src\{state,useLumen,settings,device,platform}.ts`, `src\images\{images,importImage,useImages,store}.ts`, `src\video\{plan,render,codec,gif}.ts`, `src-tauri\tauri.conf.json`, `src-tauri\capabilities\default.json`, `src\components\phone\phone.css`, `src\styles.css`, `src\components\library\library.css`

`effects/layers.ts` means the Layer Forge effect. `engine/layers.ts` means the stack helpers.

---

## 1. Screens and regions

### 1A. How the app picks a layout (App.tsx:8-26, settings.ts:66-68, device.ts:24-40)
- **No WebGL2** shows a fatal screen instead of the app (App.tsx:12-20). Heading: "Lumen Forge needs WebGL 2". Then the renderer's error (e.g. "WebGL2 is not available on this machine.", renderer.ts:172), then "Update your graphics driver, or check that hardware acceleration is enabled."
- **Phone layout** is used when `settings.layout === "phone"`, or when it is `"auto"` and the device is a phone.
- **Device kinds** (device.ts:29):
  - `windows-app` (Tauri)
  - `phone`: coarse pointer and screen short side < 600
  - `tablet`: coarse pointer and short side ≥ 600
  - `desktop-browser`
- **Device labels**: "Windows app", "Browser", "Tablet", "Phone" (device.ts:30).
- **Tablets** get the desktop layout plus a **Phone layout** button (App.tsx:25).

### 1B. Desktop layout (DesktopLayout.tsx:170-397)

**Top bar** (header.topbar, 172-225), left to right:
1. **Brand**: logo mark and "Lumen Forge" (173-175).
2. **Device badge** (176-178): shows the device label. Tooltip: `Running as: <label>[ · touch input][ · file saving unavailable]`. Coloured teal for the Windows app and accent for phone/tablet (styles.css:242-248).
3. **Phone layout** button, tablets only (179-183).
4. **Library** button with grid icon (185-195). Tooltip "Browse the Library". It toggles the full-screen gallery and shows as pressed while the gallery is open.
5. **Effect tabs** (nav "Effects", 196-207): one button per available forge. Tooltip `<blurb> (<number>)`. Clicking a tab also closes the gallery.
6. Spacer.
7. **Undo / Redo** icon buttons (209-216).
8. **Format** select, aria-label "Image format", no visible label (217-223).
9. **Export** button and its popover (224; see §5).
10. **?** button, added by the manual's Task 17: title and aria-label "Manual"; opens the manual (`openManual`, platform.ts; the address from manualLink.ts). It sits with Export in `.bar-end`, and the spacer (6) became `.history`'s auto margin.

**Library rail** (LibraryRail.tsx:15-38): a 40-px column on the left, hidden at ≤900 px width (styles.css:271).
- ▦ opens the drawer. Tooltip "Library (L)". It pulses for 0.7 s on every save.
- Count of saved looks (blank until loaded).
- ☆ "Save current". Tooltip "Save the main image to the Library (S)".

**Library drawer** (231-253):
- Opens over a dimmed surround. A click on the dimmed area closes it.
- Panel role=dialog "Library", width clamp(480px, 46vw, 720px) (library.css:17-25).
- Contains LibraryView (size "drawer") plus a ✕ button (aria "Close the Library").

**Library gallery** (271-285): replaces the workspace and inspector with LibraryView (size "gallery"). It has no ✕ button.

**Desktop toast** (`desk-toast`, role=status, 254-258): shows a Library error or a note, and clears itself after 4 s (63-72).

**Drop menu**: appears at the drop point after an image file is dropped (259-269; §5).

**Workspace** (288-327):
- **Stage**: a 4×4 grid (Stage.tsx:43-84).
  - 12 **ring tiles** run clockwise from the top-left, gentlest first (RING_CELLS 10-15).
  - The **main image** spans the central 2×2 (82).
- **Main image overlays** (MainImage.tsx:223-230):
  - Nav hint pill (shown on hover).
  - **Time bar**, only while the look moves.
  - **Play** button at bottom-left (desktop only, because the phone passes no `onPlay`).
- **Picture menu** (right-click, 304-314).
- **Lineage strip** (315-326):
  - Label "Lineage".
  - Empty hint: "Pick a mutation from the ring; its ancestors collect here."
  - Ancestor thumbnails, up to 24 per forge (state.ts:14). Tooltip "Return to this ancestor".

**Inspector** (aside, 329-393), sections in order:
1. **Mutation** (330-365): heading "Mutation" with the forge's blurb as a hint.
   - Gentle–Wild slider.
   - Buttons: Mutate again, Randomize, Pattern (lock), and Clear stir (Fluid Lab only).
2. **Layers**: Layer Forge only (366; LayersSection).
3. **Gradient** (368-373). In Animation Forge it edits the held look's gradient.
4. **Picture** (374; PictureSection). Texture Forge only (other forges have no picture param, so it renders nothing).
5. Either **Animation Forge** (AnimateSection, in Animation Forge) or **<Forge name>** (378-390).
   - The forge section has a MaterialPicker in Fluid Lab, then the ParamPanel of the main (ungrouped) params.
6. **Motion** (392; MotionSection).

**Narrow desktop window (≤900 px)** (styles.css:255-272):
- The layout stacks vertically and the page scrolls.
- The effect tabs wrap to a full-width row.
- No rail; **L** opens the gallery instead of the drawer (DesktopLayout.tsx:135).
- The nav hint shows for 4 s, then fades (hint-out).

**Tauri window**: title "Lumen Forge", 1440×900, minimum 1000×640, background #121214, `dragDropEnabled: false` (tauri.conf.json:14-21).

### 1C. Phone layout (PhoneLayout.tsx:167-268, phone.css)

The grid has four rows: chips / pager / stage / bar (phone.css:5-13). It fills the screen and never scrolls. The browser's own pull-to-refresh and zoom are off (`phone-mode`, PhoneLayout.tsx:69-72; phone.css:4).

- **Effect chips** (EffectChips.tsx): a sideways-scrolling row. Names have " Lab"/" Forge" stripped: Gradient, Spheroid, Texture, Fractal, Signal Rain, Fluid, Layer, Animation (9).
- **Tile pager** (TilePager.tsx):
  - 3 pages of 4 tiles each (gentle, medium, wild) in a 2×2 grid.
  - Page dots, aria "Page N of 3" (157-161).
  - Pull indicator text (139-143).
  - Long-press tile menu (162-172).
  - Only the visible page plays while playing (150).
- **Main image** (182-192): no Play button and no right-click menu. The time bar shows when the look moves.
- **Bottom bar** (BottomBar.tsx; §2).
- **Sheets** (Sheet.tsx):
  - "More" sheet (216-218) and "Library" sheet (219-230).
  - A sheet slides up from the bottom, max 60dvh; in landscape it comes in from the left, min(380px, 45vw) (phone.css:83-89, 113-125).
  - Grip handle and backdrop.
  - While a sheet is open the tiles hide and the main image moves up (phone.css:78-79).
- **Toast** (231-249): pill above the bar, with an optional action button (Undo / Rename / Cancel). Default 1.8 s; 0 means it stays until replaced (62-66).
- **Share-ready bar** (250-266): "<Image|Video|GIF> ready", a primary **Share image / Share video / Share GIF** button, and ✕ (aria "Dismiss").
- **Landscape**: tiles left, image in the middle, bar down the right. Mutate becomes an icon only (phone.css:113-121).
- **Narrow widths**: at ≤430 px the bar buttons are 40 px. At ≤380 px Mutate is an icon only (phone.css:59-67).

### 1D. Empty states and placeholders
- Lineage empty hint: DesktopLayout.tsx:318.
- Library empty states: per tab (LibraryView.tsx:42-46, 181).
- Layer Forge with no layers: "Add an image, or any forge's look." (LayersSection.tsx:120, PhoneLayers.tsx:67).
- Texture Forge with no picture: "Right-click any forge's image to bring it here, or open an image." (PictureSection.tsx:42).
- Video tab on a still look: STILL_HINT (VideoPanel.tsx:27, 98).
- Missing image: drawn as a dim checkerboard; transparent while loading (image.ts:35-38).

---

## 2. Every control

### 2A. Desktop top bar
| Control | Label / tooltip / aria | Ref |
|---|---|---|
| Phone layout | "Phone layout" (tablet only); sets `layout: "phone"` | DesktopLayout.tsx:179-183, App.tsx:25 |
| Library | "Library", title "Browse the Library", aria-pressed | 185-195 |
| Effect tab ×8 | forge name; title `<blurb> (n)` | 196-207 |
| Undo | icon; title "Undo (Ctrl+Z)"; disabled with no history | 210 |
| Redo | icon; title "Redo (Ctrl+Y)" | 213 |
| Format select | aria "Image format": Square, 16:9, 3:2, 4:3, 4:5, 9:16 (default Square) | 217-223, state.ts:4-11 |
| Export | primary "Export" with icon; aria-expanded | ExportMenu.tsx:73-75 |
| ? | "?"; title and aria "Manual"; opens the manual in a new tab, or in the Windows app the online manual in the default browser (Task 17) | DesktopLayout.tsx `.manual-btn` |

### 2B. Ring tiles (Stage.tsx:45-81), desktop
- **Tile body**:
  - aria "Mutation N".
  - Tooltip "Adopt this mutation (intensity N%)". Intensity = min(1, strength·(0.35+1.3k)).
  - A **heat bar** along the bottom shows the intensity.
- **★ Save**:
  - Tooltip "Save to Library (keeps the main image)"; changes to "Saved to Library" once saved and stays lit until the ring regrows.
  - aria "Save mutation N to Library".
- **⬇ Export**: tooltip "Export this mutation…", aria "Export mutation N". Opens the Export popover aimed at that tile.
- Tile actions appear on hover or focus. They are always visible on hover:none devices (styles.css:111-116).

### 2C. Main image (MainImage.tsx, PlayButton.tsx, TimeBar.tsx)
- **Play / Pause**: aria/title "Play (P)" or "Pause (P)" (PlayButton.tsx:9-13). Desktop only.
- **Time bar**: role slider, aria "Time". Its label reads `x.x / L s` in Loop mode or `t s` running free, and shows on hover (TimeBar.tsx:29-32).
- **Nav hint**: per forge (§4). "scroll" becomes "pinch" on touch devices (MainImage.tsx:219-221). When the stir log is full the hint is "Stir log full · Clear stir to start over" and stays up.

### 2D. Picture menu: the main image's right-click menu, desktop only (PictureMenu.tsx:41-94)
Items, in order:
1. **Add to Layer Forge**: left out in Layer Forge. Disabled with the refusal as tooltip.
2. **Animate**: left out in Animation Forge. Disabled with its reason.
3. Heading **Open in Texture Forge**, then **Warp / Relief / Blend**. Disabled when the look can't be sent; tooltip "Three layers of pictures is the most".

The menu closes on Escape, a press elsewhere, the window losing focus, or a change of effect (DesktopLayout.tsx:45).

### 2E. Inspector: Mutation section (DesktopLayout.tsx:330-365)
- **Strength slider**: aria "Mutation strength", 0.05–1, step 0.01, default 0.45 (state.ts:55). End labels "Gentle" / "Wild".
- **Mutate again** (spark icon): title "Grow a fresh ring (Space)".
- **Randomize** (dice icon): title "Start over with a random look (R)".
- **Pattern** (lock pill): title "Keep the same random pattern while mutating". Locks the seed.
- **Clear stir**: Fluid Lab only. Title "Start over with still fluid". Disabled when there is no stir.

### 2F. Param panel, used by all forge sections (ParamPanel.tsx)
- **Each param** shows its label and, for ranges, the value (formatting at 18-22).
- **Lock button**: shown unless the param is `nav` or `keep`, or the panel is a no-lock panel. Tooltips "Lock against mutation" / "Locked: mutations leave this alone" (43-52).
- **Range**: slider. Step is the param's step, else (max−min)/1000. A `curve: "sqrt"` param uses a square-root slider (54-76).
- **Choice**: segmented buttons when ≤4 options, otherwise a dropdown (77-94).
- **Color**: native colour input (95-97).
- **Text** params are never shown.
- **`when`**: a param is hidden while its condition is false.

### 2G. Gradient editor, desktop only (GradientEditor.tsx)
- Heading "Gradient". Tools:
  - Dice, title "Random palette".
  - ⇄, title "Reverse". This is the "swap".
  - ⋯, title "Space stops evenly".
  - Lock, titles "Lock colors against mutation" / "Colors locked against mutation" (80-93).
- **Bar**: title "Click to add a color stop". Pressing adds a stop at that point, coloured from the gradient there (96, 37-42).
- **Stop handles**: aria "Color stop N". Drag sideways to move. Drag more than 44 px below the bar to tear the stop off; at least 2 stops always remain (22, 44-71).
- **Selected-stop editor**:
  - Colour input, aria "Stop color".
  - "Position" number field, 0–100 %.
  - "Remove" button, disabled at 2 stops (109-128).
- Hint: "Click the bar to add a stop · drag a stop down to remove it" (129).
- **Palettes**: 8 swatches, aria "Palette: <name>" (130-134). Names: Ember, Lagoon, Aurora, Chrome, Gold leaf, Neon, Moss, Spectrum (gradient.ts:146-155).
- There are **no menu items** in the gradient editor.

### 2H. Fluid Lab material picker (MaterialPicker.tsx)
- Segmented group, aria "Material": Water, Honey, Ketchup, Oobleck, Toothpaste, Slime.
- The nearest material shows as pressed. When the dials sit between materials a caption reads "Closest: <name>" (22-32).
- Each press is one undo step and ignores locks (useLumen.ts:85-89).

### 2I. Picture section, Texture Forge (PictureSection.tsx)
- Heading "Picture".
- Thumbnail of the source, with "From <forge or image name>" or "Image missing" (66-71).
- Picture-group params (§4).
- Buttons: **Open image…** (changes to **Replace with image…** once a picture is held; 26-30) and **Remove picture** (82-84).
- If the picture can't be read: "This picture can't be read, so <Effect> draws without it." plus both buttons (48-60).

### 2J. Layers section, Layer Forge, desktop (LayersSection.tsx, AddLayerMenu.tsx)
- Heading "Layers" with a **+ Add** button (aria-haspopup menu).
- **+ Add menu** (aria "Add a layer", 60-106):
  - Heading "Image…": **Open file…**, then thumbnails of up to 12 recent images (aria "Add <name>").
  - Heading "Current look of": one item per forge except Layer Forge (aria "Current look of <name>").
  - Disabled items show the refusal as tooltip.
  - Closes on Escape or a press outside.
- **Layer rows**, top layer first (122). Each row has:
  - A thumbnail.
  - The name, or "Can't be read".
  - A meta line `<Blend>[ · <Job>]`, or "Image missing" (17-20, 72-73).
  - On the selected row: **↑** (title/aria "Move up") and **↓** ("Move down") (76-85).
  - An **eye** button (aria "Hide <name>"/"Show <name>", titles "Hide this layer"/"Show this layer"), or **Replace…** for a missing image (86-100).
  - Rows can be dragged onto each other to reorder (49-65).
- **Selected layer settings** (126-163):
  - The name as a header.
  - If hidden: "Hidden: it neither shows nor does its job."; otherwise the layer's param group.
  - Checkbox **Ring can change this layer**: forge layers that aren't stirred only (141-146).
  - Collapsible **<Forge> dials**: the layer's own main params, without locks (147-158).
  - **Remove layer** (160-162).

### 2K. Animation Forge section (AnimateSection.tsx)
- Heading "Animation Forge".
- Look thumbnail and name, with a **Replace…** button (30-34, 83-89). It opens a menu headed "Animate the look of" listing every forge except Animation Forge; disabled items show their reason (35-49).
- Unreadable look: "This look can't be read" plus Replace… (51-64).
- The look's dials are grouped. Headings: none for the main group; "Picture"; "<Forge>'s motions"; "Layer N" (15-20, 90-107).
- **Each dial** (Dial, 126-183):
  - Its normal control, without a lock.
  - A **Shape** dropdown (aria "Shape of <label>"): Still, Sway, Cycle (wrapping dials only), Pulse, Wander (151-166; animate.ts:84).
  - A lock, titles "Lock this motion against the ring" / "Locked: the ring leaves this motion alone" (167-171).
  - While moving, sliders: **Amount** 0–1 step 0.01 (hidden for Cycle); **Speed** −4…4 step 0.25, shown "×n"; **Offset** 0–1 (hidden for Cycle) (174-180). Their aria is "<Amount|Speed|Offset> of <label>".
  - A new motion starts at amount 0.3, speed 1, offset 0 (157).

### 2L. Motion section, all forges (MotionSection.tsx)
- Heading "Motion".
- **Loop length**, **Mode**, and the forge's motion dials (with locks).
- On the phone, the More sheet adds Animate and Share video/GIF below them.

### 2M. Phone bottom bar (BottomBar.tsx:19-43)
| Control | Label | Notes |
|---|---|---|
| Undo | aria "Undo" | disabled with no history. **No Redo on phones.** |
| ☆ | aria "Save to Library" | toast "Saved · Rename" |
| ▦ | aria "Library" | opens the Library sheet |
| ▶ / ❚❚ | aria "Play"/"Pause", aria-pressed | |
| Mutate | "Mutate" with spark icon | only when Settings › Mutate button is on; icon only at ≤380 px and in landscape |
| ⬇ | aria "Share" | shares the main image (PNG) |
| ⋯ | aria "More" | opens the More sheet |

### 2N. Phone tile long-press menu (TilePager.tsx:162-172)
- **Save to Library**, **Share**, **Adopt**.
- Only a fresh press on the backdrop closes it.

### 2O. Phone More sheet (MoreSheet.tsx), sections in order
1. **Mutation** (57-72): Gentle–Wild slider (aria "Mutation strength"), **Randomize**, and **Clear stir** (Fluid Lab).
2. **Motion** (75-89):
   - Loop length, Mode, and the forge's motion dials with locks.
   - **Animate** (not shown in Animation Forge; disabled with its reason as tooltip).
   - **Share video** and **Share GIF**: disabled on a still look, tooltip "This look doesn't move".
3. **Layers**, Layer Forge only (PhoneLayers.tsx):
   - Rows like the desktop's. The selected row shows ↑ (aria "Move up"), ↓, the eye, and ✕ (aria "Remove <name>").
   - **Add image** button.
   - **Add look…** dropdown (aria "Add look") of the forges; unavailable ones are disabled.
   - No dials. No Replace… for missing images.
4. **Material**, Fluid Lab only: MaterialPicker (93-98). These buttons are the phone's only fluid control.
5. **Format**: segmented Square, 16:9, 3:2, 4:3, 4:5, 9:16 (100-109).
6. **Palettes**: 8 swatches (title/aria = palette name) (111-118).
7. **Picture** (121-159):
   - Hint "Send to Texture Forge", then **Warp / Relief / Blend** (disabled when the look can't be sent).
   - If a readable picture is held: hint "Mode" and segmented Warp/Relief/Blend.
   - If unreadable: "This picture can't be read."
   - In Texture Forge: **Open image…** / **Replace with image…**.
   - When a picture is held: **Remove picture**.
8. **Settings** (161-178):
   - Checkboxes: **Swipe pages**, **Pull to refresh**, **Mutate button**, **Shake to mutate**.
   - **Layout** dropdown: Automatic / Phone / Desktop.
9. **Manual** (Task 17): a section with only a **Manual** button, which opens the manual in a new tab.

### 2P. Library view, shared by the drawer, gallery and phone sheet (LibraryView.tsx)
- **Header** (131-144):
  - "Library".
  - **☆ Save current** (title "Save the main image").
  - **Import…**.
  - **Export…**: disabled when the tab is empty or files can't be saved.
  - Drawer only: ✕.
- Memory-store notice (145). Status note (146-150).
- **Tabs** (role tablist "Forges", 151-158): "All", "★ Favourites", then each of the 8 forges, each with a count. Empty tabs are dimmed. On the phone the tabs scroll sideways.
- **Grid**: newest first. Three across on the phone (library.css:126). The gallery fits as many 140-px+ columns as it can (110 px at narrow widths).
- **Look card** (LookCard.tsx):
  - Thumbnail, aria "Open <name>", or "<name>: can't open on this device".
  - A ★ corner badge on favourites.
  - "Can't open on this device" overlay where the forge isn't available.
  - Desktop hover actions:
    - ☆ (aria/title "Favourite"/"Unfavourite").
    - ⬇ (aria "Export PNG"; title "Export PNG", or STIR_NOTE when the look depends on a stir).
    - ⋯ (aria "More actions", title "More") (89-111).
  - Name (title "Double-click to rename"), with the forge name under it (112-119).
- **Desktop look menu** (LookMenu.tsx:91-118; aria "Look"):
  - Rename · Export PNG… · Add to Layer Forge (not for Layer Forge looks) · Animate.
  - Heading "Send to Texture Forge": Warp / Relief / Blend.
  - Delete (red).
  - Closes on Escape, a press elsewhere, or blur.
- **Phone action sheet** (LookMenu.tsx:149-197), on long-press:
  - Header: the look's name.
  - ★ Favourite / Unfavourite · Rename (a name field in place with a **Save** button) · Share image · Add to Layer Forge · Animate.
  - Heading "Send to Texture Forge": Warp / Relief / Blend.
  - Delete · Cancel.
  - There is **no "Export PNG…" on phones**; Share image takes its place.
- **Desktop undo bar** (182-189): "Deleted '<name>'" with an **Undo** button.
- **Not present anywhere**: Duplicate, search, sort, folders, delete confirmation, multi-select.

---

## 3. Keyboard shortcuts and gestures

### 3A. Desktop keys (DesktopLayout.tsx:128-168)
Keys are ignored while focus is in an input, select or textarea, or when an earlier handler has already taken the key.

| Key | Action |
|---|---|
| L | Toggles the drawer. In a ≤900 px window, or while the gallery is open, toggles the gallery instead (133-138) |
| Esc | While the drawer or gallery is open, closes it (139-145) |
| (drawer/gallery open) | Every other surround key does nothing (139-145) |
| Ctrl/Cmd+Z | Undo (146-149) |
| Ctrl/Cmd+Shift+Z, Ctrl/Cmd+Y | Redo (148, 150-152) |
| Space | Mutate again (153-155) |
| R | Randomize (156) |
| S | Save the main image to the Library (158) |
| P | Play/Pause. On a still look it shows the "Nothing moves yet…" note (75-78, 160) |
| 1–8 | Switch forge by position among the *available* forges (162-163). If Fluid Lab is hidden, Layer Forge becomes 6 and Animation Forge 7. 9 does nothing. |

**Other keyboard handling:**
- Esc closes the picture menu (PictureMenu.tsx:28-30), drop menu (DropMenu.tsx:32-34), + Add menu (AddLayerMenu.tsx:21-23), desktop look menu (LookMenu.tsx:57-59) and phone action sheet (133-136).
- Look menu: ↑/↓ move between items (LookMenu.tsx:60-65).
- Library grid (LibraryView.tsx:93-109):
  - Arrow keys move between cards; ↑/↓ move by one row.
  - Enter opens (native button click).
  - F2 renames. Delete deletes.
  - ContextMenu key or Shift+F10 opens the menu.
- Rename field (LookCard.tsx:144-149): Enter keeps the name, Escape cancels, leaving the field keeps it. Its keys don't reach other handlers.
- Phone name field (LookMenu.tsx:222-229): Enter or leaving the field saves; Escape goes back to the list.
- **Phones have no keyboard shortcuts**: only DesktopLayout installs a key handler.

### 3B. Main image gestures, both layouts (MainImage.tsx:76-216)
- **One-pointer drag**: the forge's pan (§4 nav). In Fluid Lab it stirs instead, once the pointer has moved more than 4 px (STIR_SLOP, 18, 140-148).
- **Two-finger pinch**: zoom about the fingers' midpoint, panning with it (156-167). In Fluid Lab a pinch sets the brush size, and no stroke starts until all fingers are up (80, 142).
- **Mouse wheel**: zoom by exp(−deltaY·0.0015); line-mode deltas count ×16 (183-189).
- **Right button**: never pans or stirs (121). On desktop it opens the picture menu (190-195). The phone has no handler.
- **Excluded areas**: presses on Play and the time bar don't start gestures (`.no-nav`, 121).
- **Ending a stroke**: a stroke ends on pointer up, pointer cancel, window blur (180-182), or a change of effect. Each stroke is one undo step.
- **Fluid Lab limits**: the stir log is capped at 10,800 ticks, about 3 minutes of stirring (stir.ts:11). After that strokes are ignored.

### 3C. Time bar (TimeBar.tsx:20-27)
- Press or drag to seek. Seeking pauses playback (playback.ts:63-67).

### 3D. Gradient editor (GradientEditor.tsx)
- Press on the bar adds a stop.
- Drag a stop sideways to move it. Drag it more than 44 px below the bar to remove it (needs more than 2 stops).

### 3E. Library
- Double-click a name to rename it (LookCard.tsx:115).
- Right-click a card opens the menu (desktop, 72-75).
- Phone long-press on a card, 450 ms, opens the action sheet. Moving more than 10 px cancels it, and the lift after it doesn't open the look (LookCard.tsx:41-63).

### 3F. Phone tile pager (TilePager.tsx)
- **Tap** (drift ≤8 px) adopts the tile.
- **Long-press**, 450 ms, opens Save / Share / Adopt.
- **Horizontal swipe** turns the page (when Swipe pages is on). It needs a drag past 20 % of the width or a flick faster than 0.3 px/ms. There is ⅓ resistance at the ends (97-99, 113-114).
- **Pull down** more than 70 px (when Pull to refresh is on) grows new mutations. The drag is capped at 140 px. Text: "Pull for new mutations" → "Release for new mutations" (100-101, 115-116, 139-143).
- A second finger cancels the gesture (70-73).

### 3G. Phone sheet
- Drag the grip down more than 80 px, or tap it, to close. Tapping the backdrop also closes (Sheet.tsx:4, 13, 22-27).

### 3H. Shake to mutate (PhoneLayout.tsx:152-165, MoreSheet.tsx:35-46)
- Triggers on device acceleration above 15 m/s² (gravity excluded), at most once a second.
- On iOS, turning it on asks for motion permission from that tap.

### 3I. Drag-and-drop
- **Image files dropped on the desktop window** (DesktopLayout.tsx:105-126):
  - Layer Forge: every image file becomes a layer, in order, until the stack is full.
  - Texture Forge: the first image becomes the picture, in the current Mode (Warp if there was none).
  - Any other forge: the drop menu opens (259-269).
  - Non-image files are filtered out. If no image is left: "Lumen can't read that image".
  - Works in Tauri because native drag-drop is off (tauri.conf.json:21).
- **Layer rows** reorder by HTML5 drag-and-drop (desktop only; LayersSection.tsx:49-65).
- Phones have no file-drop handling.

---

## 4. Every forge's params

**Legend.**
- Controls: **seg** = segmented buttons (≤4 options), **dropdown** = >4 options, **slider**, **sqrt** = square-root slider, **color** = colour input. Text params are hidden.
- **Flags**:
  - **nav**: no lock; mutation skips it; Randomize resets it to its default.
  - **keep**: no lock; mutation and Randomize leave it alone.
  - **still**: Animation Forge can't move it.
  - **wraps**: Animation Forge may use Cycle on it.
  - **motion**: a speed in cycles per loop, group "motion".
  - **cpu**: never sent to the shader.
- Defaults come from `defaultParams`. Every forge starts with seed 12.3 (index.ts:67).

**Shared Motion params** (motion.ts:17-20), in every forge:
- **Loop length** `loop`: sqrt slider, 2–300 s, step 0.5, default 8. Flags keep, cpu, group motion.
- **Mode** `loopMode`: seg Loop / Runs free, default Loop. Flags keep, cpu, group motion.

**Forge motion dials** (`motionDial`, motion.ts:23-25): slider, −4…4 unless noted, step 0.25, default 0, flag motion, group motion. They have locks.

### Gradient Lab (`gradient`), key 1. "Shaped, swirled and distorted color sweeps" (gradientLab.ts:7)
| Label | key | Control | Range / options | Default | Flags |
|---|---|---|---|---|---|
| Shape | shape | dropdown | Linear, Radial, Angular, Diamond, Square, Wave, Star | Angular | |
| Angle | angle | slider | 0–360 step 1 | 30 | wraps |
| Scale | scale | slider | 0.2–3 | 1 | |
| Twist | twist | slider | −12–12 | 2.5 | |
| Repeats | repeats | slider | 0.25–8 | 2 | |
| Offset | offset | slider | 0–1 | 0 | wraps |
| Edges | wrap | seg | Clamp, Repeat, Mirror | Mirror | |
| Distort | distort | slider | 0–1.5 | 0.25 | |
| Frequency | freq | slider | 1–16 step 1 | 5 | still (the shader uses it only for Wave and Star; it is always shown) |
| Center X | cx | slider | −1–1 | 0 | nav |
| Center Y | cy | slider | −0.5–0.5 | 0 | nav |
| Flow | mFlow | slider | −4–4 | 0 | motion; shown only when Edges ≠ Clamp |
| Evolve | mEvolve | slider | **0–4** | 0 | motion |

- Nav: "Drag to move the center · scroll to scale". Drag moves Center X/Y; wheel or pinch changes Scale (24-31).
- Start palette: Aurora (index.ts:24).

### Spheroid Forge (`spheroids`), key 2. "Lit, glassy, gradient-mapped orbs" (spheroids.ts:7)
| Label | key | Control | Range / options | Default | Flags |
|---|---|---|---|---|---|
| Count | count | slider | 1–48 step 1 | 14 | still |
| Layout | layout | seg | Scatter, Grid, Orbit, Cluster | Scatter | |
| Size | size | slider | 0.2–2.5 | 1 | |
| Size variance | sizeVar | slider | 0–0.9 | 0.5 | |
| Orbit spin | spin | slider | 0–360 step 1 | 0 | wraps (affects only the Orbit layout) |
| Coloring | colorMode | seg | Per orb, Shade map, Iridescent, Sequence | Per orb | |
| Light angle | lightAz | slider | 0–360 step 1 | 135 | wraps |
| Light height | lightEl | slider | 5–85 step 1 | 45 | |
| Ambient | ambient | slider | 0–0.8 | 0.18 | |
| Highlight | spec | slider | 0–2 | 0.9 | |
| Gloss | shine | slider | 2–200 | 48 | |
| Rim glow | rim | slider | 0–1.5 | 0.35 | |
| Glass | glass | slider | 0–1 | 0 | |
| Refraction | refract | slider | 0–1.5 | 0.6 | (visible only with Glass above 0) |
| Shadow | shadow | slider | 0–1 | 0.6 | |
| Background | bgMode | seg | Gradient, Solid, Black | Gradient | |
| Backdrop color | bgColor | color | — | (0.07, 0.07, 0.1) ≈ #12121a | (used by Solid only) |
| Backdrop dim | bgDim | slider | 0–1 | 0.65 | (used by Gradient only) |
| Float | mFloat | slider | −4–4 | 0 | motion |
| Light circles | mLight | slider | −4–4 | 0 | motion |

- Nav: "Drag to move the light · scroll to resize orbs". Horizontal drag turns Light angle (240° per image height); vertical drag sets Light height; wheel or pinch changes Size (31-38).
- Start palette: Gold leaf.

### Texture Forge (`textures`), key 3. "Warped noise, marble, cells and wood with relief lighting" (textures.ts:43)

"colorsApply" below means: no picture, or Blend mode, or Relief mode with Colors = Gradient (textures.ts:38).

| Label | key | Control | Range / options | Default | Group / flags |
|---|---|---|---|---|---|
| Style | style | dropdown | Clouds, Ridged, Billow, Marble, Cells, Wood | Marble | |
| Scale | scale | slider | 0.5–12 | 3 | |
| Detail | octaves | slider | 1–8 step 1 | 6 | still |
| Warp | warp | slider | 0–1.5 | 0.6 | |
| Second warp | warp2 | slider | 0–1.5 | 0.35 | |
| Turbulence | turb | slider | 0–2 | 0.8 | |
| Contrast | contrast | slider | 0.3–3 | 1.2 | when colorsApply |
| Color cycles | cycles | slider | 0.5–4 | 1 | when colorsApply |
| Color phase | phase | slider | 0–1 | 0 | when colorsApply; wraps |
| Edges | wrap | seg | Clamp, Repeat, Mirror | Mirror | when colorsApply |
| Rotation | rot | slider | 0–360 step 1 | 0 | wraps |
| Stretch | stretch | slider | 0.25–4 | 1 | |
| Relief | bump | slider | 0–3 | 0.8 | |
| Offset X | ox | slider | −50–50 | 0 | nav |
| Offset Y | oy | slider | −50–50 | 0 | nav |
| (View) | view | hidden text | exact deep-zoom view | "0;64;0;0" | nav |
| (Picture) | picture | hidden text | the source look as JSON | "" | keep, source |
| Mode | picMode | seg | Warp, Relief, Blend | Warp | group picture; keep (no lock); shown with a picture |
| Distortion | distort | slider | 0–2 | 1 | group picture; shown with a picture |
| Colors | picColors | seg | Gradient, Picture | Gradient | group picture; Relief only |
| Grain | grain | slider | 0–1 | 0.25 | group picture; Relief only |
| Blend | blend | seg | Overlay, Multiply, Screen, Soft light | Overlay | group picture; Blend only |
| Amount | amount | slider | 0–1 | 0.6 | group picture; Blend only |
| Evolve | mEvolve | slider | **0–4** | 0 | motion |
| Color flow | mColor | slider | −4–4 | 0 | motion; when colorsApply and Edges ≠ Clamp |
| Dive | mDive | slider | −4–4 | 0 | motion + cpu: doublings per loop into the view centre |

- Nav: "Drag to slide the texture · scroll to zoom in or out forever". Zoom limits are −1000 to 4096 doublings (10, 84-98).
- Mid-dive, gestures act on the view as it is drawn.
- Start palette: Lagoon.

### Fractal Forge (`fractals`), key 4. "Mandelbrot, Julia, Burning Ship and Tricorn sets" (fractals.ts:7)
| Label | key | Control | Range / options | Default | Flags |
|---|---|---|---|---|---|
| Set | type | seg | Mandelbrot, Burning Ship, Tricorn | Mandelbrot | |
| Julia mode | julia | seg | Off, On | Off | |
| Power | power | slider | 2–6 step 1 | 2 | still |
| Iterations | iter | slider | 50–1500 step 1 | 300 | still |
| Julia real | jr | slider | −1.5–1.5 | −0.8 | (only matters in Julia mode; always shown) |
| Julia imag | ji | slider | −1.5–1.5 | 0.156 | (same) |
| Color cycles | cycles | slider | 0.2–8 | 1.5 | |
| Color phase | phase | slider | 0–1 | 0 | wraps |
| Bands | wrap | seg | Clamp, Repeat, Mirror | Mirror | |
| Interior | inside | seg | Black, Trap glow, Palette | Trap glow | |
| Orbit trap | trapMix | slider | 0–1 | 0.2 | |
| Rotation | rot | slider | 0–360 step 1 | 0 | wraps |
| Center X | cx | slider | −2.5–2.5 | −0.5 | nav |
| Center Y | cy | slider | −2.5–2.5 | 0 | nav |
| Zoom (log₂) | zoom | slider | −1–17 | 0 | nav |
| Color flow | mColor | slider | −4–4 | 0 | motion; when Bands ≠ Clamp |
| Orbit | mOrbit | slider | −4–4 | 0 | motion; when Julia mode = On |

- Nav: "Drag to pan · scroll to zoom into the cursor". Pan follows Rotation; zoom keeps the point under the cursor fixed (28-48).
- Start palette: Ember.

### Signal Rain (`streaks`), key 5. "Smeared video streaks, dashes and halos" (streaks.ts:14)
| Label | key | Range | Default | Flags |
|---|---|---|---|---|
| Columns | columns | 20–400 step 1 | 85 | still |
| Density | density | 0–1 | 0.52 | |
| Density drift | clump | 0–1 | 0.7 | |
| Line width | width | 0.3–2.5 | 1.5 | |
| Dash rate | dashFreq | 0.5–30 | 3.5 | |
| Gaps | gaps | 0–0.9 | 0.48 | |
| Ragged edges | ragged | 0–1 | 0.8 | |
| Wobble | wobble | 0–1 | 0.5 | |
| Halo size | halo | 0–1 | 0.45 | |
| Halo darkness | haloDark | 0–1 | 0.7 | |
| Backdrop | bgLevel | 0–1 | 0.75 | |
| Blockiness | blocks | 0–1 | 0.4 | |
| Pixelate | pixel | 0–1 | 0.55 | |
| Posterize | levels | 0–12 step 1 | 0 | still |
| Screen lines | scan | 0–1 | 0.12 | |
| Angle | angle | −90–90 step 1 | 0 | wraps |
| Scale | scale | 0.5–4 | 1 | nav |
| Offset X | ox | −50–50 | 0 | nav |
| Offset Y | oy | −50–50 | 0 | nav |
| Fall | mFall | −4–4 | 0 | motion |
| Flicker | mFlicker | −4–4 | 0 | motion |

- All controls are sliders.
- Nav: "Drag to slide the streaks · scroll to scale" (39-46).
- Start gradient: its own navy-to-lavender ramp, #02030c → #0b1238 → #1c2a72 → #53609e → #aab3f5 → #e4e7ff (index.ts:28-30).

### Fluid Lab (`fluid`), key 6. "Stir thick and thin fluids" (fluid.ts:17)
| Label | key | Range | Default | Flags |
|---|---|---|---|---|
| Thickness | thickness | 0–1 | 0.3 | still |
| Stir response | response | −1–1 | 0 | still |
| Memory | memory | 0–1 | 0 | still |
| Yield | yield | 0–1 | 0 | still |
| Springiness | spring | 0–1 | 0 | still |
| Blob size | blobSize | 1–10 | 3 | |
| Softness | softness | 0–1 | 0.35 | |
| Contrast | contrast | 0.3–3 | 1.2 | |
| Brush size | brush | 0.01–0.2 | 0.05 | nav, still |
| (Stir) | stir | hidden text: the stroke log | "" | nav |

- **No motion dials** of its own; Loop length and Mode only. Playing never runs the simulation (HANDOFF.md known limits).
- Nav: "Drag to stir · scroll to change the brush". Wheel or pinch sets Brush size; there is no pan (32-35).
- **Materials** (materials.ts:7-14), as Thickness / Stir response / Memory / Yield / Springiness:
  - Water: 0 / 0 / 0 / 0 / 0
  - Honey: 0.85 / 0 / 0 / 0 / 0
  - Ketchup: 0.55 / −0.7 / 0.7 / 0.35 / 0
  - Oobleck: 0.6 / 1 / 0 / 0.32 / 0
  - Toothpaste: 0.3 / −1 / 0 / 0.6 / 0
  - Slime: 0.3 / −0.2 / 0.3 / 0 / 0.4
- "Exact" means every dial within 0.02 of a material (materials.ts:36-44). Worked out, not run: the default dials sit closest to Water but not exactly, so the caption should read "Closest: Water".
- **Randomize** picks a random material and nudges each dial by up to 5 % of its range. Locked dials keep their values. The stir and brush are kept (useLumen.ts:94-102).
- Fluid Lab is hidden on devices without float render targets (useLumen.ts:44).
- Start palette: Lagoon.

### Layer Forge (`layers`), key 7. "Stack looks and images that bend, mask, light and recolor each other" (effects/layers.ts:174)

There are six slots, k = 1…6 (MAX_STACK, engine/layers.ts:7), always packed from slot 1. Per-slot params (effects/layers.ts:17-35):

| Label | key | Control | Options / range | Default | Group / when |
|---|---|---|---|---|---|
| (Layer k) | l<k> | hidden text | the layer's look | "" | keep, source |
| (Name) | l<k>Name | hidden text | | "" | keep |
| Show | l<k>Show | the eye button | Hidden, Shown | Shown | keep; group layer<k>-state |
| Ring can change this layer | l<k>Drift | checkbox | Off, On | Off | keep; layer<k>-state |
| Blend | l<k>Mode | dropdown | Normal, Multiply, Screen, Overlay, Soft light, Difference, Add, Color | Normal | layer<k>; when filled and shown |
| Opacity | l<k>Opacity | slider | 0–1 | 1 | layer<k> |
| Job | l<k>Job | dropdown | None, Bend, Mask, Light, Recolor | None | layer<k> |
| Strength | l<k>Strength | slider | 0–1 | 0.5 | when Job ≠ None |
| Style | l<k>Style | seg | Glass, Flow | Glass | when Bend |
| Shows | l<k>Shows | seg | Bright, Dark | Bright | when Mask |
| Light from | l<k>LightFrom | slider | 0–360 step 1 | 135 | when Light; wraps |
| Shift | l<k>Shift | slider | 0–1 | 0.3 | when Recolor |
| Position X | l<k>X | slider | −1–1 | 0 | |
| Position Y | l<k>Y | slider | −1–1 | 0 | |
| Scale | l<k>Scale | slider | 0.25–4 | 1 | |
| Rotate | l<k>Rotate | slider | −180–180 step 1 | 0 | wraps |
| Edges | l<k>Edges | seg | Mirror, Repeat, Clear | Mirror | |

- **Background** `bg`: colour, default black. Shown in the "Layer Forge" section (175).
- **No motion dials** of its own.
- **New layers**: the first comes in as Normal at opacity 1; later ones as Soft light at 0.7 (engine/layers.ts:61-67).
- **Opening example**: layer 1 is Gradient Lab's default look; layer 2 is Texture Forge's default in Soft light, opacity 0.5, Job Bend, Style Flow, Strength 0.5 (index.ts:34-48).
- **Nav**: "Drag to move the selected layer · scroll to scale it". Wheel scaling is about the pointer (183-198).
- **Ring and Randomize**: the ring may swap neighbouring layers (never past a locked dial) and changes the looks of layers marked "Ring can change this layer" (199-219).
- Start palette: Ember.

### Animation Forge (`animate`), key 8. "Set any look's dials in motion" (animate.ts:113)
- **Params**: hidden `look` (source), `name` and `moves` (JSON), plus Loop length and Mode (114-120). The visible panel is AnimateSection (§2K).
- **Shapes**: Still, Sway, Cycle, Pulse, Wander (motion.ts:8). Cycle is offered only for dials that wrap (animate.ts:84).
- **Movable dials** (motion.ts:183-185): ranges that are not still, not motion and not cpu.
- **Opening example**: Texture Forge's default look, Rotation on Cycle at speed 1, Warp on Sway with amount 0.3 at speed 2 (index.ts:52-58).
- **Nav**: "Drag to move the look · scroll to zoom". Gestures pass through to the held look's own nav (137-141).
- **Ring**: varies only the motions (and the look's own speeds unless they're locked as `move:<key>`) (142-170).
- **Randomize**: sets 2–4 dials moving (171-182).
- **Arriving** in Animation Forge starts playback (useLumen.ts:274-278).
- Start palette: Lagoon.

### Hidden Image effect (`image`). "An image brought into Lumen" (image.ts:11)
- Not a forge: there is no tab and no panel.
- Params: `image` (id) and `name` (text, keep); Width `w` and Height `h` (ranges 1–65536, keep) (12-17).
- Draws the image cropped to fill the frame.

### Gradient presets (gradient.ts:146-155)
- **Ember** #0b0302 → #4a0c06 → #c2330c → #ff8a1f → #ffe7a3
- **Lagoon** #020b16 → #05396b → #0f8b8d → #7be0c3 → #f2fff9
- **Aurora** #07031a → #3b0f70 → #1ec1a4 → #f5f066 → #ff5f9e
- **Chrome** #0d0d10 → #d7dbe2 → #2b2e35 → #f6f7fa → #3a3d45 → #bfc4cc
- **Gold leaf** #1a0f02 → #6b4410 → #e0b34a → #fff2c2 → #8a5a12 → #f2cd6a
- **Neon** #05000d → #ff2bd6 → #3a00ff → #00e5ff → #eaffff
- **Moss** #070a03 → #2c3b12 → #6f8f2a → #c9d77e → #f4f1d0
- **Spectrum** #ff2040 → #ff9a20 → #f3f020 → #30e060 → #20a0ff → #8040ff → #ff2040

The dice button builds a random palette of one of three kinds: cosine, hue harmony or metal (gradient.ts:125-130).

---

## 5. Dialogs and flows

### 5A. Export popover, desktop (ExportMenu.tsx)
- **Opening and closing**: the **Export** button toggles it. A ring tile's ⬇ or a Library look's ⬇ / Export PNG… also opens it.
  - It has **no Escape or click-outside close**; only the Export button closes it.
  - Closing it clears the target (32-35).
  - Changing effect clears the target but leaves the popover open (useLumen.ts:38).
- **Target block** (78-86), shown when exporting a tile or Library look:
  - A preview of that look.
  - Hint "Exporting this look. The main image stays as it is."
  - **Use main image** button, disabled while a PNG renders.
- **Tabs**: **Image** / **Video**. The chosen tab persists while the app runs (39, 87-93).

**Image tab**:
- **Long edge**: 1K / 2K / 4K / 8K (1024–8192), default 4K. The choice persists until reload (14, 36, 98-105).
- Dims line: `W × H px · <Format>` (106-108).
- If big stacks must shrink: "Layers are drawn at N px to fit in GPU memory" (109). This kicks in when an export's pictures would pass 1 GB (renderer.ts:40).
- **Render PNG** (117-119), then:
  - A progress bar.
  - "Encoding PNG…".
  - Then "Saved W×H", "Cancelled" or "Export failed: <reason>" (48-69).
- What it renders:
  - The main image or a ring tile at the current clock time.
  - A Library look at frame 0 (57).

**Video tab** (VideoPanel.tsx). Its choices **reset to defaults whenever the popover closes or the tab changes**, because the panel's own state goes when it does.
- **Still look**: only the hint "This look doesn't move. Turn up a Motion dial, or Animate it." (98).
- **Format**: MP4 / GIF, default MP4. MP4 falls back to WebM (VP9) where H.264 can't be encoded (codec.ts:6-9).
- **Size**:
  - MP4: 720p / 1080p / 4K (1280 / 1920 / 3840 long edge), default 1080p.
  - GIF: 480 / 640 / 800, default 640 (plan.ts:22-24, 33-34).
- **Frame rate**:
  - MP4: 24 / 30 / 60, default 30.
  - GIF: hint "GIFs play at 25 frames a second".
- **Length**:
  - Loop mode: 1 loop / 2 loops / 4 loops, default 1.
  - Runs free: 10 s / 30 s / 60 s, default 10.
- Dims line: e.g. `1920 × 1080 · 30 fps · 8 s · 240 frames · <Format>` (plan.ts:71-73).
- **GIF limit**: 20 s. Text "GIFs stop at 20 s", plus ", before this loop comes round" in Loop mode (VideoPanel.tsx:112-116; plan.ts:29).
- **Bitrate**: 32 Mbit/s at 1080p30, scaled by size and frame rate, capped at 100 Mbit/s. VP9 uses ×0.7 (codec.ts:13-24).
- **Render video** (disabled while a PNG renders):
  - Progress bar with "Frame i of n" and **Cancel**.
  - Then "Saving…", then "Saved W×H" (with " as WebM" for WebM), "Cancelled" or "Video failed: <reason>" (38-56, 120-137).
  - The size buttons are disabled while it renders.
  - Playback pauses during the render and resumes afterwards (render.ts:51-52, 93).
  - The job lives in the Export button, so it keeps going while the popover is closed.

**File names** (exportName.ts:5-8): `lumen-<forge>[-mutation]-YYYY-MM-DD-HH-MM-SS.<ext>`. The time is UTC (`toISOString`).
- Save-dialog filter names: "PNG image", "MP4 video", "WebM video", "GIF image".

### 5B. Phone share (PhoneLayout.tsx)
- **PNG**: 2048 px long edge (27).
  - Flow: "Preparing image…" → the "Image ready" bar → **Share image** → share sheet.
  - Without file sharing it saves directly and toasts "Image saved".
  - Errors: "Couldn't make the image"; "Couldn't share it" (79-106, 256).
- **Share video / Share GIF** (from More › Motion):
  - Video: 1080p (1920), 30 fps, half the desktop bitrate, at most **60 s**. GIF: 480 px (28-32, 118).
  - Toast "Making video…" → "Making video… N%" with a Cancel button.
  - Then "Video ready" / "GIF ready" with **Share video** / **Share GIF**.
  - Without file sharing: "Video saved" / "GIF saved".
  - Errors: "Cancelled"; "Couldn't make the video" (108-137).
- **What gets shared**:
  - A tile's long-press Share, and the bar's Share, use the current clock time.
  - A Library look's Share image uses frame 0 (226).

### 5C. Image import
- **Entry points**:
  - Texture Forge: **Open image…** / **Replace with image…** (desktop PictureSection; phone More sheet).
  - Layer Forge: **+ Add › Open file…**, the recent-image thumbnails, phone **Add image**.
  - A layer's **Replace…** (desktop, missing images only).
  - Dropping files (§3I).
- **Picker**: always a browser file input with `accept="image/*"`, even in Tauri (platform.ts:53-62).
- **Rules** (importImage.ts:8-48, images.ts:7-19):
  - At most 100 MB.
  - Capped at 8192 px on the long edge (4096 on phones).
  - PNG, WebP and GIF are kept as they are when within the cap; anything else is re-encoded as JPEG at 0.92. A PNG over the cap is re-encoded as PNG.
  - Identical files are stored once (SHA-256 id).
- **Cleanup**: images in use, plus the 12 most recent, are kept. Others go at the next start (useLumen.ts:154-160; images.ts:37-41).
- **Ambiguous**: what happens with animated GIFs (presumably the first frame) isn't determined in the code.

### 5D. Send picture to Texture Forge
- **From**:
  - The desktop right-click menu (Open in Texture Forge).
  - A Library look's menu or action sheet (Send to Texture Forge).
  - The phone More sheet (Picture).
  - The drop menu.
- **Result**: the app switches to Texture Forge holding that picture in the chosen mode. It is one undo step there, Texture Forge keeps its own dials, and the sender is untouched (useLumen.ts:140-147).
- **Limit**: pictures nest at most 3 deep (picture.ts:5, 116-118). Past that the items are disabled: "Three layers of pictures is the most".

### 5E. Add to Layer Forge / Animate
- **Add to Layer Forge** puts the look on top of the stack and switches to Layer Forge (useLumen.ts:182-189). Refusals (engine/layers.ts:39-44, useLumen.ts:178):
  - "Layer Forge holds 6 layers at most"
  - "A Layer Forge look can't be a layer"
  - "Only one layer can hold a stir"
  - "Three layers of pictures is the most"
  - "This look can't open on this device"
- **Animate** wraps the look in Animation Forge, switches there and plays (useLumen.ts:251-263).
  - An Animation Forge look opens as it is.
  - Refusal: "This look can't open on this device".

### 5F. Library flows (LibraryView.tsx, useLibrary.ts, looks.ts)
- **Open a look** (click, or tap on a phone): switches to its forge and loads it as one undo step. The drawer, gallery or sheet closes (74-77; useLumen.ts:281-288).
- **Save**: from the rail ☆, the S key, a tile's ★, Save current, phone ☆, or the tile menu.
  - Default name "<Forge> N", one higher than the highest such number (looks.ts:60-67).
  - Save current then opens the rename field, switching to All if needed (110-115).
  - The first save asks the browser for persistent storage (useLibrary.ts:147-150). Some browsers may show a prompt; unconfirmed.
- **Rename**: in place, at most 60 characters; a blank name keeps the old one (looks.ts:35, 70-73).
- **Favourite**: toggle.
- **Delete**:
  - Immediate. Undo for 6 s, and only the last delete can be undone (UNDO_MS, useLibrary.ts:27, 194-224).
  - Leaving the desktop Library ends the undo window (LibraryView.tsx:72). The phone puts Undo in the toast (86).
- **Export PNG** of a saved look: opens the Export popover aimed at it at frame 0. Disabled for stir-dependent looks or looks that can't open here (62; LookCard.tsx:8).
- **Library file**:
  - **Import…**: Tauri shows a native Open dialog filtered to "Lumen Forge library" (.json); a browser uses a file input (platform.ts:34-49).
    - Accepts version 2 files, or version 1 presets.
    - Looks of unknown forges or damaged looks are skipped.
    - Embedded images are restored, and thumbnails redrawn (useLibrary.ts:227-259).
  - **Export…** writes the current tab: All (including hidden looks of unknown forges), Favourites, or one forge.
    - Embedded images are included.
    - File names: `lumen-looks.json`, `lumen-favourite-looks.json`, `lumen-<forge>-looks.json` (looks.ts:148-152; useLibrary.ts:261-281).
- **Storage**: IndexedDB `lumen` (stores `looks`, `meta`), else in memory with a notice (store.ts).
  - The old `lumen.presets` are copied once.
  - 256-px JPEG thumbnails (thumbnail.ts:4).
- The "Saved · Rename" toast on phones opens the Library sheet with the new look's name being edited (PhoneLayout.tsx:138-150).

### 5G. Settings (`lumen.settings`, settings.ts:4-14)
| Key | Default | Where changed |
|---|---|---|
| swipePages | true | Phone More › Settings "Swipe pages" |
| pullRefresh | true | "Pull to refresh" |
| mutateButton | true | "Mutate button" |
| shake | false | "Shake to mutate" (asks permission on iOS) |
| layout | "auto" | Phone "Layout" (Automatic/Phone/Desktop); the tablet's "Phone layout" button sets "phone" |
| libraryTab | "all" | Any Library tab click; set to "all" automatically by Save current or a toast Rename |

- The desktop layout has **no settings UI**.
- **Session** (`lumen.session`, state.ts:81-90): effect, genomes, locks, strength and Format, written 400 ms after changes (useLumen.ts:73-76).
  - **Not saved**: undo history, lineage, the play state, the export popover's choices.

### 5H. Format (state.ts:4-11)
- Square (default), 16:9, 3:2, 4:3, 4:5, 9:16.
- Set from the desktop top-bar select or the phone More › Format.
- Applies to every view and export. The fluid's grid follows it.
- Not an undo step (state.ts:156-157).

### 5I. Undo / redo, lineage, locks, mutation (state.ts, useLumen.ts, mutate.ts)
- **Undo / redo**:
  - Per forge, 100 steps (state.ts:13).
  - Edits with the same key within about 1 s merge: slider drags, nav gestures, gradient drags (96).
  - Undo and redo wait while a stir stroke is being drawn (useLumen.ts:121-126).
  - Locks, strength, Format and the effect switch are not undo steps.
  - Phones have no Redo.
- **Adopt** (a tile click, tap or Adopt): one undo step. The old centre goes into the lineage (max 24 per forge) and a new ring grows (state.ts:115-122).
- **Lineage click**: an undo step that doesn't change the lineage (DesktopLayout.tsx:321).
- **Ring**: regrows 220 ms after the centre changes (useLumen.ts:60-67).
  - **Mutate again** grows a fresh ring without changing the centre.
  - A Fluid Lab brush-only change keeps the ring.
- **Randomize**: one undo step plus a new lineage entry (dispatches "pick").
  - Nav params reset; keep and locked params stay.
  - The gradient and seed change unless locked.
  - Motion speeds randomize only while playing (mutate.ts:120-145).
- **Locks**: per param (panel), Gradient (editor), Pattern = seed (Mutation section), and Animation Forge `move:<key>`.
- **Mutation strength**: 0.05–1, default 0.45. Tiles grow wilder clockwise (mutate.ts:148-153).
  - A ring grown while playing also varies the forges' own motion speeds (mutate.ts:106).

### 5J. Playback
- **Play / Pause**: the desktop ▶ on the main image, P, or the phone bar ▶. There is one clock for the whole app.
- Pressing Play on a still look still starts the clock and shows a note.
- The app starts paused.
- Dragging the time bar pauses and seeks.

---

## 6. Platform differences

| Topic | Windows app (Tauri) | Desktop browser | Tablet | Phone |
|---|---|---|---|---|
| Badge | "Windows app" (teal) | "Browser" | "Tablet" | none (the phone layout has no badge) |
| Layout | desktop | desktop | desktop + "Phone layout" button | phone |
| PNG / video save | native Save dialog; cancel → "Cancelled"; written in 8 MB chunks (platform.ts:11-21) | download link; **always reports "Saved…"** because a cancel can't be detected (23-31) | as browser | share sheet via the two-step "… ready" → "Share …" bar; else download and "… saved" (70-81) |
| Library Import… | native Open dialog (.json) | file input | file input | file input |
| Library Export… | native Save dialog | download | download | download |
| Image open | file input (all platforms) | | | |
| File drop | yes (`dragDropEnabled: false`) | yes | yes (desktop layout) | no |
| Keyboard | all shortcuts | all | all | none |
| Right-click menu | yes | yes | yes, by mouse | no; More sheet and action sheets instead |
| Render caps (main/ring) | 1024/384 | 1024/384 | 900/256 | 720/200 (device.ts:37-38) |
| Image import cap | 8192 | 8192 | 8192 | 4096 |
| Dials | all | all | all | Motion dials only; materials and palettes as buttons |
| File access | each dialog grants only the picked file; no static fs scope (default.json) | | | |

**Also:**
- **Sandboxed iframe** (`canSaveFiles` false, device.ts:36):
  - The Export tabs say "This preview runs in a sandbox that can't save files. Export works in the Windows app or a regular browser tab."
  - Library Export… is disabled.
  - The badge tooltip adds " · file saving unavailable".
- **Touch devices**: nav hints say "pinch" instead of "scroll" (MainImage.tsx:221). Tile actions are always visible (styles.css:116).
- **No float render targets**: Fluid Lab is hidden and the number keys shift (useLumen.ts:44). Its saved looks show "Can't open on this device".
- **Where saved data lives**: in Tauri, looks live in WebView2's profile, so they don't travel. Export… makes a file that does (HANDOFF.md known limits).
- **iOS**: Shake asks for motion permission.
- **Phones**: the browser's pull-to-refresh and pinch-zoom are suppressed.

---

## 7. User-visible messages

| Text | When / where |
|---|---|
| "Lumen Forge needs WebGL 2" / renderer error / "Update your graphics driver, or check that hardware acceleration is enabled." | no WebGL2 (App.tsx:15-17; renderer.ts:172) |
| "Nothing moves yet: turn up a Motion dial, or right-click and Animate" | desktop Play on a still look, 4 s toast (DesktopLayout.tsx:29) |
| "Nothing moves yet: turn up a Motion dial, or Animate from More" | phone Play on a still look, 3 s (PhoneLayout.tsx:39, 206) |
| "Stir log full · Clear stir to start over" | Fluid Lab log at its cap (MainImage.tsx:220) |
| Per-forge nav hints | §4 (on hover; fade after 4 s at ≤900 px) |
| "Encoding PNG…", "Saved W×H", "Cancelled", "Export failed: <msg>" | PNG export (ExportMenu.tsx:60-65) |
| "Layers are drawn at N px to fit in GPU memory" | Export, big stacks (ExportMenu.tsx:109; VideoPanel.tsx:117) |
| "This preview runs in a sandbox that can't save files. Export works in the Windows app or a regular browser tab." | can't save files (ExportMenu.tsx:111; VideoPanel.tsx:119) |
| "Exporting this look. The main image stays as it is." | exporting a target (ExportMenu.tsx:81) |
| "This look doesn't move. Turn up a Motion dial, or Animate it." | Video tab on a still look (VideoPanel.tsx:27) |
| "GIFs play at 25 frames a second" | Video tab, GIF (106) |
| "GIFs stop at 20 s[, before this loop comes round]" | GIF longer than 20 s (113-115) |
| "Frame i of n", "Saving…", "Saved W×H[ as WebM]", "Cancelled", "Video failed: <msg>" | video export (47-51, 127) |
| "This device can't encode video at this size. Try a smaller one." | no encoder (render.ts:17) |
| "the graphics driver reset. Reload the app to draw again" | context lost during an export (renderer.ts:55), after "Export failed:" / "Video failed:" |
| "there isn't enough GPU memory for the picture at this size. Try a smaller one" | picture texture alloc failed (renderer.ts:718) |
| "PNG encode failed" | canvas.toBlob failure (platform.ts:89) |
| "Preparing image…", "Image ready" + "Share image", "Image saved", "Couldn't make the image", "Couldn't share it" | phone share (PhoneLayout.tsx) |
| "Making video…", "Making video… N%" (+Cancel), "Video ready"/"GIF ready" + "Share video"/"Share GIF", "Video saved"/"GIF saved", "Cancelled", "Couldn't make the video" | phone video |
| "Saved · Rename" | phone save, 4 s (PhoneLayout.tsx:141) |
| "Couldn't save to the Library" | a Library write fails (useLibrary.ts:28); desktop toast / phone toast / import |
| "Saved looks can't be kept in this browser. Export… keeps a copy." | memory-only Library (LibraryView.tsx:145) |
| "Saved looks appear here. Save the main image with ☆ or S, or a ring tile with its ★." | All tab empty (43) |
| "Hover a look and press ☆ to keep it here." | Favourites empty (44) |
| "No <Forge> looks yet." | forge tab empty (45) |
| "Deleted '<name>'" + Undo | after a delete (86, 184) |
| "That file isn't a Lumen Forge library" | bad import (useLibrary.ts:230) |
| "Imported N" / "Imported N · skipped M this version can't open" | import (256) |
| "Exported N[ · includes K image(s) · X MB]" | Library export (LibraryView.tsx:123-124) |
| "Can't open on this device" | card overlay (LookCard.tsx:87) |
| "Open it to export: its stir only plays on screen" | stir-dependent look's export or share disabled (LookCard.tsx:8) |
| "Three layers of pictures is the most" | send disabled (PictureMenu.tsx:84; LookMenu.tsx:42) |
| Layer refusals (5 strings) | §5E (engine/layers.ts:39-44; useLumen.ts:178, 248) |
| "Lumen can't read that image", "That image is over 100 MB", "Images won't be kept after you close Lumen", "Couldn't keep that image: storage is full" | image import (images.ts:11-16); the "won't be kept" note shows once, on the first import into a memory store |
| "Right-click any forge's image to bring it here, or open an image." | Texture Forge with no picture |
| "This picture can't be read, so <Effect> draws without it." / "This picture can't be read." (phone) | damaged picture |
| "From <x>" / "Image missing" | picture source label |
| "Add an image, or any forge's look." / "Hidden: it neither shows nor does its job." / "Can't be read" / "Image missing" | Layer Forge |
| "This look can't be read" | Animation Forge with an unreadable look |
| "Closest: <material>" | Fluid Lab dials between materials |
| "Pull for new mutations" / "Release for new mutations" | phone pull gesture |
| "Motion access was refused, so shake stays off" | iOS permission denied (MoreSheet.tsx:41) |
| "This look doesn't move" | phone Share video/GIF tooltip |
| Tooltips | listed in §2 |

---

## 8. Ambiguities and things a manual might wrongly assume

1. **A phone user who picks Layout › Desktop has no way back in the app.** The desktop layout offers "Phone layout" only on tablets (App.tsx:25). Getting back would need site data cleared. Worth checking with Pat.
2. **A saved look's PNG export file name says "-mutation"**, because any export target sets it (ExportMenu.tsx:62).
3. **Browser downloads report "Saved W×H"** even if the download is cancelled.
4. **Video tab choices reset** when the popover closes or tabs switch. PNG Long edge persists until reload.
5. **The Export popover has no Esc or outside-click close.** The gallery has no ✕.
6. **Animation Forge's Gradient lock does nothing**, and **lock changes aren't undoable** (HANDOFF.md known limits).
7. **Some params are always shown though they only matter sometimes**: Frequency (Wave/Star), Julia real/imag (Julia mode), Orbit spin (Orbit layout), Backdrop color and dim (by Background), Refraction (Glass above 0).
8. **Layer names can't be edited.** They come from the forge, file or look name. A layer's own gradient can't be edited in place.
9. **README.md and older HANDOFF sections are outdated**:
   - They say More holds the Library and "1–4 switch effects".
   - Layer Forge and Animation Forge are missing from the README's effects table.
   - The bottom-bar listing omits Play and ▦.
10. **Not built**: look links and the home-screen app (docs/mobile.md phases 3–4), Duplicate, Library search, delete confirmation, and a stir that plays while the clock runs.
11. **Developer-only**: with `#test` in the URL a debug hook is installed (testHook.ts:110-112). It isn't a user feature.
