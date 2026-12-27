# Review and Batch Stills Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Saved looks carry a keep/reject verdict and an exported mark, the Library filters on them, a full-screen viewer reviews them (and shows any picture from its right-click menu), and Export stills writes every look the grid shows as PNG or JPEG files in one batch; phones share the batch through the share sheet.

**Architecture:** Pure logic (filters, file names, sizes, share groups) sits in `src/library/looks.ts` and a new `src/stills/plan.ts` that Vitest covers. `src/stills/` also holds the folder writers (Tauri directory scope, File System Access, downloads), the batch renderer over `renderTiled`, and a `useStills` hook that `useLumen` owns so a job outlives the popover. The viewer is one component in `src/components/viewer/`, opened through `useLumen.openViewer` by both layouts.

**Tech Stack:** React 18 + TypeScript, WebGL2 renderer (`src/engine/renderer.ts`), IndexedDB, Tauri v2 (dialog + fs plugins), Vitest, Playwright browser tests against `dist-web`.

**Spec:** `docs/review-stills.md` (read it first; every copy string below comes from it).

## Global Constraints

- Branch `batch-stills`. Commit after every task; every commit message ends with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- Before Task 3 touches any UI, `npm run build:web && node scripts/desktop-baseline.mjs save` on the unchanged branch head; Task 13 runs `compare`, and the desktop screen with the Library closed must be identical.
- Existing looks render identically: the only renderer change is the optional cancel signal in `renderTiled` (Task 5). `npm test` (including `plainShaders.test.ts`) stays green.
- `src-tauri/capabilities/default.json` keeps **no** static `fs:scope`; the opener stays scoped to the manual's URL. New permissions: `fs:allow-exists` (Task 5), and `core:window:allow-set-fullscreen` only if Task 11 finds it necessary.
- Files Vitest imports must not import `src/device.ts` (it runs `matchMedia` at import); pass the device kind or a `phone` flag in.
- Working copies have CRLF endings (`core.autocrlf`); scripts editing files with multi-line matches normalize `\r\n` first.
- Browser tests run against `dist-web`: `npm run build:web` before every `npm run test:*`. On this machine set `CHROME_PATH="C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"`.
- Long edges `[1024, 2048, 4096, 8192]`, labelled 1K/2K/4K/8K. JPEG quality `0.92`. Defaults: desktop 4096 / PNG, phones 2048 / JPEG, shape = the app's current Format. Share groups at most 10 files and 100 MB (`100e6` bytes). Viewer controls fade after 2000 ms; the mark flash lasts 400 ms.
- UI copy is exactly the spec's (American spelling in the manual; the app's existing "Favourites" stays).

## Review Focus

1. **Full screen refused or missing** (iPhone Safari has no element full screen; sandboxed previews; headless): the viewer still opens as an overlay filling the window, and ✕ / Esc close it. Test in Task 9 (`requestFullscreen` stubbed to reject) and Task 10 (stubbed `undefined` on the phone).
2. **Look names that clean badly**: `"???"`, `"..."`, `"CON"`, `"Ember"` beside `"ember"` (NTFS is case-insensitive): `Untitled.png`, `Untitled (2).png`, `CON_.png`, `ember (2).png`. Vitest cases in Task 2.
3. **The Library changing during a batch**: a verdict set or a look deleted while it runs. Marks are merged into the live record (a verdict set mid-batch survives `setExported`), and a deleted look is skipped without an error. Test in Task 7.
4. **The last card of the To review queue**: marking it moves focus to the card before it, and marking the only one leaves the empty note ("Nothing to review"), with Review and Export stills disabled. Test in Task 4.
5. **A still bigger than a share group's byte limit** (an 8K PNG over 100 MB) gets a group of its own instead of an empty or endless grouping, and a cancelled share (AbortError) marks nothing and keeps its button. Vitest in Task 2, browser test in Task 10.

---

### Task 1: Marks and filters in the pure Library logic, and settings

**Files:**
- Modify: `src/library/looks.ts` (types, `parseLibraryFile`, new helpers)
- Modify: `src/settings.ts`
- Test: `src/library/looks.test.ts`, `src/settings.test.ts`

**Interfaces:**
- Produces (in `looks.ts`):
  - `type Verdict = "keep" | "reject"`
  - `interface ExportedMark { at: number; edge: number; type: "png" | "jpeg"; aspect: number }` (`aspect` is an `ASPECTS` index)
  - `Look` gains `verdict?: Verdict; exported?: ExportedMark`; `FileLook` gains `verdict?: Verdict`
  - `type VerdictFilter = "" | "review" | "keep" | "reject"`; `interface LookFilter { verdict: VerdictFilter; notExported: boolean }`; `const NO_FILTER: LookFilter`
  - `inFilter(look: Look, f: LookFilter): boolean`
  - `filterCounts(looks: Look[], tab: LibraryTab, f: LookFilter): { review: number; keep: number; reject: number; notExported: number }`: each count is what the grid would show in `tab` with that chip on and the *other* filter as in `f`
  - `describeFilter(f: LookFilter, tabName: string | null): string`: e.g. `"Kept · Not exported · Fractal Forge"`; `"To review"`; `""` for `NO_FILTER` in All
  - `emptyFilterNote(f: LookFilter, tabName: string | null): string | null`: null for `NO_FILTER`
- Produces (in `settings.ts`): `Settings` gains `libraryVerdict: VerdictFilter`, `libraryNotExported: boolean`, `stills: unknown` (parsed at use by Task 2's `parseStills`), `stillsFolder: string`. Defaults `""`, `false`, `null`, `""`.

- [ ] **Step 1: Write the failing tests** in `looks.test.ts`:
  - `inFilter`: a look without `verdict` passes `review`, fails `keep`; with `exported` it fails `notExported: true`; `NO_FILTER` passes all.
  - `filterCounts` on 5 looks (2 keep, 1 reject, 2 none; one keep exported) in tab `"all"` with `{ verdict: "keep", notExported: true }` → `{ review: 2, keep: 1, reject: 1, notExported: 1 }`; a forge tab counts only that forge.
  - `describeFilter({ verdict: "keep", notExported: true }, "Fractal Forge") === "Kept · Not exported · Fractal Forge"`; `describeFilter(NO_FILTER, null) === ""`.
  - `emptyFilterNote`: `review` + `"Fractal Forge"` → `"Nothing to review in Fractal Forge"`; `review` + null → `"Nothing to review"`; `keep` + notExported → `"No kept looks left to export"`; `keep` → `"No kept looks yet"`; `reject` → `"No rejected looks"`; notExported only → `"Everything here has been exported"`; `NO_FILTER` → null.
  - `parseLibraryFile` keeps `verdict: "keep"` and `"reject"`, drops `verdict: "maybe"` and `verdict: 1`, and never reads `exported`.
  - In `settings.test.ts`: the four new keys parse; `libraryVerdict: "maybe"` → `""`; `libraryNotExported: "yes"` → `false`; `stillsFolder` longer than 1000 chars → `""`.

- [ ] **Step 2: Run them and see them fail**
  Run: `npx vitest run src/library/looks.test.ts src/settings.test.ts`
  Expected: FAIL (`inFilter` is not exported, the new settings keys are undefined).

- [ ] **Step 3: Implement** the types and helpers in `looks.ts` and the keys in `parseSettings` (same defensive style as `libraryTab`; `stills` is kept as-is if it's an object, else null).

- [ ] **Step 4: Run them and see them pass**
  Run: `npx vitest run src/library/looks.test.ts src/settings.test.ts && npx tsc --noEmit`
  Expected: PASS, no type errors.

- [ ] **Step 5: Commit** — `git commit -am "Library logic: verdicts, exported marks, filters; settings for filters and stills"`

### Task 2: The stills plan (pure)

**Files:**
- Create: `src/stills/plan.ts`
- Test: `src/stills/plan.test.ts`
- Modify: `src/components/ExportMenu.tsx` (use `stillSize` instead of its inline width/height)

**Interfaces:**
- Consumes: `Look`, `Verdict`, `ExportedMark` from Task 1; `stirSource` from `src/engine/picture.ts`.
- Produces:
  - `STILL_EDGES = [1024, 2048, 4096, 8192] as const`; `JPEG_QUALITY = 0.92`
  - `interface StillsChoice { edge: number; type: "png" | "jpeg"; aspect: number }`
  - `defaultStills(phone: boolean, aspect: number): StillsChoice`; `parseStills(raw: unknown, phone: boolean, aspect: number): StillsChoice` (invalid → default)
  - `stillSize(edge: number, a: { w: number; h: number }): [number, number]` (long edge = `edge`, the other rounded)
  - `cleanName(name: string): string` and `stillName(name: string, type: "png" | "jpeg", taken: Set<string>): string` (adds the lower-cased result to `taken`; extension `.png` / `.jpg`)
  - `STIR_REASON = "depends on a stir; open it to export"`, `CANT_RUN_REASON = "can't run on this device"`; `exportBlocker(look: Look, canOpen: (g: Genome) => boolean, effects: Record<string, EffectDef>): string | null`
  - `shareGroups(sizes: number[], maxFiles = 10, maxBytes = 100e6): [number, number][]` (half-open index ranges, in order)
  - `nextToReview(verdicts: (Verdict | undefined)[], from: number): number` (first index after `from` with no verdict, wrapping to the start; -1 when none)
  - `markLabel(m: ExportedMark): string` (`"4K PNG"`, `"2K JPEG"`)
  - `timeLeft(elapsedMs: number, done: number, n: number): string` (`"40 s left"` under a minute, else `"3 min left"`; `""` before the first look is done)

- [ ] **Step 1: Write the failing tests** in `plan.test.ts`:
  - `stillSize(4096, { w: 16, h: 9 })` → `[4096, 2304]`; `stillSize(2048, { w: 4, h: 5 })` → `[1638, 2048]`; for every `ASPECTS` entry and edge, equal to what `ExportMenu` computed before (copy its formula into the test as the oracle).
  - `stillName`: `"Prism Bloom 3"` → `"Prism Bloom 3.png"`; again with the same set → `"Prism Bloom 3 (2).png"`; `"ember"` after `"Ember"` → `"ember (2).png"`; `'a<b>c:d"e/f\\g|h?i*'` → `"abcdefghi.png"`; `"Trailing. . "` → `"Trailing.png"`; `"???"` → `"Untitled.png"`, then `"..."` → `"Untitled (2).png"`; `"CON"` → `"CON_.png"`, `"lpt1"` → `"lpt1_.png"`; JPEG → `".jpg"`.
  - `exportBlocker`: a gradient look → null; a Fluid Lab look with a stir → `STIR_REASON`; `canOpen` false → `CANT_RUN_REASON`.
  - `shareGroups([5e6 ×25])` → `[[0,10],[10,20],[20,25]]`; `shareGroups([60e6, 60e6, 10e6])` → `[[0,1],[1,3]]`; `shareGroups([150e6, 1e6])` → `[[0,1],[1,2]]`; `shareGroups([])` → `[]`.
  - `nextToReview([ "keep", undefined, "reject", undefined ], 1)` → 3; `(…, 3)` → 1; all decided → -1.
  - `markLabel({ edge: 4096, type: "png", … })` → `"4K PNG"`; `timeLeft(20000, 2, 6)` → `"40 s left"`; `timeLeft(60000, 1, 5)` → `"4 min left"`; `timeLeft(0, 0, 5)` → `""`.
  - `parseStills({ edge: 3000 }, false, 1)` → `defaultStills(false, 1)` = `{ edge: 4096, type: "png", aspect: 1 }`; `defaultStills(true, 0)` = `{ edge: 2048, type: "jpeg", aspect: 0 }`.

- [ ] **Step 2: Run and see them fail** — `npx vitest run src/stills/plan.test.ts` → FAIL (module missing).

- [ ] **Step 3: Implement `plan.ts`**, then make `ExportMenu` call `stillSize(edge, a)`.
  Windows reserved names: `CON PRN AUX NUL COM1–COM9 LPT1–LPT9`, case-insensitive, with or without an extension.

- [ ] **Step 4: Run and see them pass** — `npx vitest run && npx tsc --noEmit` → all PASS.

- [ ] **Step 5: Commit** — `git commit -m "Stills plan: sizes, file names, blockers, share groups, review order"` (add the new files).

### Task 3: Marks in the Library (API, cards, keys, menu)

**Files:**
- Modify: `src/library/useLibrary.ts`, `src/library/store.ts` (meta get/put), `src/library/store.test.ts`
- Modify: `src/components/library/LookCard.tsx`, `LookMenu.tsx`, `LibraryView.tsx`, `library.css`
- Modify: `scripts/library-tests.mjs` (section `marks`)

**Interfaces:**
- Consumes: Task 1 types; `markLabel` from Task 2.
- Produces (on `Library`):
  - `setVerdict(id: string, v: Verdict | null): void` and `setExported(id: string, m: ExportedMark | null): void`: one record put each, applied to the **current** record in `list.current` (not a copy the caller holds), like `toggleFav`
  - `getMeta(key: string): Promise<unknown>` and `putMeta(key: string, value: unknown): Promise<void>` over the `meta` store (`LibraryStore` gains the same two; `memoryStore` keeps a `Map`)
  - `importText` keeps a file look's `verdict`; `exportFile` writes `verdict` when set
- Produces (UI): `LookCard` props gain `onVerdict(v: Verdict | null)`; `LookMenu` props gain `onVerdict`, `onUnexport?`, `onView`. Grid keys K / X / U in `onGridKey`.

- [ ] **Step 0: Save the desktop baseline** — `npm run build:web && node scripts/desktop-baseline.mjs save` (before any UI change).

- [ ] **Step 1: Write the failing tests**
  - `store.test.ts`: `memoryStore().putMeta("k", { a: 1 })` then `getMeta("k")` → `{ a: 1 }`; a missing key → `undefined`.
  - `library-tests.mjs`, new section `if (want("marks"))` (three looks via the existing `threeLooks` helper, gallery open):
    - focus card 1, press `k` → `readLooks` shows `verdict: "keep"`; the card has the class `kept` and a `.look-verdict` badge with text `✓`; press `x` → `"reject"`, class `rejected`; press `u` → no `verdict` field.
    - hover card 2 and click its `✓` button (`aria-label="Keep"`) → keep; click it again → cleared.
    - right-click card 3: the menu lists `View full screen`, `Keep`, `Reject`, `Clear verdict` (in that order, at the top); `Reject` sets it and the menu shows it ticked (`aria-checked="true"`) on reopening. `Mark as not exported` is absent (no look is exported yet; Task 7 tests it present).
    - delete the kept card 1 and press the bar's `Undo`: it comes back with `verdict: "keep"`.
    - export the Library file (`Export…`), re-import it: the imported copies keep their verdicts.
    - `noErrors`.

- [ ] **Step 2: Run and see them fail** — `npx vitest run src/library/store.test.ts` (FAIL: no `putMeta`); `npm run build:web && ONLY=marks npm run test:library` (FAIL: no verdict set).

- [ ] **Step 3: Implement**
  - Badges: `.look-verdict` at the thumbnail's bottom left (✓ green `#4cd07d`, ✕ red `#ff5a5f`), green outline on `.look.kept`, `opacity: 0.35` on `.look.rejected .look-open img`; `.look-mark` label (`markLabel`) at the bottom right. The `★` stays top left. The "Can't open on this device" note keeps the bottom edge; badges hide behind it.
  - Hover `✓` / `✕` buttons (`.look-act.look-keep`, `.look-reject`, `aria-pressed` when set) in a bottom row that appears like `.look-acts`, hiding the badge; on touch the row always shows (as `.look-acts` does).
  - `LookMenu` (both variants): `View full screen` (calls `onView`; Task 8 wires it, until then the item is present but `onView` is a no-op passed by `LibraryView`), `Keep` / `Reject` / `Clear verdict` as `menuitemradio`, and `Mark as not exported` only when `look.exported`.

- [ ] **Step 4: Run and see them pass** — `npx vitest run && npx tsc --noEmit && npm run build:web && ONLY=marks,drawer,actions npm run test:library` → PASS (the old `drawer` and `actions` sections still pass).

- [ ] **Step 5: Commit** — `git commit -am "Library: keep/reject marks on looks, with badges, hover buttons, K/X/U and menu items"`

### Task 4: The filter row

**Files:**
- Create: `src/components/library/FilterRow.tsx`
- Modify: `LibraryView.tsx` (props `filter: LookFilter`, `onFilter(f: LookFilter)`, `onReview?()`, `onStills?()`), `DesktopLayout.tsx` and `PhoneLayout.tsx` (pass the settings), `library.css`, `useLibrary.ts` (`exportFile(tab, filter)`)
- Modify: `scripts/library-tests.mjs` (section `filters`)

**Interfaces:**
- Consumes: `inFilter`, `filterCounts`, `emptyFilterNote`, `describeFilter` (Task 1); settings keys (Task 1).
- Produces: `FilterRow` props `{ counts; filter; onFilter; shown: number; touch: boolean; onReview?(): void; onStills?(): void; stillsLabel: string; busy?: ReactNode }` (`busy` is where Task 7 puts the progress). `exportFile(tab: LibraryTab, filter: LookFilter)`: with `NO_FILTER` exactly as before.

- [ ] **Step 1: Write the failing test** — section `filters`: with verdicts keep, keep, reject, none, none (set with K/X):
  - chips read `To review 2`, `✓ Kept 2`, `✕ Rejected 1`, `Not exported 5`; clicking `✓ Kept` shows 2 cards, clicking it again shows 5; `To review` + `Not exported` both on shows 2.
  - Reload: the filter is still on (`lumen.settings` has `libraryVerdict: "review"`).
  - **Review Focus 4:** under `To review`, focus the last of the 2 cards and press `k`: one card left and it has focus; press `k` again: the grid shows `Nothing to review`, and `Review` and `Export stills…` are disabled.
  - With `✓ Kept` on, `Export…` writes a file with exactly 2 looks (read the download).
  - Desktop drawer at 1440×900: the row fits or wraps with `Review` and `Export stills…` still right-aligned (bounding boxes inside the drawer).

- [ ] **Step 2: Run and see it fail** — `npm run build:web && ONLY=filters npm run test:library` → FAIL.

- [ ] **Step 3: Implement.** Chips: one radio-like group for the verdict (pressing the active one sets `""`) and a toggle for Not exported; counts from `filterCounts`. Under `To review`, after a mark the card leaves `shown`; keep focus on the same index (or the one before at the end), as `remove` does. `Review` and `Export stills…` render only when their callbacks are given (Tasks 8 and 7 pass them); until then the row has the chips alone. The phone sheet puts the chips in one sideways-scrolling row after the tab chips.

- [ ] **Step 4: Run and see it pass** — `npx tsc --noEmit && npm run build:web && ONLY=filters,marks,drawer,gallery npm run test:library` → PASS.

- [ ] **Step 5: Commit** — `git commit -am "Library: filter row (to review, kept, rejected, not exported), remembered; Export… follows it"`

### Task 5: Folder writers and the cancel signal

**Files:**
- Create: `src/stills/folder.ts`
- Modify: `src/platform.ts` (extract `writeChunked(path: string, blob: Blob): Promise<void>` from `saveBytes`, which then calls it)
- Modify: `src/engine/renderer.ts` (`renderTiled` `opts.signal`)
- Modify: `src-tauri/capabilities/default.json` (add `"fs:allow-exists"`; update its description)
- Modify: `src/testHook.ts` (`stillsFolder()`, `stillsFiles()`)

**Interfaces:**
- Produces:
  - `interface StillsFolder { label: string; has(name: string): Promise<boolean>; write(name: string, blob: Blob): Promise<void> }`
  - `folderKind(): "tauri" | "picker" | "downloads"` (`isTauri()`, else `"showDirectoryPicker" in window`, else downloads)
  - `pickTauriFolder(last: string): Promise<{ folder: StillsFolder; path: string } | null>` (dialog `open({ directory: true, defaultPath: last || undefined })`; `label` is the folder's last path segment)
  - `tauriFolder(path: string): StillsFolder` (`has` = fs `exists(join(path, name))`; `write` = `writeChunked`)
  - `pickBrowserFolder(): Promise<FileSystemDirectoryHandle | null>` (`showDirectoryPicker({ mode: "readwrite", id: "lumen-stills" })`; AbortError → null)
  - `handleFolder(h: FileSystemDirectoryHandle): Promise<StillsFolder | null>` (null when `requestPermission({ mode: "readwrite" })` isn't `"granted"`; `has` via `getFileHandle(name)`; `write` via `createWritable`)
  - `downloadsFolder: StillsFolder` (`label: "Your downloads folder"`, `has` → false, `write` → `saveBytes`)
  - `setTestFolder(f: StillsFolder | null)` / `testFolder()`: what the hook installs; Task 7 uses it before any real folder
  - `renderTiled(target, g, onProgress?, t = 0, opts: { hold?: boolean; signal?: AbortSignal } = {})`: checks `signal.aborted` before starting and in `step()`, throwing `new DOMException("Cancelled", "AbortError")`; the existing `finally` cleans up
  - hook (all under `#test`):
    - `stillsFolder(opts?: { failWith?: string }): Promise<void>`: clears an OPFS directory `stills` and installs `handleFolder` over it with `setTestFolder`; with `failWith`, every `write` throws `new DOMException("x", failWith)`
    - `stillsFiles(): Promise<{ name: string; type: string; bytes: number; w: number; h: number }[]>` (decoded with `createImageBitmap`)
    - `writeStill(name: string, w: number, h: number): Promise<void>` (a w×h PNG through `testFolder()`) and `stillsHas(name: string): Promise<boolean>`
    - `cancelledRender(): Promise<string>` (runs `renderTiled` on the main look with an already-aborted signal; resolves with the error's `name`)

- [ ] **Step 1: Write the failing test** — section `folder` in `library-tests.mjs` (page at `URL + "#test"`): after `stillsFolder()`, `writeStill("a.png", 64, 32)`; `stillsFiles()` is `[{ name: "a.png", type: "image/png", w: 64, h: 32, … }]`; `stillsHas("a.png")` is true and `stillsHas("b.png")` false. `cancelledRender()` resolves `"AbortError"`, and `exportNow(512)` afterwards still resolves (the renderer isn't left holding anything).

- [ ] **Step 2: Run and see it fail** — `npm run build:web && ONLY=folder npm run test:library` → FAIL.

- [ ] **Step 3: Implement** as in Interfaces. The Tauri writer needs `@tauri-apps/plugin-fs` `exists` and `@tauri-apps/api/path` `join` (dynamic imports, as `saveBytes` does).

- [ ] **Step 4: Run and see it pass** — `npx tsc --noEmit && npx vitest run && npm run build:web && ONLY=folder npm run test:library && ONLY=decode npm run test:video` → PASS (video export unaffected by the renderer change).

- [ ] **Step 5: Commit** — `git commit -am "Stills folders (Windows folder scope, File System Access, downloads); renderTiled can be cancelled"`

### Task 6: The batch renderer and its job hook

**Files:**
- Create: `src/stills/render.ts`, `src/stills/useStills.ts`
- Modify: `src/useLumen.ts` (owns `stills`)

**Interfaces:**
- Consumes: `renderTiled` with `signal` (Task 5), `StillsFolder` (Task 5), `stillSize`, `stillName`, `exportBlocker`, `JPEG_QUALITY`, `timeLeft` (Task 2), `library.setExported` (Task 3), `ASPECTS`.
- Produces:
  - `encodeStill(canvas: HTMLCanvasElement, type: "png" | "jpeg"): Promise<Blob>`
  - `interface StillsResult { saved: number; total: number; skipped: { name: string; why: string }[]; cancelled: boolean; error: string | null }`
  - `renderStills(r: Renderer, looks: Look[], choice: StillsChoice, opts: { sink(look: Look, blob: Blob): Promise<void>; alive(id: string): boolean; blocker(look: Look): string | null; onLook?(i: number, n: number, look: Look): void; onTile?(f: number): void; signal?: AbortSignal }): Promise<StillsResult>`: renders each look at frame 0 with `renderTiled(canvas, look.genome, onTile, 0, { signal })`, one canvas reused and zeroed at the end; a look whose render throws (not AbortError, not a lost context) is skipped with its message; a lost context or a sink error stops with `error`. Naming is the sink's job: `let n = stillName(look.name, type, taken); while (await folder.has(n)) n = stillName(look.name, type, taken);` (each call adds to `taken`, so the next is ` (2)`, ` (3)`…)
  - `messageFor(res: StillsResult, folderLabel: string): string`: `"Saved 12 stills to Lumen stills"`, `"Saved 1 still to Lumen stills"`, `"Saved 11 · 1 skipped: Swirl 2 depends on a stir; open it to export"`, `"Cancelled after 3 of 12"`, `"Can't write to Lumen stills: choose the folder again"` (when `error` is a permission or not-found error), otherwise `"Stopped after 4 of 12: <error>"`
  - `useStills(library: Library, canOpen: (g: Genome) => boolean): { job: { i: number; n: number; look: Look | null; tile: number; started: number } | null; message: string; start(looks: Look[], choice: StillsChoice, folder: StillsFolder): Promise<void>; cancel(): void; clearMessage(): void }`: the desktop sink is `has`/`stillName` then `folder.write` then `library.setExported(id, { at: Date.now(), edge, type, aspect })`
  - `useLumen()` returns `stills` (the hook's value), `exportBusy: boolean` and `setExportBusy(b: boolean): void` (Task 7's Export popover reports its PNG or video job through it)
  - hook: `stills(ids: string[], choice: StillsChoice): Promise<string>`: runs `lumen.stills.start` on those looks (Library order) into `testFolder()` and resolves with `message` (registered through a `noteStills` setter, like `noteOpen`)

- [ ] **Step 1: Write the failing test** — section `batch` in `library-tests.mjs` (`#test`, `stillsFolder()` first):
  - three looks (gradient, a Texture Forge look holding a picture, one with an imported image) at `{ edge: 1024, type: "png", aspect: 1 }`: message `Saved 3 stills to stills`; `stillsFiles()` has three PNGs of 1024×576 named after the looks; `readLooks` shows `exported: { edge: 1024, type: "png", aspect: 1 }` on each.
  - same three again: names gain ` (2)`; nothing overwritten (6 files).
  - JPEG at 2048 square: `type: "image/jpeg"`, 2048×2048.
  - a stirred Fluid Lab look in the list: `Saved 3 · 1 skipped: … depends on a stir; open it to export`.
  - after `stillsFolder({ failWith: "NotAllowedError" })`: `Can't write to stills: choose the folder again`, and no look gains `exported`.

- [ ] **Step 2: Run and see it fail** — `npm run build:web && ONLY=batch npm run test:library` → FAIL.

- [ ] **Step 3: Implement** `render.ts`, `useStills.ts` and the `useLumen` wiring, plus the hook calls.

- [ ] **Step 4: Run and see it pass** — `npx tsc --noEmit && npm run build:web && ONLY=batch,folder npm run test:library` → PASS.

- [ ] **Step 5: Commit** — `git commit -am "Batch stills: renderer over renderTiled and a job hook that marks each look exported"`

### Task 7: Export stills on the desktop

**Files:**
- Create: `src/components/library/StillsPanel.tsx`
- Modify: `FilterRow.tsx` (progress), `LibraryView.tsx`, `DesktopLayout.tsx`, `ExportMenu.tsx` (single export marks the look), `src/useLumen.ts` (`setExportTarget(g, frame0, lookId?)`), `library.css`
- Modify: `scripts/library-tests.mjs` (section `stills`)

**Interfaces:**
- Consumes: `useLumen().stills`, `stillsBusy` (Task 6); `folderKind`, `pickTauriFolder`, `tauriFolder`, `pickBrowserFolder`, `handleFolder`, `downloadsFolder`, `testFolder` (Task 5); `library.getMeta/putMeta` (Task 3, key `"stillsFolder"` for the browser handle); settings `stills`, `stillsFolder` (Task 1); `parseStills`, `exportBlocker` (Task 2).
- Produces: `StillsPanel` props `{ lumen: Lumen; looks: Look[]; description: string; settings; setSettings; onClose(): void }`. `ExportMenu` props gain `lookId?: string`, `onExported?(m: ExportedMark): void`, `busy?: boolean` (a batch is running: Render PNG and the video button disabled) and `onBusy?(b: boolean): void` (wired to `setExportBusy`). `useLumen` keeps the look id with the export target: `setExportTarget(g, frame0, lookId?)` and `exportLookId: string | null`.

- [ ] **Step 1: Write the failing test** — section `stills` (`#test`, `stillsFolder()` installed so the panel's folder is the test folder):
  - filters `✓ Kept` + `Not exported` with 3 kept looks: `Export stills…` opens a dialog titled `Export 3 stills`, with `Kept · Not exported` under it; choose `2K` and `JPEG`; press `Export 3 stills`; the row shows `Exporting 1 of 3 · <name>` while running; at the end `Saved 3 stills to stills`; the grid is empty (`No kept looks left to export`).
  - The choices persist: reopening shows 2K and JPEG; reload: still selected.
  - **Cancel:** 4 looks at 8K PNG, press `Cancel` once the first file exists: message `Cancelled after 1 of 4` (or 2) within 3 s of the press; exactly that many files and marks.
  - Run again with Not exported on: only the rest are written.
  - **Review Focus 3:** start a 4-look 4K batch; while it runs press `k` on the 4th look's card and delete the 3rd (its menu's Delete); at the end the 4th has `verdict: "keep"` **and** `exported`, the 3rd's file isn't written, and the message is `Saved 3 stills to stills`.
  - A single `⬇` export of a look from its card marks it `exported` with the popover's size; its menu then has `Mark as not exported`, which removes `exported`.
  - While a batch runs, `Export stills…` and the Export popover's `Render PNG` are disabled; closing the drawer and opening it again still shows the progress.

- [ ] **Step 2: Run and see it fail** — `npm run build:web && ONLY=stills npm run test:library` → FAIL.

- [ ] **Step 3: Implement.** Folder line per `folderKind()`: Tauri shows `settings.stillsFolder`'s last segment and `Change…` (opens `pickTauriFolder`; the first batch of a session with no picked folder opens it before starting); picker shows the stored handle's `name` and `Change…` (`pickBrowserFolder`, stored via `putMeta`; `handleFolder` asks permission inside the button's click); downloads shows `Your downloads folder`. `testFolder()` wins when set. Blocked looks are counted out: `Export 11 stills · 1 can't be exported here`. In a sandbox without file saving (`DEVICE.canSaveFiles` false) the panel shows the Export popover's sandbox hint instead.

- [ ] **Step 4: Run and see it pass** — `npx tsc --noEmit && npm run build:web && ONLY=stills,batch,filters,marks,actions npm run test:library` → PASS.

- [ ] **Step 5: Commit** — `git commit -am "Export stills panel: size, file, shape and folder; progress in the filter row; single exports mark the look"`

### Task 8: The viewer

**Files:**
- Create: `src/components/viewer/Viewer.tsx`, `src/components/viewer/fullscreen.ts`, `src/components/viewer/viewer.css`
- Modify: `src/useLumen.ts` (viewer state), `src/App.tsx` or both layouts (render `<Viewer>` once, above everything), `src/components/GenomeCanvas.tsx` and `src/components/MainImage.tsx` (a `paused` prop), `Stage.tsx` (passes `paused`)
- Modify: `scripts/library-tests.mjs` (section `viewer`)

**Interfaces:**
- Consumes: `nextToReview` (Task 2), `setVerdict` (Task 3), `describeFilter` (Task 1).
- Produces:
  - `interface ViewerOpen { looks?: Look[]; index: number; genome?: Genome; label?: string }` (`label` is `describeFilter` at opening); `useLumen()` returns `viewer: ViewerOpen | null`, `openViewer(v: ViewerOpen): void`, `closeViewer(): void`
  - `enterFullscreen(): Promise<boolean>` / `leaveFullscreen(): Promise<void>` in `fullscreen.ts` (document API only for now; Task 11 may add the Tauri window call); never throws
  - `GenomeCanvas` and `MainImage` prop `paused?: boolean`: no draws requested while true
  - `<Viewer lumen={lumen} touch={boolean} onExport={(g: Genome, lookId?: string) => void} />`

- [ ] **Step 1: Write the failing test** — section `viewer` (`#test`), five saved looks, two with verdicts:
  - `To review` on, focus the 1st card, press `Review` → `.viewer` is visible and covers the viewport; its top reads `1 / 3 · To review`; the strip has 3 items.
  - `ArrowRight` → `2 / 3`; `k` → a `.viewer-flash` with `✓` appears, the look is stored `keep`, and the position moves to the next look without a verdict; at the end `All reviewed` shows and the position stays.
  - `ArrowLeft` goes back over decided looks (the list hasn't shrunk); `End` → `3 / 3`, `Home` → `1 / 3`.
  - `⬇` closes the viewer and opens the Export popover aimed at that look; its `Render PNG` marks the look `exported`.
  - Controls: after 2.3 s without mouse movement `.viewer-controls` has `opacity: 0` and the cursor is `none`; a mouse move brings them back.
  - **Review Focus 1:** with `Element.prototype.requestFullscreen = () => Promise.reject(new Error("no"))` (init script), the viewer still opens and covers the window; `Escape` closes it, and the drawer behind is still open.
  - Closing returns to the grid, which now shows only what's still to review.
  - A still look drawn in the viewer: `__lumenTest.draws()` is unchanged over 1 s once it has drawn (main view and ring paused).
  - A stirred Fluid Lab look shows an `img` and `Open it to see it full size`.
  - `Open` loads the look (session's `effectId` is its forge), closes the viewer and the Library.
  - `noErrors`.

- [ ] **Step 2: Run and see it fail** — `npm run build:web && ONLY=viewer npm run test:library` → FAIL.

- [ ] **Step 3: Implement.** Picture: `GenomeCanvas` at priority 0, `maxPixels` = the screen's long edge in device pixels, `fps` 0 for saved looks and `Infinity` for a main-image genome, sized to fit the viewport in the look's shape (the app's Format), with the look's thumbnail `img` stretched underneath until the first draw. Keys on `window` in the capture phase, `preventDefault` + `stopPropagation` for every key the viewer handles (← → Home End K X U Esc with a list; Esc and S for a single picture), so the Library and the app's shortcuts don't also act. The root element carries `data-effect` (the shown genome's effect) for tests. Leaving full screen from the browser (its own Esc) closes the viewer (`fullscreenchange`). Wire the Library card menu's `View full screen` (Task 3's `onView`) and `Review` (Task 4's `onReview`).

- [ ] **Step 4: Run and see it pass** — `npx tsc --noEmit && npm run build:web && ONLY=viewer,filters,marks npm run test:library && npm run smoke` → PASS.

- [ ] **Step 5: Commit** — `git commit -am "Full-screen viewer: review with K/X/U, strip and fading controls; Review in the Library"`

### Task 9: View full screen from the main image and the ring

**Files:**
- Create: `src/components/TileMenu.tsx`
- Modify: `src/components/PictureMenu.tsx` (first item `View full screen`, prop `onView`), `Stage.tsx` (`onContextMenu` on `.mutant` → `onTileMenu(i, x, y)`), `DesktopLayout.tsx`
- Modify: `scripts/library-tests.mjs` (extend section `viewer`)

**Interfaces:**
- Consumes: `openViewer` (Task 8), `saveLook`, `setExportTarget`.
- Produces: `TileMenu` props `{ x: number; y: number; onView(): void; onSave(): void; onExport(): void; onClose(): void }`, items `View full screen`, `Save to Library`, `Export PNG…`, closing like `PictureMenu` (Esc, a press elsewhere, blur).

- [ ] **Step 1: Write the failing test** (in `viewer`):
  - right-click the main image → the menu's first item is `View full screen`; it opens the viewer with no strip and no ✓ / ✕, and `☆` (or `s`) saves the look (the Library count goes up by one); `⬇` closes the viewer and opens the Export popover aimed at it.
  - right-click ring tile 3 → `View full screen`, `Save to Library`, `Export PNG…`; `Save to Library` adds a look; `View full screen` opens the viewer on that tile's genome (the viewer's `data-effect` equals `__lumenTest.ring()[2].effect`, and it has no strip).

- [ ] **Step 2: Run and see it fail** — `npm run build:web && ONLY=viewer npm run test:library` → FAIL.

- [ ] **Step 3: Implement.**

- [ ] **Step 4: Run and see it pass** — `npm run build:web && ONLY=viewer npm run test:library && npm run smoke && ONLY=texture,library npm run test:layers` → PASS (the picture menu's other items unchanged).

- [ ] **Step 5: Commit** — `git commit -am "View full screen in the main image's menu and a new ring tile menu"`

### Task 10: Phones

**Files:**
- Create: `src/components/phone/PhoneStills.tsx`
- Modify: `PhoneLayout.tsx` (Review / Share stills, the viewer's touch mode, a single Library share marks the look), `MoreSheet.tsx` (`View full screen`), `LookMenu.tsx` sheet variant (already has the items from Task 3; check order), `Viewer.tsx` (touch: tap toggles controls, swipe steps), `phone.css`
- Modify: `scripts/phone-tests.mjs`

**Interfaces:**
- Consumes: `renderStills`, `encodeStill` (Task 6) with a collecting sink; `shareGroups`, `parseStills`, `defaultStills` (Task 2); `shareFile` / `canShareFiles` from `platform.ts`; `setExported` (Task 3).
- Produces: `PhoneStills` props `{ lumen: Lumen; looks: Look[]; settings; setSettings; notify; onClose(): void }`: step 1 the choices and `Render 12 stills` (progress + Cancel through `notify`); step 2 one button per group, `Share 12 stills` when there's one group, else `Share 1–10`, `Share 11–20`…; a group's share calls `navigator.share({ files })` from the tap, marks that group's looks on success, removes the button; AbortError leaves the button and marks nothing. Without file sharing, the stills download one by one (`saveBytes`) and are marked.

- [ ] **Step 1: Write the failing tests** in `phone-tests.mjs` (new block at the end), with an init script that stubs `navigator.canShare = () => true` and `navigator.share = async ({ files }) => { window.__shared = (window.__shared || []).concat([files.map(f => ({ name: f.name, type: f.type, size: f.size }))]); }`, and `Element.prototype.requestFullscreen = undefined`:
  - the Library sheet shows the chips in one row that scrolls sideways (`scrollWidth > clientWidth`), then `Review` and `Share stills`.
  - long-press a look: the list has `View full screen`, `✓ Keep`, `✕ Reject`, `Clear verdict`; `✓ Keep` sets the verdict.
  - **Review Focus 1:** `Review` opens the viewer without element full screen; a swipe left (CDP touch, as the file's other gestures) steps to `2 / n`; a tap hides then shows the controls; `✕` closes.
  - `Share stills` with 12 looks at the default (2K JPEG): after rendering, buttons `Share 1–10` and `Share 11–12`; tapping the first records 10 JPEG files in `__shared` and marks those 10 looks; the button is gone.
  - **Review Focus 5:** with `navigator.share` rejecting `new DOMException("x", "AbortError")`, tapping `Share 11–12` keeps the button and marks nothing.
  - More sheet: `View full screen` opens the main image in the viewer.
  - long-press a look → `Share image` → its share completes (stub) → the look is stored `exported` with `type: "png"`.

- [ ] **Step 2: Run and see them fail** — `npm run build:web && npm run test:phone` → the new checks FAIL, the old ones pass.

- [ ] **Step 3: Implement.** Swipe: a horizontal move over 60 px within 600 ms steps; vertical moves are ignored. Phones cap canvas memory: zero the canvas after each look (Task 6 does) and keep only the blobs; names come from `stillName` with one `taken` set per batch. The viewer's **Share** closes the viewer and runs the existing two-step `share(g, 0, lookId)`, which now marks the look when `shareFile` resolves true (`{ edge: SHARE_EDGE, type: "png", aspect: state.aspect }`).

- [ ] **Step 4: Run and see them pass** — `npm run build:web && npm run test:phone && ONLY=touch npm run test:library` → PASS.

- [ ] **Step 5: Commit** — `git commit -am "Phones: filter chips, marks, the viewer with swipes, and Share stills in groups"`

### Task 11: The Windows app

**Files:**
- Modify (only if needed): `src/components/viewer/fullscreen.ts`, `src-tauri/capabilities/default.json`

- [ ] **Step 1: Ask Pat to step away from the screen** (memory: windows and dialogs pop up), then `npm run tauri dev`.
- [ ] **Step 2: Check, recording each result:** Export stills → `Change…` opens the native folder dialog; a 3-look 2K batch writes the files there; a second batch doesn't ask; after restarting the app, the first batch asks again, opening at that folder; a name already in the folder gets ` (2)`; Review opens the viewer and it covers the **monitor** (not just the window).
- [ ] **Step 3: If the viewer fills only the window:** in `enterFullscreen`, when `isTauri()`, also `getCurrentWindow().setFullscreen(true)` (and `false` in `leaveFullscreen`), add `"core:window:allow-set-fullscreen"` to the capability and its description; rebuild and recheck. If it already fills the monitor, change nothing.
- [ ] **Step 4: Take the manual's Windows shots by hand** into `manual/windows-shots/`: `stills-folder-dialog.png` (the folder dialog, navigation pane and paths pixelated) and `viewer-fullscreen.png`.
- [ ] **Step 5: Commit** — `git commit -am "Windows app: folder batches and full-screen viewer checked; manual shots"` (with the capability change if made).

### Task 12: Docs and the manual

**Files:**
- Modify: `docs/library.md`, `docs/mobile.md`, `docs/manual.md`, `docs/review-stills.md` (mark "as built", note any deviation), `CLAUDE.md`, `README.md`, `HANDOFF.md`
- Create: `manual/chapters/review-stills.md`, `scripts/manual/shots/review-stills.mjs`
- Modify: `manual/contents.json` (`review-stills` after `library` in "Saving and sharing"), `manual/chapters/{library,export-images,ring,pictures,phone,shortcuts,storage,messages,troubleshooting,glossary}.md`, `welcome.md` / `tour.md` where they list the Library's features, `scripts/manual/shots/{library,phone,ring,pictures}.mjs`
- Test: `src/manual.test.ts`

- [ ] **Step 1: Write the failing check** — `src/manual.test.ts` gains: the contents list `review-stills`; the chapter mentions every copy string a reader meets (`To review`, `Kept`, `Rejected`, `Not exported`, `Review`, `Export stills…`, `View full screen`, `Mark as not exported`, `Share stills`); `shortcuts.md` lists K, X, U and the viewer's keys. Run `npx vitest run src/manual.test.ts` → FAIL.
- [ ] **Step 2: Write the docs and chapters** per the spec's "Docs and manual" list; `messages.md` quotes every new message from Tasks 4, 6, 7, 8, 10 word for word; `CLAUDE.md` gets an architecture paragraph (`src/stills/`, the viewer, `useStills`, `paused`), the new `test:library` sections (`marks, filters, folder, batch, stills, viewer`), the `fs:allow-exists` note under Platform, and 33 chapters.
- [ ] **Step 3: Shot modules** — `review-stills.mjs` (filter row, badges, viewer with controls and faded, the Export stills panel, the progress, the phone's Share stills), each with a check; update the four others for the new row and menu items.
- [ ] **Step 4: Build the manual** — `npm run build:web && ONLY=review-stills,library,phone,ring,pictures npm run manual:shots && npm run manual:build && npm run manual:check && npm run manual:pdf`. Expected: every shot check passes, the build reports no broken reference and stays under 120 MB, `manual:check` passes, the PDF is under 25 MB.
- [ ] **Step 5: Run** `npx vitest run src/manual.test.ts` → PASS. **Commit** — `git commit -am "Docs and manual: reviewing looks and batch stills (new chapter, ten chapters and the project docs updated)"` (add the new files).

### Task 13: Whole-branch verification

- [ ] **Step 1:** `npx tsc --noEmit && npx vitest run` → all pass.
- [ ] **Step 2:** `npm run build:web`, then `npm run smoke`, `npm run test:library`, `npm run test:phone`, `npm run test:picture`, `npm run test:layers`, `npm run test:motion`, `npm run test:video` → all pass (record the counts).
- [ ] **Step 3:** `node scripts/desktop-baseline.mjs compare` → identical.
- [ ] **Step 4:** `npm run build` (the Tauri bundle's front end) succeeds.
- [ ] **Step 5:** Update `HANDOFF.md` with the counts and open items (phone share limits to measure on Pat's phone; version label is Pat's call); commit — `git commit -am "HANDOFF: review and batch stills verified"`.
