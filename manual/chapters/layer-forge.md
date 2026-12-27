# Layer Forge

Layer Forge stacks up to six [[layer|layers]], one over another: looks from the other forges, and
images of your own, such as photos. It doesn't just pile them up. Each layer is laid over the ones
below it in a way you choose, and it can also do a [[job]] to them: bend them, mask them, light
them as a raised surface or recolor them. Its tab's tooltip sums it up: "Stack looks and images
that bend, mask, light and recolor each other".

It's the seventh [[forge]]: the seventh tab in the desktop top bar (key **7**, or **6** on the few
devices without Fluid Lab), and the **Layer** chip on a phone.

## What Layer Forge makes

Think of the layers as sheets of glass, each with a picture on it, stacked on a colored table. The
table is the **Background**, black at first. Layer Forge draws the bottom layer on the table, then
lays each layer above it on top, one by one, up to the top layer. How each layer goes on top is
its **Blend** and its **Opacity**; what else it does to the layers below it is its **Job**.

![Six Layer Forge looks: the starting look and five other stacks, drawn side by side](shot:layers-gallery)

Under each picture is what the stack does:

- **The starting look**: Gradient Lab's starting look, with Texture Forge's over it in Soft light
  at half opacity, bending it.
- **An image bent by Glass**: an image, with Texture Forge's look above it doing a Bend in the
  Glass style, at Opacity 0 so that only its bending shows.
- **Texture Forge masks an image**: Gradient Lab at the bottom, an image above it, and Texture
  Forge on top as a Mask, so the image shows only where the texture is bright.
- **Signal Rain lights an image**: Signal Rain's streaks light the image as if they were raised
  from it.
- **Fractal Forge recolors an image**: the image repainted in Layer Forge's own colors, shifted
  along them by the fractal.
- **Signal Rain in Difference**: Signal Rain's streaks laid over Spheroid Forge's orbs with the
  Difference blend.

The images in these pictures are a drawing made for this manual; yours can be any photo.

Each layer keeps its own look: its own dials, colors and random [[pattern]], exactly as in its own
forge. Layer Forge's **Pattern** lock does nothing, since the layers never use Layer Forge's
pattern (see [Locking the pattern](locks-randomize.md#locking-the-pattern)).

## The panel

On the desktop, Layer Forge's inspector has four sections below Mutation:

- **Layers**: the stack and the settings of one layer; see below.
- **Gradient**: Layer Forge's own colors. Each layer keeps its own colors, so these color nothing
  except a layer whose Job is **Recolor**; see [Shift](#shift). Layer Forge starts with the Ember
  palette.
- **Layer Forge**: one dial, **Background**; see [Background](#background).
- **Motion**: **Loop length** and **Mode** only; see
  [Layer Forge doesn't move on its own](#layer-forge-doesn-t-move-on-its-own).

The Layers section is the heart of the forge. Here it is with the starting look, its Texture
Forge layer selected:

![Layer Forge's Layers section, showing the starting look's two layers with the top one selected](shot:layers-panel)

1. **+ Add**, which adds a layer. See [Adding layers](#adding-layers).
2. The top layer's row: a small picture of the layer's own look, its name, and under the name its
   Blend and, if it has one, its Job ("Soft light · Bend"). Its outline shows it's the selected
   layer.
3. **↑** and **↓**, beside the selected row only, move the layer up or down the stack.
4. The eye, which hides the layer. See [Hiding a layer](#hiding-a-layer).
5. The layer below, Gradient Lab, with "Normal" and no Job.
6. The selected layer's settings, under its name: **Blend**, **Opacity**, **Job** and the rest.
   See [The dials at a glance](#the-dials-at-a-glance).
7. **Ring can change this layer**. See [Ring can change this layer](#ring-can-change-this-layer).
8. **Texture Forge dials**: the layer's own dials, folded away until you click. See
   [The layer's own dials](#the-layer-s-own-dials).
9. **Remove layer** takes the selected layer out of the stack.

With no layers at all, the section says "Add an image, or any forge's look." and the main image
is the plain Background.

:::note
{badge:phone} On a phone, the stack is in **⋯ More › Layers**, without any dials; see
[On a phone](#on-a-phone).
:::

## The stack

The [[stack]] holds up to six layers. The list shows them **top layer first**, as they lie: the row at
the top is drawn last, over everything else.

The starting look has two layers: Gradient Lab's starting look at the bottom, in Normal at full
opacity, and Texture Forge's starting look on top, in Soft light at Opacity 0.500, with its Job on
Bend in the Flow style at Strength 0.500, so it swirls the gradient under it.

One layer is always **selected** (when there is one): its row is outlined, its settings fill the
rest of the section, and dragging or scrolling on the main image moves it (see
[Moving around the picture](#moving-around-the-picture)). Click a row to select its layer. Each
time a layer is added or removed, the top layer becomes the selected one.

## Adding layers

### + Add

1. In the Layers section, click **+ Add**.
2. Click what you want to add.

![The + Add menu, after one image has been opened](shot:layers-add-menu)

1. **Open file…** opens a file of your own as a new layer. See [Your images](#your-images).
2. The images you've brought in lately, as small pictures: click one to add it again. Point at
   one to see its file name. The list holds up to 12, the most recently used first, and it's
   empty until you've opened an image.
3. Under "Current look of", one item for each of the other forges: Gradient Lab, Spheroid
   Forge, Texture Forge, Fractal Forge, Signal Rain, Fluid Lab (where your device can run it),
   Animation Forge and, on the desktop, Studio Forge. Each adds the look that forge's main image shows right now.

**Esc** or a click anywhere else closes the menu without adding anything. An item that can't be
added is grayed out; point at it to see why (see
[When a layer can't be added](#when-a-layer-can-t-be-added)).

A new layer goes **on top** of the stack, and becomes the selected layer:

- The first layer of an empty stack comes in with **Blend** on Normal at **Opacity** 1.000.
- Every later one comes in with **Blend** on Soft light at **Opacity** 0.700, so the layers
  below still show through.
- Its **Job** is None, and every other setting is at its start: centered, full size, unturned.
- It's named after its forge ("Fractal Forge"), the image's file name ("sunset.png"), or, for a
  look added from the Library, the look's name.

Adding a layer is one step for **Undo**. The layer is a copy: changing the look in its own forge
afterwards doesn't change the layer.

Here is the starting look with an image opened through **Open file…**:

![Layer Forge with an image added on top of the starting look](shot:layers-image)

1. The image's row, on top and selected, with "Soft light" under its name.
2. The main image: the image laid over the starting look in Soft light.
3. Its **Blend**, Soft light.
4. Its **Opacity**, 0.700.

Adding a layer can make Lumen Forge pause for a moment, a second or two on some computers, while
it gets ready to draw the bigger stack (see
[Lumen Forge freezes for a moment](troubleshooting.md#lumen-forge-freezes-for-a-moment)).

### Your images

**Open file…** opens your computer's or phone's file picker; choose an image. It becomes a layer
that fills the frame, cropped to the shape of the [[format|Format]] you're working in (see
[Your images](format.md#your-images)); **Position X**, **Position Y**, **Scale**, **Rotate** and
**Edges** move it from there.

- **What can be opened**: any image the browser can read, such as JPEG, PNG, WebP, GIF and AVIF.
  An animated GIF shows its first frame.
- **How big**: a file can be up to 100 MB. An image bigger than 8,192 pixels on its long side
  (4,096 on a phone) is scaled down to that size as it comes in.
- **Where it's kept**: Lumen Forge keeps a copy of the image on this device, so the look can be
  drawn again later; a look holds only a reference to it. The same file opened twice is kept once.
- **Transparency**: the clear parts of an image with transparency, such as a cut-out PNG, let the
  layers below show through.
- **When it can't be used**, a message says why: "Lumen can't read that image", "That image is
  over 100 MB" or "Couldn't keep that image: storage is full". Where the browser can't keep images
  at all, the first one you open brings the note "Images won't be kept after you close Lumen".
- **Cleaning up**: an image stays while the current looks or any saved look uses it, or while
  it's among the 12 most recently used. Others are deleted the next time Lumen Forge starts.

[Your own images](images.md) has more on the rules, and on where images are kept.

### From other forges

You can also send a look to Layer Forge from where it is:

- {badge:windows} {badge:browser} **The right-click menu**: right-click the main image in any other
  forge and click **Add to Layer Forge** (see [The right button](navigating.md#the-right-button)).
  The menu's first item, **View full screen**, shows the main image alone; see
  [One picture full screen](review-stills.md#one-picture-full-screen).
- **The Library**: a saved look's **⋯** menu (on a phone, its action sheet) has **Add to Layer
  Forge**. The layer takes the saved look's name. Layer Forge's own saved looks don't offer it.
- {badge:phone} **On a phone**, in Layer Forge: **⋯ More › Layers › Add look…** lists the forges;
  pick one to add its current look.

Each of these switches to Layer Forge and puts the look on top of the stack, as **+ Add** does. It's
one step for **Undo** in Layer Forge; the look you sent from isn't changed.

### Dropping image files

{badge:windows} {badge:browser} On the desktop, you can drag image files from your computer and
drop them anywhere on the Lumen Forge window:

- **In Layer Forge**, every image you drop becomes a layer, one after another in the order they
  came, until the stack is full or one can't be used: then a message says why (such as "Layer
  Forge holds 6 layers at most" or "That image is over 100 MB"), and the images after it are left
  out. Several images can take a moment to appear, one after another.
- **In Texture Forge**, only the first image is used: it becomes Texture Forge's picture; see
  [Opening an image](texture-forge.md#opening-an-image).
- **In any other forge**, a small menu opens where you dropped it, for the first image only. Under
  "Layer Forge", **Add to Layer Forge** adds it as a layer; under "Open in Texture Forge",
  **Warp**, **Relief** and **Blend** send it to Texture Forge instead.

Files that aren't images are left out. If none of the files is an image, the message "Lumen can't
read that image" shows and nothing changes. A phone has no file dropping. See
[Dropping files on the window](images.md#dropping-files-on-the-window).

## Working with rows

### Moving a layer up or down

The higher a layer, the more of the stack it sits over. To move one:

1. Click its row to select it.
2. Click **↑** (Move up) or **↓** (Move down) beside the row.

The layer swaps places with its neighbor and stays selected. **↑** is grayed out on the top layer
and **↓** on the bottom one. Or drag a row and drop it on another row: the layer takes that row's
place, and the layers in between close up. Each move is one step for **Undo**.

A layer's padlocks go with it when it moves, and when a layer is removed, the locks of the layers
above it move down with them. **Undo** puts a layer back where it was, but not its locks, since
locks aren't part of the Undo history (see
[Locks in Animation Forge and Layer Forge](locks-randomize.md#locks-in-animation-forge-and-layer-forge)).

### Hiding a layer

The eye at the end of each row hides the layer: "Hide this layer", says its tooltip. A hidden
layer is switched off completely: it neither shows nor does its job. It stays in the stack, still
counts toward the six, and keeps all its settings for when you show it again ("Show this layer").
Hiding and showing are steps for **Undo**.

![The Layers section with a missing image on top and the Texture Forge layer hidden and selected](shot:layers-missing)

1. "Image missing": this layer's image isn't on this device. See
   [A missing image](#a-missing-image).
2. **Replace…**, in place of the eye, to choose an image for it.
3. The hidden Texture Forge layer: its row is dimmed and its eye is crossed out.
4. With a hidden layer selected, its settings give way to the note "Hidden: it neither shows nor
   does its job."

The ring and **Randomize** leave a hidden layer's settings alone. Dragging the main image still
moves the selected layer even while it's hidden, though you can't see it.

### Removing a layer

Select the layer and click **Remove layer**. The layers above it move down a place, and the top
layer becomes the selected one. **Undo** brings the removed layer back.

### A missing image

A layer whose image isn't kept on this device, such as one in a look brought from another device
without its image, or one whose image was cleared away, says "Image missing" under its name, and
draws as a dim gray checkerboard. To give it an image:

1. Click **Replace…** in its row.
2. Choose an image file.

The layer keeps all its settings, takes the new image, and is renamed after the new file.
Replacing is one step for **Undo**.

If a layer's look is damaged, or comes from a newer version of Lumen Forge, its row says "Can't be
read", with no picture, and the layer draws nothing. Remove it with **Remove layer**.

## The dials at a glance

These are the selected layer's settings. Every layer has its own. Except the first two, they show
only while the layer is shown, and some only for one Job.

| Dial | Range or options | Starts at | What it does |
|---|---|---|---|
| [Show](#hiding-a-layer) | Shown, Hidden: the eye | Shown | whether the layer shows and does its job; no padlock |
| [Ring can change this layer](#ring-can-change-this-layer) | Off, On: a checkbox | Off | lets the ring and Randomize change the layer's own look; no padlock |
| [Blend](#blend) | Normal, Multiply, Screen, Overlay, Soft light, Difference, Add, Color | Normal for the first layer, Soft light for later ones | how the layer is laid over the layers below |
| [Opacity](#opacity) | 0 to 1 | 1.000 for the first layer, 0.700 for later ones | how strongly it's laid over them |
| [Job](#job) | None, Bend, Mask, Light, Recolor, Material | None | what else the layer does to the layers below |
| [Strength](#strength) | 0 to 1 | 0.500 | how strongly it does its job; not shown with Job on None |
| [Style](#style) | Glass, Flow | Glass | Bend only: how it bends |
| [Shows](#shows) | Bright, Dark | Bright | Mask only: where it lets the layer below show |
| [Light from](#light-from) | 0 to 360, whole numbers | 135 | Light and Material only: where the light comes from, in degrees |
| [Surface from](#surface-from) | Brightness, Hue, Saturation, Red, Green, Blue | Brightness | Material only: what makes the peaks |
| [Peaks](#peaks) | Raised, Sunken | Raised | Material only: turns hills into hollows |
| [Light height](#light-height) | 20 to 90, whole numbers | 45 | Material only: how high the light is |
| [Gloss](#gloss) | 0 to 1 | 0.600 | Material only: how sharp the shine and the reflections are |
| [Metal](#metal) | 0 to 1 | 0.000 | Material only: from paint or stone to metal |
| [Reflection](#reflection) | 0 to 1 | 0.200 | Material only: how much the surface mirrors |
| [Reflects](#reflects) | Room, Layer below, Layer above | Room | Material only: what it mirrors |
| [Oil film](#oil-film) | 0 to 1 | 0.000 | Material only: the colors of oil on water |
| [Color kept](#color-kept) | 0 to 1 | 1.000 | Material only: how much of the color below stays |
| [Shift](#shift) | 0 to 1 | 0.300 | Recolor only: how far the layer shifts the new colors |
| [Position X](#position-x-and-position-y) | −1 to 1 | 0.000 | moves the layer sideways |
| [Position Y](#position-x-and-position-y) | −1 to 1 | 0.000 | moves the layer up or down |
| [Scale](#scale) | 0.25 to 4 | 1.00 | makes the layer smaller or bigger |
| [Rotate](#rotate) | −180 to 180, whole numbers | 0 | turns the layer, in degrees |
| [Edges](#edges) | Mirror, Repeat, Clear | Mirror | what fills the space a moved or shrunk layer leaves |
| [Background](#background) | a color | black | the color under the whole stack; in the Layer Forge section |

Every dial with a padlock works the same way with the ring and **Randomize**, unless its section
says otherwise: each tile of the ring may change it (a slider moves a little, a choice switches
now and then, both more toward **Wild**), **Randomize** gives it a new value at random, and its
padlock keeps both away. See [Locks and Randomize](locks-randomize.md). The ring and **Randomize**
change the dials of every shown layer, not only the selected one, and only the dials that show:
a layer with Job on None keeps its Strength as it is.

Each section also has a dial strip: Layer Forge's starting look drawn with one dial of its top
layer, the Texture Forge layer ("layer 2"), at five values from its lowest to its highest (or
once for each option of a choice), with the value under each picture. Everything else in the
strip is the starting look, unless the caption says otherwise.

## How a layer goes on top

### Blend

Blend sets how the layer is laid over everything below it, which this section calls "below":

- **Normal**: the layer covers what's below, as a picture on paper would.
- **Multiply**: darkens. Each color below is multiplied by the layer's, so white in the layer
  changes nothing and black makes black.
- **Screen**: lightens, the opposite of Multiply: black in the layer changes nothing and white
  makes white.
- **Overlay**: Multiply where what's below is dark and Screen where it's light, so the layer's
  pattern shows while what's below keeps its light and dark, with more contrast.
- **Soft light**: a gentler Overlay, like shining a soft light through the layer.
- **Difference**: the difference between the layer and what's below: where they match it's
  black, and black in the layer changes nothing.
- **Add**: adds the layer's light to what's below, so everything brightens, up to white.
- **Color**: gives what's below the layer's hues and how vivid they are, keeping its own light
  and dark.

To choose one, click the **Blend** list, then click a mode.

![Blend, once for each of its eight options, on the Texture Forge layer of Layer Forge's starting look](shot:strip-layers-Mode)

**The ring:** switches Blend now and then. Lock it to keep a layer's mode.

### Opacity

Opacity sets how strongly the layer is laid over what's below: at 1, fully, as its Blend says; at
0.5, half way; at 0 not at all, so the layer is invisible. A layer at Opacity 0 still does its
**Job**: that's how to use a layer only to bend, mask, light or recolor the others, as the
pictures in [Job](#job) do.

![Opacity at five values from 0 to 1, on the Texture Forge layer of Layer Forge's starting look](shot:strip-layers-Opacity)

**The ring:** moves it like any slider. In Animation Forge, Opacity can be set moving, so a layer
fades in and out.

## Jobs

### Job

Job is what else the layer does, besides being laid on top. Each job acts on the layers below
it, never on the ones above:

- **None**: no job. The start.
- **Bend**: bends every layer below it, as if you saw them through this layer. See
  [Style](#style).
- **Mask**: the layer just below it shows only where this layer is bright (or dark); elsewhere,
  what's under that layer shows through. See [Shows](#shows).
- **Light**: lights everything below it as a raised surface, using this layer's light and dark as
  hills and hollows. See [Light from](#light-from).
- **Recolor**: repaints everything below it in Layer Forge's own colors. See [Shift](#shift).
- **Material**: turns everything below it into a surface you could touch, such as oil paint, chrome or
  wet stone, with this layer as its peaks and pits. See [The Material job](#the-material-job).

A layer with a job is still laid on top by its **Blend** and **Opacity**. Set **Opacity** to 0 to
see only what the job does. Here each job is done by Spheroid Forge's orbs (on a black
background) to the Gradient Lab layer under them, the orbs at Opacity 0 and **Strength** 1:

![Each Job on its own: Gradient Lab under Spheroid Forge's orbs, the orbs at Opacity 0 and Strength 1](shot:layers-jobs)

The first two pictures are the two layers alone. With **Bend**, the gradient is bent through the
orbs, in the Glass style and in the Flow style. With **Mask** on Bright, the gradient shows only
inside the orbs, brightest where they're lit; on Dark, it shows everywhere except the orbs' lit
parts. With **Light**, the orbs stand out of the gradient in relief, lit from the upper left. With **Recolor**,
the gradient is repainted in Layer Forge's Ember colors, shifted where the orbs are bright.

And the same jobs on the starting look's Texture Forge layer:

![Job, once for each of its six options, on the Texture Forge layer of Layer Forge's starting look](shot:strip-layers-Job)

Layers work from the bottom up: Layer Forge takes the bottom layer, then at each layer above it
first does that layer's Light, Recolor or Material to everything so far, then lays the layer on top.
Bends work the other way: a Bend bends everything below it, including the bending of a Bend
lower down. A Mask acts only on the one layer directly below it, so a Mask on the bottom layer
does nothing.

**The ring:** switches Job now and then.

### Strength

Strength sets how strongly the layer does its job, from 0 (not at all) to 1. It shows whenever the
Job isn't None.

- **Bend**: how far it pushes the layers below. No one Bend pushes anything further than about a
  third of the picture's height.
- **Mask**: how fully it masks: at 0 the layer below shows everywhere, at 1 only where the mask
  says.
- **Light**: how high the raised surface stands, and so how deep its shadows and how bright its
  small shine.
- **Recolor**: how much of the new colors replace the old: at 1, all of them.
- **Material**: how deep the relief is. At 0 the surface is flat, though still glossy.

![Strength at five values from 0 to 1, on Layer Forge's starting look with layer 2's Job on Bend](shot:strip-layers-Strength)

**The ring:** moves it like any slider, while the layer has a job.

### Style

Style, for a **Bend** only, sets how it bends:

- **Glass**: pushes the layers below along the slopes of this layer's light and dark, like
  looking through rippled glass: the picture bends most where this layer changes most sharply
  from dark to light. The start for a new layer.
- **Flow**: turns each shade of this layer into a direction, two full turns from black to white,
  and pushes the layers below that way, for smooth, marbled swirls. The starting look's Texture
  Forge layer uses Flow.

![Style, once for each option, on Layer Forge's starting look with layer 2's Job on Bend](shot:strip-layers-Style)

**The ring:** switches Style now and then, while the Job is Bend.

### Shows

Shows, for a **Mask** only, sets where the layer just below shows:

- **Bright**: where this layer is bright. The start.
- **Dark**: where this layer is dark.

In between, it shows partly: the mask follows every shade of this layer. Where the layer below
doesn't show, what's under it (the rest of the stack, or the Background) shows instead.

![Shows, once for each option, on Layer Forge's starting look with layer 2's Job on Mask](shot:strip-layers-Shows)

In the strip, the Gradient Lab layer shows only where the Texture Forge layer is bright (or dark),
and the black Background shows elsewhere.

**The ring:** switches Shows now and then, while the Job is Mask.

### Light from

Light from, for a **Light** or a **Material**, sets which side the light comes from, in degrees round the
picture: 0 is from the right, 90 from above, 180 from the left and 270 from below. The start,
135, lights the surface from the upper left. 0 and 360 are the same.

![Light from at five values from 0 to 360, on Layer Forge's starting look with layer 2's Job on Light](shot:strip-layers-LightFrom)

**The ring:** moves it like any slider, stopping at 0 and 360 instead of going round, while the
Job is Light or Material. In Animation Forge, Light from is one of the dials that can go round and round, so
the light circles the picture.

### Shift

Shift, for a **Recolor** only, sets how this layer changes the new colors. Recolor repaints
everything below it with Layer Forge's own gradient (its Gradient section; Ember at first) by
brightness: dark parts take the gradient's left end, light parts its right end. Then it moves each
point's color along the gradient by Shift times this layer's brightness, so this layer's pattern
shows in the new colors. At 0 the colors follow the brightness below alone; at 1 the layer's bright
parts move them a whole gradient's length, running back the other way past the end.

![Shift at five values from 0 to 1, on Layer Forge's starting look with layer 2's Job on Recolor](shot:strip-layers-Shift)

To change the colors Recolor uses, change Layer Forge's gradient: the palettes, the color stops,
**Random palette** (see [Color](color.md)). The ring and **Randomize** change it too, unless you
lock it.

**The ring:** moves it like any slider, while the Job is Recolor.

## The Material job

**Material** uses a layer as a bump map. Its light and dark become peaks and pits, and the picture
below is laid over them and lit, so a photo can turn into oil paint and a gradient into foil. Any layer
will do: a texture, an imported image, the photo itself added twice, or an
[Alien Forge](alien-forge.md) surface.

Set the layer's **Opacity** to 0 to lend only its relief, and move, turn and scale the layer to place
the bumps. At a higher Opacity the layer is also laid on top, as with any job.

With the Job on Material, six **quick materials** show above the dials. Each sets several at once, as
a place to start:

- **Oil paint**: your colors, thick and varnished.
- **Emboss**: your colors, pressed into paper, without shine.
- **Chrome**: a pale mirror, whatever the colors below.
- **Foil**: metal in your colors.
- **Wet stone**: matte, dark and wet.
- **Oil slick**: dark, with the colors of a thin film.

![Gradient Lab under an Alien Forge surface with its Job on Material, once for each quick material](shot:layers-materials)

To hold the material to part of the picture, put a layer with its Job on **Mask** just above it: the
material shows only where the mask says.

### Surface from

Surface from sets what in the layer makes the peaks: its **Brightness**, **Hue**, **Saturation**, or
how much **Red**, **Green** or **Blue** it has. On a photo each picks out different things; on a gray
layer, Hue and Saturation find almost nothing.

![Surface from, once for each option , on Layer Forge's starting look with layer 2's Job on Material](shot:strip-layers-From)

**The ring:** switches it now and then, while the Job is Material. So it is for every dial below: a
choice switches now and then, and a slider moves a little.

### Peaks

**Raised** makes the bright parts stand out; **Sunken** presses them in.

![Peaks, once for each option , on Layer Forge's starting look with layer 2's Job on Material](shot:strip-layers-Peaks)

### Light height

Light height is how high the light stands: 90 is straight above the middle of the picture, and low
values rake across it and show the finest relief. **Light from** sets the side.

![Light height at five values from 20 to 90, on Layer Forge's starting look with layer 2's Job on Material](shot:strip-layers-LightHeight)

### Gloss

Gloss sets how polished the surface is: a broad haze when low, small sharp highlights and clear
reflections when high.

![Gloss at five values from 0 to 1, on Layer Forge's starting look with layer 2's Job on Material](shot:strip-layers-Gloss)

### Metal

Metal turns the surface from paint or stone into metal: its reflections take its color, and its own
shading goes. With **Reflection** near 0, metal is dark.

![Metal at five values from 0 to 1, on Layer Forge's starting look with layer 2's Job on Material](shot:strip-layers-Metal)

### Reflection

Reflection sets how much the surface mirrors. On metal it shows everywhere; on anything else, mostly
at steep angles.

![Reflection at five values from 0 to 1, on Layer Forge's starting look with layer 2's Job on Material](shot:strip-layers-Mirror)

### Reflects

Reflects sets what it mirrors:

- **Room**: an imaginary room with a bright sky, a horizon and two lamps. The start.
- **Layer below**: the layer just under this one.
- **Layer above**: the layer just over this one. Set that layer's Opacity to 0 and it shows only as a
  reflection.

![Reflects, once for each option , on Layer Forge's starting look with layer 2's Job on Material](shot:strip-layers-Reflects)

In the strip there's no layer above, so the third picture mirrors the room.

### Oil film

Oil film adds the colors of oil on water and soap bubbles, changing with the height and the angle. It
darkens the colors underneath so they show.

![Oil film at five values from 0 to 1, on Layer Forge's starting look with layer 2's Job on Material](shot:strip-layers-Film)

### Color kept

Color kept sets how much of the color below stays: at 1 all of it, at 0 none, which leaves a pale gray
for chrome.

![Color kept at five values from 0 to 1, on Layer Forge's starting look with layer 2's Job on Material](shot:strip-layers-Keep)

## Placing the layer

A layer starts filling the frame. These dials move it, size it and turn it, about its own middle.
Dragging the main image and turning the wheel over it change **Position X**, **Position Y** and
**Scale** for the selected layer; see [Moving around the picture](#moving-around-the-picture).

### Position X and Position Y

Position X moves the layer sideways and Position Y up and down, in heights of the picture: at
Position X 1, the layer's middle is one picture-height to the right of the picture's middle. Both
start at 0 and stop at −1 and 1. Raising Position X moves the layer right; raising Position Y moves
it up.

![Position X at five values from −1 to 1, on the Texture Forge layer of Layer Forge's starting look](shot:strip-layers-X)

![Position Y at five values from −1 to 1, on the Texture Forge layer of Layer Forge's starting look](shot:strip-layers-Y)

What fills the space the layer leaves is up to **Edges**: in the strips, Mirror fills it with a
mirrored copy, so the layer seems to slide past.

**The ring:** moves them like any slider, so the ring can shift layers about; lock them to keep a
layer in place. **Randomize** puts each at a random place.

### Scale

Scale sets the layer's size: at 1 it fills the frame, at 0.5 it's half as wide and high, at 4 four
times. It grows and shrinks about the layer's middle (or, with the wheel, about the pointer).

![Scale at five values from 0.25 to 4, on the Texture Forge layer of Layer Forge's starting look](shot:strip-layers-Scale)

At 0.25 the strip shows Edges' Mirror at work: mirrored copies of the small layer tile the
picture.

**The ring:** moves it like any slider.

### Rotate

Rotate turns the layer about its middle, in degrees: counterclockwise as the number grows,
clockwise below 0. −180 and 180 give the same picture.

![Rotate at five values from −180 to 180, on the Texture Forge layer of Layer Forge's starting look](shot:strip-layers-Rotate)

No gesture turns a layer: use the slider.

**The ring:** moves it like any slider, stopping at −180 and 180 instead of going round. In
Animation Forge, Rotate is one of the dials that can go round and round, to spin a layer.

### Edges

Edges sets what fills the space around a layer that has been moved, shrunk or turned so that it no
longer covers the frame:

- **Mirror**: mirrored copies of the layer, so its edges join without a seam. The start.
- **Repeat**: plain copies of the layer, side by side like tiles. Where its opposite edges differ,
  the joins show.
- **Clear**: nothing: around the layer, the layers below show through.

![Edges, once for each option, on Layer Forge's starting look with layer 2 at Scale 0.4, Normal, no Job](shot:strip-layers-Edges)

**The ring:** switches Edges now and then.

## The background

### Background

Background is the color under the whole stack: what shows where no layer covers the picture, and
what the bottom layer is laid over. It starts black. It's in the section headed "Layer Forge",
under the Gradient section, and works like any color dial: click the swatch and pick a color (see
[Color pickers](looks-dials-forges.md#color-pickers)).

![Background at three colors, on Layer Forge's starting look with layers 1 and 2 at Scale 0.4 and Edges on Clear](shot:strip-layers-bg)

The background shows wherever the layers leave gaps: around layers with Edges on Clear, through
the clear parts of an image, and under layers with a Blend other than Normal, which mix with it.

:::note
Multiply, Overlay, Soft light and Color mix a layer with what's below, and over the black
Background there's only black to mix with. So if every layer that shows uses one of those Blend
modes, and no layer's Job is Recolor, the picture comes out black. Set the bottom layer's
**Blend** to Normal, or pick a lighter Background. See
[A Layer Forge picture is all black](troubleshooting.md#a-layer-forge-picture-is-all-black).
:::

**The ring:** nudges the color now and then; **Randomize** picks one at random. Lock it to keep it.

## The layer's own look

### Ring can change this layer

Ring can change this layer is a checkbox under the selected layer's dials, off at first. Ticked,
it lets the ring and **Randomize** change the layer's own look, not just how it's stacked:

- **Each tile of the ring** gives the layer a changed look, as the layer's own forge's ring would,
  but a little more gently (at 0.6 of the tile's strength). Padlocks you've set in that forge
  don't count here. While a look plays, the layer's own motions may change too.
- **Randomize** gives the layer a random look of its forge, as that forge's **Randomize** would.

Without the tick, the ring and **Randomize** never change what a layer is, only how it's stacked.
The checkbox is offered only for a layer that's a forge's look, and not for a Fluid Lab look,
stirred or not (nor a look holding one): images and Fluid Lab layers never change. Ticking or clearing it is a step for **Undo**; the ring never changes the checkbox
itself.

### The layer's own dials

Below the checkbox, a folded heading named after the layer's forge (for example **Texture Forge
dials**) holds the main dials of the layer's own look. Click the heading to open it:

![Texture Forge dials opened for the starting look's Texture Forge layer](shot:layers-dials)

1. The heading, opened. Click it again to fold the dials away.
2. The layer's own dials, here Texture Forge's, as in Texture Forge's own section, but without
   padlocks.

Changing them changes the layer in place, with the whole stack on screen, and doesn't touch the
forge itself. Each change is a step for **Undo**, and a drag of one slider is one step.

Some things aren't here: the layer's colors (its gradient), its motions, and, for a Texture Forge
layer, its picture's dials. An image has no dials, so its layer has no such heading. An Animation
Forge layer's heading opens on nothing: its motions can be changed only in Animation Forge. To
change more, change the look in its own forge and add it again.

Layers can't be renamed: a layer keeps the name it came with.

## When a layer can't be added

When something can't go into the stack, its item is grayed out (in **+ Add**, the right-click
menu, a Library look's menu, or the phone's **Add look…** list), and pointing at it says why. A
dropped image that can't be added shows the same words as a message. They are:

- **"Layer Forge holds 6 layers at most"**: the stack is full. Remove a layer first.
- **"Only one layer can hold a stir"**: the stack already has a Fluid Lab layer, and this is
  another Fluid Lab look, or a look holding one. A stack can hold only one, stirred or not, since
  there's only one fluid to stir.
- **"Three layers of pictures is the most"**: the look already holds three levels of
  [[picture|pictures]] (a Texture Forge picture of a picture of a picture). A layer counts as one
  more level. See [The limit](pictures.md#the-limit).
- **"This look can't open on this device"**: a saved look from a forge this device can't run, such
  as Fluid Lab on a device without it.
- **"A Layer Forge look can't be a layer"**: a stack can't go into a stack. Lumen Forge doesn't
  offer Layer Forge's own looks anywhere you add a layer, so you won't normally see this. An
  Animation Forge look that holds a stack can still be added, though, so a stack can go into
  another stack that way.

## Moving around the picture

Point at the main image and the hint along its bottom edge reads "Drag to move the selected layer ·
scroll to scale it" ("pinch to scale it" on a touch screen):

- **Drag** to move the selected layer: it follows the pointer. This changes its **Position X** and
  **Position Y**, which stop at −1 and 1.
- **Turn the mouse wheel**, or **pinch**, to change its **Scale**, from 0.25 to 4, about the point
  under the pointer, which stays where it is. Away from you, or fingers apart, makes the layer
  bigger.

The gestures act only on the selected layer: click another row to move another one. With no layers
they do nothing, and a hidden layer moves though you can't see it. Each burst of dragging and
turning is one step for **Undo**. [Layer Forge: moving the selected layer](navigating.md#layer-forge-moving-the-selected-layer)
in "Moving around the picture" has a picture.

## The ring and Randomize

Layer Forge's ring varies how the stack is put together:

- **Every shown layer's dials**: Blend, Opacity, Job and its settings, Position, Scale, Rotate and
  Edges, each with its padlock. Hidden layers are left alone.
- **The Background** and Layer Forge's own **gradient**, unless locked.
- **The order**: now and then, two neighboring shown layers swap places, more often toward
  **Wild** (even at full Wild, in about one tile in four at most). A layer with any padlock closed never
  swaps, so locking one dial also keeps a layer in its place.
- **The layers' own looks**, only for layers marked
  [Ring can change this layer](#ring-can-change-this-layer).

The ring never adds or removes layers, renames them, shows or hides them, or ticks the checkbox.

**Randomize** sets every shown layer's dials at random (Position X and Y, Scale and Rotate
included, so layers can land anywhere), picks a random Background and gradient, and gives each
layer marked "Ring can change this layer" a random look. It keeps the stack itself: the same
layers, in the same order, with the same eyes. Locked dials keep their values. See
[Randomize](locks-randomize.md#randomize).

## Layer Forge doesn't move on its own

Layer Forge has no motions of its own: its Motion section holds only **Loop length** (2 to 300
seconds, 8 at first) and **Mode** (Loop or Runs free). Its layers can still move:

- **A layer whose look moves** plays when you press **Play**: a look that had a motion dial set in
  its own forge before you added it (Texture Forge's **Evolve**, say), or an Animation Forge look.
  It plays in step with Layer Forge's **Loop length** and **Mode**: in Loop mode its motions are
  rounded so that they come round with Layer Forge's loop. While it plays, a layer is drawn a
  little less sharply, until you pause. See [Looks inside looks](motion.md#looks-inside-looks).
- **To move the layers themselves**, slide, turn, fade or spin them, take the stack to Animation
  Forge: right-click the main image and click **Animate** (on a phone, **⋯ More › Motion ›
  Animate**). There each layer's Opacity, Strength, Light from, Shift, Position X, Position Y,
  Scale and Rotate can be set moving; see [Animation Forge](animation-forge.md).

When nothing in the stack moves, **Play** starts the clock but changes nothing, and says "Nothing
moves yet: turn up a Motion dial, or right-click and Animate" (on a phone, "Nothing moves yet:
turn up a Motion dial, or Animate from More").

A stack is saved to the Library like any look, with its images referred to rather than copied in;
a Library file made with **Export…** carries the images along. A very large stack exported at a
large size can be too big for the graphics memory: the Export popover then says "Layers are drawn
at N px to fit in GPU memory" (with the size in place of N), and the layers come out a little
softer. See [Very large layer stacks](export-images.md#very-large-layer-stacks).

## Using a look in other forges

On the desktop, right-click the main image for a menu (see
[The right button](navigating.md#the-right-button)). In Layer Forge it has no **Add to Layer
Forge**:

- **View full screen** shows the main image alone, as large as the screen allows; see
  [One picture full screen](review-stills.md#one-picture-full-screen).
- **Animate** takes the stack to Animation Forge, switches there and starts playing.
- **Warp**, **Relief** and **Blend**, under **Open in Texture Forge**, send the picture to Texture
  Forge, to bend, emboss or blend it with a texture; see [Pictures](pictures.md). The
  stack counts as one level of pictures, so a stack whose layers already hold two levels can't be
  sent: the items are grayed out ("Three layers of pictures is the most").

On a phone, **Animate** is in **⋯ More › Motion**, and **Warp**, **Relief** and **Blend** are in
**⋯ More › Picture**, under "Send to Texture Forge".

## On a phone

On a phone, Layer Forge is the **Layer** chip. Its stack is in the **⋯ More** sheet, in the
**Layers** section, without any dials:

![Layer Forge on a phone, with the More sheet open at its Layers section](shot:layers-phone)

1. The selected layer's row, outlined. Tap a row to select its layer.
2. **↓** (and **↑** beside it, grayed out on the top layer) moves the selected layer down or up.
3. The eye hides or shows it. On a phone, only the selected row has one.
4. **✕** removes it at once. **Undo**, in the bottom bar, brings it back.
5. **Add image** opens the phone's picker (photos, camera or files); the image becomes the top
   layer. See [Your images](#your-images).
6. **Add look…** lists the other forges; pick one to add its current look on top. Forges whose
   look can't be added are grayed out.

To move or size the selected layer, close the sheet (tap above it), then drag or pinch the main
image. Everything else, from the layers' blends and jobs to their places, is changed by the ring
and **Randomize**; the **Palettes** buttons change Layer Forge's own colors, which only a Recolor
layer uses. A phone has no **Replace…** for a missing image, no "Ring can change this layer" and no
layer dials.

## Tips

- **Jobs alone.** Set a layer's **Opacity** to 0 to see only its job: a texture that only bends,
  or orbs that only mask.
- **A photo through glass.** Open a photo, add Texture Forge's look on top, and set the texture's
  **Job** to Bend, **Style** to Glass, **Opacity** to 0 and **Strength** to about 0.3.
- **Emboss anything.** Put a look with strong shapes (Signal Rain's streaks, Spheroid Forge's
  orbs) above a photo, with **Job** on Light and **Opacity** 0.
- **Windows.** Use a Mask with **Shows** on Bright: a layer of bright shapes becomes windows onto
  the layer below.
- **A frame.** In a stack of one layer, set its **Scale** to 0.6 and **Edges** to Clear, and pick
  a **Background** color: the layer floats in a border of that color.
- **Explore one layer.** Tick **Ring can change this layer** on one layer only and lock its
  **Blend** and **Opacity**: the ring then tries new versions of that layer in the same stack.
- **Keep the order.** Close one padlock on each layer you want to stay where it is: the ring never
  swaps a layer with a padlock closed.

## Related

- [Looks, dials and forges](looks-dials-forges.md)
- [The ring of 12](ring.md)
- [Locks and Randomize](locks-randomize.md)
- [Color](color.md)
- [Moving around the picture](navigating.md)
- [Format](format.md)
- [Texture Forge](texture-forge.md)
- [Animation Forge](animation-forge.md)
- [Your own images](images.md)
- [Motion](motion.md)
- [Glossary](glossary.md)
