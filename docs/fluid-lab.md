# Fluid Lab: design spec

Status: Phases 1–2 built (2026-10-22, 2026-10-23). The design was approved in conversation on
2026-10-21; the Speaker (phases 6–9) was designed on 2026-10-22 and awaits review.

## Goal

A non-Newtonian fluid you stir with the mouse. Oobleck stiffens when stirred fast;
ketchup gets runny. The fluid can carry its own gradient-colored blobs or the current
look of any other effect, which makes it a filter as well as an effect. The result is
a still image that saves and exports like everything else, plus an optional live
"keep flowing" mode.

Decided with Pat:

- The fluid acts on its own dye and on any effect's look (photos come later, through
  the roadmap's "Open image" feature, as one more dye source).
- The end product is a still image, plus a Keep flowing toggle. Motion export is a
  later project.
- The ring replays your exact stir in 12 fluid variations.
- Other effects reach the fluid both through a **Stir it** button and through Fluid
  Lab's **Dye** picker.
- Approach: a **flow map** (below), so stirred effects stay crisp at 8K.
- Six materials in version 1, including Toothpaste and Slime.
- (Added 2026-10-22) A **Speaker**, like oobleck on plastic over a subwoofer: sound
  shakes the fluid into ring and Chladni patterns. Driven by tone dials or real audio
  (music files or the microphone, switchable); played in held bursts or a Live mode
  (switchable); on a Round or Square plate (switchable). It moves the dye onto the
  pattern's still lines, stirs swirls around them, and shows the surface bouncing as
  ripples. See [The Speaker](#the-speaker) (phases 6–9).

## What you see and do

Fluid Lab is the sixth effect, on key 6.

- **Drag the main image to stir.** The fluid moves live under the pointer and settles
  when you stop. Each stroke is one undo step. The mouse wheel sets the brush size.
- **Material buttons**: Water, Honey, Ketchup, Oobleck, Toothpaste, Slime. A button sets
  the five dials below; the panel shows which material the current dials are closest to.
- **Dials** (mutable, lockable like any parameter):
  - **Thickness**: how sluggish the fluid is overall.
  - **Stir response**: from thins when stirred (−1) through ordinary (0) to stiffens
    when stirred (+1).
  - **Memory**: how long stirring keeps the fluid changed before it recovers.
  - **Yield**: how hard you must push before it moves at all.
  - **Springiness**: how much it bounces back toward where it was.
- **Brush size**: recorded with each stroke. Not mutated.
- **Dye**: Gradient blobs (with Blob size, Softness and Contrast dials), or the current
  look of Gradient Lab, Spheroid Forge, Texture Forge, Fractal Forge or Signal Rain.
- **Keep flowing** (toggle) with **Drift**: slow currents keep the fluid moving after you
  stop. A still captures the frame on screen.
- **Clear stir**: starts over with the same dye and material.
- On every other effect, a **Stir it** button on the main image switches to Fluid Lab
  with that effect's current look as the dye.
- **The ring** replays your stir with 12 variations of the dials, plus the blob dials
  and the gradient when the dye is gradient blobs. Gentle tiles stay near your fluid,
  wild ones stray. The stir, the brush and the dye source are never mutated; an effect
  used as dye keeps its own colors. Clicking a tile adopts it as usual; ★ and ⬇
  work too.
- **Save and export** as everywhere else: Library, ★, and PNG up to 8K. A stirred
  effect is re-rendered at full resolution through the flow, so it stays sharp.

Not in version 1: photos, animation export, and anything beyond the six materials.

### Materials

Dial values (`effects/materials.ts`), tuned in phase 2 against the measured behaviours
under Testing on the main view's 512-cell grid:

| Material | Thickness | Stir response | Memory | Yield | Springiness |
| --- | --- | --- | --- | --- | --- |
| Water | 0.00 | 0.0 | 0.0 | 0.00 | 0.0 |
| Honey | 0.85 | 0.0 | 0.0 | 0.00 | 0.0 |
| Ketchup | 0.55 | −0.7 | 0.7 | 0.35 | 0.0 |
| Oobleck | 0.60 | +1.0 | 0.0 | 0.32 | 0.0 |
| Toothpaste | 0.30 | −1.0 | 0.0 | 0.60 | 0.0 |
| Slime | 0.30 | −0.2 | 0.3 | 0.00 | 0.4 |

The starting values were Ketchup 0.55, −0.7, 0.7, 0.25, 0; Oobleck 0.40, +0.9, 0.1, 0, 0;
Toothpaste 0.70, −0.4, 0, 0.80, 0; and Slime 0.50, −0.2, 0.3, 0, 0.8. They changed with the
retuned dial mappings (Physics), and:

- **Ketchup**'s yield rose from 0.25 to 0.35. That holds slow strokes back more, so its ratio
  at 512 cells rises from 1.40× to 1.51× Water's. Its dials now mean ν₀ = 0.015 and τ_y = 0.0075.
- **Oobleck** gained a small yield (τ_y = 0.005): shear thickening alone thins it as it
  slows, so it coasted on and never came to rest. Its Memory went to 0, since breaking the
  structure down can only thin it, under the very strokes that should stiffen it.
- **Toothpaste**'s yield (τ_y = 0.065) holds it under a gentle stroke and stops it after a
  strong one. Its thickness barely matters next to the yield.
- **Slime**'s springiness was lowered so it still flows before it springs back.

Measured at 512 cells, after a stroke along the same path and the 3 s settle:

| Behaviour | Measured | Target |
| --- | --- | --- |
| Ketchup's fast-to-slow displacement ratio | 1.51× Water's (1.02 against 0.68) | ≥ 1.3× |
| Oobleck's fast-to-slow displacement ratio | 0.63× Water's (0.43) | < 0.7× |
| Toothpaste against Water, gentle stroke | 0.054 | < 0.1 |
| Toothpaste against Water, strong stroke | 0.199, 3.7× its gentle | > 0.15 and ≥ 3× its gentle |
| Slime's final displacement over its peak | 0.34 | < 0.85 |
| Water's final displacement over its peak | 1.00 | > 0.95 |
| Oobleck at rest after the settle | speed 1.6·10⁻⁴ of the stroke's end; flow map still to 1.5·10⁻⁵ | < 1%; < 10⁻⁴ |
| Toothpaste at rest after the settle | speed 5.6·10⁻⁵ of the stroke's end; flow map still to 6.5·10⁻⁵ | < 1%; < 10⁻⁴ |
| Each new dial at 0.05 (thickness 0.4), against Newtonian | 0.97–1.01 | within ±15% |

The strokes are: fast 1.2 and slow 0.15 long edges per second; gentle 0.1 and strong 1.5.

On a medium stroke at 512 cells, against Water: Honey 0.30, Ketchup 0.36, Oobleck 0.10,
Toothpaste 0.13, Slime 0.06 (0.18 at its peak). The same dials behave quite differently on the
ring tiles' 128 cells (see Errors and limits).

## How it works

### The flow map

The simulation does not move pixels. Alongside the velocity it carries a **flow map**:
for every point, where the fluid there came from. The picture is the dye looked up
through that map. Because the map is smooth, it can be stretched to any resolution,
while the dye itself is recomputed at full resolution.

### Physics

Incompressible 2D flow in a closed box (free-slip walls), with a viscosity that varies
per point. Units: the long edge of the image is 1; time is in seconds.

- Shear rate γ̇ = √(2 D:D), where D = ½(∇u + ∇uᵀ). Where a formula divides by γ̇, it
  uses max(γ̇, ε) with ε = 10⁻³ s⁻¹.
- **Thickness** t sets the base viscosity ν₀ = 10⁻⁴ + 0.05·t².
  - After the same medium stroke at 512 cells, the displacement relative to Water's falls
    almost linearly: 0.83 at t = 0.15, 0.71 at 0.3, 0.59 at 0.45, 0.47 at 0.6, 0.36 at 0.75,
    0.30 at 0.85, 0.27 at 0.9 and 0.23 at 1.
  - Honey (0.85) keeps phase 1's ν₀ ≈ 0.036.
  - The spec's starting 10^(−4 + 3t) did little below t = 0.5 (0.90 of Water's displacement at 0.3).
- **Drag**: right after the viscous diffusion, each tick also applies
  u ← u / (1 + D·ν·Δt) with D = 18 (`DRAG` in `engine/fluid.ts`), using the local ν.
  Water loses almost none of its speed per tick, Honey (t = 0.85) about 1% and t = 1
  about 1.5%. After the same medium stroke and the settle, Water has carried dye about
  5.2× as far as Honey at 128 cells and 3.3× at 512: Honey is slower and smoother but
  still flows. (Phase 1 started at D = 1700, which left Honey inert at 152×.) Twenty
  Jacobi sweeps only smooth locally: with α = ν·Δt/Δx² near 10 at 128 cells and 155 at
  512, they barely damp large-scale motion, so without the drag Water and Honey stir
  almost identically at 512 cells (displacement ratio about 1.2).
- **Stir response** s sets a power-law exponent n = 2^(1.5 s):
  ν = ν₀ · (max(γ̇, ε) / γ₀)^(n−1), with γ₀ = 0.3 s⁻¹, clamped to [ν₀/100, ν₀·100] and
  to an overall maximum of 1. Very stiff regions (jammed oobleck) behave as nearly
  rigid.
  - Under the brush, strokes shear the fluid at about 0.5–8 s⁻¹ at 512 cells (slow strokes
    have a median of 1.3, fast ones 2.7).
  - The spec's starting γ₀ = 10 s⁻¹ therefore put nearly every cell below γ₀, and Oobleck came
    out thinner than ν₀ and Ketchup thicker.
  - γ₀ = 0.3 s⁻¹ was chosen by sweep. Strokes shear above γ₀, so under them Oobleck is
    thicker than ν₀ and Ketchup thinner.
- **Memory** m: a structure field λ ∈ [0, 1] moves with the fluid and obeys
  dλ/dt = (1 − λ)/T_r − λ·γ̇/γ_b, with T_r = 0.2 + 10m seconds and γ_b = 20 s⁻¹.
  The stir-response viscosity is multiplied by 1 − 0.85·min(1, 10m)·(1 − λ) before the
  yield term is added, so stirring breaks the structure down and rest rebuilds it. From
  m = 0.1 up that is 0.15 + 0.85λ; at m = 0 it is exactly 1, so Memory 0 is Newtonian
  (0.15 + 0.85λ whatever m is would thin Water under every stroke, since λ always drops
  under shear). Gaps between strokes are capped at 180 ticks (3 s) while T_r reaches 10.2 s, so
  Memory recovers only partly between strokes (Ketchup at most about 34% of its deficit).
- **Yield** y (Bingham plastic, Papanastasiou form): ν += τ_y (1 − e^(−M·max(γ̇, ε))) / max(γ̇, ε),
  with τ_y = 0.5y⁴ and M = 100. Both use max(γ̇, ε), so at rest the term is about M·τ_y
  (Papanastasiou's limit) rather than 0, and a resting yield-stress fluid keeps its stiffness.
  - The fourth power keeps the dial gradual near 0. Under the spec's starting τ_y = 0.5y, Yield
    0.05 already left the fluid jammed (0.04 of the Newtonian displacement).
  - τ_y is 3·10⁻⁶ at y = 0.05, 0.005 at 0.32 (Oobleck) and 0.065 at 0.6 (Toothpaste).
  - From 0.7 up, even a strong stroke moves the fluid at most 0.14 as far as Water (512 cells).
- **Springiness** k: an elastic displacement field e moves with the fluid and obeys
  de/dt = u − e/T_p with T_p = 2 s; it pushes back with force −G·e, G = 8k². The flow
  map itself is never relaxed, so the picture shows the true deformation.
  - The square keeps the dial gradual near 0.
  - G at k = 1 came down from the spec's starting 40. From G = 8 up, a medium stroke moves the
    fluid less than 5% as far as Water at any thickness, at 128 or 512 cells. Under 40k most of
    the dial was all but rigid, and Springiness 0.05 alone cut the displacement to 0.05 of the
    Newtonian.
- **Stirring** adds force, not velocity, so stiff materials resist the brush:
  f(x) = S · v_pointer · exp(−|x − p|² / r²), with r the brush radius and S = 4 (tuned
  in phase 1, down from a starting 30, so the fluid under a medium brush moves at about
  the pointer's speed; with D = 18, a medium stroke in Water carries dye about 1.2–1.4
  stroke lengths).
- **Drift** (Keep flowing): a slowly evolving curl-noise force with zero divergence,
  scaled by the Drift dial.

Each tick: add forces (stir, drift, spring) → compute γ̇ and λ → viscosity → implicit
viscous diffusion (Jacobi, 20 iterations) → pressure projection (Jacobi, 30 iterations
for the main view, 20 for ring tiles) → advect velocity, flow map, λ and e
(semi-Lagrangian).

The pressure solve's warm start decays: each tick starts from κ = 0.97 times the last
tick's pressure (`PRESSURE_KEEP` in `engine/fluid.ts`).
- Carried over in full, as in phase 1, its slowly converging large-scale part kept pushing
  fluid that the drag was stopping. Near-rigid fluid crept for seconds at 512 cells: under
  uniform ν = 1 the flow map still moved 1.5·10⁻⁴ over the settle's last 30 ticks, against
  2.5·10⁻⁷ now.
- The divergence left after projection mid-stroke is slightly lower: at most 1.32 s⁻¹ against
  1.47 for Water at 512 cells.
- κ ≤ 0.9 would raise it.

The simulation always steps at a **fixed 1/60 s of fluid time** per tick, whatever the
frame rate, so a replay of the same stir is identical on the same machine. Grid size:
512 cells on the long edge for the main view and export, 128 for ring tiles and
Library thumbnails, with the short edge matching the image's aspect ratio.

After the last stroke, the fluid settles for 3 s of fluid time; with Keep flowing on,
it runs for the recorded extra time instead.

### Rendering through the flow

Every effect computes its pixel position through `fragUv()` (via `aspectUv()`), so
`buildFragment(effect, { warped: true })` adds `uniform sampler2D uFlow;` and redefines
`fragUv()` to read the flow map, sampled bicubically. The effect then draws itself at
the stirred positions, at any resolution and tile by tile, with no full-size textures.
The non-warped source of every effect stays byte-identical to today.

Gradient blobs are Fluid Lab's own shader (soft fbm blobs colored by the gradient),
rendered through the same warped path. When the dye is another effect, the renderer
draws that effect's genome with its own uniforms (including Texture Forge's endless
zoom view) and binds the flow map.

Export replays the stir at the main view's 512-cell grid, then renders the PNG tile by
tile through the resulting map.

### Settings (the genome)

Fluid Lab's genome holds everything that defines a result:

- the five dials and the three blob dials (mutable);
- `brush`, `drift` and `flowing` (navigation-style: not mutated);
- `dye`: which source, and for an effect source the **complete genome of that effect**,
  stored as JSON in a hidden text parameter;
- `stir`: a hidden text parameter holding the strokes, each with its brush radius,
  strength and pointer positions per tick (image uv per axis, quantized to 1/4096,
  delta-encoded, base64), plus the extra Keep flowing time.

Stirring is capped at 3 minutes of stroke time (ticks with the pointer down) per
genome, which keeps a preset under about 200 KB. Past the cap, the app says the stir log is full and suggests Clear stir
or saving.

### Pieces

| Unit | Job | Depends on |
| --- | --- | --- |
| `engine/fluid.ts` | GPU fields, `step()`, stroke forces, flow-map texture, snapshots | WebGL2 float render targets |
| `engine/stir.ts` | Encode, decode and append stir logs | nothing |
| `engine/glsl.ts` | `warped` build option | — |
| `engine/renderer.ts` | Warped program cache; draw a genome through a flow map; capability check | `fluid.ts` |
| `engine/scheduler.ts` | Time-sliced replays for ring tiles and thumbnails; a flow cache keyed by (stir, dials, grid) | `fluid.ts` |
| `engine/material.ts` | `Material`, `sanitize`, `newtonian`, `materialKey`, the dial terms | — |
| `effects/materials.ts` | `MATERIALS`, `nearestMaterial`, `randomMaterial` | `material.ts` |
| `effects/fluid.ts` | The effect: parameters, `materialOf`, blob shader, stir-recording navigation | `stir.ts`, `material.ts` |
| `components/MainImage.tsx` | Drag records a stroke and drives the live simulation (desktop and phone); the Stir it button | — |

While you stir, the main view simulates live and keeps a snapshot of its fields at the
start of each stroke and every 300 idle ticks (at most 8, about 8 MB each at 512²), so
undoing a stroke resumes from the nearest snapshot instead of replaying from the start.
A replay steps 8 ticks in its first frame, then more while frames stay under 20 ms (up to
120) and half as many after one over 40 ms. Idle ticks on a fluid untouched since a reset
change nothing, so they are skipped: the gap before the first stroke, and an empty log's
settle.

## The Speaker

Designed with Pat on 2026-10-22. The real-world version: cornstarch and water on
plastic wrap over a speaker, where bass tones make it jump into patterns. Sand on a
vibrating plate gathers on the plate's still lines in the same way (Chladni figures).

### Speaker: what you see and do

A **Speaker** panel in Fluid Lab, under the fluid dials:

- **Source**: Tone, Music file or Microphone.
  - **Tone** has three dials: **Pitch** (low notes give big, simple patterns; high
    notes fine, busy ones), **Volume** (how hard it shakes) and **Pulse** (a steady hum,
    or beats from slow to fast).
  - **Music file**: open an audio file; it plays, its bass sets how hard the fluid
    shakes, and its strongest low note picks the pattern.
  - **Microphone**: the same, from whatever the room hears. The browser asks for
    permission once; if it's refused or there's no microphone, the option is disabled
    with a short note.
- **Plate**: **Round** (rings and petals, like a speaker cone: a disc inside the image,
  with calm fluid outside it) or **Square** (lines and crosses, like a Chladni plate,
  filling the image).
- **Mode**:
  - **Hold**: the sound plays into the fluid while you hold the Speaker button (or its
    key); let go and it settles. Each burst is one undo step.
  - **Live**: the sound keeps playing into the fluid until you switch it off; a save or
    export captures the frame on screen. A Live run is one undo step.
  - Switch freely between them, and keep stirring at any time: stir, buzz, stir again.
- **Ripples**: how strongly the bouncing surface shows as light and shadow; 0 hides it.

Every burst and Live run is recorded in the stir log, one sound sample per 1/60 s tick,
so a look made from a song replays, saves, mutates and exports at 8K without the song.
The ring replays your stirs and sounds with variations of the fluid, blob and Ripples
dials; what you played is never mutated, just as strokes aren't. Source, Plate, Mode
and the three tone dials are tools, like the brush: not mutated.

On the phone the Speaker button sits in the bottom bar, and Source, Plate, Mode and the
tone dials go in a Speaker section of the More sheet (the phone UI has no other
parameter panel).

Speaker time is capped at 3 minutes per genome, on top of the 3 minutes of stroke time.
Past the cap a "Speaker log full" hint appears, as the stir log's does.

### Speaker: how it works

**The pattern.** Each tick has a pattern index p (0–63) and a loudness A ∈ [0, 1].
Pattern p is a vibration shape φ(x) over the image, zero on its still lines:

- Square: Chladni shapes φ = cos(mπx)·cos(nπy) ± cos(nπx)·cos(mπy) over the image's uv,
  with the (m, n, ±) triples ordered by m² + n², so p steps from one cross to a fine
  lattice.
- Round: φ = J_m(z_{m,j}·r/R)·cos(mθ) on a disc of radius R (half the short edge)
  centred in the image, and φ = 0 outside it, with the (m, j) pairs ordered by the
  Bessel zero z_{m,j}, so p steps from one ring to many rings with petals.

**Tone.** Pitch picks p. A = Volume, or with Pulse > 0, Volume · ½(1 + sin(2π·b·t))
for b up to 8 beats per second.

**Real audio.** A Web Audio `AnalyserNode` measures every tick: the energy from 25 to
200 Hz, through a slow peak follower so quiet and loud tracks both fill the range,
gives A; the strongest bin in that band, on a log-frequency scale, gives p. Files are
decoded with `decodeAudioData` and play through the speakers; the microphone uses
`getUserMedia` and isn't played back. In Hold mode a file plays while held and resumes
from there on the next burst.

**Three effects per tick**, all scaled by A²:

1. **Drift (the dye gathers on the still lines).** Pushing incompressible fluid
   toward the lines would only raise its pressure, and the projection would remove the
   push. So the drift moves only the dye: the flow map is advected by u + w instead of
   u, with w = −κ·A²·∇(φ²). Like sand on a plate, the dye slides from the shaking parts
   to the still lines while the fluid itself doesn't compress. κ is tuned so a 3 s
   full-volume burst gathers most of the dye close to the lines.
2. **Swirls (acoustic streaming).** A divergence-free force f = σ·A²·∇⊥(φ²), with
   ∇⊥ = (−∂y, ∂x), added with the stirring force. It turns into rows of small
   whirlpools around the pattern and goes through the same solver as strokes, so
   Thickness slows it, and phase 2's Stir response makes oobleck stiffen and jam under
   the shaking. σ is tuned so water at full volume visibly circulates.
3. **Ripples (the surface bouncing).** A height field
   h(x, t) = E(t)·φ(x)·sin(2π·f_v·t), where E follows A through a 0.3 s smoothing and
   fades out after the sound stops, and f_v is a visible bounce rate of 2–6 Hz that
   rises with pitch: a real 20–200 Hz bounce would only blur at 60 frames a second.
   When the pattern changes, the old and new patterns crossfade over 0.2 s. h doesn't
   move the dye. The blob shader lights the dye with the normal from ∇h, scaled by the
   Ripples dial; at 0 the lighting is skipped, so the picture is exactly as without it.
   h is computed from the log, not simulated, so a replay gives the same frame.
   Because h is smooth, it's sampled bicubically for 8K export (phase 4 needs the same
   sampling for warped effects).

Tick order: forces (stir, swirls, spring, drift for Keep flowing) → viscosity →
diffusion → drag → projection → advect velocity, the flow map (by u + w) and the other
fields. The ripple height is evaluated at render time from the tick's E, p and t.

**The log, version 2.** `s2:` logs hold a sequence of events, each with its gap:
strokes as in `s1:`, and sounds. A sound records its plate, its mode, and per tick
A (8 bits) and p (6 bits), run-length coded so a steady tone stays tiny. A 3-minute
song is about 21 KB. `s1:` logs decode as `s2:` logs that hold only strokes.

**Live mode and Keep flowing** share one piece: the fluid runs on after the last event,
and the log records how long it ran, so a still captured from Live mode replays to
the same frame. Whichever phase comes first builds it.

### Speaker: pieces

| Unit | Job |
| --- | --- |
| `engine/speaker.ts` (new) | The pattern table (φ and ∇φ² for p on each plate), tone A and p per tick |
| `engine/audioIn.ts` (new) | File and microphone input, the analyser, the peak follower, A and p per tick |
| `engine/stir.ts` | The `s2:` format: events, sound samples, caps |
| `engine/fluid.ts` | Swirl force, drift in the flow-map advection |
| `engine/fluidHost.ts` | Sound events: recording, replay, Hold and Live, snapshots |
| `effects/fluid.ts` | Speaker and Ripples params; ripple lighting in the blob shader |
| `components/` | The Speaker panel, the Hold button and key, file open, the phone controls |

### Speaker: errors and limits

- **No microphone, or permission refused**: the Microphone option is disabled with a
  note. In the Windows app, WebView2 needs the microphone permission granted for the
  app's origin; verify on Windows.
- **A file that won't decode**: a message, and nothing is recorded.
- **The tab or app hidden**: the audio and the recording pause together, so the log
  holds only what actually played.
- **Export during Live mode**: the export holds the fluid, as it does for stirring, and
  Live resumes afterwards.
- **Phones**: sound events add to replay time like strokes; the real-phone measurement
  before a web deploy covers them.
- **Seen from above**: the fluid is 2D, so the ripples are shown as light and shadow,
  not as fingers rising out of the surface.

### Speaker: testing

- **Drift works**: after a full-volume tone burst, the mean φ² at the flow map's
  source positions falls clearly, on both plates.
- **Swirls**: Thickness slows them (Water's displacement exceeds Honey's).
- **Ripples**: E fades to zero after a burst; with Ripples at 0 the picture is
  byte-identical to the same stir without it.
- **Replays**: a burst replays identically within a session; a recorded music log
  replays with no audio present; `s1:` logs still open.
- **Mode switching**: Hold, Live, Hold again, with strokes between, is one undo step
  per event.
- **Failures**: a refused microphone, a corrupt audio file.
- **Nothing else changes**: with no sound, Fluid Lab renders exactly as in phase 1.

## Errors and limits

- **No float render targets.** If `EXT_color_buffer_float` is missing, the simulation
  uses half floats where possible; if they are missing too, Fluid Lab and the Stir it
  buttons are hidden, with no errors.
- **Context loss.** The fields are rebuilt by replaying the stir. (Not built yet: phase 1
  stops the simulation and leaves its picture frozen, like the other effects; see HANDOFF.)
- **Another computer, or another page load.** Fluids are chaotic, so a preset opened on
  a different GPU can come out slightly different. On the same machine a replay is normally
  bit-exact within a session (the GPU has drifted by up to 4e-6 in the flow map); after a
  reload it can differ in the last bit (measured in phase 1), so a few pixels may shift
  by a level. This is documented, not engineered
  around.
- **Long stirs.** The 3-minute cap bounds stroke time and preset size, not replay time:
  each stroke also adds its gap, up to 180 idle ticks.
- **Phase-1 looks changed.** A look saved under phase 1 replays visibly differently after
  phase 2 (the Thickness remap and the κ warm start), and an old preset's stored thumbnail no
  longer matches what it loads as. Phase 1 was never deployed.
- **Ring previews are approximate.** Tiles simulate on a coarser grid, so a tile's fine
  detail can shift slightly once adopted and re-simulated at the main grid. The shapes do not
  reliably match, even for Newtonian dials: Water carries dye 5.2× as far as Honey at 128
  cells and 3.3× at 512 (see the next item).
- **Material behaviour depends on the grid.** Twenty Jacobi sweeps of viscous diffusion
  under-converge at 512 cells. They damp brush-sized flow far less there than at 128, so
  strokes shear the fluid several times faster and a yield stress gives way sooner.
  - With the dials tuned at 512, the 128-cell ring tiles and Library thumbnails of phase 3 would misrepresent yield
    and thickness. At 128, Toothpaste's strong stroke moves 0.06 of Water's displacement
    (0.20 at 512), Oobleck's fast-to-slow ratio is 1.40× Water's (0.63×), and Water carries
    dye 5.2× as far as Honey (3.3×).
  - Phase 3 must either simulate tiles at the main grid or upgrade the viscous solver. A
    multigrid viscous solve is the likely fix.

## Testing

Measured, not eyeballed. Physics tests run in the browser build through a test hook
that exists only when the URL has `#test`.

- **Replays are exact.** Replaying the same stir twice in a session normally gives a
  bit-identical flow map; after a reload it is visually identical.
- **Materials behave like themselves.** A scripted stroke is run in each material and the
  fluid's displacement measured, on the main view's 512-cell grid except for the first two
  Honey checks:
  - Honey moves less than Water, and still moves. These two run at 128 cells (5.2× less
    far); the Thickness test at 512 gives the same picture (Honey 0.85 moves 0.299 of
    Water's, 3.3× less far).
  - Ketchup: the fast-to-slow stroke displacement ratio is clearly above Water's.
  - Oobleck: that ratio is clearly below Water's.
  - Toothpaste: a stroke below the yield moves (almost) nothing; a stronger one flows. A
    gentle stroke (0.1 long edges per second) moves under 0.1 of Water's displacement. A
    strong one (1.5) moves over 0.15 of Water's and at least 3× the gentle ratio: it lasts 16
    ticks, and most of Water's displacement after it is a coast that a yield stress cuts short.
  - Slime: after the stroke, displacement falls back partway; Water's does not.
- **Stirring doesn't damage the source.** With no stir, Fluid Lab carrying Texture
  Forge's look matches Texture Forge pixel for pixel. Stirred 8K exports show no seams
  at tile edges.
- **Nothing else changes.** The non-warped shader source of every existing effect is
  byte-identical to the previous commit, and all five effects render pixel-identical.
- **Speed on the RTX 4090:** live stirring at 60 fps or more; a ring regrow (12 replays
  of a 20-second stir) in under about 2 s with no UI freeze over 100 ms; an 8K export of
  a stirred fractal with no driver reset.
- **Smoke test additions:** key 6 renders; dragging stirs; Stir it carries Texture
  Forge's look over; a 1K export works; with float targets disabled, Fluid Lab hides
  cleanly.

Done means all of the above pass, and README and HANDOFF describe Fluid Lab.

## Phases

Each phase ends usable and tested, and gets its own implementation plan.

1. **Fluid core.** The simulator with Water and Honey, Fluid Lab with gradient blobs,
   live stirring, the stir log, replay, and undo per stroke.
2. **Non-Newtonian dials.** Stir response, Memory, Yield and Springiness, the material
   buttons, and tuning against the material tests.
3. **The ring.** Time-sliced replays, the flow cache, ★, presets and thumbnails.
4. **Stirring other effects.** The warped build, the Dye picker, the Stir it button,
   and crisp tiled 8K export.
5. **Keep flowing.** Drift, the fallbacks for missing float targets, and the docs.
6. **Tone speaker.** The Tone source, Hold mode, Round and Square plates, drift and
   swirls, the `s2:` log, and undo per burst. Best after phase 2, whose Stir response
   makes shaken oobleck jam.
7. **Ripples.** The ripple height, its lighting, and bicubic sampling for 8K export.
8. **Live mode.** Shares the run-on-and-capture machinery with Keep flowing (phase 5);
   whichever comes first builds it.
9. **Real audio.** Music files first, then the microphone, including the Windows app's
   microphone permission.

## Later

Photos as a dye source (with "Open image"); animation export; integrated-GPU
performance; color mixing on top of the flow map (the "hybrid" approach).
