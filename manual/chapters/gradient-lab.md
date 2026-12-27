# Gradient Lab

Gradient Lab paints the look's colors across the picture along a [[sweep]]: straight across,
round a center point, outward in rings, diamonds, squares or a star, or in waves. Its dials turn,
size and twist the sweep, repeat the colors and slide them along it, and roughen it with cloudy
wobbles. Its tab's tooltip sums it up: "Shaped, swirled and distorted color sweeps".

It's the first [[forge]]: the first tab in the desktop top bar (key **1**), and the **Gradient**
chip on a phone. It's the forge Lumen Forge shows the first time it opens.

## What Gradient Lab makes

Gradient Lab gives every point of the picture a place along the look's [[gradient]], from where
the point lies in the sweep, and paints the point with the color at that place. Along an Angular
sweep, for example, the colors run round the center like the hand of a clock, from the gradient's
left end to its right end.

![Six Gradient Lab looks: the starting look and five others, drawn side by side](shot:gradient-gallery)

Under each picture are the main dials that differ from the [[starting look]], then the palette.
The starting look is an Angular sweep, wound into a gentle spiral and slightly roughened, in the
Aurora palette.

## The panel

On the desktop, Gradient Lab's dials are in the inspector, in the section headed "Gradient Lab",
between the Gradient section (the colors; see [Color](color.md)) and the Motion section:

![Gradient Lab's section of the inspector, showing the starting look's values](shot:gradient-panel)

1. **Shape**, **Angle**, **Scale** and **Twist** set the sweep: its kind, its turn, its size and
   its spiral. See [The sweep](#the-sweep).
2. **Repeats**, **Offset** and **Edges** set how the colors run along it. See
   [How the colors run](#how-the-colors-run).
3. **Distort** roughens the sweep, and **Frequency** counts the waves of Wave and the points of
   Star. See [Distort and Frequency](#distort-and-frequency).
4. **Center X** and **Center Y** put the sweep's center. They have no padlock: they're the dials
   you set by dragging the main image. See [Moving around the picture](#moving-around-the-picture).

The Motion section, at the end of the inspector, holds Gradient Lab's two motions, **Flow** and
**Evolve**; see [Gradient Lab's motions](#gradient-lab-s-motions).

:::note
{badge:phone} On a phone, only **Flow** and **Evolve** can be set by hand, in **⋯ More ›
Motion**. The ring, **Randomize** and the **Palettes** buttons still change everything else, and
a drag or a pinch on the main image moves the center and changes Scale.
:::

## The dials at a glance

| Dial | Range or options | Starts at | What it does |
|---|---|---|---|
| [Shape](#shape) | Linear, Radial, Angular, Diamond, Square, Wave, Star | Angular | the kind of sweep: the path the colors follow |
| [Angle](#angle) | 0 to 360, whole numbers | 30 | turns the picture round the center |
| [Scale](#scale) | 0.2 to 3 | 1.00 | makes the sweep smaller or larger |
| [Twist](#twist) | −12 to 12 | 2.5 | winds the sweep into a spiral, one way or the other |
| [Repeats](#repeats) | 0.25 to 8 | 2.00 | how many times the colors run along the sweep |
| [Offset](#offset) | 0 to 1 | 0.000 | slides the colors along the sweep |
| [Edges](#edges) | Clamp, Repeat, Mirror | Mirror | what the colors do past the gradient's ends |
| [Distort](#distort) | 0 to 1.5 | 0.250 | roughens the sweep with cloudy wobbles |
| [Frequency](#frequency) | 1 to 16, whole numbers | 5 | the waves of Wave or the points of Star |
| [Center X](#center-x-and-center-y) | −1 to 1 | 0.000 | moves the center left or right; no padlock |
| [Center Y](#center-x-and-center-y) | −0.5 to 0.5 | 0.000 | moves the center down or up; no padlock |
| [Flow](#flow) (Motion) | −4 to 4, in steps of 0.25 | 0.00 | sets the colors flowing along the sweep; hidden while Edges is on Clamp |
| [Evolve](#evolve) (Motion) | 0 to 4, in steps of 0.25 | 0.00 | sets the wobbles of Distort churning |

Every dial with a padlock works the same way with the ring and **Randomize**, unless its section
says otherwise: each tile of the ring may change it (a slider moves a little, a choice switches
now and then, both more toward **Wild**), **Randomize** gives it a new value at random, and its
padlock keeps both away. See [Locks and Randomize](locks-randomize.md). Each section below ends
with what the ring does with that dial in particular.

Each section also has a dial strip: the starting look drawn at five values of the dial, from its
lowest to its highest (or once for each option of a choice), with the value under each picture.
Everything else in the strip is the starting look.

## The sweep

### Shape

Shape picks the kind of sweep: the path the colors follow from the gradient's left end to its
right end. It's a list of seven:

- **Linear**: straight across the picture, from one side to the other.
- **Radial**: outward from the center, in rings.
- **Angular**: round the center, like the hand of a clock. The starting look's shape.
- **Diamond**: outward from the center, in diamond-shaped rings.
- **Square**: outward from the center, in square rings.
- **Wave**: straight across, like Linear, in bands that wave. **Frequency** sets how many waves.
- **Star**: outward from the center, in star-shaped rings. **Frequency** sets how many points.

To choose one, click the **Shape** list, then click a shape.

![Shape, once for each of its seven options, on Gradient Lab's starting look](shot:strip-gradient-shape)

Every picture in the strip keeps the starting look's Twist and Distort, which is why even Linear
curves and every shape has ragged edges.

**The ring:** switches Shape now and then, sometimes to the shape it already has. Lock it to keep
one kind of sweep while the ring varies everything else.

### Angle

Angle turns the whole picture round the sweep's center, in degrees. As the number grows, the
picture turns clockwise; 0 and 360 give the same picture. For Linear and Wave it sets the
direction the colors run; for Angular, where round the circle they start. Radial's rings are
round, so for Radial Angle turns only the wobbles of **Distort**: at Distort 0 it changes nothing
you can see.

![Angle at five values from 0 to 360, on Gradient Lab's starting look](shot:strip-gradient-angle)

**The ring:** moves it like any slider, stopping at 0 and 360 instead of going round. In Animation
Forge, Angle is one of the dials that can go round and round, since its two ends are the same.

### Scale

Scale sets the size of the sweep. Below 1 it's smaller: the colors run across the picture more
often and the twist winds tighter. Above 1 it's larger: you see less of it, so it looks smoother
and less twisted. The wobbles of **Distort** grow and shrink with it.

![Scale at five values from 0.2 to 3, on Gradient Lab's starting look](shot:strip-gradient-scale)

The mouse wheel and a pinch on the main image change Scale too; see
[Moving around the picture](#moving-around-the-picture).

**The ring:** moves it like any slider. Unlike Center X and Center Y, which you also set by moving
the main image, Scale has a padlock, and the ring and **Randomize** change it.

### Twist

Twist winds the sweep into a spiral: each point is turned round the center by an amount that
grows with its distance from the center. At 0 nothing is wound: Angular gives straight spokes of
color, and Linear straight bands. Positive numbers wind one way and negative numbers the other;
the further from 0, the tighter the spiral. Radial's rings are round, so there Twist only swirls
the wobbles of **Distort**.

![Twist at five values from −12 to 12, on Gradient Lab's starting look](shot:strip-gradient-twist)

**The ring:** moves it like any slider. A tile whose Twist has crossed 0 winds the other way.

## How the colors run

### Repeats

Repeats sets how many times the colors run along the sweep. At 1 the gradient runs once, from its
left end to its right end; at 2, the start, twice; at 8, eight times, in narrow bands. Below 1
only part of the gradient is used: at 0.25, its first quarter, so the starting look turns almost
all dark purple, the left end of Aurora. What the colors do at the end of each run is up to
**Edges**.

![Repeats at five values from 0.25 to 8, on Gradient Lab's starting look](shot:strip-gradient-repeats)

In Angular, the colors run round the center Repeats times. With **Edges** on Mirror, an even
whole number (2, 4, 6 or 8) closes the circle smoothly; any other number leaves a hard line
running out from the center, where the last run meets the first, as the strip shows at 0.25, 2.19
and 4.13. At 6.06, so close to 6, the line is there too, but faint.

**The ring:** moves it like any slider.

### Offset

Offset slides the colors along the sweep, as if the gradient were pushed along its bar: at 0.25,
every point takes the color a quarter of the bar further on. What you see at 1 depends on
**Edges**: on Repeat, 1 looks the same as 0, as the colors have gone round once; on Mirror, 1
gives the colors in reverse; on Clamp, raising Offset pushes more and more of the picture past the
gradient's right end, into its last color.

![Offset at five values from 0 to 1, on Gradient Lab's starting look](shot:strip-gradient-offset)

**Flow**, in the Motion section, slides the colors the same way while the look plays.

**The ring:** moves it like any slider, stopping at 0 and 1. In Animation Forge, Offset can go
round and round, like Angle.

### Edges

Edges sets what happens where the sweep runs past either end of the gradient. It does that
whenever Repeats is above 1 or Offset above 0, and wherever Distort pushes a point over an end.

- **Clamp**: everything past an end takes that end's color. In the starting look, the second run
  becomes one flat area of pink, Aurora's last color.
- **Repeat**: the colors start again from the gradient's left end, with a hard edge where its last
  color meets its first, unless the gradient starts and ends with the same color (as Spectrum
  does).
- **Mirror**: the colors run back the other way, so every turn is smooth. The start.

![Edges, once for each option, on Gradient Lab's starting look](shot:strip-gradient-wrap)

While Edges is on Clamp, the Motion section hides **Flow**: colors that stop at the gradient's
ends have nowhere to flow to. See
[Dials that appear only in some cases](looks-dials-forges.md#dials-that-appear-only-in-some-cases).

**The ring:** switches Edges now and then. A tile that lands on Clamp keeps Flow's value, but its
colors don't flow.

## Distort and Frequency

### Distort

Distort roughens the sweep with cloudy wobbles: it pushes each point a little along the gradient
by an amount taken from a soft, cloud-like noise, so straight bands turn ragged and smooth
spirals turn smoky. At 0 the sweep is perfectly smooth; at 1.5 it breaks up into blotches.

![Distort at five values from 0 to 1.5, on Gradient Lab's starting look](shot:strip-gradient-distort)

The noise comes from the look's random [[pattern]]: a new pattern moves the wobbles, and locking
**Pattern** keeps them where they are (see
[Locking the pattern](locks-randomize.md#locking-the-pattern)). The wobbles are the only thing
in Gradient Lab drawn at random, so at Distort 0 the pattern changes nothing.

**The ring:** moves it like any slider. The ring's new patterns show only through Distort.

### Frequency

Frequency counts the waves of **Wave** and the points of **Star**: at 5, the start, Star has five
points. It takes whole numbers from 1 to 16; higher numbers give more, narrower waves or points.
With any other shape it changes nothing, though it's always shown.

![Frequency at five values from 1 to 16, on the starting look with Shape on Wave](shot:strip-gradient-freq)

**The ring:** changes it in whole steps, whatever the shape. With a shape other than Wave or Star,
a tile in which only Frequency changed looks just like the main image. Animation Forge can't set
Frequency moving, since it takes only whole numbers.

## Moving around the picture

Point at the main image and the hint along its bottom edge reads "Drag to move the center ·
scroll to scale" ("pinch to scale" on a touch screen):

- **Drag** to move the center of the sweep: it follows the pointer. This sets **Center X** and
  **Center Y**.
- **Turn the mouse wheel**, or **pinch**, to change **Scale**. Turning the wheel away from you,
  or spreading your fingers, makes the sweep smaller; toward you, or pinching together, makes it
  larger. That's the other way round from most forges.

![Gradient Lab's starting look before and after a drag up and to the right, drawn side by side](shot:gradient-nav)

Here the drag went a quarter of the main image's height up and a quarter to the right, and the
sweep's center went with it. Each burst of dragging and turning is one step for **Undo**. See
[Moving around the picture](navigating.md#gradient-lab) for the gestures in every forge.

### Center X and Center Y

Center X moves the sweep's center left (below 0) or right (above 0), and Center Y down (below 0)
or up (above 0). Both count in heights of the picture from its middle: Center Y runs from −0.5,
the bottom edge, to 0.5, the top edge. Center X runs from −1 to 1, which in the Square format
reaches half a picture past the left and right edges (in the 16:9 format, the edges are at about
−0.89 and 0.89). A drag stops at these ends.

Angle turns the picture round this center, Twist winds round it, and the rings of Radial,
Diamond, Square and Star grow from it. Use the two sliders to set the center exactly.

**The ring:** never changes Center X and Center Y, so they have no padlock, and every tile has
the main image's center. **Randomize** puts them back to 0, the middle of the picture.

## Gradient Lab's motions

Gradient Lab has two [[motion|motions]] of its own, in the Motion section at the end of the
inspector. Each is a speed: how many times the motion goes round in one loop of the look, which
lasts 8 seconds at first (**Loop length**, above them, sets it). At 0, the start, nothing moves;
at 1 the motion goes round once a loop; a negative speed runs it the other way. While **Mode** is
on **Loop**, a speed is rounded to a whole number of times round, at least once, so that the end
of the loop meets its start: 0.25 and 1 both go round once.

To set the colors flowing:

1. In the Motion section, drag **Flow** to 1.00.
2. Press **Play** on the main image, or press **P**.

![Gradient Lab's Motion section with Flow at 1](shot:gradient-motion)

1. **Flow**, here at 1.00.
2. **Evolve**, still at 0.00.

Press **Play** with both at 0 and a message says "Nothing moves yet: turn up a Motion dial, or
right-click and Animate".

Both motions have padlocks. The ring changes them only while the look plays (see
[The ring while a look plays](ring.md#the-ring-while-a-look-plays)), and **Randomize** keeps them
as they are while it's paused. For **Play** and **Pause**, the time bar, **Loop length** and
**Mode**, see [Motion](motion.md).

### Flow

Flow slides the colors along the sweep, the way **Offset** does, over and over: round the center
in Angular, in or out in Radial, across in Linear. Each time round, the bands move on by exactly
one repeat of their pattern, so the picture comes back to where it started.

![Flow at 1 on Gradient Lab's starting look: the colors go round once in a 4-second loop](shot:clip-gradient-mFlow)

Flow is hidden while **Edges** is on Clamp. It keeps its value, and comes back with Repeat or
Mirror.

**The ring:** while the look plays, it may set a still Flow moving, change its speed or stop it.
Lock Flow to keep its speed.

### Evolve

Evolve sets the wobbles of **Distort** churning, like smoke: they change shape smoothly, and at
the end of the loop they're back as they started. It runs from 0 to 4; it has no backward. With
Distort at 0 there are no wobbles, so Evolve shows nothing.

![Evolve at 1 on Gradient Lab's starting look, over a 4-second loop](shot:clip-gradient-mEvolve)

**The ring:** while the look plays, it may set a still Evolve moving, change its speed or stop it.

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
  set dials such as Angle and Twist moving.
- **Warp**, **Relief** and **Blend**, under **Open in Texture Forge**, send the picture to Texture
  Forge, to bend, light or blend its texture; see [Pictures](pictures.md).

On a phone, **Animate** is in **⋯ More › Motion**, and **Warp**, **Relief** and **Blend** are in
**⋯ More › Picture**, under "Send to Texture Forge".

## Tips

- **See the shape plainly.** Set **Twist** and **Distort** to 0 to see what a Shape does, then
  bring them back up.
- **Smooth Angular sweeps.** With **Edges** on Mirror, keep **Repeats** at 2, 4, 6 or 8.
- **Endless color.** The Spectrum palette starts and ends with the same red, so with **Edges** on
  Repeat its colors go round without a hard edge.
- **Variations on one idea.** Lock **Shape** and **Edges**, then press **Space** for ring after
  ring of sweeps of that kind.
- **Keep the wobbles.** Lock **Pattern** to keep Distort's wobbles while the ring varies the rest.
  Unlock it to try new ones.
- **Hard stripes.** Two color stops at the same Position make a hard edge between two colors,
  which Gradient Lab turns into sharp stripes or rings. See [Color stops](color.md#color-stops).
- **A slow, smooth loop.** Set **Flow** to 1 and make **Loop length** longer: the colors still go
  round exactly once, just more slowly.

## Related

- [Looks, dials and forges](looks-dials-forges.md)
- [Color](color.md)
- [The ring of 12](ring.md)
- [Locks and Randomize](locks-randomize.md)
- [Moving around the picture](navigating.md)
- [Spheroid Forge](spheroid-forge.md)
- [Glossary](glossary.md)
