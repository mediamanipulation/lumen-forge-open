# Signal Rain

Signal Rain draws streaks that look like a video signal smeared and broken up: thin upright lines
in columns, chopped into dashes, each with a dark halo round it, over a blotchy backdrop. Its dials
set how many streaks there are and how they're broken, the halo and the backdrop, and how much
damage the "video" shows: blocks, coarse pixels, flat bands of color and fine screen lines. Its
tab's tooltip sums it up: "Smeared video streaks, dashes and halos".

It's the fifth [[forge]]: the fifth tab in the desktop top bar (key **5**), and the **Signal Rain**
chip on a phone.

## What Signal Rain makes

Signal Rain divides the picture into narrow upright columns. Some of the columns hold a streak, a
line running down the picture; the rest stay empty. Each streak is broken into dashes, wobbles a
little from side to side, and carries a dark band on each side of it, the halo, like the dark edge
an oversharpened video gives a bright line. Behind the streaks lies the backdrop: soft blotches,
stretched along the streaks.

The colors come from the look's [[gradient]]: the backdrop takes its darker part, from the left
end to about three fifths along, and the streaks its lightest part, at the right end.

![Six Signal Rain looks: the starting look and five others, drawn side by side](shot:streaks-gallery)

Under each picture are the main dials that differ from the [[starting look]], then the palette.
The starting look has thin streaks on a deep blue backdrop, in Signal Rain's own navy-to-lavender
colors, which aren't one of the eight palettes (see [Color](color.md)).

Which columns hold a streak, where the dashes break and where the blotches lie all come from the
look's random [[pattern]]: lock **Pattern** to keep them while the ring varies the rest (see
[Locking the pattern](locks-randomize.md#locking-the-pattern)).

## The panel

On the desktop, Signal Rain's dials are in the inspector, in the section headed "Signal Rain",
between the Gradient section (the colors; see [Color](color.md)) and the Motion section. It's a
long section: scroll the inspector to see all of it.

![Signal Rain's section of the inspector, showing the starting look's values](shot:streaks-panel)

1. **Columns**, **Density**, **Density drift**, **Line width**, **Dash rate**, **Gaps**, **Ragged
   edges** and **Wobble** shape the streaks. See [The streaks](#the-streaks).
2. **Halo size**, **Halo darkness** and **Backdrop** set the dark band round each streak and the
   blotches behind. See [The halo and the backdrop](#the-halo-and-the-backdrop).
3. **Blockiness**, **Pixelate**, **Posterize** and **Screen lines** add the damage of a poor video
   signal. See [The video look](#the-video-look).
4. **Angle** turns the streaks. See [The view](#the-view).
5. **Scale**, **Offset X** and **Offset Y** say how big the streaks are and which part of them you
   see. They have no padlock: they're the dials you set by dragging the main image and turning the
   wheel over it. See [The view](#the-view).

The Motion section, at the end of the inspector, holds Signal Rain's two motions, **Fall** and
**Flicker**; see [Signal Rain's motions](#signal-rain-s-motions).

:::note
{badge:phone} On a phone, only **Fall** and **Flicker** can be set by hand, in **⋯ More ›
Motion**. The ring, **Randomize** and the **Palettes** buttons still change everything else, and
a drag or a pinch on the main image slides and resizes the streaks.
:::

## The dials at a glance

| Dial | Range or options | Starts at | What it does |
|---|---|---|---|
| [Columns](#columns) | 20 to 400, whole numbers | 85 | how many columns the streaks stand in: more makes them thinner and closer |
| [Density](#density) | 0 to 1 | 0.520 | how many of the columns hold a streak |
| [Density drift](#density-drift) | 0 to 1 | 0.700 | lets the number of streaks vary across the picture |
| [Line width](#line-width) | 0.3 to 2.5 | 1.50 | how wide the streaks are |
| [Dash rate](#dash-rate) | 0.5 to 30 | 3.5 | how often the streaks break: long lines or short dashes |
| [Gaps](#gaps) | 0 to 0.9 | 0.480 | how much of each streak is gap |
| [Ragged edges](#ragged-edges) | 0 to 1 | 0.800 | makes each streak swell and narrow along its length |
| [Wobble](#wobble) | 0 to 1 | 0.500 | bends the streaks a little from side to side |
| [Halo size](#halo-size) | 0 to 1 | 0.450 | how wide the dark band round each streak is |
| [Halo darkness](#halo-darkness) | 0 to 1 | 0.700 | how dark that band is |
| [Backdrop](#backdrop) | 0 to 1 | 0.750 | how bright the blotches behind the streaks are |
| [Blockiness](#blockiness) | 0 to 1 | 0.400 | turns the backdrop into square blocks |
| [Pixelate](#pixelate) | 0 to 1 | 0.550 | draws everything in coarse square pixels |
| [Posterize](#posterize) | 0 to 12, whole numbers | 0 | rounds the shades to a few flat steps; 0 and 1 leave them smooth |
| [Screen lines](#screen-lines) | 0 to 1 | 0.120 | adds fine dark lines across the picture, like an old screen |
| [Angle](#angle) | −90 to 90, whole numbers | 0 | tilts the streaks, in degrees |
| [Scale](#scale) | 0.5 to 4 | 1.00 | how far out you're looking: higher makes the streaks smaller and more; no padlock |
| [Offset X](#offset-x-and-offset-y) | −50 to 50 | 0.0 | slides the streaks sideways; no padlock |
| [Offset Y](#offset-x-and-offset-y) | −50 to 50 | 0.0 | slides the streaks up and down; no padlock |
| [Fall](#fall) (Motion) | −4 to 4, in steps of 0.25 | 0.00 | sets the dashes running down their columns |
| [Flicker](#flicker) (Motion) | −4 to 4, in steps of 0.25 | 0.00 | makes each streak brighten and dim |

Every dial with a padlock works the same way with the ring and **Randomize**, unless its section
says otherwise: each tile of the ring may change it (a slider moves a little, more toward
**Wild**), **Randomize** gives it a new value at random, and its padlock keeps both away. See
[Locks and Randomize](locks-randomize.md). Each section below ends with what the ring does with
that dial in particular.

Each section also has a dial strip: the starting look drawn at five values of the dial, from its
lowest to its highest, with the value under each picture. Everything else in the strip is the
starting look. Many of Signal Rain's dials change the starting look only a little, and their
strips say what to look at. For the faintest, a close-up follows, drawn where the dial's change
shows plainly.

## The streaks

### Columns

Columns sets how many columns fit across a width equal to the picture's height: at the starting
85, a square picture has 85 columns side by side, and a wider [[format]] fits more. Each column holds at most one streak, and a streak's width is a share of
its column's, so more columns give thinner streaks, closer together: at 20 they're a few broad
bars, at 400 a fine mesh. Columns also sets the size of the blocks that **Blockiness** draws.

![Columns at five values from 20 to 400, on Signal Rain's starting look](shot:strip-streaks-columns)

**The ring:** changes it in whole steps. Animation Forge can't set Columns moving, since it takes
only whole numbers.

### Density

Density sets the share of the columns that hold a streak. At 1 the streaks crowd together, and at
0 there would be none. **Density drift** moves the share up in some stretches of the picture and
down in others, so at the starting 0.700 a handful of streaks remain at 0, as the strip shows, and
a few gaps at 1. Which columns get a streak comes from the look's pattern.

![Density at five values from 0 to 1, on Signal Rain's starting look](shot:strip-streaks-density)

**The ring:** moves it like any slider.

### Density drift

Density drift lets the number of streaks vary slowly across the picture: some stretches get more
streaks than **Density** says, others fewer. At 0 the streaks are spread evenly; the higher it
goes, the more they gather in clumps with emptier stretches between.

![Density drift at five values from 0 to 1, on Signal Rain's starting look; a small change: some columns thin out or fill in across the picture](shot:strip-streaks-clump)

The clumps are wide, so they show best when you look from further out at a few streaks:

![Density drift at 0 and 1, on the starting look with Density 0.15, Scale 4, Pixelate 0 and Backdrop 0.3](shot:streaks-drift)

**The ring:** moves it like any slider.

### Line width

Line width sets how wide the streaks are, as a share of their columns. Each column's streak has a
width of its own, picked from the look's pattern, and Line width scales them all. At 0.3 they're
hairlines; at 2.5 the widest are wider than their column and spill into the next.

![Line width at five values from 0.3 to 2.5, on Signal Rain's starting look](shot:strip-streaks-width)

**The ring:** moves it like any slider.

### Dash rate

Dash rate sets how often the streaks break up along their length. At 0.5 they're long, almost
unbroken lines; at 30 they're rows of short dots. Each column breaks at a rate of its own, from a
little over half to nearly twice the dial's value, so the dashes never line up across the
picture.

![Dash rate at five values from 0.5 to 30, on Signal Rain's starting look](shot:strip-streaks-dashFreq)

**The ring:** moves it like any slider.

### Gaps

Gaps sets how much of each streak is gap between the dashes. At 0 the streaks are unbroken, or
nearly, from top to bottom; at 0.9, the highest, only a few short dashes are left.

![Gaps at five values from 0 to 0.9, on Signal Rain's starting look](shot:strip-streaks-gaps)

**The ring:** moves it like any slider.

### Ragged edges

Ragged edges makes each streak swell and narrow along its length, by up to about a third of its
width either way at 1. At 0 every streak keeps one width all the way.

![Ragged edges at five values from 0 to 1, on Signal Rain's starting look; a small change: look at how evenly wide each streak is](shot:strip-streaks-ragged)

On the starting look's short dashes it hardly shows. On long, wide streaks it does:

![Ragged edges at 0 and 1, on the starting look with Gaps 0, Columns 20, Line width 1.2, Pixelate 0 and Density 0.6](shot:streaks-ragged)

**The ring:** moves it like any slider.

### Wobble

Wobble bends the streaks a little from side to side, in long, gentle curves, by up to about two
fifths of a column's width either way at 1. At 0 they run dead straight.

![Wobble at five values from 0 to 1, on Signal Rain's starting look; a small change: look at how straight the streaks run](shot:strip-streaks-wobble)

On long, thin streaks the bends are plain to see:

![Wobble at 0 and 1, on the starting look with Gaps 0, Columns 20, Line width 0.6, Pixelate 0 and Density 0.6](shot:streaks-wobble)

**The ring:** moves it like any slider.

## The halo and the backdrop

The halo is a dark band on either side of each streak. It darkens the backdrop next to the
streak, the way an oversharpened video darkens the edge of a bright line, and it runs a little
past the ends of each dash. Two dials set it: **Halo size** for how far it reaches, and **Halo
darkness** for how dark it is. It shows only against the backdrop, so with **Backdrop** at 0,
when the backdrop is already the gradient's darkest color, there's nothing for it to darken.

![The halo up close, on the starting look with Backdrop 1, Pixelate 0, Scale 0.5 and Density 0.35](shot:streaks-halo)

On the left, Halo darkness is 0, and the streaks have no dark band at all. In the middle, Halo
darkness is 1 but Halo size is 0: a thin dark edge hugs each streak. On the right, both are 1: a
wide black band surrounds each streak.

### Halo size

Halo size sets how far the dark band reaches out from each streak: at 1, more than half a column's
width beyond the streak's edge. At 0 only a thin edge is left, right against the streak.

![Halo size at five values from 0 to 1, on Signal Rain's starting look; a small change: look at the dark band round each streak](shot:strip-streaks-halo)

**The ring:** moves it like any slider.

### Halo darkness

Halo darkness sets how dark the band is. At 1 it takes the backdrop all the way down to the
gradient's darkest color; at 0 it doesn't darken it at all, whatever **Halo size** says.
**Flicker**, in the Motion section, makes the bands darken and fade as the look plays.

![Halo darkness at five values from 0 to 1, on Signal Rain's starting look; a small change: look at how dark the band round each streak is](shot:strip-streaks-haloDark)

**The ring:** moves it like any slider.

### Backdrop

Backdrop sets how bright the blotches behind the streaks are. At 0 the backdrop is one flat color,
the gradient's left end, and the streaks stand on darkness. Raising it brings up soft blotches,
stretched along the streaks, in the darker part of the gradient: at 1 they reach about three
fifths along it.

![Backdrop at five values from 0 to 1, on Signal Rain's starting look](shot:strip-streaks-bgLevel)

**The ring:** moves it like any slider.

## The video look

These four dials add the faults of a poor video signal. Pixelate, Posterize and Screen lines act on
the whole picture, streaks and all; Blockiness acts on the backdrop alone.

### Blockiness

Blockiness turns the backdrop's soft blotches into square blocks of flat color, like video
squeezed into too small a file. At 0 the blotches are smooth; at 1 they're all blocks. The blocks'
size goes with **Columns**: at the starting 85 there are about ten of them down the height of the
picture, and more columns give smaller blocks. The streaks stay as they are.

![Blockiness at five values from 0 to 1, on the starting look with Density 0.1 and Backdrop 1](shot:strip-streaks-blocks)

The strip has few streaks and the brightest backdrop, so the blocks show.

**The ring:** moves it like any slider.

### Pixelate

Pixelate draws the whole picture in coarse square pixels, like a small video blown up to fill
the screen: streak edges come out stepped. At 1 the picture is 110 of these pixels high; at the
starting 0.55, about 200. Below about 0.05 it's off. The pixels are a share of the picture's
height, not of your screen, so an export at any size looks the same, only larger.

![Pixelate at five values from 0 to 1, on Signal Rain's starting look; a small change: look at how blocky the streak edges are](shot:strip-streaks-pixel)

**The ring:** moves it like any slider.

### Posterize

Posterize rounds every shade in the picture to one of a few evenly spaced steps along the
gradient, so smooth shading turns into flat bands of color, like a poster printed with a few
inks. At 0 and 1 it's off. At 2 there are three steps (the gradient's two ends and its middle),
at 3 four, and so on: the higher the number, the more steps, and the closer the picture comes to
the smooth original. Low numbers can push the dim backdrop down to black in places and up to a
lighter flat color in others, as at 3 in the strip.

![Posterize at five values from 0 to 12, on Signal Rain's starting look](shot:strip-streaks-levels)

**The ring:** changes it in whole steps. Animation Forge can't set Posterize moving, since it
takes only whole numbers.

### Screen lines

Screen lines lays fine dark lines across the picture, like the lines of an old television
screen. At 0 there are none; at 1 every line darkens the picture by about a third. The lines are
always 3 pixels apart in the picture as it's drawn, whatever its size: the main image, a ring
tile and an export each have their own count, and on a big export they're far finer than on the
screen.

![Screen lines at five values from 0 to 1, on Signal Rain's starting look; a small change: look for the fine screen lines](shot:strip-streaks-scan)

**The ring:** moves it like any slider.

## The view

### Angle

Angle tilts the streaks, in degrees. At 0 they run straight down. Positive angles tilt their tops
to the right, negative angles to the left, and at 90 and −90 they lie flat. The picture turns
about its middle.

90 and −90 both lay the streaks flat, but they aren't the same picture: one is the other turned
half round, so the dashes and blotches sit in different places.

![Angle at five values from −90 to 90, on Signal Rain's starting look](shot:strip-streaks-angle)

**The ring:** moves it like any slider, stopping at −90 and 90 instead of going round. In
Animation Forge, Angle is one of the dials that can go round and round; since −90 and 90 aren't
the same picture, the streaks jump to another arrangement each time the angle passes 90.

### Scale

Scale says how far out you're looking. At 1, the start, you see the streaks at their own size.
Higher values look further out, so the streaks come out smaller and more of them fit: at 4, four
times as many columns cross the picture, each a quarter as wide. Lower values come closer: at 0.5
the streaks are twice as big. Turning the mouse wheel over the main image, or pinching it, changes
Scale; see [Moving around the picture](#moving-around-the-picture).

**The ring:** never changes it, so it has no padlock. **Randomize** puts it back to 1. In
Animation Forge, Scale can be set moving, so the streaks seem to come closer and go away.

### Offset X and Offset Y

Offset X and Offset Y say which part of the field of streaks you're looking at: Offset X
slides it sideways, Offset Y up and down. Each runs from −50 to 50 and starts at 0. Dragging the
main image changes them. At an **Angle** other than 0 they slide the streaks along the tilted
columns and across them, rather than straight across and straight up.

**The ring:** never changes them, so they have no padlock. **Randomize** puts them back to 0. In
Animation Forge, they can be set moving, to slide the field of streaks along.

## Moving around the picture

Point at the main image and the hint along its bottom edge reads "Drag to slide the streaks ·
scroll to scale" ("pinch to scale" on a touch screen):

- **Drag** to slide the streaks. With **Angle** at 0 they follow the pointer; at another angle
  they slide at a slant to it. This changes **Offset X** and **Offset Y**, which stop at −50 and
  50.
- **Turn the mouse wheel**, or **pinch**, to change **Scale**, from 0.5 to 4. Away from you, or
  fingers apart, makes the streaks bigger and fewer; toward you, or fingers together, makes them
  smaller and more. The picture grows and shrinks about its middle, wherever the pointer is.

Each burst of dragging and turning is one step for **Undo**. See
[Signal Rain](navigating.md#signal-rain) in "Moving around the picture".

## Signal Rain's motions

Signal Rain has two [[motion|motions]] of its own, in the Motion section at the end of the
inspector. Each is a speed: how many times the motion goes round in one loop of the look, which
lasts 8 seconds at first (**Loop length**, above them, sets it). At 0, the start, nothing moves;
at 1 the motion goes round once a loop; a negative speed runs it the other way. While **Mode** is
on **Loop**, a speed is rounded to a whole number of times round, at least once, so that the end
of the loop meets its start: 0.25 and 1 both go round once.

To set the streaks falling:

1. In the Motion section, drag **Fall** to 1.00.
2. Press **Play** on the main image, or press **P**.

![Signal Rain's Motion section with Fall at 1](shot:streaks-motion)

1. **Fall**, here at 1.00.
2. **Flicker**, still at 0.00.

Both motions have padlocks. The ring changes them only while the look plays (see
[The ring while a look plays](ring.md#the-ring-while-a-look-plays)), and **Randomize** keeps them
as they are while it's paused. For **Play** and **Pause**, the time bar, **Loop length** and
**Mode**, see [Motion](motion.md).

### Fall

Fall sets the dashes running down their columns, like rain; a negative speed sends them up. The
dashes move along the streaks, so with **Angle** turned they run at that slant. The columns don't
all keep pace: some run twice or three times as fast as the slowest. At speed 1 the slowest move
at least the length of the picture's diagonal in each loop, and at the end of the loop every column
is back where it started, so the loop closes without a jump.

![Fall at 1 on Signal Rain's starting look: the dashes run down their columns in a 4-second loop](shot:clip-streaks-mFall)

**The ring:** while the look plays, it may set a still Fall moving, change its speed or stop it.

### Flicker

Flicker makes each streak brighten and dim, and its dark halo deepen and fade with it, like a
signal that keeps dropping. Every column flickers in its own time: once, twice or three times a
loop, each starting at a different moment. The first moment of the loop shows the look as you set
it.

![Flicker at 1 on Signal Rain's starting look: the streaks brighten and dim in a 4-second loop](shot:clip-streaks-mFlicker)

**The ring:** while the look plays, it may set a still Flicker moving, change its speed or stop
it.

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
  set any of Signal Rain's sliders moving, except **Columns** and **Posterize**, which take only
  whole numbers.
- **Warp**, **Relief** and **Blend**, under **Open in Texture Forge**, send the picture to Texture
  Forge, to bend, emboss or blend it with a texture; see [Pictures](pictures.md).

On a phone, **Animate** is in **⋯ More › Motion**, and **Warp**, **Relief** and **Blend** are in
**⋯ More › Picture**, under "Send to Texture Forge".

## Tips

- **Clean lines.** Set **Pixelate** and **Blockiness** to 0 for smooth, sharp streaks; raise them
  again for a damaged signal.
- **Rain at a slant.** Set **Angle** to 20 or so and **Fall** to 1, then press **Play**.
- **Data on a wire.** Set **Angle** to 90 and raise **Dash rate**: the streaks become rows of
  short horizontal dashes.
- **A curtain of threads.** Set **Gaps** to 0, **Density** to 1 and **Wobble** to 1 for long,
  wavering lines side by side.
- **Make the halo show.** Raise **Backdrop**: the dark bands only show against a bright
  backdrop.
- **Screen lines at export size.** The lines are 3 pixels apart however big the picture, so a large
  export shows them far finer than the screen does. For an old-video look that keeps its size in
  any export, lean on **Pixelate** and **Posterize**.
- **A poster.** Set **Posterize** to 2 or 3 and pick a palette with strong colors.

## Related

- [Looks, dials and forges](looks-dials-forges.md)
- [Color](color.md)
- [The ring of 12](ring.md)
- [Locks and Randomize](locks-randomize.md)
- [Moving around the picture](navigating.md)
- [Texture Forge](texture-forge.md)
- [Glossary](glossary.md)
