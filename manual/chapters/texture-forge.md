# Texture Forge

Texture Forge makes textures: clouds, ridges, billows, marble, cells and wood grain, built from
[[noise]] that it bends and bends again, colors with the look's gradient and lights as if the
texture were a raised surface. Its dials pick the kind of texture, its size and detail, how much
it's bent, how the colors run across it, its turn and stretch, and how deep its relief is. It can
also hold a [[picture]]: another forge's look, or an image of your own, which it bends, embosses
or blends with its texture. And it zooms without end. Its tab's tooltip sums it up: "Warped
noise, marble, cells and wood with relief lighting".

It's the third [[forge]]: the third tab in the desktop top bar (key **3**), and the **Texture**
chip on a phone.

## What Texture Forge makes

Every texture starts as noise: a smooth, random-looking pattern of highs and lows, like a map of
hills. Texture Forge lays several layers of it over each other, each finer than the last, bends
the result with more noise, and shapes it into one of six styles. Then it gives every point a
color from the look's [[gradient]] by how high the point is (low points take the gradient's left
end, high points its right end) and lights the whole surface from the upper left, so the highs
catch the light and the lows fall into shade.

![Six Texture Forge looks: the starting look and five others, drawn side by side](shot:textures-gallery)

Under each picture are the main dials that differ from the [[starting look]], then the palette.
The starting look is warped marble, lit as relief, in the Lagoon palette.

The noise comes from the look's random [[pattern]]: a new pattern gives a new texture of the same
kind, and locking **Pattern** keeps the shapes where they are while the ring varies the rest (see
[Locking the pattern](locks-randomize.md#locking-the-pattern)).

## The panel

On the desktop, Texture Forge has two sections of its own in the inspector. The **Picture**
section, under the Gradient section (the colors; see [Color](color.md)), holds a picture when
there is one; see [Pictures](#pictures). Below it, the section headed "Texture Forge" holds the
texture's dials. It's a long section: scroll the inspector to see all of it.

![Texture Forge's section of the inspector, showing the starting look's values](shot:textures-panel)

1. **Style**, **Scale** and **Detail** set the texture: its kind, its size and how fine its
   detail goes. See [The texture](#the-texture).
2. **Warp**, **Second warp** and **Turbulence** bend it. See [Bending](#bending).
3. **Contrast**, **Color cycles**, **Color phase** and **Edges** set how the gradient's colors
   run across it. See [The colors](#the-colors).
4. **Rotation** and **Stretch** turn and squash it. See
   [Turning and stretching](#turning-and-stretching).
5. **Relief** lights it as a raised surface. See [Light](#light).
6. **Offset X** and **Offset Y** slide it. They have no padlock. See
   [Offset X and Offset Y](#offset-x-and-offset-y).

The Motion section, at the end of the inspector, holds Texture Forge's three motions,
**Evolve**, **Color flow** and **Dive**; see [Texture Forge's motions](#texture-forge-s-motions).

:::note
{badge:phone} On a phone, only the motions can be set by hand, in **⋯ More › Motion**, and a
picture's Mode in **⋯ More › Picture**. The ring, **Randomize** and the **Palettes** buttons still
change everything else, and a drag or a pinch on the main image slides and zooms the texture.
:::

## The dials at a glance

| Dial | Range or options | Starts at | What it does |
|---|---|---|---|
| [Style](#style) | Clouds, Ridged, Billow, Marble, Cells, Wood | Marble | the kind of texture |
| [Scale](#scale) | 0.5 to 12 | 3.00 | how small the texture's features are |
| [Detail](#detail) | 1 to 8, whole numbers | 6 | how many layers of ever finer noise |
| [Warp](#warp) | 0 to 1.5 | 0.600 | bends the noise that Second warp bends the texture with |
| [Second warp](#second-warp) | 0 to 1.5 | 0.350 | bends the texture |
| [Turbulence](#turbulence) | 0 to 2 | 0.800 | roughens Marble's veins, Cells' walls and Wood's rings |
| [Contrast](#contrast) | 0.3 to 3 | 1.20 | spreads the colors toward the gradient's ends, or gathers them in its middle |
| [Color cycles](#color-cycles) | 0.5 to 4 | 1.00 | how many times the colors run from the lows to the highs |
| [Color phase](#color-phase) | 0 to 1 | 0.000 | slides the colors along the gradient |
| [Edges](#edges) | Clamp, Repeat, Mirror | Mirror | what the colors do past the gradient's ends |
| [Rotation](#rotation) | 0 to 360, whole numbers | 0 | turns the texture |
| [Stretch](#stretch) | 0.25 to 4 | 1.00 | squashes the texture flat, or draws it out tall |
| [Relief](#relief) | 0 to 3 | 0.80 | lights the texture as a raised surface |
| [Offset X](#offset-x-and-offset-y) | −50 to 50 | 0.0 | slides the texture sideways; no padlock |
| [Offset Y](#offset-x-and-offset-y) | −50 to 50 | 0.0 | slides the texture up or down; no padlock |
| [Mode](#mode) (Picture) | Warp, Relief, Blend | the one you sent the picture with | how the picture is used; no padlock |
| [Distortion](#distortion) (Picture) | 0 to 2 | 1.000 | how far the texture's bending pushes the picture |
| [Colors](#colors) (Picture) | Gradient, Picture | Gradient | Relief only: the gradient's colors or the picture's own |
| [Grain](#grain) (Picture) | 0 to 1 | 0.250 | Relief only: presses the texture into the picture |
| [Blend](#blend) (Picture) | Overlay, Multiply, Screen, Soft light | Overlay | Blend only: how the texture is laid over the picture |
| [Amount](#amount) (Picture) | 0 to 1 | 0.600 | Blend only: how strongly |
| [Evolve](#evolve) (Motion) | 0 to 4, in steps of 0.25 | 0.00 | sets the texture churning |
| [Color flow](#color-flow) (Motion) | −4 to 4, in steps of 0.25 | 0.00 | sets the colors flowing; hidden while Edges is on Clamp, and with a picture in Warp mode or in Relief mode with Colors on Picture |
| [Dive](#dive) (Motion) | −4 to 4, in steps of 0.25 | 0.00 | zooms into the texture, or out of it, without end |

Every dial with a padlock works the same way with the ring and **Randomize**, unless its section
says otherwise: each tile of the ring may change it (a slider moves a little, a choice switches
now and then, both more toward **Wild**), **Randomize** gives it a new value at random, and its
padlock keeps both away. See [Locks and Randomize](locks-randomize.md). Each section below ends
with what the ring does with that dial in particular.

Each section also has a dial strip: the starting look drawn at five values of the dial, from its
lowest to its highest (or once for each option of a choice), with the value under each picture.
Everything else in the strip is the starting look.

## The texture

### Style

Style picks the kind of texture, from a list of six:

- **Clouds**: soft, cloudy noise, the plainest kind.
- **Ridged**: sharp ridges and creases, like a crumpled sheet or a range of mountains seen from
  above.
- **Billow**: rounded, puffy swells, like billowing smoke.
- **Marble**: stripes bent into veins, like polished marble. The starting look's style.
- **Cells**: walls round irregular cells, like cracked mud or stone paving.
- **Wood**: rings round a center far off the picture, bent like wood grain.

To choose one, click the **Style** list, then click a style.

![Style, once for each of its six options, on Texture Forge's starting look](shot:strip-textures-style)

Every picture in the strip keeps the starting look's bending, which is why even Wood's rings run
in wild curves; with **Second warp** and **Turbulence** at 0 they're plain.

**The ring:** switches Style now and then, sometimes to the style it already has. Lock it to keep
one kind of texture while the ring varies everything else.

### Scale

Scale sets how small the texture's features are: the higher it goes, the smaller and more
numerous they are, as if you'd stepped back from the texture. At 0.5 the features are large,
and Marble's stripes are so wide that one of them can fill the picture.

![Scale at five values from 0.5 to 12, on Texture Forge's starting look](shot:strip-textures-scale)

The mouse wheel doesn't change Scale in Texture Forge: it zooms into the texture without end, a
view you can't see in the panel (see [Moving around the picture](#moving-around-the-picture)).
Scale is one of the look's own dials, which the ring changes.

**The ring:** moves it like any slider.

### Detail

Detail is how many layers of noise make up the texture, from 1 to 8. Each layer is twice as fine
as the one before and half as strong. At 1 there's only the broadest layer, and the texture is
soft and smooth; each layer you add puts finer detail on top. Above about 5 the new layers are so
fine that they change little.

![Detail at five values from 1 to 8, on Texture Forge's starting look](shot:strip-textures-octaves)

As you zoom into the texture, finer layers fade in and the coarsest fade out, so Detail is the
number of layers you see at any depth.

**The ring:** changes it in whole steps. Animation Forge can't set Detail moving, since it takes
only whole numbers.

## Bending

Texture Forge bends its texture twice, with noise of its own: the more it's bent, the more its
shapes swirl and fold, like smoke or poured paint.

### Warp

In plain words: **Second warp** sets how far each part of the texture is pushed aside, and Warp
sets how twisted those pushes are.

Warp is the first bend: it bends the noise that **Second warp** then bends the texture with. On
its own it does nothing: at Second warp 0 the texture isn't bent at all, and Warp changes nothing
you can see. With Second warp above 0, a higher Warp makes the bends swirl and fold back on
themselves.

![Warp at five values from 0 to 1.5, on Texture Forge's starting look](shot:strip-textures-warp)

With a picture, Warp also bends the picture directly; see [Distortion](#distortion).

**The ring:** moves it like any slider, even at Second warp 0, when a tile in which only Warp
changed looks just like the main image.

### Second warp

Second warp bends the texture itself: at 0 it's unbent (Marble's veins become plain stripes);
the higher it goes, the further each point of the texture is pushed aside, and the more its shapes
swirl and break up.

![Second warp at five values from 0 to 1.5, on Texture Forge's starting look](shot:strip-textures-warp2)

**The ring:** moves it like any slider.

### Turbulence

Turbulence roughens three of the styles: it ripples **Marble**'s veins, **Cells**' walls and
**Wood**'s rings with noise. At 0 Marble's stripes and Wood's rings are smooth curves (bent only by
the warps); at 2 they're ragged and broken. With **Clouds**, **Ridged** and **Billow** it
changes nothing, though it's always shown.

![Turbulence at five values from 0 to 2, on Texture Forge's starting look](shot:strip-textures-turb)

**The ring:** moves it like any slider, whatever the style: with Clouds, Ridged or Billow, a tile
in which only Turbulence changed looks just like the main image.

## The colors

Texture Forge colors each point by how high it is: the lowest points take the gradient's left
end, the highest its right end. These four dials change how the colors run. They're hidden when
the gradient doesn't color the texture: with a picture in **Warp** mode, or in **Relief** mode
with **Colors** on Picture (see [Pictures](#pictures)).

### Contrast

Contrast spreads the colors out or gathers them in. At 1 the texture's heights run once across
the gradient. Below 1 they're gathered toward the gradient's middle color: at 0.3 the starting
look is almost all one teal. Above 1 they're spread past both of the gradient's ends, where
**Edges** decides what happens: with Mirror, the colors fold back and the texture breaks into more
bands.

![Contrast at five values from 0.3 to 3, on Texture Forge's starting look](shot:strip-textures-contrast)

**The ring:** moves it like any slider, while it's shown.

### Color cycles

Color cycles sets how many times the colors run through the gradient between the lowest and the
highest points. At 1, the start, once; at 4, four times, in narrow bands. Below 1 only part of
the gradient is used: at 0.5, its first half, so the starting look shows only Lagoon's dark blues
and teal. What the colors do at the end of each run is up to **Edges**.

![Color cycles at five values from 0.5 to 4, on Texture Forge's starting look](shot:strip-textures-cycles)

**The ring:** moves it like any slider, while it's shown.

### Color phase

Color phase slides the colors along the gradient, as if the gradient were pushed along its bar.
What you see at 1 depends on **Edges**: on Repeat, 1 looks the same as 0; on Mirror, 1 gives the
colors in reverse, the highs dark and the lows light; on Clamp, raising Color phase pushes more
and more of the texture into the gradient's last color.

![Color phase at five values from 0 to 1, on Texture Forge's starting look](shot:strip-textures-phase)

**Color flow**, in the Motion section, slides the colors the same way while the look plays.

**The ring:** moves it like any slider, stopping at 0 and 1, while it's shown. In Animation Forge,
Color phase can go round and round.

### Edges

Edges sets what happens where the colors run past either end of the gradient. Contrast above 1,
Color cycles above 1 and Color phase above 0 all send some of the texture there.

- **Clamp**: everything past an end takes that end's color, in flat areas.
- **Repeat**: the colors start again from the gradient's left end, with a hard edge where its last
  color meets its first, unless the gradient starts and ends with the same color (as Spectrum
  does).
- **Mirror**: the colors run back the other way, so every turn is smooth. The start.

![Edges, once for each option, on Texture Forge's starting look](shot:strip-textures-wrap)

While Edges is on Clamp, the Motion section hides **Color flow**: colors that stop at the
gradient's ends have nowhere to flow to.

**The ring:** switches Edges now and then, while it's shown.

## Turning and stretching

### Rotation

Rotation turns the texture about the middle of the picture, in degrees: clockwise as the number
grows. 0 and 360 give the same picture.

![Rotation at five values from 0 to 360, on Texture Forge's starting look](shot:strip-textures-rot)

**The ring:** moves it like any slider, stopping at 0 and 360 instead of going round. In
Animation Forge, Rotation is one of the dials that can go round and round: Animation Forge's
starting look turns a Texture Forge look this way.

### Stretch

Stretch squashes the texture: above 1 its features are pressed flat, wide and low, like layers of
rock; below 1 they're drawn out tall and thin. At 1 nothing is squashed. It squashes along the
texture's own up-and-down, which **Rotation** turns with it.

![Stretch at five values from 0.25 to 4, on Texture Forge's starting look](shot:strip-textures-stretch)

**The ring:** moves it like any slider.

## Light

### Relief

Relief lights the texture as if it were a raised surface, its highs standing up and its lows
sunk in, with one light from the upper left. At 0 the texture is flat, just its colors. Up to 1
the shading grows; above 1 the surface gets steeper, with deeper shade and brighter edges. A small
shine shows where the light catches the slopes.

![Relief at five values from 0 to 3, on Texture Forge's starting look](shot:strip-textures-bump)

The light always comes from the upper left; no dial moves it. A texture at Relief 0 is quicker to
draw.

**The ring:** moves it like any slider.

## Offset X and Offset Y

Offset X slides the texture sideways and Offset Y slides it up or down: raising Offset X moves the
texture to the left, raising Offset Y moves it down. They count in the texture's own units, from −50
to 50: at the starting look's Scale of 3, unzoomed, a step of 1 slides it a third of the picture's
height. When **Rotation** has turned the texture, they slide it along its own turned directions.

They have no padlock: like the view you move with your mouse, they say where you're looking more
than what the texture is (see
[Dials without a padlock](looks-dials-forges.md#dials-without-a-padlock)). Dragging the main image
doesn't change them: it slides the texture in the hidden view instead. They change only with
their sliders, and they slide the texture on top of wherever you've zoomed to. Far zoomed in, the
smallest move of either slider jumps a very long way.

**The ring:** never changes Offset X and Offset Y, so every tile has the main image's offsets.
**Randomize** puts them back to 0.

## Pictures

Texture Forge can hold a [[picture]]: the look of any forge, or an image of your own. It doesn't
just show the picture: it bends it with the texture's own bends, embosses it as relief, or lays
the texture over it, in one of three modes. The picture is kept as the look it came from, not as
a snapshot, so it stays sharp at any size, even in a very large export, and it's saved with the
look in the Library. This section covers Texture Forge's side of it; [Pictures](pictures.md)
follows a picture across the app, and [Your own images](images.md) covers image files.

### Sending a picture

To bring another forge's look into Texture Forge:

1. Go to the forge whose look you want, for example **Gradient Lab**.
2. Right-click its main image.
3. Under **Open in Texture Forge**, click **Warp**, **Relief** or **Blend**.

![The menu a right-click on Gradient Lab's main image opens, with Warp outlined](shot:textures-send-menu)

Lumen Forge switches to Texture Forge, holding that look as its picture, in the mode you clicked:

![Texture Forge holding Gradient Lab's starting look in Warp mode, right after the send](shot:textures-picture)

1. Texture Forge's tab is now the one pressed.
2. The main image: Gradient Lab's look, bent by the texture's warps and lit by its relief.
3. The **Picture** section, holding the picture.

Some things about sending:

- **Texture Forge keeps its own dials**: its Style, Scale, warps, colors and the rest stay as they
  were. Only the picture and its Mode change.
- **It's one step for Undo** in Texture Forge: **Undo** there takes the picture away again (or
  brings back the one it replaced). The forge you sent from isn't changed, and its own history
  isn't touched. See [One history for each forge](undo.md#one-history-for-each-forge).
- **The picture is a copy.** Changing the look in its own forge afterwards doesn't change the
  picture. Sending again replaces it.
- **It's framed as its forge frames it**, in the Format you're working in, and it stays put:
  sliding and zooming Texture Forge move the texture and its bends, not the picture.

Other ways to send a picture:

- From the Library: a saved look's **⋯** menu has **Warp**, **Relief** and **Blend** under "Send
  to Texture Forge" (see [A look's menu](library.md#a-look-s-menu)).
- {badge:phone} On a phone, **⋯ More › Picture** has **Warp**, **Relief** and **Blend** under
  "Send to Texture Forge".
- From a file: see [Opening an image](#opening-an-image).

### The Picture section

Before anything is sent, the Picture section only says how to bring a picture in:

![Texture Forge's Picture section with no picture](shot:textures-picture-empty)

Once Texture Forge holds a picture, the section shows it and the dials of its mode:

![The Picture section holding Gradient Lab's look in Warp mode](shot:textures-picture-section)

1. A small picture of the look it holds, in the Format's shape.
2. Where it came from: "From" and the forge's name, or for an image, its file name.
3. **Mode**: Warp, Relief or Blend. See [Mode](#mode).
4. **Distortion**, in every mode. See [Distortion](#distortion).
5. **Replace with image…** opens an image of your own in its place. See
   [Opening an image](#opening-an-image).
6. **Remove picture** takes it out. See [Removing the picture](#removing-the-picture).

In **Relief** mode, **Colors** and **Grain** join Distortion; in **Blend** mode, **Blend** and
**Amount**:

![The Picture section in Relief mode](shot:textures-picture-relief)

1. **Colors**: the gradient's or the picture's own. See [Colors](#colors).
2. **Grain**. See [Grain](#grain).

![The Picture section in Blend mode](shot:textures-picture-blend)

1. **Blend**: how the texture is laid over the picture. See [Blend](#blend).
2. **Amount**. See [Amount](#amount).

The mode also decides which of the texture's color dials show: **Contrast**, **Color cycles**,
**Color phase** and **Edges** (and **Color flow**, in the Motion section) are hidden in Warp
mode and in Relief mode with Colors on Picture, where the gradient colors nothing. See
[Dials that appear only in some cases](looks-dials-forges.md#dials-that-appear-only-in-some-cases).

### Mode

Mode sets how Texture Forge uses its picture:

- **Warp**: the picture in its own colors, bent by the texture's warps, and lit by the texture's
  **Relief** as if it were printed on that rough surface. The gradient isn't used.
- **Relief**: the picture's brightness becomes the surface's height: light parts stand up, dark
  parts sink in, lit by **Relief**. **Colors** decides whether it's painted with the gradient or
  keeps the picture's own colors, and **Grain** presses the texture into it.
- **Blend**: the texture as it would be without a picture, colored and lit, laid over the
  picture in the way **Blend** sets, as strongly as **Amount** sets.

To change it, click **Warp**, **Relief** or **Blend** under **Mode**. **Undo** takes a change of
mode back, as it does any dial's change.

![Mode, once for each option, on Texture Forge's starting look with a picture (a Gradient Lab look) sent in](shot:strip-textures-picMode)

**The ring:** never changes Mode, and neither does **Randomize**, so Mode has no padlock: every tile
holds the same picture in the same mode, and the ring varies how it's treated.

### Distortion

Distortion sets how far the texture's bending pushes the picture around: at 0 the picture isn't
bent at all; at 1, the start, it's bent as far as the texture is; at 2, twice as far. Both
**Warp** and **Second warp** bend it, so with both at 0 Distortion changes nothing. It shows in
every mode.

![Distortion at five values from 0 to 2, on the starting look with a picture sent in, in Warp mode; a small change: look at the edges of the picture's shapes](shot:strip-textures-distort)

In Warp mode, a picture at Distortion 0 still has the texture's relief lit over it; set
**Relief** to 0 as well to see the picture as it is.

**The ring:** moves it like any slider.

### Colors

Colors, in **Relief** mode only, sets how the embossed picture is colored:

- **Gradient**: with the look's gradient, by the picture's brightness: the darkest parts take the
  gradient's left end and the brightest its right end, through **Contrast**, **Color cycles**,
  **Color phase** and **Edges** as the texture would be. The start.
- **Picture**: in the picture's own colors, embossed. The four color dials are hidden.

![Colors, once for each option, on the starting look with a picture sent in, in Relief mode](shot:strip-textures-picColors)

**The ring:** switches Colors now and then, in Relief mode.

### Grain

Grain, in **Relief** mode only, presses the texture's own pattern into the embossed picture. At 0
the surface is shaped by the picture alone; the higher it goes, the more the texture's ridges and
veins run across it, until at 1 the picture is half buried in them.

![Grain at five values from 0 to 1, on the starting look with a picture sent in, in Relief mode](shot:strip-textures-grain)

**The ring:** moves it like any slider, in Relief mode.

### Blend

Blend, in **Blend** mode only, sets how the texture is laid over the picture:

- **Overlay**: where the picture is light, the texture lightens it; where it's dark, the texture
  darkens it, so the picture gains contrast and the texture's pattern. The start.
- **Multiply**: the texture darkens the picture: its dark parts darken it most, and white leaves
  it as it is.
- **Screen**: the texture lightens the picture: its light parts lighten it most, and black leaves
  it as it is.
- **Soft light**: a gentler Overlay.

![Blend, once for each option, on the starting look with a picture sent in, in Blend mode](shot:strip-textures-blend)

**The ring:** switches Blend now and then, in Blend mode.

### Amount

Amount, in **Blend** mode only, sets how strongly the texture is laid over the picture: at 0 only
the picture shows (still bent by **Distortion**), at 1 the blend is at full strength.

![Amount at five values from 0 to 1, on the starting look with a picture sent in, in Blend mode](shot:strip-textures-amount)

**The ring:** moves it like any slider, in Blend mode.

### Opening an image

Texture Forge's picture can be an image of your own, such as a photo:

1. In the Picture section, click **Open image…** (or, when Texture Forge already holds a picture,
   **Replace with image…**).
2. Choose an image file.

The image becomes the picture: in Warp mode if Texture Forge held no picture, otherwise in the
mode it was in. The section names it "From" and its file name. The image is cropped to fill the
picture's shape (see [Your images](format.md#your-images)), and it's kept on this device so the
look can be drawn again later.

On the desktop you can also drop an image file on the window. In Texture Forge, the first image
dropped becomes the picture, in the current mode (Warp if there was none). In Layer Forge, each
image dropped becomes a layer. In any other forge, a menu asks what to do with it, and **Warp**,
**Relief** and **Blend** under **Open in Texture Forge** take it there. On a phone, **⋯ More ›
Picture** has **Open image…** (or **Replace with image…**) while you're in Texture Forge.

An image file can be up to 100 MB. If it can't be used, a message says why: "Lumen can't read
that image", "That image is over 100 MB" or "Couldn't keep that image: storage is full". Where
the browser can't keep images at all, the first one you open brings the note "Images won't be
kept after you close Lumen". See [Your own images](images.md) for the rules, and where images are
kept.

### Removing the picture

Click **Remove picture**. Texture Forge draws its plain texture again, and the Picture section
goes back to its hint and **Open image…**. It's one step for **Undo**, which puts the picture
back. The picture's dials keep their values for the next picture.

### Pictures of pictures

Texture Forge with a picture can send its own look on as a picture, picture and all: right-click
its main image and click **Warp**, **Relief** or **Blend**. Texture Forge then holds a picture of
itself as it was ("From Texture Forge"), which holds the picture before. Pictures can nest three
deep. A look that already holds three levels of pictures can't be sent again: the three items are
grayed out, and pointing at one says "Three layers of pictures is the most". See
[Pictures inside pictures](pictures.md#pictures-inside-pictures).

### Pictures that move

If the look you sent has a motion set (Gradient Lab's **Flow**, say), it moves inside Texture Forge
too when you press **Play**, in step with Texture Forge's own **Loop length** and **Mode**: in Loop
mode, its motions are rounded so that they come round with Texture Forge's loop. While it plays, the
picture is drawn at half its usual sharpness, so it can look a little softer until you pause. See
[Looks inside looks](motion.md#looks-inside-looks).

A picture of a stirred Fluid Lab look is drawn by replaying its stir, so it can take a moment to
appear, and again each time you switch between Fluid Lab and Texture Forge.

### When a picture can't be shown

- **"Image missing"**: the picture is an image whose file isn't kept on this device, for example
  a look brought from another device without its image. A dim gray checkerboard stands in for it.
  **Replace with image…** puts a new image in its place, in the same mode.
- **"This picture can't be read, so Texture Forge draws without it."**: the picture is damaged,
  or comes from a newer version of Lumen Forge. Texture Forge draws its plain texture, and the
  section offers **Replace with image…** and **Remove picture** (on a phone, the More sheet says
  "This picture can't be read." above the same two buttons). Until you remove it, the color dials
  stay hidden as the mode left them.

## Moving around the picture

Point at the main image and the hint along its bottom edge reads "Drag to slide the texture ·
scroll to zoom in or out forever" ("pinch to zoom in or out forever" on a touch screen):

- **Drag** to slide the texture. It follows the pointer, whatever its Rotation and Stretch.
- **Turn the mouse wheel**, or **pinch**, to zoom in (away from you, or fingers apart) or out,
  about the point under the pointer. There's no end to it: as you zoom in, finer detail fades in
  and the coarsest fades out, so the texture never turns blurry. This is Texture Forge's
  [[endless zoom]].

Where you've slid and zoomed to is a view the panel doesn't show: the gestures don't move
**Offset X**, **Offset Y** or **Scale**. The ring never changes the view, so every tile shows
the texture at your depth, and **Randomize** centers and unzooms it. There's no button to go back
to the start: zoom back by hand, press **Undo** (each burst of dragging and turning is one step),
click an ancestor in the lineage strip, or press **Randomize**. With a picture, the gestures move
the texture and its bends, and the picture stays where it is.

[Texture Forge: endless zoom](navigating.md#texture-forge-endless-zoom) in "Moving around the
picture" has pictures of a zoom 10 and 30 doublings deep, and the limits.

## Texture Forge's motions

Texture Forge has three [[motion|motions]] of its own, in the Motion section at the end of the
inspector. Each is a speed: how many times the motion goes round in one loop of the look, which
lasts 8 seconds at first (**Loop length**, above them, sets it). At 0, the start, nothing moves;
at 1 the motion goes round once a loop; a negative speed runs it the other way. While **Mode** is
on **Loop**, a speed is rounded to a whole number of times round, at least once, so that the end
of the loop meets its start: 0.25 and 1 both go round once.

To set the texture churning:

1. In the Motion section, drag **Evolve** to 1.00.
2. Press **Play** on the main image, or press **P**.

![Texture Forge's Motion section with Evolve at 1](shot:textures-motion)

1. **Evolve**, here at 1.00.
2. **Color flow**, still at 0.00.
3. **Dive**, still at 0.00.

All three motions have padlocks. The ring changes them only while the look plays (see
[The ring while a look plays](ring.md#the-ring-while-a-look-plays)), and **Randomize** keeps them
as they are while it's paused. For **Play** and **Pause**, the time bar, **Loop length** and
**Mode**, see [Motion](motion.md).

### Evolve

Evolve sets the texture churning, like smoke: its noise changes shape smoothly, and at the end of
the loop it's back as it started. In the **Cells** style the cells' points circle as well, so the
walls shift and wobble. It runs from 0 to 4; it has no backward. With a picture, the bends that
push the picture around churn too.

![Evolve at 1 on Texture Forge's starting look, over a 4-second loop](shot:clip-textures-mEvolve)

**The ring:** while the look plays, it may set a still Evolve moving, change its speed or stop it.

### Color flow

Color flow slides the colors along the gradient, the way **Color phase** does, over and over:
each time round, the colors move on by one whole round of their pattern, so the picture comes back
to where it started.

![Color flow at 1 on Texture Forge's starting look: the colors go round once in a 4-second loop](shot:clip-textures-mColor)

Color flow is hidden while **Edges** is on Clamp, and whenever the four color dials are hidden (a
picture in Warp mode, or in Relief mode with Colors on Picture). It keeps its value, and comes
back with them.

**The ring:** while the look plays, it may set a still Color flow moving, change its speed or stop
it.

### Dive

Dive zooms into the middle of the picture by itself while the look plays: at a speed of 1, one
[[doubling]] (twice as close) each loop. It starts from the view you've set and goes on into new
detail, as the endless zoom does. A negative speed climbs out instead.

![Dive at 1 on Texture Forge's starting look: one doubling closer in a 4-second loop, then back to the start](shot:clip-textures-mDive)

- **In Loop mode** the speed is rounded to a whole number of doublings, at least one, and at the
  end of each loop the picture jumps back to where it started. A dive can't come back round to its
  start, so it's the one motion whose loop has a seam.
- **In Runs free mode** it dives on and on at the speed as set, until it reaches the deepest zoom,
  4,096 doublings in (or, climbing out, 1,000 out), where it stops.

The dive doesn't change the view the look holds: pause and go back to the start of the loop, and
the picture is where you left it. Mid-dive, a drag or a turn of the wheel acts on the picture as
you see it at that moment.

**The ring:** while the look plays, it may set a still Dive moving, change its speed or stop it.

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
  set dials such as Warp, Turbulence and Rotation moving.
- **Warp**, **Relief** and **Blend**, under **Open in Texture Forge**, make this look Texture
  Forge's picture; see [Pictures of pictures](#pictures-of-pictures).

On a phone, **Animate** is in **⋯ More › Motion**, and **Warp**, **Relief** and **Blend** are in
**⋯ More › Picture**, under "Send to Texture Forge".

## Tips

- **See the style plainly.** Set **Second warp** and **Turbulence** to 0: Marble becomes straight
  stripes and Wood smooth rings. Then bring them back up.
- **Warp needs Second warp.** If Warp seems to do nothing, Second warp is at 0.
- **Flat color.** Set **Relief** to 0 for a flat, painted look.
- **Wood grain.** Choose **Wood** and set **Stretch** to 3 or 4 for long, flowing grain.
- **Keep the shapes.** Lock **Pattern** and **Style**, then press **Space**: the ring varies the
  colors, the bends and the light, and the texture keeps its kind.
- **An embossed photo.** Open an image, choose **Relief** mode with **Colors** on Picture, and
  set **Distortion** low: the photo looks pressed into metal or stone.
- **A picture seen through water.** In **Warp** mode, lower **Detail** and raise **Distortion**:
  the picture ripples in broad, smooth waves.
- **An endless journey.** Set **Dive** to 1 and **Mode** (in the Motion section) to **Runs free**:
  the texture zooms on and on.

## Related

- [Looks, dials and forges](looks-dials-forges.md)
- [Color](color.md)
- [The ring of 12](ring.md)
- [Locks and Randomize](locks-randomize.md)
- [Moving around the picture](navigating.md)
- [Format](format.md)
- [Fractal Forge](fractal-forge.md)
- [Pictures](pictures.md)
- [Your own images](images.md)
- [Motion](motion.md)
- [Glossary](glossary.md)
