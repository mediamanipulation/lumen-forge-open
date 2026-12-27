# Fluid Lab Phase 1 (Fluid Core) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship Fluid Lab as the sixth effect, with water-to-honey thickness, gradient-blob dye, live stirring recorded as a replayable stir log, and undo per stroke.

**Architecture:** A GPU simulator (`engine/fluid.ts`) advances velocity and a flow map in float textures, one fixed 1/60 s tick at a time. A host (`engine/fluidHost.ts`) owns one live simulation for the main view: it records strokes tick by tick, settles, snapshots, and replays a stir log incrementally to match whatever genome the main view shows. The Fluid Lab effect draws gradient blobs looked up through the host's flow map, and `MainImage` (shared by the desktop and phone layouts) turns drags into strokes, committing each stroke as one undo step.

**Tech Stack:** TypeScript, React 18, WebGL2 with `EXT_color_buffer_float`, Vite 5, Vitest 3.2.4 (already in the project: `npm test`), Playwright 1.63 (browser tests).

> **Updated 2026-10-22** after the phone-layout work landed on `main`: app state now lives in `src/useLumen.ts`, the desktop screen in `src/components/DesktopLayout.tsx`, the phone screen in `src/components/phone/`, and the main image's gestures in `src/components/MainImage.tsx` (shared by both layouts). File references below follow that structure.

**Spec:** `docs/fluid-lab.md`, phase 1 of 5. Ring replays, non-Newtonian dials, warped rendering of other effects, Keep flowing and the half-float fallback belong to later phases and are out of scope here. Until phase 3, ring tiles, Library thumbnails and exports draw through the main view's live flow map: they show your stir with their own blob and gradient settings, but not their own thickness.

## Global Constraints

- One tick = 1/60 s of fluid time, independent of frame rate.
- Main view grid: 512 cells on the long edge; the short edge follows the image aspect ratio.
- Units: the image's long edge is 1; time in seconds.
- Base viscosity ν₀ = 10^(−4 + 3·thickness). Phase 1 is Newtonian: ν = ν₀ everywhere.
- Stir force f(x) = S · v_pointer · exp(−|x − p|² / r²), S = 4 (tuned in Task 2, down from 30); pointer speed clamped to 8 long edges per second.
- Implicit viscous diffusion: Jacobi, 20 iterations, then drag u ← u / (1 + 18·ν·TICK) (added in Task 2 so thickness shows; D = 1700 at first, loosened in Task 5 so Honey still flows). Pressure projection: Jacobi, 30 iterations. Advection: semi-Lagrangian. Closed box with free-slip walls.
- Tick order: add forces → viscous diffusion → pressure projection → advect velocity and flow map.
- Settle for 180 ticks after the last stroke; a gap between strokes is at most 180 ticks.
- At most 10 800 ticks (3 minutes) of pointer-down time per genome.
- Stir positions are image uv in [0, 1]², quantized to 1/4096; brush radius in long-edge units, quantized to 1/4096.
- Snapshot the live simulation at each stroke start and every 300 ticks; keep the 8 most recent.
- Shaders sample float fields with `texelFetch`-based bilinear interpolation; nothing depends on `OES_texture_float_linear`.
- The test hook exists only when `location.hash === "#test"`.
- If `EXT_color_buffer_float` is missing, Fluid Lab is hidden (no tab, no number key) and nothing errors.
- The five existing effects render exactly as before.

## Review Focus

1. **Changing Format after stirring.** The stir replays in the new box shape: no NaN, and the flow map stays in [0, 1]². Test in Task 3.
2. **Stirring past 3 minutes.** The stroke stops at the cap and commits, a "Stir log full" hint appears, and new strokes are ignored until Clear stir. Tests in Tasks 1, 3 and 5.
3. **Losing the pointer mid-stroke** (pointercancel, lost capture, pressing a number key to switch effect). The stroke commits, and nothing stays stuck in "stirring". Test in Task 5.
4. **Violent flicks** (the pointer crosses the image in one tick). Velocities stay finite, and the flow map stays in [0, 1]². Test in Task 2.
5. **Missing or corrupt stir text** (old sessions, edited presets). It decodes to an empty log and renders unstirred blobs. Tests in Tasks 1, 3 and 4.

## Files

| Path | Responsibility |
| --- | --- |
| `src/engine/stir.ts` (new) | Stir log types, binary text format, cap |
| `src/engine/stir.test.ts` (new) | Unit tests for the format |
| `src/engine/fluid.ts` (new) | GPU fields and one simulation tick |
| `src/engine/fluidHost.ts` (new) | Live session: recording, settling, snapshots, incremental replay |
| `src/effects/fluid.ts` (new) | The Fluid Lab effect and its blob shader |
| `src/testHook.ts` (new) | `window.__lumenTest`, only under `#test` |
| `scripts/fluid-tests.mjs` (new) | Browser tests on the real GPU |
| `src/engine/types.ts` | `EffectDef.textures`, `EffectDef.stirs`, `GpuInfo.fluid` |
| `src/engine/renderer.ts` | Creates the `FluidHost`; binds effect textures |
| `src/effects/index.ts` | Registers Fluid Lab, start palette |
| `src/components/GenomeCanvas.tsx` | `version` prop that forces a redraw |
| `src/components/MainImage.tsx` | Drags become strokes; live redraw; full-log hint (desktop and phone) |
| `src/components/Stage.tsx`, `src/components/phone/PhoneLayout.tsx` | Pass `onStir` through to `MainImage` |
| `src/useLumen.ts` | Visible effects, `stir`, `clearStir` |
| `src/components/DesktopLayout.tsx`, `src/components/phone/EffectChips.tsx`, `src/components/phone/MoreSheet.tsx` | Tabs, chips and number keys from the visible effects; Clear stir |
| `src/main.tsx` | Installs the test hook |
| `package.json` | `test:fluid` script |
| `scripts/smoke.mjs`, `README.md`, `HANDOFF.md`, `CLAUDE.md`, `docs/fluid-lab.md` | Checks and docs |

---

### Task 1: Stir log format

**Files:**
- Create: `src/engine/stir.ts`, `src/engine/stir.test.ts`

**Interfaces:**
- Produces:
  ```ts
  export const SETTLE_TICKS = 180;
  export const MAX_STROKE_TICKS = 10800;
  export interface Stroke { gap: number; radius: number; pts: [number, number][] } // gap: idle ticks before it; pts: one uv per tick
  export interface StirLog { strokes: Stroke[] }
  export function quantize(v: number): number;            // clamp to [0,1], round to 1/4096
  export function encodeStir(log: StirLog): string;       // "" when there are no strokes
  export function decodeStir(s: string | undefined): StirLog; // never throws; bad input -> { strokes: [] }
  export function strokeTicks(log: StirLog): number;      // total pts across strokes
  export function appendStroke(log: StirLog, stroke: Stroke): { log: StirLog; full: boolean }; // truncates pts to stay within MAX_STROKE_TICKS
  ```
- Text format: `"s1:"` + base64 of little-endian bytes. Per stroke: `u16 gap` (clamped to SETTLE_TICKS), `u16 round(radius·4096)`, `u32 n`, `u16 x0·4096`, `u16 y0·4096`, then `n − 1` pairs of `i16 dx, i16 dy` in 1/4096 units.

- [ ] **Step 1: Write the failing tests** in `src/engine/stir.test.ts`:
  - `round-trips strokes through quantization`: `{ gap: 12, radius: 0.05, pts: [[0.25, 0.5], [0.26, 0.52], [0.3, 0.5]] }` decodes to the same gap, `quantize(0.05)`, and each coordinate equal to `quantize(v)`.
  - `empty log is the empty string`: `encodeStir({ strokes: [] }) === ""`, and `decodeStir("")` and `decodeStir(undefined)` give `{ strokes: [] }`.
  - `bad input decodes to an empty log` (Review Focus 5): `"garbage"`, `"s1:!!!"`, and a valid string with its last 6 characters cut off all give `{ strokes: [] }`.
  - `quantize clamps and rounds`: `quantize(-0.1) === 0`, `quantize(1.2) === 1`, `quantize(0.123456) === Math.round(0.123456 * 4096) / 4096`.
  - `long gaps are stored as SETTLE_TICKS`: gap 500 decodes as 180.
  - `appendStroke caps total ticks` (Review Focus 2): from a log holding `MAX_STROKE_TICKS - 10` points, appending a 50-point stroke keeps 10 of them, and returns `full === true`; appending to a log with room returns `full === false`.
  - `a full three-minute log stays under 200 KB`: one stroke of 10 800 points moving 1/4096 per tick encodes to fewer than 200 000 characters.

- [ ] **Step 2: Run** `npx vitest run src/engine/stir.test.ts`. Expected: FAIL (module not found).
- [ ] **Step 3: Implement `src/engine/stir.ts`** to the interfaces above, using `DataView` and `btoa`/`atob`.
- [ ] **Step 4: Run** `npx vitest run src/engine/stir.test.ts`. Expected: all 7 pass.
- [ ] **Step 5: Commit** `src/engine/stir.ts src/engine/stir.test.ts` with the message "Add the stir log format for Fluid Lab".

### Task 2: GPU fluid simulator

**Files:**
- Create: `src/engine/fluid.ts`, `src/testHook.ts`, `scripts/fluid-tests.mjs`
- Modify: `src/main.tsx` (call `installTestHook()` before rendering), `package.json` (script `"test:fluid": "node scripts/fluid-tests.mjs"`)

**Interfaces:**
- Produces:
  ```ts
  export const TICK = 1 / 60;
  export const STIR_STRENGTH = 4;  // tuned in Task 2, down from 30
  export const MAX_STIR_SPEED = 8;                          // long edges per second
  export function supportsFluid(gl: WebGL2RenderingContext): boolean; // EXT_color_buffer_float
  export function gridFor(aspect: number, longEdge: number): [number, number]; // aspect = width/height; [w, h] cells, short edge >= 8
  export function viscosity(thickness: number): number;     // 10 ** (-4 + 3 * thickness)
  export interface StirInput { x: number; y: number; vx: number; vy: number; radius: number } // uv, uv per second, long-edge units
  export interface FluidSnapshot { dispose(): void }
  export class FluidSim {
    constructor(gl: WebGL2RenderingContext, w: number, h: number);
    readonly w: number; readonly h: number;
    readonly flow: WebGLTexture;                            // RG32F, w x h: source uv of each cell
    reset(): void;                                          // velocity 0, flow = cell-centre uv
    step(nu: number, stir: StirInput | null): void;         // one tick, in the Global Constraints order
    snapshot(): FluidSnapshot;
    restore(s: FluidSnapshot): void;
    readFlow(): Float32Array;                               // w * h * 2 floats, row-major from the bottom row
    dispose(): void;
  }
  ```
  `src/testHook.ts` exports `installTestHook(): void`. Under `#test` it sets `window.__lumenTest = { fluid: { create(w, h), viscosity, gridFor } }`, built on `getRenderer().gl`. Later tasks add to it.
- Approach: velocity RG32F and pressure R32F ping-pong pairs, a divergence R32F texture, and a flow RG32F ping-pong pair, all `NEAREST`. Each pass is a fragment shader over the full-screen triangle on the renderer's context. Square cells of size 1/longEdge; velocity is in long-edge units per second. Convert `StirInput` uv to cell space inside `step`. After a step, the simulator unbinds its framebuffer; the renderer rebinds its own state on every draw.

- [ ] **Step 1: Write `scripts/fluid-tests.mjs`** in the style of `scripts/smoke.mjs`:
  - Launch Edge (`CHROME_PATH`) on the real GPU by default; `FLUID_SOFTWARE=1` adds the SwiftShader flags.
  - Load `dist-web/index.html#test`, run each test in `page.evaluate`, print `ok`/`FAIL`, and exit non-zero on any failure.

  Tests on 128 × 128 sims:
  - `reset gives the identity map`: every flow value is within 1e-6 of its cell-centre uv.
  - `a still fluid stays still`: 300 ticks with no stir leave the identity map within 1e-6.
  - `replays are bit-identical`: two sims, the same 120-tick stroke (x from 0.3 to 0.7 at y 0.5, radius 0.06) → `readFlow()` arrays equal element for element.
  - `honey moves less than water`: that stroke plus 180 idle ticks. Mean |flow − cell uv| at thickness 0 is more than 1.5× that at thickness 0.85.
  - `violent flicks stay finite and in range` (Review Focus 4): 60 ticks alternating x between 0.05 and 0.95 at y 0.5 → every flow value is finite and within [0, 1].
- [ ] **Step 2: Run** `npm run build:web && npm run test:fluid`. Expected: FAIL (`__lumenTest` is undefined).
- [ ] **Step 3: Implement `src/engine/fluid.ts` and `src/testHook.ts`**, and install the hook in `src/main.tsx`.
- [ ] **Step 4: Run** `npm run build:web && npm run test:fluid`. Expected: all 5 pass. `npm run smoke` still passes.
- [ ] **Step 5: Commit** with the message "Add the GPU fluid simulator".

### Task 3: Fluid host (live session, recording, replay)

**Files:**
- Create: `src/engine/fluidHost.ts`
- Modify: `src/testHook.ts` (add `host(longEdge)` creating a `FluidHost`), `scripts/fluid-tests.mjs`

**Interfaces:**
- Consumes: `FluidSim`, `gridFor`, `viscosity`, `TICK`, `StirInput` (Task 2); `decodeStir`, `encodeStir`, `appendStroke`, `quantize`, `SETTLE_TICKS`, `MAX_STROKE_TICKS` (Task 1).
- Produces:
  ```ts
  export const REPLAY_TICKS_PER_FRAME = 120;
  export class FluidHost {
    constructor(gl: WebGL2RenderingContext, longEdge?: number);  // default 512
    setTarget(stir: string, thickness: number, aspect: number): void;
    readonly flow: WebGLTexture;        // the live flow map
    readonly busy: boolean;             // replaying, stirring or settling
    readonly full: boolean;             // the live log has reached MAX_STROKE_TICKS
    beginStroke(x: number, y: number, radius: number): void;  // uv; ignored when full
    movePointer(x: number, y: number): void;
    endStroke(): string | null;         // encoded log including the stroke; null if no ticks ran
    pump(maxTicks: number): number;     // runs up to maxTicks pending ticks now; returns how many
    readFlow(): Float32Array;
    onChange(cb: () => void): () => void;
  }
  ```
- Rules:
  - **Timeline of a log:** for each stroke, `gap` idle ticks, then one tick per point; then `SETTLE_TICKS` idle ticks. A stroke tick feeds `StirInput { x, y, vx, vy, radius }`, with velocity `(pts[k] − pts[k−1]) / TICK` (0 for the first point).
  - **Live stroke:** while a stroke is active, the host's own `requestAnimationFrame` loop runs the ticks due by `performance.now()`, at most 4 per frame. Each tick records the latest pointer position, quantized, as that tick's point, so live and replay feed identical inputs. After `endStroke`, idle ticks continue up to `SETTLE_TICKS`; if a stroke starts first, the idle ticks run so far become its `gap`. `pump(n)` runs pending ticks immediately, which is what tests use.
  - **`setTarget`:** if `(viscosity(thickness), gridFor(aspect, longEdge), stir)` matches the live timeline, including a stroke just ended, do nothing. Otherwise restore the best snapshot (or reset) and replay toward the end of the target's timeline at `REPLAY_TICKS_PER_FRAME` ticks per frame. While a stroke is active, a new target waits until `endStroke`.
  - **Snapshots:** a snapshot records `(nu, w, h, the first k strokes encoded, i idle ticks after stroke k−1)`. It serves a target whose first k strokes encode identically and whose idle run after stroke k−1 (`strokes[k].gap`, or `SETTLE_TICKS` if there's no stroke k) is at least i. Take one at each stroke start and every 300 ticks; keep the 8 most recent and dispose of the rest.
  - **Notifications:** `onChange` fires once per frame in which ticks ran.

- [ ] **Step 1: Add the failing tests** to `scripts/fluid-tests.mjs`, using hosts with `longEdge` 64 and aspect 1 unless stated:
  - `a live stroke replays identically`: host A records a 40-point stroke (`beginStroke`, then `movePointer` + `pump(1)` per point), `endStroke()` gives `s`, then `pump` until not busy. Host B gets `setTarget(s, 0.3, 1)` and is pumped until not busy. Both `readFlow()` arrays are identical.
  - `undo restores the earlier picture exactly`: stroke 1 → `s1`, settle, save the flow; stroke 2 → `s2`, settle. `setTarget(s1, 0.3, 1)`, pump until not busy: the flow equals the saved one, and the ticks pumped are fewer than `s1`'s full timeline.
  - `thickness changes re-simulate`: the same `s` at thickness 0 and 0.85 gives different flows, both finite.
  - `a new Format re-simulates in its shape` (Review Focus 1): `setTarget(s, 0.3, 16/9)`, pumped to idle. `readFlow().length === w * h * 2` for `gridFor(16/9, 64)`; every value is finite and within [0, 1].
  - `recording stops at the cap` (Review Focus 2): target a log of `MAX_STROKE_TICKS - 10` points, then record a 30-point stroke. The committed log has `MAX_STROKE_TICKS` points, `full` is true, and a further `beginStroke` changes nothing.
  - `missing or corrupt stir means no stir` (Review Focus 5): `setTarget("", …)` and `setTarget("s1:###", …)` both leave the identity map.
- [ ] **Step 2: Run** `npm run build:web && npm run test:fluid`. Expected: the 6 new tests FAIL; the Task 2 tests pass.
- [ ] **Step 3: Implement `src/engine/fluidHost.ts`** and add `host` to the test hook.
- [ ] **Step 4: Run** `npm run build:web && npm run test:fluid`. Expected: all 11 pass.
- [ ] **Step 5: Commit** with the message "Add the fluid host: recording, snapshots and replay".

### Task 4: The Fluid Lab effect

**Files:**
- Create: `src/effects/fluid.ts`
- Modify: `src/engine/types.ts`, `src/engine/renderer.ts`, `src/effects/index.ts`, `src/useLumen.ts`, `src/components/DesktopLayout.tsx`, `src/components/phone/EffectChips.tsx`, `src/components/phone/PhoneLayout.tsx`, `scripts/smoke.mjs`

**Interfaces:**
- Consumes: `FluidHost` and `supportsFluid` (Tasks 2 and 3).
- Produces:
  - In `types.ts`:
    - `EffectDef.textures?: (g: Genome, gpu: GpuInfo) => Record<string, WebGLTexture>`: bound to texture units 1, 2, … with their sampler uniforms set; the effect declares the samplers in `frag`.
    - `EffectDef.stirs?: boolean`: dragging the main view stirs instead of panning.
    - `GpuInfo.fluid: FluidHost | null`.
  - `Renderer.fluid: FluidHost | null`: created when `supportsFluid(gl)`, with `longEdge` 512.
  - The test hook gains `liveHost(): FluidHost | null`, returning `getRenderer()?.fluid`, the host the app itself drives.
  - `fluid: EffectDef` in `src/effects/fluid.ts`: id `"fluid"`, name `"Fluid Lab"`, blurb `"Stir thick and thin fluids"`, `stirs: true`. Parameters:

    | key | kind | label | range | default | notes |
    | --- | --- | --- | --- | --- | --- |
    | thickness | range | Thickness | 0–1 | 0.3 | |
    | blobSize | range | Blob size | 1–10 | 3 | |
    | softness | range | Softness | 0–1 | 0.35 | |
    | contrast | range | Contrast | 0.3–3 | 1.2 | |
    | brush | range | Brush size | 0.01–0.2 | 0.05 | nav |
    | stir | text | Stir | | `""` | nav |

    - `nav.hint`: `"Drag to stir · scroll to change the brush"`.
    - `nav.zoom: (p, f) => ({ brush: clamp(p.brush * f, 0.01, 0.2) })`.
    - `textures: (g, gpu) => (gpu.fluid ? { uFlow: gpu.fluid.flow } : {})`.
  - Blob shader: `src = bilinear(uFlow, fragUv())`; `p = (src − 0.5) · vec2(uRes.x / uRes.y, 1)`; `h = fbm(p · u_blobSize + seedOff(), 5) · 1.4 + 0.5`; `w = mix(0.02, 0.5, u_softness)`; `t = (smoothstep(0.5 − w, 0.5 + w, h) − 0.5) · u_contrast + 0.5`; color `grad(clamp(t, 0, 1))`.
  - `index.ts`: add `fluid` to `EFFECT_LIST` after `streaks` (key 6); `startPalette.fluid = 1` (Lagoon).
  - `useLumen` returns `effects: EffectDef[]`, which is `EFFECT_LIST.filter((e) => !e.stirs || getRenderer()?.fluid)`. It lives here, not in `effects/index.ts`, because `scheduler.ts` imports `effects/index.ts`, so importing `getRenderer` there would be circular. If the session's effect isn't visible, `useLumen` switches to the first effect on mount.
  - `DesktopLayout` builds its tabs and number keys from `lumen.effects`. `EffectChips` takes an `effects` prop, which `PhoneLayout` passes from `lumen.effects`.
  - The desktop DOM gains a sixth tab by design. Run `node scripts/desktop-baseline.mjs compare` before Step 3 (it must pass), then `save` after Step 4, once the only DOM difference is the new tab.

- [ ] **Step 1: Write the failing checks.**
  - In `scripts/smoke.mjs`, extend the effect loop to `"fluid"` on key 6: it renders a non-blank image and shows 12 mutations.
  - In `scripts/fluid-tests.mjs`, add `Fluid Lab renders blobs through the identity map`: a Fluid Lab genome with `stir: ""` renders a non-blank center image, and the same genome with the `stir` parameter deleted renders identical pixels (Review Focus 5).
- [ ] **Step 2: Run** `npm run build:web && npm run smoke` and `npm run test:fluid`. Expected: the new checks FAIL (there's no key 6).
- [ ] **Step 3: Implement** the types, the renderer binding (reset the active texture unit to 0 after drawing), `src/effects/fluid.ts`, the registration, and the visible-effect filter.
- [ ] **Step 4: Run** `npm run build`, `npm run build:web`, `npm run smoke`, `npm run test:phone` and `npm run test:fluid`. Expected: all pass, including all five existing effects in the smoke test and the phone layout with six chips.
- [ ] **Step 5: Commit** with the message "Add Fluid Lab with gradient blobs".

### Task 5: Stirring in the UI

**Files:**
- Modify: `src/components/GenomeCanvas.tsx`, `src/components/MainImage.tsx`, `src/components/Stage.tsx`, `src/components/phone/PhoneLayout.tsx`, `src/useLumen.ts`, `src/components/DesktopLayout.tsx`, `src/components/phone/MoreSheet.tsx`, `src/styles.css`, `scripts/fluid-tests.mjs`, `scripts/smoke.mjs`, `README.md`, `HANDOFF.md`, `CLAUDE.md`, `docs/fluid-lab.md`

**Interfaces:**
- Consumes: `FluidHost` (Task 3), `EffectDef.stirs`, `Renderer.fluid` and `lumen.effects` (Task 4).
- Produces:
  - `GenomeCanvas` prop `version?: number`: any change redraws.
  - `MainImage` prop `onStir?: (stir: string) => void`. `Stage` and `PhoneLayout` pass `lumen.stir`, so stirring works the same on the desktop and on phones.
  - `useLumen` gains `stir(s: string)` and `clearStir()`.
  - In `MainImage`, when `effect.stirs`:
    - A single-pointer drag on the center calls `beginStroke` / `movePointer` with uv `((cx − left) / width, 1 − (cy − top) / height)` and the genome's `brush`.
    - `pointerup`, `pointercancel` and `lostpointercapture` call `endStroke()` and pass a non-null result to `onStir`. So does a change of effect or an unmount during a stroke.
    - A second pointer is ignored, and the wheel goes through `nav.zoom`.
    - `MainImage` subscribes to `host.onChange` and bumps a `liveVersion` passed to its `GenomeCanvas`.
    - `MainImage` calls `host.setTarget(stir, thickness, aspect)` whenever those change. It reads the aspect from its own size, `clientWidth / clientHeight`.
    - While `host.full`, the nav hint shows `"Stir log full · Clear stir to start over"` and does not fade.
  - `lumen.stir(s)` dispatches `{ type: "set", genome }` with the new `stir` and **no merge key**, so each stroke is its own undo step. `lumen.clearStir()` sets `stir` to `""`.
  - When `effect.stirs`, a **Clear stir** button appears in `DesktopLayout`'s mutation actions and in the phone `MoreSheet`. It's disabled when `stir` is already empty.

- [ ] **Step 1: Write the failing UI tests** in `scripts/fluid-tests.mjs`. Drive the real app with key 6 and mouse drags across the center, and wait on `__lumenTest.liveHost().busy` rather than fixed delays.
  - `dragging stirs`: the center image changes, `genomes.fluid.params.stir` in the saved session is non-empty, and Undo is enabled.
  - `undo restores the pre-stroke picture exactly`: center pixels before a stroke equal those after Ctrl+Z, once idle.
  - `a reload replays the stir identically`: after a stroke settles, the center pixels before and after `page.reload()` are identical, once idle.
  - `a lost pointer still commits the stroke` (Review Focus 3): mid-drag, dispatch `pointercancel` on `.center`; the stroke is committed. Then press `1` mid-drag on a second stroke; switching back to Fluid Lab shows that stroke committed too.
  - `Clear stir starts over`: after clicking it, `stir` is `""` and the center matches the unstirred picture.
  - `the wheel sets the brush`: a wheel-up over the center increases the Brush size readout.
  - `a full log says so` (Review Focus 2): with a session whose stir holds `MAX_STROKE_TICKS` points, the hint reads "Stir log full · Clear stir to start over", and a drag leaves `stir` unchanged.

  - `on a phone, a one-finger drag stirs`: in the phone layout at 390 × 844 with touch, tap the Fluid chip, then a CDP touch drag across `.phone-main` makes `stir` non-empty, and the tile pager doesn't change page.

  In `scripts/smoke.mjs`, add one light check: in Fluid Lab, a drag changes the center image.
- [ ] **Step 2: Run** `npm run build:web && npm run test:fluid`. Expected: the 8 UI tests FAIL.
- [ ] **Step 3: Implement** the GenomeCanvas, MainImage, useLumen, DesktopLayout and MoreSheet changes, and the hint style.
- [ ] **Step 4: Run** `npm run test`, `npm run build`, `npm run build:web`, `npm run test:fluid`, `npm run test:phone` and `npm run smoke`. Expected: all pass.
- [ ] **Step 5: Update the docs.**
  - `README.md`: an effects-table row for key 6, Fluid Lab, plus a Controls line: "Fluid Lab: drag to stir, scroll to change the brush; each stroke is one undo step."
  - `HANDOFF.md`: Fluid Lab phase 1 under "Added", and the new tests under "Verified".
  - `docs/fluid-lab.md`: status line "Phase 1 built".
  - `CLAUDE.md`: one line on stirring effects (`EffectDef.stirs` and `textures`, `FluidHost` owning the live simulation, the `#test` hook).
- [ ] **Step 6: Commit** with the message "Stir Fluid Lab by dragging, with undo per stroke".
