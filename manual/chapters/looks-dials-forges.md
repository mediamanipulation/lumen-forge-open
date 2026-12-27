# Looks, dials and forges

Three words come up on nearly every page of this manual: a look, a dial and a forge. This
chapter explains each one properly: what a look is made of, every kind of dial the inspector
shows and how to work it, the dials that come and go, and how each forge starts.

## What a look is

A [[look]] is a picture made by a [[forge]], kept as a recipe instead of as pixels. The recipe
has four parts:

- **The forge** that draws it, such as Spheroid Forge.
- **Its dials**: the setting of each of the forge's [[dial|dials]], such as how many orbs there
  are and where the light comes from.
- **Its colors**: a [[gradient]], a run of colors from one end to the other that the forge paints
  with. The inspector's Gradient section edits it.
- **Its random [[pattern]]**: a number Lumen Forge picks at random, which settles the details
  nobody sets by hand, such as where each orb sits. See
  [Locking the pattern](locks-randomize.md#locking-the-pattern).

A few looks hold more than that: Fluid Lab's stir, Texture Forge's picture and its exact place
in the endless zoom, Layer Forge's layers, and the look Animation Forge sets in motion with the
way each of its dials moves. These parts have no dial of their own, but they belong to the look
like the dials do, and they're saved and restored with it.

Because a look is a recipe, Lumen Forge draws it afresh wherever it appears: as a small tile, as
the main image, or as an export 8,192 pixels across. The same recipe always draws the same
picture.

You meet looks all over the screen:

- **The main image** is the look you're working on. Each forge keeps one: switch to another
  forge and back, and the look is as you left it.
- **Each tile of the ring** is a look: a mutation of the main image. See
  [The ring of 12](ring.md).
- **The lineage strip** holds the looks you adopted from.
- **The Library** holds the looks you saved. See [The Library](library.md).

When you close Lumen Forge, it remembers the current look of every forge, so each forge opens
where you left it. It doesn't remember the Undo history or the lineage; see
[Undo and redo](undo.md).

## What a dial is

A [[dial]] is one setting of a look: a number, a choice or a color. Each forge has its own dials.

On the desktop, the dials are in the [[inspector]] on the right:

- **The forge's own section**, headed with the forge's name, holds most of them.
- **The Motion section**, at the end of the inspector, holds the dials that set the look moving.
- Texture Forge's **Picture** section and Layer Forge's **Layers** section hold a few more, and
  Animation Forge's own section shows the dials of the look it sets moving.

Change a dial and the main image follows straight away. A moment later the ring grows again
around the changed look. Each change can be undone; see [Undo and redo](undo.md).

{badge:phone} A phone shows only the Motion dials, in **⋯ More › Motion** (see
[Sheets](tour.md#sheets)). The other dials can't be set by hand on a phone, but the ring and
**Randomize** still change them, the **Palettes** buttons recolor the look, and in Fluid Lab the
**Material** buttons set its five material dials at once.

## How the panel shows dials

Every dial sits in a row of its own: its name, then the control you change it with.

![The top of Gradient Lab's section, with one dial of each common kind](shot:dials-panel)

1. The dial's name, here **Angle**.
2. Its value. Only a slider shows one.
3. Its padlock, at the right end of the name's row. A closed padlock [[lock|locks]] the dial so
   the ring and **Randomize** leave it alone; see [Locks and Randomize](locks-randomize.md).
4. A slider.
5. A dropdown list, here **Shape**.
6. Segmented buttons, here **Edges**.

### Sliders

Most dials are sliders: a number somewhere between a lowest and a highest value.

- Drag the round handle along the track, or click anywhere on the track to jump there.
- The value at the right end of the name's row follows. Dials that only take whole numbers (such
  as Spheroid Forge's Count, or an angle in degrees) show whole numbers. The others show one, two
  or three decimals: fewer for a dial with a wide range. For example, Gradient Lab's Twist (−12
  to 12) shows "2.5", its Scale (0.2 to 3) "1.00", and its Offset (0 to 1) "0.000".
- There's no box to type a value into. For fine control, click the slider, then use the
  keyboard: the arrow keys nudge it by its smallest step (one, for a whole-number dial; for most
  others, a thousandth of its range), **Page Up** and **Page Down** move it about a tenth of its
  range, and **Home** and **End** jump to its ends. These keys move the slider only while it has
  the keyboard, just after you've clicked it.

One slider works a little differently: **Loop length**, in every forge's Motion section. Short
loops are the ones you'll want most, so its slider is finer at the short end: halfway along the
track is 76.5 seconds, not the middle of its 2 to 300 seconds, and the 8 seconds it starts at is
only a seventh of the way along. See [Loop length and Mode](motion.md#loop-length-and-mode).

:::note
Lumen Forge's keyboard shortcuts keep working right after you use a dial: drag a slider or pick a
color, and **Space** still grows a fresh ring and **Ctrl+Z** still undoes. A few kinds of control
keep keys for themselves while they have the keyboard (just after you've clicked them):

- **A list** keeps every key you press without **Ctrl** (or **⌘** on a Mac), since letters and
  **Space** choose its options. **Ctrl+Z**, **Ctrl+Y** and **Ctrl+Shift+Z** still undo and redo.
- **A text box** keeps every key: renaming a saved look, or typing a color stop's **Position**.
- **A checkbox**, such as Layer Forge's **Ring can change this layer**, keeps **Space**, which ticks
  or clears it. The other shortcuts still work.

Click an empty part of the screen, such as the dark space beside the ring, to give the keys back to
the shortcuts. See [When the shortcuts don't work](shortcuts.md#when-the-shortcuts-don-t-work).
:::

### Segmented buttons

A choice of up to four options shows as a row of joined buttons. The lit one is the option
chosen; click another to choose it. Gradient Lab's **Edges** (Clamp, Repeat, Mirror) and
Spheroid Forge's **Layout** (Scatter, Grid, Orbit, Cluster) are two of many.

### Dropdown lists

A choice of five or more options shows as a list that opens when you click it; click an option
to choose it. There are four: Gradient Lab's **Shape** (seven shapes), Texture Forge's **Style**
(six), and in Layer Forge each layer's **Blend** (eight) and **Job** (five).

### Color pickers

A color dial shows as a bar of its color. Click it and a color chooser opens: your browser's own,
or in the Windows app, Edge's. As you pick, the main image follows. Two dials are colors:
Spheroid Forge's **Backdrop color** and Layer Forge's **Background**.

![Spheroid Forge's Background set to Solid, and a teal picked for its Backdrop color](shot:dials-color)

1. The Backdrop color dial's bar, showing the teal. Click it to pick another color.

The look's gradient isn't a dial: it has the inspector's Gradient section to itself, with its own
padlock.

## Dials without a padlock

Most dials have a padlock. Two kinds don't, because the ring never changes them:

- **Dials you set by moving the main image.** Dragging it, turning the mouse wheel over it, or
  pinching it changes these. They say where you're looking more than what the look is, so the
  ring leaves them where you put them, and **Randomize** puts them back where the forge starts
  (all but Fluid Lab's Brush size, which it keeps).
  They are: Gradient Lab's **Center X** and **Center Y**; Texture Forge's **Offset X** and
  **Offset Y** (dragging moves its hidden view, not these: they change only with their sliders;
  see [Texture Forge: endless zoom](navigating.md#texture-forge-endless-zoom)); Fractal Forge's
  **Center X**, **Center Y** and **Zoom (log₂)**; Signal Rain's **Scale**, **Offset X** and
  **Offset Y**; and Fluid Lab's **Brush size**.
- **Settings the ring and Randomize never touch**: **Loop length** and **Mode** in every forge's
  Motion section, and the **Mode** of Texture Forge's picture.

Two forges show the dials of a look they hold without padlocks: Layer Forge, for a layer's own
look, and Animation Forge, for the look it sets in motion (its padlocks lock each dial's motion
instead). Their own chapters explain why.

![Gradient Lab's Center X and Center Y: no padlock at the end of their rows](shot:dials-nav)

Some other forges' drags change dials that do have padlocks: dragging Spheroid Forge's main image
moves its **Light angle** and **Light height**, for example. A padlock doesn't stop you changing a
dial yourself, by its slider or by dragging.

## Dials that appear only in some cases

Some dials only make sense in some cases, and the panel hides them in the others. For example,
Gradient Lab's **Flow**, in the Motion section, makes the colors flow along the sweep, which
needs the colors to repeat; with **Edges** on Clamp they don't, so Flow is hidden.

![Gradient Lab's Motion section with Edges on Mirror](shot:dials-motion)

1. **Loop length**: every forge has it. It has no padlock.
2. **Mode**: every forge has it too, and it has no padlock either.
3. **Flow**: shown because Edges is on Mirror.

To see Flow go:

1. In the **Gradient Lab** section, under **Edges**, click **Clamp**.

![The same Motion section after Edges is set to Clamp: Flow has gone](shot:dials-when-clamp)

Click **Mirror** or **Repeat** and Flow comes back. While a dial is hidden it keeps its value, the
ring and **Randomize** leave it alone, and a padlock on it stays closed. When its case comes back,
so does the dial, as it was.

Every dial that comes and goes:

| Forge | Dial | Shown when |
|---|---|---|
| Gradient Lab | Flow (Motion) | Edges isn't on Clamp |
| Texture Forge | Contrast, Color cycles, Color phase, Edges | the gradient colors the texture: there's no picture, or the picture is in Blend mode, or in Relief mode with Colors on Gradient |
| Texture Forge | Color flow (Motion) | as above, and Edges isn't on Clamp |
| Texture Forge | Mode, Distortion (Picture section) | Texture Forge holds a picture |
| Texture Forge | Colors, Grain (Picture section) | the picture's Mode is Relief |
| Texture Forge | Blend, Amount (Picture section) | the picture's Mode is Blend |
| Fractal Forge | Color flow (Motion) | Bands isn't on Clamp |
| Fractal Forge | Orbit (Motion) | Julia mode is On |
| Layer Forge | a layer's Blend, Opacity, Job, Position X, Position Y, Scale, Rotate and Edges | the layer is shown (its eye is open) |
| Layer Forge | a layer's Strength | its Job isn't None |
| Layer Forge | a layer's Style | its Job is Bend |
| Layer Forge | a layer's Shows | its Job is Mask |
| Layer Forge | a layer's Light from | its Job is Light |
| Layer Forge | a layer's Shift | its Job is Recolor |

## Dials that always show but only sometimes matter

A few dials always show, though they change the picture only in some cases. Moved outside their
case, they change nothing you can see. The ring changes them too, so now and then a tile looks
just like the main image because only such a dial moved.

| Forge | Dial | Changes the picture only when |
|---|---|---|
| Gradient Lab | Frequency | Shape is Wave or Star |
| Spheroid Forge | Orbit spin | Layout is Orbit |
| Spheroid Forge | Refraction | Glass is above 0 |
| Spheroid Forge | Backdrop color | Background is Solid |
| Spheroid Forge | Backdrop dim | Background is Gradient |
| Texture Forge | Warp | Second warp is above 0, or Texture Forge holds a picture (and Distortion is above 0) |
| Texture Forge | Turbulence | Style is Marble, Cells or Wood |
| Fractal Forge | Julia real, Julia imag | Julia mode is On |

## Forges

A [[forge]] is one of Lumen Forge's ten picture makers. Each has its own style, its own dials
and its own [[starting look]], and you work in one forge at a time.

- **On the desktop**, click a forge's tab in the top bar, or press its number key: **1** for
  Gradient Lab through **9** for Studio Forge, and **0** for Alien Forge, in the order of the tabs.
- **On a phone**, tap its chip in the row at the top of the screen. Studio Forge has no chip: it's
  in the desktop layout only.

Each forge keeps its own look, its own Undo history, its own lineage and its own locks while you
visit the others. Switching forges changes none of them, and isn't itself something Undo
reverses.

Fluid Lab needs a little more from the graphics chip than the other forges. Where it can't run,
its tab and chip are missing, and the number keys after it move up one: Layer Forge becomes **6**,
Animation Forge **7**, Studio Forge **8** and Alien Forge **9**. See
[Fluid Lab needs a little more](welcome.md#fluid-lab-needs-a-little-more).

### Each forge's starting look

The first time you open a forge on a device, it shows its starting look:

![The starting looks of nine forges, drawn side by side](shot:forges-start)

Studio Forge, which isn't in the figure, starts with a timeline of three clips; see
[Studio Forge](studio-forge.md#what-studio-forge-makes).

Texture Forge's and Animation Forge's pictures match: Animation Forge starts out holding Texture
Forge's starting look, and the figure shows its first moment, before anything has moved.

| Forge | Starting look | Colors |
|---|---|---|
| Gradient Lab | an angular sweep, twisted and gently distorted | the Aurora palette |
| Spheroid Forge | 14 orbs scattered at random | the Gold leaf palette |
| Texture Forge | warped marble, lit as relief | the Lagoon palette |
| Fractal Forge | the Mandelbrot set | the Ember palette |
| Signal Rain | thin upright streaks and dashes in columns | its own navy-to-lavender colors, not one of the eight palettes |
| Fluid Lab | still fluid in soft blobs, not yet stirred | the Lagoon palette |
| Layer Forge | two layers: Gradient Lab's starting look, with Texture Forge's over it in Soft light at half opacity, bending it | each layer's own colors; Layer Forge's own palette, Ember, is used only by a layer whose Job is Recolor |
| Animation Forge | Texture Forge's starting look, its Rotation going round once a loop and its Warp swaying twice | Texture Forge's look's colors (Lagoon) |
| Studio Forge | a timeline of three moving clips, 6 seconds each: Gradient Lab's, Texture Forge's and Spheroid Forge's starting looks | each clip's own colors |
| Alien Forge | an Impossible crystal with its peaks sunken, in the Painted skin | the Painted skin's five colors |

Animation Forge starts playing when you arrive in it, so its look moves at once. Every forge
but Alien Forge starts with the same random pattern.

There's no button that takes a forge back to its starting look. **Undo** reaches it while it's
still in the forge's history, and the lineage strip holds it once you've adopted a tile from it
(until you close Lumen Forge). Otherwise it comes back only if you clear the app's stored data,
which clears your saved looks too (see [Clearing the data](storage.md#clearing-the-data)).

:::tip
To keep a forge's starting look within reach, save it to the Library before you change anything:
press **S** (or tap **☆** on a phone).
:::

## Related

- [The ring of 12](ring.md)
- [Locks and Randomize](locks-randomize.md)
- [Undo and redo](undo.md)
- [A tour of the screen](tour.md)
- [Glossary](glossary.md)
