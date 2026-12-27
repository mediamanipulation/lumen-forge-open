# Fractal Forge

Fractal Forge draws [[fractal|fractals]]: the Mandelbrot set and its relatives, shapes whose edges
show new detail however closely you look. Its dials pick the set and its power, switch to Julia
sets, decide how the colors run in bands round the set and what fills its inside, and turn the
picture. You explore it by zooming into the edge, as deep as 17 [[doubling|doublings]]. Its tab's tooltip sums
it up: "Mandelbrot, Julia, Burning Ship and Tricorn sets".

It's the fourth [[forge]]: the fourth tab in the desktop top bar (key **4**), and the **Fractal**
chip on a phone.

## What Fractal Forge makes

Every point of the picture stands for a pair of numbers: how far across it is, and how far up.
Fractal Forge puts each point through the same short sum again and again, feeding each answer back
in. For some points the answers stay small however long it goes on: those points are inside the
set, the solid shape in the middle. For the rest, the answers grow and run away, some after a few
rounds and some after hundreds. Fractal Forge colors each of those with the look's [[gradient]],
by how many rounds it took them to run away, which paints the glowing bands round the set. The
border between the two is where the detail never ends.

![Six Fractal Forge looks: the starting look and five others, drawn side by side](shot:fractals-gallery)

Under each picture are the main dials that differ from the [[starting look]], then the palette.
The starting look is the whole Mandelbrot set, its inside lit with a soft glow, in the Ember
palette.

Fractal Forge draws nothing at random, so the look's random [[pattern]] doesn't change it: the
**Pattern** padlock does nothing here (see
[Locking the pattern](locks-randomize.md#locking-the-pattern)).

## The panel

On the desktop, Fractal Forge's dials are in the inspector, in the section headed "Fractal
Forge", between the Gradient section (the colors; see [Color](color.md)) and the Motion section.
It's a long section: scroll the inspector to see all of it.

![Fractal Forge's section of the inspector, showing the starting look's values](shot:fractals-panel)

1. **Set**, **Julia mode**, **Power** and **Iterations** decide what's drawn. See
   [The set](#the-set) and [Julia sets](#julia-sets).
2. **Julia real** and **Julia imag** set the Julia point, which matters only in Julia mode. See
   [Julia sets](#julia-sets).
3. **Color cycles**, **Color phase**, **Bands**, **Interior** and **Orbit trap** set the colors.
   See [The colors](#the-colors).
4. **Rotation** turns the picture. See [The view](#the-view).
5. **Center X**, **Center Y** and **Zoom (log₂)** say where you're looking. They have no padlock:
   they're the dials you set by dragging and zooming the main image. See [The view](#the-view).

The Motion section, at the end of the inspector, holds Fractal Forge's two motions, **Color
flow** and **Orbit**; see [Fractal Forge's motions](#fractal-forge-s-motions).

:::note
{badge:phone} On a phone, only **Color flow** and **Orbit** can be set by hand, in **⋯ More ›
Motion**. The ring, **Randomize** and the **Palettes** buttons still change everything else, and
a drag or a pinch on the main image moves and zooms the picture.
:::

## The dials at a glance

| Dial | Range or options | Starts at | What it does |
|---|---|---|---|
| [Set](#set) | Mandelbrot, Burning Ship, Tricorn | Mandelbrot | which family of fractal |
| [Julia mode](#julia-mode) | Off, On | Off | draws the set itself, or the Julia set of one point |
| [Power](#power) | 2 to 6, whole numbers | 2 | the power in the sum: more lobes round the middle |
| [Iterations](#iterations) | 50 to 1500, whole numbers | 300 | how many rounds each point gets: finer detail at the edge |
| [Julia real](#julia-real) | −1.5 to 1.5 | −0.80 | the Julia point, across; only in Julia mode |
| [Julia imag](#julia-imag) | −1.5 to 1.5 | 0.156 (shown as 0.16) | the Julia point, up; only in Julia mode |
| [Color cycles](#color-cycles) | 0.2 to 8 | 1.50 | how many times the colors run through the bands |
| [Color phase](#color-phase) | 0 to 1 | 0.000 | slides the colors along the gradient |
| [Bands](#bands) | Clamp, Repeat, Mirror | Mirror | what the colors do past the gradient's ends |
| [Interior](#interior) | Black, Trap glow, Palette | Trap glow | what fills the inside of the set |
| [Orbit trap](#orbit-trap) | 0 to 1 | 0.200 | adds rays and starbursts round the set |
| [Rotation](#rotation) | 0 to 360, whole numbers | 0 | turns the picture |
| [Center X](#center-x-and-center-y) | −2.5 to 2.5 | −0.50 | the point in the middle of the picture, across; no padlock |
| [Center Y](#center-x-and-center-y) | −2.5 to 2.5 | 0.00 | the point in the middle of the picture, up; no padlock |
| [Zoom (log₂)](#zoom-log) | −1 to 17 | 0.00 | how far in you've zoomed, in doublings; no padlock |
| [Color flow](#color-flow) (Motion) | −4 to 4, in steps of 0.25 | 0.00 | sets the colors flowing through the bands; hidden while Bands is on Clamp |
| [Orbit](#orbit) (Motion) | −4 to 4, in steps of 0.25 | 0.00 | swings the Julia point round a small circle; only in Julia mode |

Every dial with a padlock works the same way with the ring and **Randomize**, unless its section
says otherwise: each tile of the ring may change it (a slider moves a little, a choice switches
now and then, both more toward **Wild**), **Randomize** gives it a new value at random, and its
padlock keeps both away. See [Locks and Randomize](locks-randomize.md). Each section below ends
with what the ring does with that dial in particular.

Each section also has a dial strip: the starting look drawn at five values of the dial, from its
lowest to its highest (or once for each option of a choice), with the value under each picture.
Everything else in the strip is the starting look.

## The set

### Set

Set picks the family of fractal: the sum each point is put through.

- **Mandelbrot**: the classic Mandelbrot set, a heart-shaped body with a round bud to its left,
  covered in smaller buds, with fine threads and spirals all round its edge. The start.
- **Burning Ship**: the same sum, with each answer's two numbers made positive before every round.
  The set comes out jagged and lopsided; zoomed in on its left end, it looks like a burning ship
  with its masts (turn it with **Rotation** at 180 to stand the ship upright, as in the gallery).
- **Tricorn**: the same sum, with each answer flipped top to bottom before every round. The set
  has three corners.

![Set, once for each of its three options, on Fractal Forge's starting look](shot:strip-fractals-type)

**The ring:** switches Set now and then, sometimes to the set it already has. Lock it to keep one
family while the ring varies everything else.

### Power

Power is the power the sum raises each answer to, from 2 to 6. At 2, the start, you get the
classic shapes. Higher powers give rounder sets, with more lobes round the middle: at power 3 the
shape repeats twice round its middle, at 4 three times, and so on up to five times at 6.

![Power at five values from 2 to 6, on Fractal Forge's starting look](shot:strip-fractals-power)

**The ring:** changes it in whole steps. Animation Forge can't set Power moving, since it takes
only whole numbers.

### Iterations

Iterations is how many rounds of the sum each point gets before Fractal Forge decides it's inside
the set. With too few, points just outside the set are taken for inside, and the set's fine edge
turns into smooth blobs. More rounds show finer detail, which matters most when you've zoomed in:
at the starting view, 300 and 1,500 look almost the same. More rounds also take longer to draw.

![Iterations at five values from 50 to 1500, on the starting look zoomed into the edge of the set (Center -0.745, 0.113, Zoom 9)](shot:strip-fractals-iter)

**The ring:** changes it in whole steps. Animation Forge can't set Iterations moving, since it
takes only whole numbers.

## Julia sets

Every point of the Mandelbrot set's picture has a fractal of its own, called its [[Julia set]].
Julia mode switches from drawing the set to drawing the Julia set of one point: the **Julia
point**, set by **Julia real** (how far across) and **Julia imag** (how far up).

### Julia mode

- **Off**: Fractal Forge draws the set chosen in **Set**. In the sum, each point adds its own pair
  of numbers in every round. The start.
- **On**: every point adds the same pair, the Julia point, and the picture shows that point's
  Julia set. With **Set** on Burning Ship or Tricorn, you get the Julia sets of those families.

To switch, click **On** or **Off** under **Julia mode**.

![Julia mode, once for each option, on Fractal Forge's starting look](shot:strip-fractals-julia)

Julia mode doesn't move the view: the picture stays centered on Center X −0.50, so the Julia set,
whose middle is at 0, sits right of the middle, as the strip shows. Drag the picture to the left,
or set **Center X** to 0, to center it:

![The Mandelbrot set with the starting look's Julia point marked, and that point's Julia set, centered](shot:fractals-julia)

1. The starting look's Julia point, Julia real −0.80 and Julia imag 0.156, on the Mandelbrot set:
   just outside its edge, by the narrow neck between the heart-shaped body and the bud to its
   left.

While Julia mode is On, the Motion section shows **Orbit**, which swings the Julia point round;
see [Orbit](#orbit).

**The ring:** switches Julia mode now and then, so a tile may show a Julia set while the main
image shows the Mandelbrot set, or the other way round. Lock it to stay in one mode.

### Julia real

Julia real sets how far across the Julia point is, from −1.5 to 1.5. The Julia set changes with
every small move: a Julia point inside the Mandelbrot set gives a solid shape, a point outside it
gives scattered specks, and the most intricate sets, full of spirals, come from points near its
edge. In the strip, 0 gives a solid round blob, −0.75 a chain of spirals, and the far ends faint
specks. It matters only when Julia mode is On, though it's always shown.

![Julia real at five values from −1.5 to 1.5, on the starting look with Julia mode on](shot:strip-fractals-jr)

**The ring:** moves it like any slider, even when Julia mode is Off, when a tile in which only
Julia real changed looks just like the main image. In Animation Forge, Julia real can be set
moving, which reshapes the Julia set as it plays.

### Julia imag

Julia imag sets how far up the Julia point is, from −1.5 to 1.5. It starts at 0.156, which the
panel shows as 0.16. A Julia point and the one the same distance below the middle line (Julia
imag 0.75 and −0.75, say) give the same Julia set flipped top to bottom. At 0, the starting look's
Julia set becomes a solid chain of round blobs. It matters only when Julia mode is On, though it's
always shown.

![Julia imag at five values from −1.5 to 1.5, on the starting look with Julia mode on](shot:strip-fractals-ji)

**The ring:** moves it like any slider, even when Julia mode is Off. In Animation Forge, Julia imag
can be set moving too.

## The colors

Outside the set, each point takes a place along the look's gradient by how many rounds of the sum
it took to run away, so the colors lie in bands round the set: the left end of the gradient far
away, running toward the right end near the set's edge. These dials change how the colors run.

### Color cycles

Color cycles sets how many times the colors run through the gradient across the bands (and, with
**Interior** on Trap glow, across the inside). At 0.2 only the gradient's first fifth is used, so
the starting look turns almost black; the higher it goes, the more and the narrower the bands.

![Color cycles at five values from 0.2 to 8, on Fractal Forge's starting look](shot:strip-fractals-cycles)

**The ring:** moves it like any slider.

### Color phase

Color phase slides the colors along the gradient, as if the gradient were pushed along its bar.
What you see at 1 depends on **Bands**: on Repeat, 1 looks the same as 0; on Mirror, 1 gives the
colors in reverse, so the starting look's dark background turns light and its bright edge dark;
on Clamp, raising Color phase pushes more and more of the picture into the gradient's last color.
With **Interior** on Palette, it also picks the inside's color.

![Color phase at five values from 0 to 1, on Fractal Forge's starting look](shot:strip-fractals-phase)

**Color flow**, in the Motion section, slides the colors the same way while the look plays.

**The ring:** moves it like any slider, stopping at 0 and 1. In Animation Forge, Color phase can
go round and round.

### Bands

Bands sets what happens where the colors run past either end of the gradient: with Color cycles
high enough, or Color phase above 0.

- **Clamp**: everything past an end takes that end's color.
- **Repeat**: the colors start again from the gradient's left end, with a hard edge where its last
  color meets its first. In the starting look, this shows as hard-edged shapes inside the set.
- **Mirror**: the colors run back the other way, so every turn is smooth. The start.

![Bands, once for each option, on Fractal Forge's starting look](shot:strip-fractals-wrap)

While Bands is on Clamp, the Motion section hides **Color flow**: colors that stop at the
gradient's ends have nowhere to flow to.

**The ring:** switches Bands now and then.

### Interior

Interior sets what fills the inside of the set, the points that never run away:

- **Black**: black, so the set stands out as a silhouette.
- **Trap glow**: a glow in the gradient's colors, from how close each point's path came to a
  cross and a small ring centered on the middle (the "trap"), and darker where it stayed far away.
  The start.
- **Palette**: one flat color: the gradient's color at **Color phase**. At Color phase 0 that's the
  gradient's left end, which in Ember is nearly black, so the strip is drawn with Color phase at
  0.5.

![Interior, once for each option, on the starting look with Color phase at 0.5](shot:strip-fractals-inside)

**The ring:** switches Interior now and then.

### Orbit trap

Orbit trap mixes the trap into the colors outside the set. At 0 the bands follow only how fast
each point runs away: smooth rings of color round the set. The higher it goes, the more the colors
follow how close each point's path passed to the trap, and rays and starbursts shoot out from the
set; at 1 they take over.

![Orbit trap at five values from 0 to 1, on Fractal Forge's starting look](shot:strip-fractals-trapMix)

**The ring:** moves it like any slider.

## The view

### Rotation

Rotation turns the picture about its middle, in degrees: clockwise as the number grows. 0 and 360
give the same picture. Dragging follows the pointer whatever the rotation.

![Rotation at five values from 0 to 360, on Fractal Forge's starting look](shot:strip-fractals-rot)

**The ring:** moves it like any slider, stopping at 0 and 360 instead of going round. In Animation
Forge, Rotation can go round and round, so a fractal can spin.

### Center X and Center Y

Center X and Center Y are the pair of numbers at the middle of the picture: Center X how far
across, Center Y how far up. The starting look is centered on −0.5 and 0, which puts the whole
Mandelbrot set in view. Their sliders run from −2.5 to 2.5. Dragging the main image isn't held to
that range: past it, the slider waits at its end while its number and the picture go on moving.
Deep in a zoom, the smallest move of either slider jumps a very long way, so drag instead.

**The ring:** never changes Center X and Center Y, so they have no padlock, and every tile shows
the same place as the main image. **Randomize** puts them back to −0.5 and 0.

### Zoom (log₂)

Zoom (log₂) says how far in you've zoomed, in doublings: each step of 1 is twice as close. At 0,
the start, the picture is 3 units high, enough for the whole Mandelbrot set. It runs from −1 (twice
as far out) to 17 (131,072 times closer), and the wheel stops at those limits.

**The ring:** never changes it, so it has no padlock. **Randomize** puts it back to 0.

## Moving around the picture

Point at the main image and the hint along its bottom edge reads "Drag to pan · scroll to zoom
into the cursor" ("pinch to zoom into the cursor" on a touch screen):

- **Drag** to slide the picture. It follows the pointer, also when **Rotation** has turned it.
  This changes **Center X** and **Center Y**.
- **Turn the mouse wheel**, or **pinch**, to zoom in (away from you, or fingers apart) or out about
  the point under the pointer: that point stays where it is while everything grows or shrinks round
  it. This changes **Zoom (log₂)**, and Center X and Center Y with it.

To look closer at one part of the set, put the pointer on it and turn the wheel away from you.
Zoom into the edge of the set: that's where the detail is, while the inside is solid and the far
outside smooth. As you go deeper, raise **Iterations** if the edge turns into smooth blobs.

Each burst of dragging and turning is one step for **Undo**. See
[Fractal Forge: zooming into the cursor](navigating.md#fractal-forge-zooming-into-the-cursor) in
"Moving around the picture" for pictures of a zoom into the cursor.

## Fractal Forge's motions

Fractal Forge has two [[motion|motions]] of its own, in the Motion section at the end of the
inspector. Each is a speed: how many times the motion goes round in one loop of the look, which
lasts 8 seconds at first (**Loop length**, above them, sets it). At 0, the start, nothing moves;
at 1 the motion goes round once a loop; a negative speed runs it the other way. While **Mode** is
on **Loop**, a speed is rounded to a whole number of times round, at least once, so that the end
of the loop meets its start: 0.25 and 1 both go round once.

To set the colors flowing:

1. In the Motion section, drag **Color flow** to 1.00.
2. Press **Play** on the main image, or press **P**.

![Fractal Forge's Motion section with Julia mode On and Color flow at 1](shot:fractals-motion)

1. **Color flow**, here at 1.00.
2. **Orbit**, still at 0.00. It shows only while **Julia mode** is On.

Both motions have padlocks. The ring changes them only while the look plays (see
[The ring while a look plays](ring.md#the-ring-while-a-look-plays)), and **Randomize** keeps them
as they are while it's paused. For **Play** and **Pause**, the time bar, **Loop length** and
**Mode**, see [Motion](motion.md).

### Color flow

Color flow slides the colors along the gradient, the way **Color phase** does, over and over: at a
positive speed the bands flow outward, away from the set. Each time round, the colors move on by
one whole round of their pattern, so the picture comes back to where it started. With **Interior**
on Trap glow or Palette, the inside's colors flow too.

![Color flow at 1 on Fractal Forge's starting look: the colors go round once in a 4-second loop](shot:clip-fractals-mColor)

Color flow is hidden while **Bands** is on Clamp. It keeps its value, and comes back with Repeat
or Mirror.

**The ring:** while the look plays, it may set a still Color flow moving, change its speed or stop
it.

### Orbit

Orbit swings the Julia point round a small circle, counterclockwise at a positive speed. The
circle starts and ends at the point that **Julia real** and **Julia imag** set, so the Julia set
reshapes itself as the point goes round and is back as it was at the end of the loop. In the
starting look, the Julia set fills in to a solid shape partway round, and breaks up into spirals
again as the point comes back. Orbit shows only while **Julia mode** is On; it keeps its value while it's hidden.

![Orbit at 1 on Fractal Forge's starting look with Julia mode On: the Julia point goes round once in a 4-second loop](shot:clip-fractals-mOrbit)

**The ring:** while the look plays, it may set a still Orbit moving, change its speed or stop it,
in Julia mode.

## Using a look in other forges

On the desktop, right-click the main image for a menu (see
[The right button](navigating.md#the-right-button)):

- **View full screen** shows the main image alone, as large as the screen allows; see
  [One picture full screen](review-stills.md#one-picture-full-screen).
- **Add to Layer Forge** puts the look on top of Layer Forge's stack of layers, and switches to
  Layer Forge. Layer Forge holds six layers; when it's full, the item is grayed out, and pointing
  at it says "Layer Forge holds 6 layers at most".
- **Add to Studio Forge** puts the look on Studio Forge's timeline as a clip, and switches to
  Studio Forge; see [Adding clips](studio-forge.md#adding-clips).
- **Animate** takes the look to Animation Forge, switches there and starts playing. There you can
  set dials such as Rotation, Julia real and Julia imag moving.
- **Warp**, **Relief** and **Blend**, under **Open in Texture Forge**, send the picture to Texture
  Forge, to bend, emboss or blend it with a texture; see [Pictures](pictures.md).

On a phone, **Animate** is in **⋯ More › Motion**, and **Warp**, **Relief** and **Blend** are in
**⋯ More › Picture**, under "Send to Texture Forge".

## Tips

- **Zoom into the edge.** The detail is at the border of the set; the inside is solid and the far
  outside smooth.
- **Deeper needs more Iterations.** When a deep zoom's edge turns into smooth blobs, raise
  **Iterations**.
- **Center a Julia set.** After turning **Julia mode** On, set **Center X** to 0.
- **Find good Julia points.** The richest Julia sets come from points near the Mandelbrot set's
  edge: the starting look's point sits on it. Move **Julia real** and **Julia imag** a little at a
  time.
- **A ship that sails.** For **Burning Ship**, set **Rotation** to 180 and zoom into the small
  shape at the set's left end.
- **A silhouette.** Set **Interior** to Black, and the set stands out against its glowing bands.
- **Rays.** Raise **Orbit trap** toward 1 for starbursts round the set.
- **A seamless color loop.** With **Bands** on Mirror, set **Color flow** to 1: the colors go round
  once and the loop closes smoothly.

## Related

- [Looks, dials and forges](looks-dials-forges.md)
- [Color](color.md)
- [The ring of 12](ring.md)
- [Locks and Randomize](locks-randomize.md)
- [Moving around the picture](navigating.md)
- [Texture Forge](texture-forge.md)
- [Glossary](glossary.md)
