# Animation: design spec

## Goal

Looks that move. Animation serves four uses, and Pat wants all of them: short loops to share,
footage for video work, live visuals on screen, and motion as part of exploring, where the
ring varies how a look moves as well as how it looks. That's four projects, built in order,
each with its own spec, plan and build:

1. **Motion** (this spec, in full): looks get motion, you play them in the app, every forge
   has motions of its own, and Animation Forge sets any dial of any look in motion.
2. **Video export**: MP4 and GIF, rendered frame by frame, up to 4K. Built: [video.md](video.md).
3. **Journeys**: clips that travel from look to look, or dive through Texture Forge's
   endless zoom.
4. **Sound and live**: a music file or the mic drives the motion; a full-screen live mode;
   exported clips carry the track.

Decided with Pat (2026-11-06), for part 1:

- **What moves: both** the dials (any dial can sway, cycle round, pulse or wander) and the
  pattern itself (each forge gets one or two motions built into its shader).
- **Where it lives: both.** Every forge can play, with its own motions and simple controls.
  The **Animation Forge** tab has full control over every dial's motion, and its ring varies
  only the motion.
- **Loop or run free, chosen in the UI**: each look has a Loop / Runs free switch.
- **Motion as dials** (approach 1): a forge's motions are ordinary dials, and Animation Forge
  holds a look as its source, as Layer Forge holds its layers. (Rejected: a motion block
  beside every look's dials, which the reducer, undo, the ring, the Library and pictures
  would all need new handling for; and keyframes, which belong to part 3.)

The rule that runs through all of it: **frame 0 is the look as you set it.** Paused at the
start, a look is exactly what it is today, and existing looks render identically.

## What you see and do

### In every forge

- **▶ Play / ❚❚ Pause** on the main image, bottom left; **P** toggles it. (Space already
  grows a fresh ring.) Play is one switch for the whole app: changing forges doesn't stop
  it. The app starts paused.
- **The time bar**: a thin bar along the bottom of the main image, shown while the look
  moves. It shows where the clock is in the loop ("2.4 / 8 s"); dragging it pauses and picks
  a frame. PNG export saves the frame on screen.
- **A Motion section** in the panel:
  - **Loop length**: 2 s to 5 min, default 8 s. The slider is finer at the short end.
  - **Loop / Runs free**.
  - **The forge's own motions**, one speed dial each, in cycles per loop; 0 is still and a
    negative speed runs backwards.

| Forge | Its motions |
| --- | --- |
| Gradient Lab | **Flow**: the bands travel. **Evolve**: the distortion changes. |
| Fractal Forge | **Color flow**: the colors run along the bands. **Orbit**: the Julia point circles (Julia mode only). |
| Spheroid Forge | **Float**: each orb drifts on a path of its own. **Light circles**: the light goes round. |
| Signal Rain | **Fall**: the streaks run, each column at its own speed. **Flicker**: dashes and halos flicker. |
| Texture Forge | **Evolve**: the noise boils like smoke. **Color flow**. **Dive**: an endless zoom into the center. |
| Fluid Lab | None yet: Keep flowing is phase 5 of `docs/fluid-lab.md`. |
| Layer Forge | None of its own: its layers play their own motion. |

- **Flow and Color flow appear only when the colors repeat** (Edges or Bands set to Repeat or
  Mirror). With Clamp, a whole cycle can't come back to where it started.
- **Nothing to play**: pressing Play on a look with no motion shows "Nothing moves yet: turn
  up a Motion dial, or right-click and Animate".

### Animation Forge

- **The 8th forge** (key 8, or 7 where Fluid Lab is hidden), after Layer Forge.
- **Bringing a look in**: **Animate** in the main image's right-click menu and in a Library
  card's ⋯ menu. It puts that look in Animation Forge, switches there and starts playing.
  Animation Forge's panel also offers each forge's current look, from the look row at the
  top. Any look works, Layer Forge looks included: their layers can slide, turn and fade.
- **Opening it fresh** shows an example: Texture Forge's default look with Rotation cycling
  once and Warp swaying twice per loop.
- **The panel**: the look's thumbnail and name; the Motion section (loop length, Loop / Runs
  free); then every dial of the look, grouped as in its own forge. Each dial shows its value,
  which you can edit in place (as in Layer Forge), and its motion:
  - **Shape**: Still, **Sway** (smoothly back and forth), **Cycle** (goes all the way round:
    only for angles, color phase and Gradient Lab's Offset), **Pulse** (a quick rise that
    eases back) or **Wander** (smooth and random-looking, but it repeats with the loop).
  - **Amount**, as a share of the dial's range. Cycle has no Amount or Offset: it always goes
    all the way round, starting from the dial as set.
  - **Speed**, in cycles per loop.
  - **Offset**, so dials can move out of step: two dials a quarter apart trace a circle.
  - **A lock**, which keeps that dial's motion out of the ring.

  A still dial is one line; giving it a shape opens its motion controls.
- **What can't move**: choices, dials that are whole numbers in the shader (counts such as
  Detail, Iterations, Power, Count, Columns, Posterize, Frequency), Fluid Lab's material and
  brush, colors, and the gradient. They're listed without a Shape.
- **Its ring varies only the motion**, playing or paused: which dials move, their shapes,
  amounts, speeds and offsets, and the look's own motion dials. The look's other dials never
  change in the ring. Randomize gives a fresh set of two to four moving dials.
- **Dragging the main image** pans the look, as in its own forge.
- **Animate on an Animation Forge look** opens it in Animation Forge rather than wrapping it
  twice. **A look this device can't open** is refused: "This look can't open on this
  device".

### The ring and Randomize while playing

- While playing, the ring's tiles play too.
- **A fresh ring while playing also varies the motion dials** (the forges' own speeds). While
  paused it leaves them alone: a still tile can't show motion, so the ring would show twelve
  tiles that look the same. (Animation Forge's ring is the exception: it's all motion.)
- Loop length and Loop / Runs free never change in the ring or with Randomize.
- In Layer Forge, a layer marked "Ring can change this layer" gets its own look's motion
  varied too, while playing.

### Phones

- **▶** joins the bottom bar, and the time bar runs under the main image.
- The Motion section is in the More sheet: loop length, Loop / Runs free and the forge's
  own motions.
- Animation Forge is on phones too, through its ring, without dials, as every forge is.
  Animate is in the More sheet.

### Saving and exporting

- Motion is part of the look: the session, the Library and Library files keep it.
- The play position isn't saved.
- Library thumbnails show frame 0. Cards don't play in part 1.
- PNG export saves the frame on screen, at any size, with its pictures drawn at that moment.

## How time works

### The clock

One clock, in seconds, for the whole app. Play runs it from where it is, with real time
(frames are dropped rather than slowing the motion); Pause holds it; the time bar sets it.
None of these are undo steps. Changing any motion is one undo step, like any dial.

### Speeds and cycles

A motion's speed **s** is in cycles per loop of length **L** (the look's Loop length). At
clock time **t** the loop's phase is **φ = (t mod L) / L**.

- **Loop**: the motion makes **n** whole cycles per loop: n = round(s), except that a
  non-zero speed never rounds to 0 (it becomes ±1). Its angle is θ = 2π·n·φ, so the frame
  at t = L is the frame at t = 0.
- **Runs free**: θ = 2π·s·t / L, with s as set. Motions with fractional speeds never line up
  again.

Switching between them doesn't make the motion jump in speed, only changes whether it repeats.
Phases are worked out on the CPU in double precision and uploaded already reduced, so nothing
loses precision after hours.

### Looks inside looks

A moving look can be a layer, a Texture Forge picture or Animation Forge's look. **The
outermost look's loop length and mode rule.** An inner look's motion keeps its speed in
seconds, s_inner / L_inner per second, and in Loop mode it's nudged to whole cycles of the
outer loop: n = round(s_inner · L_outer / L_inner), never 0 for a moving one. The whole clip
then loops seamlessly; inner motions may run slightly faster or slower to fit.

### Dial motions (Animation Forge)

A dial with base value **b**, range **R** (max − min), amount **A**, speed and offset **o**
(0–1) has the value

    b + A·R/2 · (w(θ + 2π·o) − w(2π·o))

where w is its shape, between −1 and 1. Subtracting w at the offset makes frame 0 the dial as
set. The value is held at the dial's ends (a dial that wraps goes round instead).

- **Sway**: w = sin.
- **Cycle**: the value is b + R·n·φ, wrapped into the dial's range (Runs free: b + R·s·t/L).
- **Pulse**: a quick rise to a peak a fifth of the way through each cycle, easing back to 0
  by its end, with no corner where cycles meet.
- **Wander**: three sine harmonics (1, 2 and 3 cycles) with weights and phases from the
  dial's key and the look's seed, scaled to −1…1. In Runs free the harmonics are 1, 1.618
  and 2.414, so it never repeats.

Dials that wrap are marked as such: angles (Rotation, Angle, Orbit spin, Light angle, Layer
Forge's Rotate and Light from, Signal Rain's Angle), color phase, and Gradient Lab's Offset.

### A forge's own motions

Each is a range param in the forge's Motion group, −4 to 4 (Evolve 0 to 4), step 0.25,
default 0. Each starts from the look as set:

- **Flow** (Gradient Lab): adds n·φ to the color position with Repeat, 2·n·φ with Mirror (one
  whole period either way).
- **Color flow** (Fractal Forge, Texture Forge): the same on Color phase.
- **Evolve** (Gradient Lab's distortion, Texture Forge's noise): the noise gains a third
  dimension, and the look moves through it, two cells per cycle. The slice at depth 0 is
  today's noise. In Loop mode that axis wraps after 2·n cells, so the loop closes; in Runs
  free after 4096 cells, without a seam either way.
- **Orbit** (Fractal Forge, Julia mode): the Julia point moves on a small circle (radius
  0.03) that starts at the point as set.
- **Float** (Spheroid Forge): each orb moves on a small closed path, its own size, shape and
  starting phase from its hash, at 1 or 2 times the speed. Every path starts at the orb's
  place.
- **Light circles** (Spheroid Forge): Light angle goes round, n turns per loop.
- **Fall** (Signal Rain): the streaks move along their direction, each column at 1, 2 or 3
  times the speed. The pattern along a column is made periodic over a distance longer than
  the screen, starting at the part on screen, so frame 0 is unchanged and the loop closes.
- **Flicker** (Signal Rain): each dash and halo's brightness varies through the loop, from its
  value as set.
- **Dive** (Texture Forge): zooms n doublings per loop into the view's center; negative climbs
  out. It's worked out on the CPU, in the exact view of the endless zoom (flag `cpu`: the
  shader never sees it, so a look whose only motion is Dive draws with the plain shader), and
  the renderer hands the moment to the `uniforms` hook. Running free it dives on, held at the
  deepest zoom (4096 doublings). A dive can't come back to where it started, so it's the one
  motion whose loop isn't seamless: in Loop mode it starts again at each loop's end. Mid-dive,
  gestures act on the view as drawn (the main image hands nav the moment), so a drag follows
  the pointer and the zoom as set stays put; Animation Forge hands its look's nav its own loop
  and mode, as it draws the look.

## How it works

### Motion maths: `src/engine/motion.ts`

No browser needed; Vitest covers all of it.

- `cyclesFor(speed, ownLoop, outerLoop, mode)`: the rounding and nudging above.
- `shapeAt(shape, θ, key, seed, mode)` and `dialAt(def, base, motion, clock)`.
- `atTime(g, clock, effects)`: the look as drawn at that moment. For Animation Forge it's its
  look with the moving dials set; for any look it also gives the phases of the forge's own
  motions, as uniforms.
- `moves(g, effects)`: whether anything in the look's tree moves. Used to decide what
  redraws, what goes in a picture's key, and whether the time bar shows.

The clock passed down is `{ t, loop, mode }`, the outermost look's loop and mode.

### Shaders

- A forge's motion params are in the Motion group, and `buildFragment` declares their
  uniforms only in the **MOTION** variant. Time reaches the shader only there. Motion code in
  a forge's shader sits in `#ifdef MOTION` blocks, and shared motion GLSL is added only to the
  MOTION variant, so the plain shader every existing look uses compiles from the same source as
  before once those blocks are left out.
- The renderer draws with MOTION only while some motion is away from its start. **When every
  phase is 0 (frame 0, or the end of a loop) it draws with the plain shader**, so frame 0 is
  identical to the still, not only nearly.
- Variants can combine (MOTION with PICTURE or LAYERS n), so `variant` returns a list of
  defines.
- Noise for Evolve: `gnoise3(p, z, period)` and `fbm3`, added to the shared GLSL, whose
  z = 0 slice is `gnoise`.
- Loops stay bounded by run-time values, as `CLAUDE.md` requires.

### The Animation Forge effect: `src/effects/animate.ts`

| key | kind | notes |
| --- | --- | --- |
| `look` | text, `source`, `keep` | the look as JSON |
| `name` | text, `keep` | shown in the panel |
| `loop` | range 2–300 s, default 8, `keep` | as every forge |
| `loopMode` | choice Loop / Runs free, `keep` | as every forge |
| `moves` | text | JSON: dial key → `{ shape, amount, speed, offset }`, only for dials that move |

- **It has no shader of its own.** An `EffectDef.resolve(g, clock)` hook tells the renderer
  to draw the look as it is at that moment instead. So it isn't a level of pictures, and
  doesn't count toward the three.
- **`mutateMore` and `randomizeMore`** change `moves`. They skip locked motions, kept in the
  locks list as `move:<key>`, and change the look's own motion dials.
- **`nav`** passes through to the look's forge.
- An Animation Forge look can be a layer or a picture like any other. One can't be the look of
  another: Animate on one opens it instead.

### Every forge

- A shared `MOTION_PARAMS` (`loop`, `loopMode`) is added to each forge's params, plus its own
  motion dials.
- New `ParamDef` flags: `wraps` (the dial goes round) and `still` (the dial can't move).
  Choices, colors and text are still anyway.

### Playback: `src/components/usePlayback.ts`

Both layouts share it, beside `useFlowVersion`.

- It holds playing and the clock, and runs one `requestAnimationFrame` loop while playing.
- **The main view** redraws every frame its look moves.
- **The ring's tiles** redraw at up to 30 frames a second, through the scheduler at lower
  priority.
- **When frames run long**: if frames take over 20 ms for half a second, tiles drop to 15
  frames a second, then hold. If the main view alone takes over 33 ms, it draws at half
  resolution while playing, and at full resolution again on Pause.
- **Paused, it draws nothing.**

### Pictures and layers that move

- A picture whose look moves keeps its texture and is redrawn into it when the clock has
  moved, rather than making a new texture each frame. Its key leaves time out.
- While playing, moving pictures are drawn at half their usual edge: 512 for the main view,
  256 for tiles.
- Pictures of still looks are cached as now.
- `renderTiled` takes the clock, so every tile of an export, and every picture it prepares,
  is drawn at the same moment.

### Mutation

- `MutateOptions.moving`. When false (paused), Motion-group params are left alone, like
  `keep`. When true, they mutate like other dials. A still motion starts moving with
  probability 0.3·strength, and only to a speed of at least 0.5.
- Layer Forge passes it on to the layers whose looks the ring may change.

### The app

- **`useLumen`**: `animate(look)`, which puts the look in Animation Forge, switches and
  plays; `setMotion(key, motion)`; and the play state.
- **Desktop**: the Play button and time bar in `MainImage`; the Motion section from the
  Motion group; `AnimateSection` for Animation Forge's dial list; Animate in `PictureMenu`
  and `LookMenu`.
- **Phones**: ▶ in `BottomBar`; Motion and Animate in `MoreSheet`.
- **`#test` hook**: `setClock(t)`, `play()`, `pause()` and `draws()`.

## Errors and limits

- **A stirred Fluid Lab in a moving look**: its other motions play; the fluid stays as it
  settled. Playing never runs the simulation.
- **A hidden window**: `requestAnimationFrame` stops, so drawing stops. The clock follows real
  time, so it has moved on when you come back.
- **A lost GPU context**: playback stops with everything else.
- **Older builds**: 0.2.0 shows a moving look as its frame 0 and hides Animation Forge looks,
  as it hides Layer Forge looks. To be checked against the 0.2.0 build.
- **Heavy looks** (six moving layers, deep pictures) may not reach 60 frames a second; they
  drop frames and resolution as above. Not measured on a phone or an integrated GPU.

## Testing

**Vitest** (`src/engine/motion.test.ts` and others):

- Frame 0 equals the look as set, for every shape, offset and mode.
- In Loop mode a dial's value at t = L equals its value at t = 0 exactly; Runs free keeps
  fractional speeds.
- A non-zero speed never rounds to 0; inner looks' speeds are nudged as specified.
- Values are held at a dial's ends; Cycle and wrapping dials go round.
- Dials marked `still`, choices and colors never move.
- The ring varies Motion-group dials only when `moving` is true. Animation Forge's
  `mutateMore` changes only `moves` and the look's motion dials, and never a locked motion.
- `moves()` finds motion at any depth (a moving layer inside a picture).

**Browser (`npm run test:motion`**, headless Edge, through the `#test` hook):

- For each forge's own motion:
  - frame 0 is pixel-identical to the look with the motion off;
  - frames just after the start and just before the end of the loop are close to frame 0
    (the loop is seamless);
  - a frame mid-loop clearly differs.
- Play and Pause, the P key, the time bar (drag pauses and sets the frame), and PNG export of
  that frame.
- Animate from the right-click menu and from a Library card, then:
  - Animation Forge's ring changes only motion;
  - its look's dials edit in place;
  - undo works;
  - Animate on an Animation Forge look opens it.
- A moving layer in Layer Forge moves, and textures aren't created each frame (counted
  through the hook).
- Paused, the draw counter stays flat.
- A fresh ring while paused leaves motion dials as they were; while playing, it varies them.
- Phone layout: ▶ in the bottom bar, the time bar, and the More sheet's Motion section.
- The frame rate of the main view and ring on this machine, reported.

**Existing suites**:

- Every existing look stays pixel-identical to 0.2.0: `BASE_WEB=… npm run test:picture`.
- smoke, phone, fluid, picture, library and layers updated for an 8th forge.
- `desktop-baseline.mjs save` before and `compare` after. The only changes should be the new
  tab, the Play button and the Motion section.

## Build order

1. The motion maths, the clock, Play, the time bar and the MOTION variant, with Texture
   Forge's Evolve working end to end.
2. The other forges' motions.
3. Animation Forge.
4. The ring while playing.
5. Moving pictures and layers.
6. Phones, docs (`CLAUDE.md`, `HANDOFF.md`) and the browser suite.

## Parts 2–4, so part 1 leaves room

- **Video export** (built, see [video.md](video.md)) needs any moment drawn on its own, without the frames before it.
  `atTime` and `renderTiled(…, clock)` give that. Fluid Lab never simulates during playback.
  - MP4 (H.264 through WebCodecs and a small muxer, WebM where H.264 isn't offered) and GIF
    for short loops.
  - Frame by frame at 24, 30 or 60 frames a second, up to 4K.
  - Written in 8 MB chunks as PNG exports are; on phones, the share sheet.
- **Journeys** need absolute time, which the clock is: a sequence of looks with transitions
  (a morph within one forge, a crossfade across forges) and camera paths, including Texture
  Forge's endless zoom.
- **Sound and live** add a source to a motion: an entry in `moves` can grow a `source` field
  (an audio band, the beat) beside its shape. Sound is always optional: a look without a
  track moves on the clock as in part 1, and video exports are silent unless a track is
  added. They also bring loop length in beats, a
  full-screen live mode, and exported clips that carry the track.
