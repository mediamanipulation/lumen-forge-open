# Spheroid Forge

Spheroid Forge draws [[orb|orbs]]: shiny balls, lit by one light, in front of a backdrop. Its dials
set how many orbs there are and how they're laid out, how big they are, how they take the colors
of the look's gradient, where the light comes from and how it shines on them, whether they're
solid or glassy, the shadows they cast, and what's behind them. Its tab's tooltip sums it up:
"Lit, glassy, gradient-mapped orbs".

It's the second [[forge]]: the second tab in the desktop top bar (key **2**), and the **Spheroid**
chip on a phone.

## What Spheroid Forge makes

Each orb is drawn as a ball: lit on the side facing the light, shaded on the other side, with a
bright spot where the light shines straight back at you. Its colors come from the look's
[[gradient]], in one of four ways (see [Coloring](#coloring)). Where orbs overlap, the nearer one
hides the other.

![Six Spheroid Forge looks: the starting look and five others, drawn side by side](shot:spheroids-gallery)

Under each picture are the main dials that differ from the [[starting look]], then the palette.
The starting look has 14 orbs of different sizes, scattered at random, each in a color of the Gold
leaf palette, lit from the upper left, in front of a darkened run of the same colors.

## The panel

On the desktop, Spheroid Forge's dials are in the inspector, in the section headed "Spheroid
Forge", between the Gradient section (the colors; see [Color](color.md)) and the Motion section.
It's a long section: scroll the inspector to see all of it.

![Spheroid Forge's section of the inspector, showing the starting look's values](shot:spheroids-panel)

1. **Count**, **Layout**, **Size**, **Size variance** and **Orbit spin** set the orbs: how many,
   where they sit and how big they are. See [The orbs](#the-orbs).
2. **Coloring** sets how the orbs take the gradient's colors. See
   [The orbs' colors](#the-orbs-colors).
3. **Light angle**, **Light height**, **Ambient**, **Highlight**, **Gloss** and **Rim glow** set
   the light. See [The light](#the-light).
4. **Glass**, **Refraction** and **Shadow** make the orbs see-through and set their shadows. See
   [Glass and shadow](#glass-and-shadow).
5. **Background**, **Backdrop color** and **Backdrop dim** set what's behind the orbs. See
   [The background](#the-background).

Every dial in the section has a padlock. The Motion section, at the end of the inspector, holds
Spheroid Forge's two motions, **Float** and **Light circles**; see
[Spheroid Forge's motions](#spheroid-forge-s-motions).

:::note
{badge:phone} On a phone, only **Float** and **Light circles** can be set by hand, in **⋯ More ›
Motion**. The ring, **Randomize** and the **Palettes** buttons still change everything else, and
a drag or a pinch on the main image moves the light and resizes the orbs.
:::

## The dials at a glance

| Dial | Range or options | Starts at | What it does |
|---|---|---|---|
| [Count](#count) | 1 to 48, whole numbers | 14 | how many orbs there are |
| [Layout](#layout) | Scatter, Grid, Orbit, Cluster | Scatter | where the orbs sit |
| [Size](#size) | 0.2 to 2.5 | 1.00 | makes every orb smaller or larger |
| [Size variance](#size-variance) | 0 to 0.9 | 0.500 | makes some orbs smaller than others |
| [Orbit spin](#orbit-spin) | 0 to 360, whole numbers | 0 | turns the ring of orbs; only for Orbit |
| [Coloring](#coloring) | Per orb, Shade map, Iridescent, Sequence | Per orb | how the orbs take the gradient's colors |
| [Light angle](#light-angle) | 0 to 360, whole numbers | 135 | which side the light comes from |
| [Light height](#light-height) | 5 to 85, whole numbers | 45 | how high the light is: from the side or from the front |
| [Ambient](#ambient) | 0 to 0.8 | 0.180 | how much light reaches the shaded side |
| [Highlight](#highlight) | 0 to 2 | 0.900 | how bright the shiny spot on each orb is |
| [Gloss](#gloss) | 2 to 200 | 48.0 | how small and sharp the shiny spot is |
| [Rim glow](#rim-glow) | 0 to 1.5 | 0.350 | a glow round each orb's edge |
| [Glass](#glass) | 0 to 1 | 0.000 | makes the orbs see-through |
| [Refraction](#refraction) | 0 to 1.5 | 0.600 | how much glassy orbs bend what's behind them; only with Glass above 0 |
| [Shadow](#shadow) | 0 to 1 | 0.600 | how dark the orbs' shadows are |
| [Background](#background) | Gradient, Solid, Black | Gradient | what's behind the orbs |
| [Backdrop color](#backdrop-color) | any color | a near-black blue (#12121a) | the backdrop's color; only for Solid |
| [Backdrop dim](#backdrop-dim) | 0 to 1 | 0.650 | darkens the backdrop; only for Gradient |
| [Float](#float) (Motion) | −4 to 4, in steps of 0.25 | 0.00 | sets the orbs drifting |
| [Light circles](#light-circles) (Motion) | −4 to 4, in steps of 0.25 | 0.00 | sets the light going round |

Every dial works the same way with the ring and **Randomize**, unless its section says otherwise:
each tile of the ring may change it (a slider moves a little, a choice switches now and then, a
color shifts a little, all more toward **Wild**), **Randomize** gives it a new value at random,
and its padlock keeps both away. See [Locks and Randomize](locks-randomize.md). Each section below
ends with what the ring does with that dial in particular.

Each section also has a dial strip: the starting look drawn at five values of the dial, from its
lowest to its highest (or once for each option of a choice, or in three colors), with the value
under each picture. Everything else in the strip is the starting look.

## The orbs

### Count

Count is the number of orbs, from 1 to 48. More orbs crowd together and overlap; in Grid and
Orbit, they also get smaller to fit.

![Count at five values from 1 to 48, on Spheroid Forge's starting look](shot:strip-spheroids-count)

**The ring:** changes it in whole steps. Animation Forge can't set Count moving, since it takes
only whole numbers.

### Layout

Layout decides where the orbs sit:

- **Scatter**: anywhere across the picture, at random. The start.
- **Grid**: in rows and columns, evenly spaced, in a square in the middle of the picture. The grid
  is as many orbs wide as it is high; it fills from the bottom left, row by row upward, so when
  Count doesn't fill the square, the top row is left part-empty.
- **Orbit**: evenly spaced round a circle about the middle. **Orbit spin** turns the circle.
- **Cluster**: bunched at random in a round clump about the middle.

![Layout, once for each of its four options, on Spheroid Forge's starting look](shot:strip-spheroids-layout)

In Scatter and Cluster, the look's random [[pattern]] places the orbs: lock **Pattern** to keep
them where they are (see [Locking the pattern](locks-randomize.md#locking-the-pattern)). In Grid
and Orbit their places are set, and the pattern decides only their sizes (with **Size variance**)
and colors (with Coloring on **Per orb**).

**The ring:** switches Layout now and then, sometimes to the layout it already has. Lock it to
keep the arrangement while the ring varies the rest.

### Size

Size makes every orb smaller or larger together: at 2.5 they're two and a half times as large as
at 1, and fill the picture. Each layout has its own sizes to start from: orbs in a grid or round
an orbit get smaller as there are more of them.

![Size at five values from 0.2 to 2.5, on Spheroid Forge's starting look](shot:strip-spheroids-size)

The mouse wheel and a pinch on the main image change Size too; see
[Moving around the picture](#moving-around-the-picture).

**The ring:** moves it like any slider.

### Size variance

Size variance makes some orbs smaller than others. At 0 every orb is the same size (as the
layout sizes them); at 0.5, the start, each orb is shrunk by a random amount of up to half; at
0.9, some are as small as a tenth of the size of the largest. It never makes an orb larger. The
look's pattern decides which orbs shrink and by how much.

![Size variance at five values from 0 to 0.9, on Spheroid Forge's starting look](shot:strip-spheroids-sizeVar)

**The ring:** moves it like any slider.

### Orbit spin

Orbit spin turns the circle of orbs that the **Orbit** layout makes, in degrees: counterclockwise
as the number grows. 0 and 360 give the same picture. With any other layout it changes nothing,
though it's always shown.

![Orbit spin at five values from 0 to 360, on the starting look with Layout on Orbit](shot:strip-spheroids-spin)

**The ring:** moves it like any slider, stopping at 0 and 360 instead of going round, whatever the
layout: outside Orbit, a tile in which only Orbit spin changed looks just like the main image. In
Animation Forge, Orbit spin is one of the dials that can go round and round, so a ring of orbs can
turn.

## The orbs' colors

### Coloring

Coloring decides how the orbs take the colors of the look's gradient:

- **Per orb**: each orb is one color, from a random place along the gradient. The look's pattern
  picks the places. The start.
- **Shade map**: each point of an orb takes its color from how much light falls on it: the
  gradient's left end where it's darkest, its right end where it's brightest. A gradient that
  runs dark, light, dark, light, as Gold leaf and Chrome do, paints bands across each orb.
- **Iridescent**: each point takes its color from the way the orb's surface faces there, so the
  colors run round each orb and change toward its middle, like the sheen on a soap bubble.
- **Sequence**: the orbs take the gradient's colors in order, the first orb its left end and the
  last its right end. In Grid the colors run row by row from the bottom left; in Orbit, round the
  circle.

![Coloring, once for each of its four options, on Spheroid Forge's starting look](shot:strip-spheroids-colorMode)

**The ring:** switches Coloring now and then.

## The light

### Light angle

Light angle sets which side the light comes from, in degrees round the picture: 0 is from the
right, 90 from above, 180 from the left and 270 from below. As the number grows, the light goes
round counterclockwise. The start, 135, lights the orbs from the upper left. 0 and 360 are the
same.

![Light angle at five values from 0 to 360, on Spheroid Forge's starting look](shot:strip-spheroids-lightAz)

Dragging the main image sideways changes Light angle too; see
[Moving around the picture](#moving-around-the-picture).

**The ring:** moves it like any slider, stopping at 0 and 360 instead of going round. In Animation
Forge, Light angle can go round and round; **Light circles**, in the Motion section, does that
while the look plays.

### Light height

Light height sets how high the light is above the picture, from 5 to 85. Low, the light comes
from the side: half of each orb falls into shadow, and the shiny spot sits near its edge. High,
the light comes from almost straight in front, like a camera's flash: the orbs are lit nearly all
over, and the shiny spot sits near the middle.

![Light height at five values from 5 to 85, on Spheroid Forge's starting look](shot:strip-spheroids-lightEl)

Dragging the main image up or down changes Light height too; see
[Moving around the picture](#moving-around-the-picture).

**The ring:** moves it like any slider.

### Ambient

Ambient is the light that reaches every part of the orbs, even the side away from the light. At 0
the shaded side is black; the higher it goes, the lighter the shaded side and the flatter the
orbs look. At 0.8 they're lit almost evenly.

![Ambient at five values from 0 to 0.8, on Spheroid Forge's starting look](shot:strip-spheroids-ambient)

**The ring:** moves it like any slider.

### Highlight

Highlight is how bright the shiny spot on each orb is: the white spot where the light shines
straight back at you. At 0 there's no spot and the orbs look matte, like chalk; at 2 the spot is
bright and wide.

![Highlight at five values from 0 to 2, on Spheroid Forge's starting look; a small change at the low end: look at the bright spot on each orb](shot:strip-spheroids-spec)

**The ring:** moves it like any slider.

### Gloss

Gloss sets how small and sharp the shiny spot is. Low, the spot spreads over the whole lit side:
at 2, the orbs turn almost white. High, it shrinks to a pinpoint, as on polished glass or metal.
Gloss shapes the spot that **Highlight** makes, so at Highlight 0 it changes nothing.

![Gloss at five values from 2 to 200, on Spheroid Forge's starting look](shot:strip-spheroids-shine)

**The ring:** moves it like any slider.

### Rim glow

Rim glow adds a glow round the edge of each orb, as if it were lit from behind as well. It takes
its color from the gradient: the very edge takes the gradient's right end. At 0 there's no glow;
at 1.5, a bright ring.

![Rim glow at five values from 0 to 1.5, on Spheroid Forge's starting look; a small change: look at the edge glow of each orb](shot:strip-spheroids-rim)

**The ring:** moves it like any slider.

## Glass and shadow

### Glass

Glass makes the orbs see-through. At 0 they're solid; as it grows, more of the backdrop shows
through each orb, tinted with the orb's own color and bent by **Refraction**. At 1 they're all
glass. The shiny spot and the rim glow stay, so glass orbs still catch the light. Glass shows
only what's behind it on the backdrop, not the other orbs.

![Glass at five values from 0 to 1, on Spheroid Forge's starting look](shot:strip-spheroids-glass)

On the **Black** background, glass orbs have nothing to show through them and almost vanish:
only their shiny spots and rims remain.

**The ring:** moves it like any slider.

### Refraction

Refraction sets how much a glassy orb bends what's behind it, like a lens. At 0 the backdrop shows
straight through, as through a window; the higher it goes, the further the backdrop seen through
an orb is shifted, most of all near the orb's edge. It matters only when **Glass** is above 0,
though it's always shown.

![Refraction at five values from 0 to 1.5, on the starting look with Glass at 0.8; a small change: look through the glassy orbs](shot:strip-spheroids-refract)

**The ring:** moves it like any slider, even at Glass 0, when a tile in which only Refraction
changed looks just like the main image.

### Shadow

Shadow sets how dark the soft shadow is that each orb casts on the backdrop, on the side away
from the light. At 0 there's none; at 1 they're at their darkest. The higher the light (**Light
height**), the closer the shadows lie under the orbs. A shadow darkens the backdrop, so on the
**Black** background there's nothing for it to darken.

![Shadow at five values from 0 to 1, on Spheroid Forge's starting look; a small change: look under the orbs](shot:strip-spheroids-shadow)

**The ring:** moves it like any slider.

## The background

### Background

Background sets what's behind the orbs:

- **Gradient**: the look's gradient, running up the picture from near its left end at the bottom
  to near its right end at the top, darkened by **Backdrop dim**. The start.
- **Solid**: one color, the **Backdrop color**.
- **Black**: black.

![Background, once for each option, on Spheroid Forge's starting look](shot:strip-spheroids-bgMode)

Glassy orbs show the background through them, so Background changes them too.

**The ring:** switches Background now and then.

### Backdrop color

Backdrop color is the color of the **Solid** background. It starts as a near-black blue
(#12121a). Click its bar to pick another color (see
[Color pickers](looks-dials-forges.md#color-pickers)). With the Gradient or Black background it
changes nothing, though it's always shown.

![Backdrop color in three colors, on the starting look with Background on Solid](shot:strip-spheroids-bgColor)

**The ring:** shifts its hue, how vivid it is and its brightness a little, even when Background
isn't on Solid, when a tile in which only the Backdrop color changed looks just like the main
image. **Randomize** picks any color.

### Backdrop dim

Backdrop dim darkens the **Gradient** background, so the orbs stand out: at 0 the backdrop has the
gradient's full colors, and at 1 it's black. With the Solid or Black background it changes
nothing, though it's always shown.

![Backdrop dim at five values from 0 to 1, on Spheroid Forge's starting look](shot:strip-spheroids-bgDim)

**The ring:** moves it like any slider, even when Background isn't on Gradient, when a tile in
which only Backdrop dim changed looks just like the main image.

## Moving around the picture

Point at the main image and the hint along its bottom edge reads "Drag to move the light · scroll
to resize orbs" ("pinch to resize orbs" on a touch screen):

- **Drag sideways** to swing the light round the orbs. This changes **Light angle**: a sideways
  drag as long as the image is high turns the light two-thirds of the way round, and it goes on
  round past 360.
- **Drag up or down** to raise or lower the light. This changes **Light height**: up raises it.
  It stops at 5 and 85.
- **Turn the mouse wheel**, or **pinch**, to make every orb larger or smaller. This changes
  **Size**: away from you, or fingers apart, makes them larger. It stops at 0.2 and 2.5.

The three dials keep their padlocks: the ring changes them like any other dial, and a padlock
doesn't stop you dragging a locked one. Each burst of dragging and turning is one step for
**Undo**. See [Spheroid Forge](navigating.md#spheroid-forge) in "Moving around the picture" for a
before-and-after picture of a drag.

## Spheroid Forge's motions

Spheroid Forge has two [[motion|motions]] of its own, in the Motion section at the end of the
inspector. Each is a speed: how many times the motion goes round in one loop of the look, which
lasts 8 seconds at first (**Loop length**, above them, sets it). At 0, the start, nothing moves;
at 1 the motion goes round once a loop; a negative speed runs it the other way. While **Mode** is
on **Loop**, a speed is rounded to a whole number of times round, at least once, so that the end
of the loop meets its start: 0.25 and 1 both go round once.

To set the orbs floating:

1. In the Motion section, drag **Float** to 1.00.
2. Press **Play** on the main image, or press **P**.

![Spheroid Forge's Motion section with Float at 1](shot:spheroids-motion)

1. **Float**, here at 1.00.
2. **Light circles**, still at 0.00.

Both motions have padlocks. The ring changes them only while the look plays (see
[The ring while a look plays](ring.md#the-ring-while-a-look-plays)), and **Randomize** keeps them
as they are while it's paused. For **Play** and **Pause**, the time bar, **Loop length** and
**Mode**, see [Motion](motion.md).

### Float

Float sets each orb drifting round a small circle of its own, with its shadow. Some go round once
each time round, some twice, each from its own starting point; the largest circles are about an
eighth of the picture's height across. Every orb starts and ends the loop where the still look
puts it.
A negative speed sends them round the other way.

![Float at 1 on Spheroid Forge's starting look, over a 4-second loop](shot:clip-spheroids-mFloat)

**The ring:** while the look plays, it may set a still Float moving, change its speed or stop it.

### Light circles

Light circles swings the light once round the orbs each time round, starting from the **Light
angle** you set; Light height stays as it is. At a positive speed the light goes round
counterclockwise, the way Light angle grows; at a negative speed, clockwise. The shiny spots, the
shading and the shadows all follow it.

![Light circles at 1 on Spheroid Forge's starting look: the light goes round once in a 4-second loop](shot:clip-spheroids-mLight)

**The ring:** while the look plays, it may set a still Light circles moving, change its speed or
stop it.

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
  set dials such as Size and Glass moving.
- **Warp**, **Relief** and **Blend**, under **Open in Texture Forge**, send the picture to Texture
  Forge, to bend, light or blend its texture; see [Pictures](pictures.md).

On a phone, **Animate** is in **⋯ More › Motion**, and **Warp**, **Relief** and **Blend** are in
**⋯ More › Picture**, under "Send to Texture Forge".

## Tips

- **Colors in order.** Set Coloring to **Sequence** with the **Grid** or **Orbit** layout, and the
  orbs run through the gradient row by row or round the circle.
- **Banded orbs.** **Shade map** with a palette that goes dark and light by turns, such as Gold
  leaf or Chrome, paints stripes across each orb; with one that runs from dark to light, such as
  Ember, it shades them smoothly.
- **Glass needs something behind it.** Glassy orbs look best over the **Gradient** background
  with **Backdrop dim** low; over **Black** they almost vanish.
- **Visible shadows.** Shadows show best on a light **Solid** backdrop, and not at all on
  **Black**.
- **Drama.** Set **Light height** low and **Ambient** near 0: each orb becomes a bright crescent
  against the dark.
- **Keep the arrangement.** Lock **Layout**, **Count** and **Pattern**, then press **Space**: the
  ring varies the light and colors while the orbs stay put.
- **Matte orbs.** Set **Highlight** to 0 for orbs without a shiny spot; **Gloss** then changes
  nothing.

## Related

- [Looks, dials and forges](looks-dials-forges.md)
- [Color](color.md)
- [The ring of 12](ring.md)
- [Locks and Randomize](locks-randomize.md)
- [Moving around the picture](navigating.md)
- [Gradient Lab](gradient-lab.md)
- [Glossary](glossary.md)
