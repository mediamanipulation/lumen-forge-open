# Phone Interface, Phases 1–2 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Pull the app's state into one shared hook with the desktop unchanged, then add the phone layout: effect chips, a 2×2 tile pager with swipe, pull and long-press, the main image, a bottom bar, the More sheet and Settings.

**Architecture:** `useLumen` owns state and actions; `DesktopLayout` is today's screen; `PhoneLayout` composes small phone components; `App` picks one from Settings and the device. `MainImage` is the shared pan, pinch and wheel surface.

**Tech Stack:** React 18, TypeScript, Vite 5, Vitest 3.2.4 (new), Playwright 1.63.

**Spec:** `docs/mobile.md`, phases 1 and 2. They're planned together because Pat asked to see the phone app within 30 minutes. Look links, the Share sheet's link and size options, and the home-screen app files are phases 3–4. Phase 2's Share button shares a 2048 px image, or downloads it where there's no share sheet.

## Global Constraints

- The desktop layout's look and behavior don't change.
- Phone layout when `settings.layout === "phone"`, or `"auto"` and `DEVICE.kind === "phone"`.
- The phone layout fills `100dvh` and never scrolls the page.
- Tile pages: ring tiles 1–4, 5–8 and 9–12, gentle to wild. A swipe counts past 20% of the width or above 0.3 px/ms. Pull to refresh past 70 px. Long-press after 450 ms without moving more than 8 px.
- Settings live in `localStorage` key `lumen.settings`, defaults `{ swipePages: true, pullRefresh: true, mutateButton: true, shake: false, layout: "auto" }`.
- Shake: acceleration without gravity above 15 m/s², at most once a second.
- The More sheet is at most 60% of the screen height.
- Pad by `env(safe-area-inset-*)`; `index.html` gets `viewport-fit=cover`.

## Review Focus

1. **Rotating the phone mid-swipe or with a sheet open.** The layout reflows, the page index stays, and nothing is left stuck half-swiped. Test in Task 4.
2. **A tap that drifts a few pixels** (normal finger jitter). It still adopts, rather than counting as a swipe. Test in Task 4.
3. **A long-press menu on a tile that gets replaced** (the ring regrows while the menu is open). The menu acts on the genome it was opened for. Test in Task 4.
4. **Corrupt `lumen.settings`.** Defaults are used, with no crash. Test in Task 3.
5. **A tablet, or the desktop at phone width.** It keeps the desktop layout unless Layout says otherwise. Test in Task 5.

---

### Task 1: Shared state hook and desktop layout (phase 1)

**Files:** create `src/useLumen.ts`, `src/components/DesktopLayout.tsx`; modify `src/App.tsx`.

**Interfaces:**
- Produces `useLumen()`, returning:
  ```ts
  {
    state, dispatch, effect, genome, locks, lockSet, ring, aspect,  // aspect = ASPECTS[state.aspect]
    lineage, presets, commitPresets, exportTarget, setExportTarget,
    setParams(patch, key), setGradient(gradient, key?), randomize(), savePreset(g: Genome),
    loadPreset(g: Genome), ready: boolean
  }
  ```
  Exported as `type Lumen = ReturnType<typeof useLumen>`.
- `DesktopLayout({ lumen }: { lumen: Lumen })` holds today's JSX and the keyboard shortcuts.

- [ ] **Step 1:** Capture a baseline: `npm run build:web`, then save the desktop page's `document.querySelector(".app").outerHTML` (with canvases blanked) and the center canvas pixels for the default genome (`scripts/desktop-baseline.mjs`, saved to `shots/`).
- [ ] **Step 2:** Move the state and actions into `useLumen` and the JSX into `DesktopLayout`. `App` renders the WebGL-2 fatal screen or `<DesktopLayout lumen={useLumen()} />`.
- [ ] **Step 3:** Run `npm run build`, `npm run smoke`, and the baseline script in compare mode. Expected: smoke passes, the outer HTML is identical, and the center pixels are identical.
- [ ] **Step 4:** Commit with the message "Move app state into a shared useLumen hook".

### Task 2: MainImage (phase 1)

**Files:** create `src/components/MainImage.tsx`; modify `src/components/Stage.tsx`.

**Interfaces:**
- `MainImage({ effect, genome, onNav, className?, style? })` renders `.center` with its `GenomeCanvas` and hint, plus the pointer, pinch and wheel handling moved verbatim from Stage. Stage renders it in the center grid cell.

- [ ] **Step 1:** Extract the code. Run `npm run smoke` and the baseline compare. Expected: both pass unchanged, with the wheel and drag checks still green.
- [ ] **Step 2:** Commit with the message "Extract MainImage from Stage".

### Task 3: Settings (phase 2)

**Files:** create `src/settings.ts`, `src/settings.test.ts`; modify `package.json` (devDependency `vitest@3.2.4`, script `"test": "vitest run"`).

**Interfaces:**
- `interface Settings { swipePages: boolean; pullRefresh: boolean; mutateButton: boolean; shake: boolean; layout: "auto" | "phone" | "desktop" }`
- `DEFAULT_SETTINGS`, `loadSettings(): Settings`, `saveSettings(s: Settings): void`, `useSettings(): [Settings, (patch: Partial<Settings>) => void]`.
- `usePhoneLayout(settings: Settings): boolean`.

- [ ] **Step 1: Failing tests:**
  - `defaults when nothing is stored`;
  - `stored values override defaults`;
  - `corrupt JSON gives defaults` (Review Focus 4);
  - `unknown layout value falls back to "auto"`.
- [ ] **Step 2:** Run `npx vitest run src/settings.test.ts`. Expected: FAIL. Implement, then run again. Expected: PASS.
- [ ] **Step 3:** Commit with the message "Add per-device settings".

### Task 4: Phone layout (phase 2)

**Files:**
- Create in `src/components/phone/`: `PhoneLayout.tsx`, `EffectChips.tsx`, `TilePager.tsx`, `BottomBar.tsx`, `Sheet.tsx`, `MoreSheet.tsx`, and `phone.css` (imported by `PhoneLayout`).
- Create `scripts/phone-tests.mjs`.
- Modify `src/App.tsx`, `src/platform.ts` (`shareImage(blob: Blob, name: string): Promise<boolean>`), `index.html`, and `package.json` (script `"test:phone"`).

**Interfaces:**
- `TilePager({ ring, aspect, onPick, onSave, onShare, onRemutate, settings })`.
- `BottomBar({ canUndo, onUndo, onSave, onMutate, onShare, onMore, showMutate })`.
- `Sheet({ open, onClose, children })`.
- `MoreSheet({ lumen, settings, setSettings, onClose })`.
- Share renders a 2048 px long edge through `Renderer.renderTiled`, then calls `shareImage`.

- [ ] **Step 1: Failing tests** in `scripts/phone-tests.mjs`. Hidden Edge with touch at 390×844 and 412×915, upright and on their side (844×390):
  - the phone layout shows, with 4 tiles, no sideways scroll and no page scroll;
  - a swipe left moves to page 2 (the dots update), and two swipes reach page 3;
  - a tap with 4 px of drift adopts, and Undo enables (Review Focus 2);
  - pulling down 120 px changes the tiles;
  - a long-press opens the menu, and Save to Library adds one preset without changing the main image;
  - the menu still saves the genome it was opened for after a ring regrow (Review Focus 3);
  - bar Mutate changes the tiles, and Undo reverts an adopt;
  - More opens a sheet no taller than 60% with the main image still visible;
  - a palette swatch changes the gradient;
  - rotating with the sheet open keeps the page index and reflows without overflow (Review Focus 1);
  - turning off Swipe pages in Settings stops swiping, and the setting survives a reload;
  - Share downloads a 2048 px PNG when there's no share sheet.
- [ ] **Step 2:** Run `npm run build:web && npm run test:phone`. Expected: FAIL.
- [ ] **Step 3:** Implement. `App` chooses `PhoneLayout` when `usePhoneLayout(settings)`.
- [ ] **Step 4:** Run `npm run test:phone`, `npm run smoke` and `npm run build`. Expected: all pass.
- [ ] **Step 5:** Commit with the message "Add the phone layout".

### Task 5: Layout choice and docs (phase 2)

**Files:** modify `scripts/phone-tests.mjs`, `README.md`, `HANDOFF.md`, `docs/mobile.md` (status line).

- [ ] **Step 1: Tests:**
  - an 820×1180 touch tablet gets the desktop layout (Review Focus 5);
  - a 390-wide window with no touch (desktop at phone width) gets the desktop layout;
  - Layout set to Phone in Settings forces the phone layout on the tablet.
- [ ] **Step 2:** Run `npm run test:phone`. Expected: PASS. Update the docs, then commit with the message "Document the phone layout".
