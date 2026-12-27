# Motion

Looks can move. Most forges have [[motion]] dials of their own, which set part of a look moving:
Gradient Lab's colors flow, Spheroid Forge's orbs float, Texture Forge zooms into itself. And
Animation Forge can set any dial of any look in motion. This chapter covers what all moving looks
share: **Play** and **Pause**, the one clock, the time bar, **Loop length** and **Mode**, every
forge's motion dials in one table, looks that move inside other looks, the ring while a look plays,
and what happens on a slow computer or phone.

![Gradient Lab's starting look with Flow at 1: the colors go round once in a 4-second loop](shot:clip-gradient-mFlow)

## How a look moves

A moving look plays in a [[loop]]: a stretch of time, 8 seconds at first, that starts again when
it ends. Each motion dial is a **speed**: how many times its motion goes round in one loop.

- At **0**, the start for every motion dial, nothing moves.
- At **1** the motion goes round once a loop; at **2**, twice. Speeds come in steps of 0.25; how
  one such as 0.5 plays depends on **Mode** (see [Mode](#mode)).
- A **negative** speed runs the motion the other way: colors flow backward, orbs float the other way
  round. **Evolve**, in Gradient Lab and Texture Forge, has no backward: it runs from 0 to 4.

The first moment of the loop always shows the look exactly as you set it; from there each motion
moves away and comes back. A look **moves** when any of its motion dials isn't at 0 (and is shown:
see [Dials that appear only in some cases](looks-dials-forges.md#dials-that-appear-only-in-some-cases)),
when it's an Animation Forge look with a moving dial, or when a look inside it moves.

## Playing and pausing

:::desktop
1. Set a motion dial above 0, for example **Flow** in Gradient Lab's Motion section, at the end
   of the inspector.
2. Click **Play** (▶) in the bottom left corner of the main image, or press **P**.

While the look plays, the button shows ❚❚, lit, and its tooltip changes from "Play (P)" to "Pause
(P)". Click it again, or press **P**, to pause.
:::

:::phone
1. Tap **⋯ More**, and set a motion dial above 0 under **Motion**, for example **Flow**.
2. Close the sheet, then tap **▶** in the bottom bar.

While the look plays, the button shows ❚❚, lit. Tap it again to pause. A phone has no **P** key.
:::

**P** works whenever the keyboard isn't busy elsewhere, even right after you've moved a slider. It
does nothing while a list or a text box has the keyboard (just after you've clicked it), or while
the Library drawer or gallery is open. See
[How the panel shows dials](looks-dials-forges.md#how-the-panel-shows-dials).

### The one clock

Lumen Forge has one [[clock]] for the whole app. **Play** starts it, **Pause** holds it, and every view
whose look moves follows it: the main image, the tiles of the ring, the pictures and layers inside
a look, the preview of a tile you're exporting.

- **Switching forge doesn't stop it.** Press **Play** in Gradient Lab, switch to Texture Forge, and
  the clock runs on; if Texture Forge's look moves, it plays from the clock's place.
- **Lumen Forge starts paused**, at the start of the clock, every time it opens. Whether it was
  playing isn't remembered.
- **Animation Forge starts playing** whenever you switch to it, from another forge, by **Animate**
  or by **Replace…** (but not when Lumen Forge opens straight into it). See
  [Playing](animation-forge.md#playing).
- **Play, Pause and the time bar aren't steps for Undo.** Changing a motion dial, **Loop length** or
  **Mode** is, like any dial.

### Play on a look that doesn't move

**Play** starts the clock even when nothing in the look moves. Nothing changes on screen, and a
message says how to make the look move:

![The message Play gives on a look that doesn't move](shot:motion-nothing)

On the desktop it reads "Nothing moves yet: turn up a Motion dial, or right-click and Animate", for
4 seconds; on a phone, "Nothing moves yet: turn up a Motion dial, or Animate from More", for 3. The
clock keeps running, so a motion dial you then turn up moves at once.

## The time bar

While the look moves, a thin [[time bar]] runs along the bottom edge of the main image, on the
desktop and on a phone. Its colored part grows as the loop goes on, and starts again with each
loop.

![The main image after a click 40% along the time bar: paused at 3.2 seconds](shot:motion-controls)

1. **Play**. It shows ▶ again here, because pressing the time bar paused the look.
2. The time bar. It grows thicker under the pointer.
3. Its label: how far into the loop the clock is, and the loop's length.

The label shows while the pointer is over the main image. In **Loop** mode it reads like "3.2 / 8
s": 3.2 seconds into an 8-second loop. In **Runs free** mode it reads like "30.0 s": the seconds
since the clock's start.

**To go to a moment**, press anywhere along the time bar, or drag along it: the look pauses and
shows that moment. Press **Play** to go on from there. The bar's width is one **Loop length**, so in
Runs free mode pressing it takes the clock back into the first loop's length: halfway along an
8-second bar is 4.0 seconds, wherever the clock was.

{badge:phone} On a phone, touch the time bar to go to a moment; the label shows after you've
touched the main image or the bar:

![A phone after a tap halfway along the time bar: paused at 4.0 seconds](shot:motion-phone)

1. **▶** in the bottom bar: the tap on the time bar paused the look.
2. The time bar, half full.
3. Its label, "4.0 / 8 s".

The time bar shows only while the look moves. On a still look there's nothing to seek, and the bar
isn't there.

## Loop length and Mode

Every forge's Motion section starts with two settings that say how its look repeats. On the desktop
the Motion section is at the end of the inspector; on a phone, it's **⋯ More › Motion**.

![Gradient Lab's Motion section with Edges on Mirror](shot:dials-motion)

1. **Loop length**: how long one loop lasts.
2. **Mode**: **Loop** or **Runs free**.
3. **Flow**, the first of Gradient Lab's own motion dials.

### Loop length

**Loop length** runs from 2 to 300 seconds, in steps of 0.5, and starts at 8. Its slider is finer
at the short end, where you'll want it most: halfway along is 76.5 seconds. Every speed counts
times round per loop, so a longer loop makes every motion slower: at a Loop length of 16, a speed of
1 goes round once every 16 seconds.

Loop length has no padlock: the ring never changes it, and **Randomize** keeps it.

### Mode

- **Loop**, the start: each speed is rounded to a whole number of times round, at least once, so
  that every motion is back where it started when the loop ends, and the look repeats without a
  seam. 0.25, 0.5 and 1 all go round once a loop; 1.5 goes round twice. One motion can't come round
  to its start: Texture Forge's **Dive** jumps back to where it started at the end of each loop.
- **Runs free**: speeds play as set, so the motions drift out of step with one another and the look
  never quite repeats. Texture Forge's **Dive** dives on until it reaches the deepest zoom.

Like Loop length, Mode has no padlock, the ring never changes it, and **Randomize** keeps it.

Each forge's look has its own Loop length and Mode, saved with it. They also shape a video: in Loop
mode the Export popover's Video tab offers 1, 2 or 4 loops; running free, 10, 30 or 60 seconds (see
[Length](export-video.md#length)).

## Every forge's motion dials

All motion dials are sliders in steps of 0.25, starting at 0, each with a padlock. Each forge's
chapter explains them, with a short clip of each:

| Forge | Motion dial | Range | What it does | Shown |
|---|---|---|---|---|
| Gradient Lab | [Flow](gradient-lab.md#flow) | −4 to 4 | slides the colors along the sweep | while Edges isn't on Clamp |
| Gradient Lab | [Evolve](gradient-lab.md#evolve) | 0 to 4 | churns the wobbles of Distort | always |
| Spheroid Forge | [Float](spheroid-forge.md#float) | −4 to 4 | drifts each orb round a small circle | always |
| Spheroid Forge | [Light circles](spheroid-forge.md#light-circles) | −4 to 4 | swings the light round the orbs | always |
| Texture Forge | [Evolve](texture-forge.md#evolve) | 0 to 4 | churns the texture like smoke | always |
| Texture Forge | [Color flow](texture-forge.md#color-flow) | −4 to 4 | slides the colors along the gradient | while the gradient colors the texture and Edges isn't on Clamp |
| Texture Forge | [Dive](texture-forge.md#dive) | −4 to 4 | zooms into the middle without end, or out | always |
| Fractal Forge | [Color flow](fractal-forge.md#color-flow) | −4 to 4 | flows the colors out from the set | while Bands isn't on Clamp |
| Fractal Forge | [Orbit](fractal-forge.md#orbit) | −4 to 4 | swings the Julia point round a small circle | while Julia mode is On |
| Signal Rain | [Fall](signal-rain.md#fall) | −4 to 4 | runs the dashes down their columns | always |
| Signal Rain | [Flicker](signal-rain.md#flicker) | −4 to 4 | makes the streaks brighten and dim | always |
| Alien Forge | [Drift](alien-forge.md#drift) | −4 to 4 | sets the surface itself changing | always |
| Alien Forge | [Light circles](alien-forge.md#light-circles) | −4 to 4 | swings the light round the picture | always |

Three forges have no motion dials of their own, only **Loop length** and **Mode**:

- **Fluid Lab**: the fluid doesn't play your stir with the clock; see
  [Fluid Lab doesn't move on its own](fluid-lab.md#fluid-lab-doesn-t-move-on-its-own).
- **Layer Forge**: its layers move if their looks do; see
  [Layer Forge doesn't move on its own](layer-forge.md#layer-forge-doesn-t-move-on-its-own).
- **Animation Forge**: its motions are the held look's dials, set moving with [[shape|shapes]],
  and the held look's own motion dials; see [Animation Forge](animation-forge.md).

A hidden motion dial keeps its value but doesn't move the look; it moves again when it shows
again.

## Animate

To move a dial that has no motion of its own, such as Spheroid Forge's **Light angle** or a layer's
**Rotate**, take the look to Animation Forge:

- {badge:windows} {badge:browser} right-click the main image and click **Animate**;
- {badge:phone} on a phone, tap **⋯ More**, then **Animate** under **Motion**;
- or, in the Library, choose **Animate** from a saved look's menu (on a phone, its action sheet).

Lumen Forge switches to Animation Forge, holding a copy of the look, and starts playing. There most
sliders of the look can be given a shape (Sway, Cycle, Pulse or Wander), an Amount, a Speed and an
Offset. Animation Forge's own menu and More sheet have no **Animate**. For a look from a forge this
device can't run, **Animate** is grayed out, saying "This look can't open on this device". See
[Bringing a look in](animation-forge.md#bringing-a-look-in) and
[Shapes](animation-forge.md#shapes).

## Looks inside looks

A look can hold other looks: Texture Forge a [[picture]], Layer Forge its layers, Animation Forge
its look. When one of those moves, it plays too when you press **Play**.

The clock, the time bar and the **Loop length** and **Mode** that rule are always those of the
look you're working on, the outermost one. A look inside keeps its own pace, measured against its
own Loop length: a speed of 1 in a 4-second look goes round once every 4 seconds. In **Loop** mode
it's then rounded to a whole number of times round the outer loop, at least once, so the whole
look still repeats without a seam. For example, Gradient Lab's look with **Flow** at 1 and a Loop
length of 4, sent to Texture Forge with a Loop length of 8, flows round twice in Texture Forge's
loop. In **Runs free** mode the inner motions play as set.

While a look plays, its moving pictures and layers are drawn a little less sharply, at half their
usual size, until you pause. Small pictures of looks elsewhere don't move at all: the Picture
section's picture, a layer's row, a Library card and the lineage strip all show the start of the
loop.

## The ring while a look plays

When a look plays, the tiles of the [[ring]] play too, each with its own variation of the look, at
up to 30 frames a second.

A ring grown **while playing** also varies the forge's own motion dials: in some tiles a still
dial starts moving, at a speed between 0.5 and 2 (either way where the dial goes below 0), and a
moving one speeds up, slows down or stops. More of them change toward **Wild**. A padlocked motion
dial is left alone. A ring grown **while paused** leaves the motion dials as they are, since a
still tile couldn't show them.

Pressing **Play** doesn't grow a new ring: the tiles you see were grown before. To get tiles that
vary the motions, press **Play**, then **Mutate again** (or **Space**); on a phone, **Mutate** or a
pull on the tiles.

**Randomize** works the same way: while playing, it gives each unlocked motion dial a new speed (in
about half of them, 0; otherwise between 0.5 and 2, either way where the dial allows); while paused,
it keeps the motion dials as they are. It never changes **Loop length** or **Mode**.

Two forges differ:

- **Animation Forge**'s ring changes only motions, whether or not the look plays; see
  [The ring and Randomize](animation-forge.md#the-ring-and-randomize).
- **Layer Forge**'s ring varies the motions of the layers marked "Ring can change this layer",
  while playing; see [Ring can change this layer](layer-forge.md#ring-can-change-this-layer).

{badge:phone} On a phone, only the page of tiles on screen plays, and only while no sheet covers
them; the other pages show the start of the loop.

## On a slow computer or phone

The clock always runs with real time. When a computer can't draw every frame in time, Lumen Forge
skips frames rather than slowing the motion down, and it gives up some work so that the main image
stays smooth:

- **The ring's tiles slow down first.** When drawing has taken more than 20 milliseconds a frame for
  half a second, the tiles drop from 30 frames a second to 15. If it's still slow, they hold still,
  while the main image plays on. After a second of quick frames they play at 30 again; if they had
  to stop again within 3 seconds, they wait longer each time before starting, up to 16 seconds.
- **Then the main image gets softer.** When three of its frames in a row take more than 33
  milliseconds to draw, it's drawn at half its size while the look plays, so it looks a little
  blurred. It's sharp again as soon as you pause.
- **Moving pictures and layers** are drawn at half their usual size while playing, as above.

Pausing puts everything back: paused, Lumen Forge draws nothing new until something changes, and
every view is drawn sharp. None of this touches exports: a PNG, video or GIF is drawn at full size,
frame by frame, however slowly that takes.

To help a slow computer, make the window smaller (a smaller main image draws faster), or work
paused and press **Play** only to check the motion. See also
[The ring is slow to fill, or the tiles stop moving](troubleshooting.md#the-ring-is-slow-to-fill-or-the-tiles-stop-moving).

## Saving and exporting a moving look

- **Saving** to the Library keeps the look's motion dials, **Loop length** and **Mode**. Its card
  shows the start of the loop. Opening a saved look doesn't start or stop the clock (except that
  switching to Animation Forge starts it).
- **A PNG** of the main image or a ring tile is the moment on screen when you export, so drag the
  time bar to the moment you want first. A PNG of a saved look, from the Library, is the start of
  its loop.
- **A video or GIF**: the Export popover's **Video** tab, on the desktop, or **Share video** and
  **Share GIF** in **⋯ More › Motion**, on a phone. For a look that doesn't move, the Video tab says
  "This look doesn't move. Turn up a Motion dial, or Animate it.", and the phone's buttons are
  grayed out ("This look doesn't move"). While a video renders, playback pauses, and it starts again
  afterwards if it was playing. See [Exporting videos and GIFs](export-video.md).

## On a phone

On a phone:

- **▶** in the bottom bar plays and pauses (❚❚ while playing).
- The time bar runs along the bottom of the main image, as on the desktop.
- **⋯ More › Motion** holds **Loop length**, **Mode** and the forge's motion dials, each with its
  padlock. Apart from a picture's Mode and Fluid Lab's materials, these are the only dials a phone
  lets you set by hand. Below them are **Animate** (except in Animation Forge), **Share video** and
  **Share GIF**.

![Gradient Lab's Motion section in the phone's More sheet, with Flow locked](shot:lock-phone-motion)

1. **Flow**'s padlock, closed: the ring and **Randomize** leave Flow's speed alone.
2. **Evolve**'s padlock, open.

## Tips

- **Seamless loops.** Keep **Mode** on Loop for a look that repeats without a seam: it's what you
  want for a video or GIF that plays round and round.
- **Slower, not smaller.** In Loop mode a speed below 1 still goes round once a loop, so to slow a
  motion down, make **Loop length** longer instead.
- **A look that never repeats.** Set **Mode** to Runs free and use speeds like 0.75 and 1.25.
- **Find the best frame.** Pause, drag along the time bar until you like what you see, then export
  a PNG.
- **Let the ring find motions.** Press **Play**, then **Space**: the tiles try different speeds,
  and you can adopt the one you like.

## Related

- [Animation Forge](animation-forge.md)
- [Pictures](pictures.md)
- [The ring of 12](ring.md)
- [Looks, dials and forges](looks-dials-forges.md)
- [Texture Forge](texture-forge.md)
- [Glossary](glossary.md)
