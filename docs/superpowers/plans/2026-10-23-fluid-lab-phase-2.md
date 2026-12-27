# Fluid Lab Phase 2: Non-Newtonian Dials Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make Fluid Lab's fluid non-Newtonian. Add the four dials Stir response, Memory, Yield and Springiness, and six material buttons (Water, Honey, Ketchup, Oobleck, Toothpaste, Slime) that set all five dials. Retune Thickness so its whole range does something.

**Architecture:** The simulator computes a per-cell viscosity each tick from the shear rate, a structure field λ and the yield term, and feeds it to variable-coefficient diffusion and the drag. An elastic displacement field e adds a spring force. Both new fields are advected with the fluid and kept in snapshots.

A material with the four new dials at 0 takes phase 1's uniform-viscosity path unchanged. So Water and Honey cost what they did, and a near-zero dial gives nearly the same result as zero.

The host keys timelines and snapshots on the whole material instead of one viscosity.

**Tech Stack:** TypeScript, WebGL2 (float render targets, texelFetch), React 18, Vitest, Playwright-core headless Edge (`scripts/fluid-tests.mjs`).

**Spec:** `docs/fluid-lab.md`, sections Physics, Materials, Testing (materials) and Phases item 2.

## Global Constraints

> **Superseded by Task 2 (2026-10-23):**
> - The starting constants and the materials table below were retuned. Read the final values from `docs/fluid-lab.md` (Physics, Materials) and `src/effects/materials.ts`, never from this section. They are γ₀ = 0.3, ν₀ = 1e-4 + 0.05t², τ_y = 0.5y⁴, G = 8k², and a pressure warm start that decays by κ = 0.97.
> - Material behaviour tests run on a 512 grid; the 128 grid is only for physics unit tests.

- One tick = 1/60 s of fluid time, independent of frame rate. Main grid 512 on the long edge; tests use 128 (sim) and 64 (host).
- Units: the long edge is 1; time is in seconds.
- Shear rate γ̇ = √(2 D:D), with D = ½(∇u + ∇uᵀ). In 2D that is γ̇ = √(2u_x² + 2v_y² + (u_y + v_x)²), with derivatives by central differences in long-edge units. Use max(γ̇, ε) with ε = 10⁻³ s⁻¹ wherever γ̇ divides.
- Stir response s ∈ [−1, 1]:
  - n = 2^(1.5 s);
  - ν = ν₀ · (max(γ̇, ε) / γ₀)^(n−1), with γ₀ = 10 s⁻¹;
  - clamped to [ν₀/100, ν₀·100].
- Memory m ∈ [0, 1]:
  - λ ∈ [0, 1] obeys dλ/dt = (1 − λ)/T_r − λ·γ̇/γ_b, with T_r = 0.2 + 10m s and γ_b = 20 s⁻¹;
  - λ is advected with the fluid and starts at 1 on reset;
  - viscosity factor 1 − 0.85·min(1, 10m)·(1 − λ), so Memory 0 is exactly Newtonian (see the Ruling in Task 1).
- Yield y ∈ [0, 1]: ν += τ_y·(1 − e^(−M·max(γ̇, ε))) / max(γ̇, ε), with τ_y = 0.5y and M = 100: about M·τ_y at rest (Papanastasiou's limit), not 0.
- After all terms, ν is clamped to at most 1.
- Springiness k ∈ [0, 1]:
  - e obeys de/dt = u − e/T_p, with T_p = 2 s;
  - force −G·e, with G = 40k;
  - e is advected with the fluid and is 0 on reset;
  - the flow map is never relaxed.
- Tick order: forces (stir + spring) → shear rate, λ update, per-cell ν → implicit diffusion with per-cell ν (Jacobi, 20 iterations) → drag u ← u / (1 + D·ν(x)·Δt) with D = `DRAG` → pressure projection (Jacobi, 30, warm-started) → advect velocity, flow map, λ and e by the same velocity.
- **Newtonian fast path:** when Stir response, Memory, Yield and Springiness are all 0, `step()` runs exactly phase 1's passes with the uniform ν = ν₀(thickness). Same pass list, same uniforms, no λ or e work.
- Replays stay deterministic: every tick's inputs come from the decoded stir log and the genome. Snapshots copy every field `step()` reads: velocity, pressure, flow map, λ and e.
- Float fields are sampled with texelFetch-based bilinear interpolation; nothing depends on `OES_texture_float_linear`.
- The test hook exists only when `location.hash === "#test"`. Without `EXT_color_buffer_float`, Fluid Lab stays hidden and nothing errors.
- The five other effects render and behave exactly as before.
- Materials table (starting values, tuned in Task 2):

  | Material | Thickness | Stir response | Memory | Yield | Springiness |
  | --- | --- | --- | --- | --- | --- |
  | Water | 0.00 | 0.0 | 0.0 | 0.00 | 0.0 |
  | Honey | 0.85 | 0.0 | 0.0 | 0.00 | 0.0 |
  | Ketchup | 0.55 | −0.7 | 0.7 | 0.25 | 0.0 |
  | Oobleck | 0.40 | +0.9 | 0.1 | 0.00 | 0.0 |
  | Toothpaste | 0.70 | −0.4 | 0.0 | 0.80 | 0.0 |
  | Slime | 0.50 | −0.2 | 0.3 | 0.00 | 0.8 |

## Review Focus

1. **Extreme dials together** (Stir response ±1, Memory 1, Yield 1, Springiness 1) with violent flicks. Velocity, λ and e stay finite, and the flow map stays inside [0, 1]². Test in Task 1.
2. **Old sessions and presets** saved before phase 2, without the four new params. They load with the dials at 0, render without NaN, and their stir replays. Test in Task 3.
3. **Changing a material dial between strokes or mid-replay.** The host never restores a snapshot taken under a different material; the key includes all five dials. Test in Task 3.
4. **Jammed or yield-stress fluids come to rest.** After a stroke in Oobleck or Toothpaste, the velocity decays and the flow map stops changing within the 180-tick settle: no endless creep. Test in Task 2.
5. **A material button with locks and undo.** One press is one undo step and sets all five dials, even locked ones (locks only guard mutation). Mutation still respects the locks. Test in Task 4.

---

### Task 1: The material model in the simulator

**Files:**
- Modify: `src/engine/fluid.ts`, `src/engine/fluidShaders.ts`, `src/testHook.ts`, `scripts/fluid-tests.mjs`
- Modify: `src/engine/fluidHost.ts`, but only enough to call the new `step()` with a material built from its current viscosity. Task 3 rekeys the host.

**Interfaces:**
- Consumes: phase 1's `FluidSim`, `TICK`, `DRAG`, `viscosity`, `StirInput`.
- Produces:
  ```ts
  export interface Material { thickness: number; response: number; memory: number; yield: number; spring: number }
  export const WATER: Material; // all zero
  export function newtonian(m: Material): boolean; // response, memory, yield and spring all exactly 0
  export function materialKey(m: Material): string; // stable string from the five values, for equality and snapshot keys
  // FluidSim.step(m: Material, stir: StirInput | null): void   (was step(nu, stir))
  // FluidSim gains `readField(name: "velocity" | "lambda" | "elastic"): Float32Array` for tests
  // FluidSim gains `passCount: number`, the passes the last step() ran, for tests
  ```
  Each material value is sanitized in `step()`: non-finite → 0, then clamped to its range.

- [ ] **Step 1: Write the failing tests** in the simulator section of `scripts/fluid-tests.mjs` (128 × 128):
  - `Newtonian materials run phase 1's passes`:
    - `{ ...WATER, thickness: 0.85 }` steps with the same `passCount` as phase 1's pass list;
    - its flow after a scripted stroke is bit-identical to stepping the same sim with the old uniform path (keep a test-only `stepUniform(nu, stir)` or compare against a recorded hash taken before the change).
  - `a tiny dial is a tiny change`: response 0.001 vs 0 (and the same for memory, yield, spring) gives a flow within 1e-3 (max abs) of the Newtonian one after a stroke and settle.
  - `non-Newtonian replays are bit-identical`: all four dials at mid values, the same stroke twice from reset, Uint32 equal.
  - `snapshots keep λ and e`: stroke in Slime (memory 0.3, spring 0.8), snapshot mid-settle, run on and record, restore, run on again: bit-identical velocity, flow, λ and e.
  - `extreme dials stay finite` (Review Focus 1): response ±1, memory 1, yield 1, spring 1, violent flicks as in phase 1's flick test. Velocity, λ and e are finite, λ stays in [0, 1], and the flow map stays in [0, 1]².
  - `λ breaks down and rebuilds`: memory 0.7, a vigorous stroke lowers λ's mean under the brush below 0.8; after 10 s of idle ticks it's back above 0.95.
- [ ] **Step 2: Run** `npm run build:web && npm run test:fluid`. Expected: the new tests FAIL (the step signature or fields are missing). Phase 1's tests are updated only to pass `{ ...WATER, thickness }` where they passed ν.
- [ ] **Step 3: Implement.**
  - **New passes** in `fluidShaders.ts`:
    - `VISCOSITY`: per-cell ν (R32F) from velocity, λ and the material uniforms;
    - `LAMBDA`: the λ update (R32F);
    - `ELASTIC`: the e update (RG32F);
    - variable-coefficient `DIFFUSE_VAR`, with face α from the mean of the two cells' ν times Δt·n²;
    - `VISCOUS_DRAG_VAR`, reading ν per cell.
  - **The spring force joins `FORCE`**, as a sampler on e plus a `uG` uniform. With G = 0 it must compute exactly what it does now.
  - **λ and e** are advected by `ADVECT`, the same pass as the flow map.
  - **The Newtonian fast path** must not touch the new passes or fields.
- [ ] **Step 4: Run** `npm run build:web && npm run test:fluid`, then `npm test`. Expected: all pass, phase 1's tests included.
- [ ] **Step 5: Commit** "Add the non-Newtonian material model to the fluid simulator".

**Ruling carried in this task:** the spec says viscosity is multiplied by 0.15 + 0.85λ whatever Memory is set to. Taken literally, Memory 0 would still thin Water under every stroke, because λ always drops under shear. The plan uses 1 − 0.85·min(1, 10m)·(1 − λ) instead: it's the spec's factor at m ≥ 0.1 and exactly 1 at m = 0. Update the spec's Memory bullet to match.

### Task 2: Tune Thickness and the materials against measured behaviour

**Files:**
- Modify: `src/engine/fluid.ts` (`viscosity()` mapping and constants), `scripts/fluid-tests.mjs`, `docs/fluid-lab.md` (Physics bullets, Materials table)
- Create: `src/effects/materials.ts`, holding `MATERIALS: Record<"water" | "honey" | "ketchup" | "oobleck" | "toothpaste" | "slime", Material>` with the table above as starting values. Task 4 reads it.

**Interfaces:**
- Consumes: Task 1's `Material`, `FluidSim.step`.
- Produces: `MATERIALS`, plus the retuned `viscosity(thickness)`. It stays monotone, with `viscosity(0)` at 1e-4 or below.

- [ ] **Step 1: Write the failing tests**, scripted strokes on the 512 sim (the main view's grid; ruled in Task 2, since material behaviour depends on the grid) with the mean flow-map displacement measured after the 180-tick settle unless stated:
  - `Thickness works across its range`: at 512 on the long edge, displacement relative to Water is ≤ 0.85 at thickness 0.3, ≤ 0.6 at 0.6, and between 0.2 and 0.4 at 0.85, decreasing monotonically over 0, 0.15, …, 1. This replaces phase 1's "default 0.3 behaves like water".
  - `Ketchup thins when stirred fast`: the same path stroked fast (1.2 long edges per second) and slow (0.15). Ketchup's fast-to-slow displacement ratio exceeds Water's by at least 1.3×.
  - `Oobleck stiffens when stirred fast`: that ratio for Oobleck is below 0.7× Water's.
  - `Toothpaste needs a push`: a gentle stroke (0.1 long edges per second) moves less than 0.1× what Water moves on the same stroke; a strong one (1.5) moves more than 0.15× of Water's and at least 3× Toothpaste's own gentle ratio. (Ruled in Task 2: this was "more than 0.3×", which conflicts with how short the strong stroke is.)
  - `Slime springs back`: displacement at the stroke's end vs after the settle. Slime ends below 0.85 of its peak; Water ends above 0.95.
  - `jammed fluids come to rest` (Review Focus 4): in Oobleck and Toothpaste, the max velocity 180 ticks after the stroke is below 1% of its peak, and the flow map changes by less than 1e-4 over the last 30 ticks.
  - Keep `honey moves less than water` (> 1.5×) and `honey still moves` (≥ 1/8).
- [ ] **Step 2: Run** `npm run build:web && npm run test:fluid`. Expected: the material tests fail with the starting values (some may pass; note which).
- [ ] **Step 3: Tune, in this order.**
  1. The `viscosity()` mapping for the Thickness targets. It may become any monotone function, for example a polynomial in t or a different exponent range. Keep `DRAG` unless the mapping can't reach the targets.
  2. The physics constants within the spec's forms (γ₀, γ_b, M, G and T_p may move; say why).
  3. The materials table values.

  Record every final value and the measured ratios in the commit message body and in `docs/fluid-lab.md`. A test threshold may be loosened only with a ledgered ruling saying why the behaviour still reads as that material.
- [ ] **Step 4: Run** the full `npm run test:fluid` three times in a row, plus `npm test`. Expected: all pass every time.
- [ ] **Step 5: Commit** "Tune Thickness and the six materials against measured behaviour".

### Task 3: Materials in the host and the effect

**Files:**
- Modify: `src/engine/fluidHost.ts`, `src/effects/fluid.ts`, `src/components/MainImage.tsx`, `src/testHook.ts`, `scripts/fluid-tests.mjs`

**Interfaces:**
- Consumes: `Material`, `materialKey`, `newtonian` (Task 1).
- Produces:
  - `FluidHost.setTarget(stir: string, material: Material, aspect: number)`, replacing `thickness`. Plans and snapshots hold `materialKey(material)` where they held `nu`.
  - `materialOf(params: ParamValues): Material` in `src/effects/fluid.ts`. A missing or non-finite value is 0; thickness defaults as now.
  - Fluid Lab params, in this panel order: Thickness, Stir response (`response`, −1 to 1, default 0), Memory (`memory`, 0 to 1, default 0), Yield (`yield`, 0 to 1, default 0), Springiness (`spring`, 0 to 1, default 0), then Blob size, Softness, Contrast and Brush size, as now.
    - The four new params are mutable and lockable range params.
    - They're uploaded as uniforms like any param, but the blob shader doesn't use them.
  - `MainImage` passes `materialOf(genome.params)` and re-targets only when `materialKey`, the stir or the aspect changes.
- [ ] **Step 1: Write the failing tests:**
  - `a dial change re-simulates in that material`: stroke in Water, then set Stir response 0.9 through the panel. The live host's plan key equals `materialKey` of the new params, the flow differs from Water's, and the flow matches a fresh host replaying the same stir at that material (the in-page drift tolerance from phase 1).
  - `snapshots never cross materials` (Review Focus 3): two strokes in Slime, then switch to Oobleck and back to Slime. Coming back restores a Slime snapshot (restore count +1, fewer ticks than a full replay); while in Oobleck, no Slime snapshot was restored (restore count unchanged, a full replay ran).
  - `old sessions load as Newtonian` (Review Focus 2): a `lumen.session` saved by phase 1, a Fluid Lab genome with `thickness` and `stir` but none of the four keys, loads with the four dials at 0. The panel shows them at 0, the stir replays, and there's no NaN or console error.
- [ ] **Step 2: Run** `npm run build:web && npm run test:fluid`. Expected: the 3 new tests fail.
- [ ] **Step 3: Implement.** Keep the host's "never call setTarget mid-stroke" and "early return when nothing changed" behaviour from phase 1.
- [ ] **Step 4: Run** `npm test`, `npm run build`, `npm run build:web`, `npm run test:fluid`, `npm run test:phone` and `npm run smoke`. Expected: all pass.
- [ ] **Step 5: Commit** "Drive the fluid from the material dials".

### Task 4: Material buttons, desktop and phone

**Files:**
- Create: `src/components/MaterialPicker.tsx`
- Modify: `src/components/DesktopLayout.tsx` (the picker above the `ParamPanel` when `effect.stirs`), `src/components/phone/MoreSheet.tsx` (a "Material" section when `effect.stirs`), `src/useLumen.ts`, `src/styles.css`, `src/components/phone/phone.css`, `scripts/fluid-tests.mjs`, `scripts/smoke.mjs`, `README.md`, `HANDOFF.md`, `CLAUDE.md`, `docs/fluid-lab.md`
- Note: the phone UI has no parameter sliders, so on phones the material buttons are the only fluid control.

**Interfaces:**
- Consumes: `MATERIALS` (Task 2), `materialOf` (Task 3).
- Produces:
  - `useLumen.setMaterial(name: keyof typeof MATERIALS)`: one `set` dispatch with all five dials and **no merge key**, so each press is one undo step. It ignores locks.
  - `nearestMaterial(m: Material): { name: string; exact: boolean }`, in `src/effects/materials.ts`. It picks the nearest material by Euclidean distance over the five dials, with Stir response divided by 2 so every axis spans 1. `exact` means the distance is at most 0.02.
  - `MaterialPicker`: six buttons labelled Water, Honey, Ketchup, Oobleck, Toothpaste and Slime.
    - The nearest material's button is marked `aria-pressed`.
    - When it isn't exact, a caption reads "Closest: Ketchup" (the nearest name).
    - The caption is empty when exact.
- [ ] **Step 1: Write the failing tests:**
  - `material buttons set the dials`: clicking Ketchup sets the five params to the table's values, Undo restores the previous values in one step, and the Ketchup button is pressed.
  - `the panel names the closest material`: nudging Stir response a little away from Ketchup shows "Closest: Ketchup".
  - `buttons ignore locks, mutation doesn't` (Review Focus 5): lock Thickness, click Honey, and Thickness becomes 0.85. Then Mutate again: no ring tile changes Thickness.
  - `on a phone, the More sheet sets the material`: phone layout, Fluid chip, More, Oobleck. The session's dials equal Oobleck's.
  - In `scripts/smoke.mjs`, add a light check: in Fluid Lab, the Honey button sets Thickness to Honey's value.
- [ ] **Step 2: Run** `npm run build:web && npm run test:fluid && npm run smoke`. Expected: the new checks fail.
- [ ] **Step 3: Implement**, following the existing segmented-button and section styles (`.seg`, `section-head`).
- [ ] **Step 4: Run** `npm test`, `npm run build`, `npm run build:web`, `npm run test:fluid`, `npm run test:phone`, `npm run smoke` and `node scripts/desktop-baseline.mjs compare`. Expected: all pass. The baseline's default effect isn't Fluid Lab, so it must be unchanged.
- [ ] **Step 5: Update the docs.**
  - `README.md`: the Fluid Lab row and Controls mention the materials and dials.
  - `HANDOFF.md`: phase 2 under Added, the new tests under Verified, and the test counts.
  - `docs/fluid-lab.md`: status "Phases 1–2 built", with the final tuned values in Physics and Materials.
  - `CLAUDE.md`: one line on the material model (`Material`, the Newtonian fast path, per-material snapshot keys).
- [ ] **Step 6: Commit** "Add the six material buttons".

## Files

| Path | Responsibility |
| --- | --- |
| `src/engine/fluid.ts` | `Material`, the per-cell viscosity step, λ and e fields, the Newtonian fast path |
| `src/engine/fluidShaders.ts` | New passes: viscosity, λ, elastic, variable diffusion and drag; the spring force in FORCE |
| `src/engine/fluidHost.ts` | Timelines and snapshots keyed by `materialKey` |
| `src/effects/materials.ts` (new) | `MATERIALS`, `nearestMaterial` |
| `src/effects/fluid.ts` | The four new params, `materialOf` |
| `src/components/MaterialPicker.tsx` (new) | The six buttons and the "Closest" caption |
| `src/components/MainImage.tsx` | Targets the host with the material |
| `src/components/DesktopLayout.tsx`, `src/components/phone/MoreSheet.tsx` | Where the picker shows |
| `src/useLumen.ts` | `setMaterial` |
| `src/testHook.ts`, `scripts/fluid-tests.mjs`, `scripts/smoke.mjs` | Tests |
| `README.md`, `HANDOFF.md`, `CLAUDE.md`, `docs/fluid-lab.md` | Docs |
