# Alien Forge

Alien Forge draws surfaces that come from unusual mathematics, and lights them as if you could
touch them. A surface is a landscape of peaks and pits; a [skin](#skin) decides what it's made of:
chrome, oil, bone, something that looks alive. Its tab's tooltip sums it up: "Surfaces from stranger
math, in chrome, oil, bone and living skin".

It's the tenth [[forge]]: the last tab in the desktop top bar (key **0**), and the **Alien** chip on
a phone.

## What Alien Forge makes

Every picture is worked out in two steps. First the [surface](#surface) gives each point a height
and a pattern. Then light falls on it: slopes facing the light are bright, pits are dark, and a
glossy skin reflects an imaginary room. The colors come from the look's [[gradient]], so every
palette works on every surface.

![The eight surfaces, each in a different skin](shot:alien-gallery)

The [[starting look]] is an Impossible crystal in the Painted skin, with its peaks sunken.

## The panel

On the desktop, Alien Forge's dials are in the inspector, in the section headed "Alien Forge",
between the Gradient section (the colors; see [Color](color.md)) and the Motion section. It's a long
section: scroll the inspector to see all of it.

![Alien Forge's section of the inspector, showing the starting look's values](shot:alien-panel)

1. **Surface**: eight small pictures, each your look as it would be on that surface. Click one to
   change to it. See [Surface](#surface).
2. **Skins**: eight buttons that set several dials and the colors at once. See [Skin](#skin).
3. **Strangeness**, **Zoom**, **Rotation** and **Position** set which part of the surface you see,
   and how strange it is. See [The surface](#the-surface).
4. **Peaks** and **Depth** set the relief, and the dials from **Gloss** to **Color by** what it's
   made of. See [The skin's dials](#the-skin-s-dials).
5. **Light angle** and **Light height** set the light. See [The light](#the-light).

:::note
{badge:phone} On a phone, the surfaces and the skins are in **⋯ More › Surface and skin**, and
**Drift** and **Light circles** in **⋯ More › Motion**. The ring, **Randomize** and the **Palettes**
buttons change the rest.
:::

On the main image, a drag moves the light, and the wheel (or a pinch) zooms in or out where you
point.

## Skin

A skin is nothing but a set of dials and a palette. Pressing one sets **Gloss**, **Reflection**,
**Metal**, **Oil film**, **Translucency**, **Pit glow** and **Color by**, and the gradient, in one
step that **Undo** takes back whole:

- **Chrome**: a pale mirror.
- **Oil slick**: near black, under the moving colors of a thin film.
- **Living skin**: red and wet, with light soaking through.
- **Gold**: a warm mirror.
- **Deep glow**: dark, with light coming out of the pits.
- **Bone**: pale and matte, dark in the hollows.
- **Beetle**: a green shell with a sheen.
- **Painted**: five colors that follow the surface's pattern, under a light varnish.

The lit button is the skin the dials are closest to. When they've been moved off it, the words
"Closest:" and its name show underneath. Because a skin is only dials, you can change any of them
afterwards: Chrome with a blue palette is blue chrome. To keep your colors, lock the gradient first
(its padlock is in the Gradient section): the skins then change only the dials.

## The dials at a glance

| Dial | Range or options | Starts at | What it does |
|---|---|---|---|
| [Surface](#surface) | Zircon, Seven-sided space, Impossible crystal, Braided roots, Innards, Twin spiral, Singing plate, Bubble lace | Impossible crystal | the mathematics the surface comes from |
| [Strangeness](#strangeness) | 0 to 1 | 0.385 | changes the mathematics itself |
| [Zoom](#zoom) | −1 to 4 | 0.07 | closer or further; each whole step doubles the size |
| [Rotation](#rotation) | 0 to 360, whole numbers | 0 | turns the surface |
| [Position X](#position-x-and-position-y) | −3 to 3 | 0.00 | moves along the surface sideways; no padlock |
| [Position Y](#position-x-and-position-y) | −3 to 3 | 0.00 | moves along the surface up or down; no padlock |
| [Peaks](#peaks) | Raised, Sunken | Sunken | turns hills into hollows |
| [Depth](#depth) | 0 to 1 | 0.410 | how steep the relief is |
| [Gloss](#gloss) | 0 to 1 | 0.600 | how sharp the shine and the reflections are |
| [Reflection](#reflection) | 0 to 1 | 0.535 | how much of the room shows in the surface |
| [Metal](#metal) | 0 to 1 | 0.000 | from paint or stone to metal |
| [Oil film](#oil-film) | 0 to 1 | 0.000 | the colors of oil on water |
| [Translucency](#translucency) | 0 to 1 | 0.250 | lets light soak through |
| [Pit glow](#pit-glow) | 0 to 1 | 0.000 | light from inside the pits |
| [Glow color](#glow-color) | any color | a pale turquoise (#3dffe6) | the color of that light; only with Pit glow above 0 |
| [Color by](#color-by) | Pattern, Height | Pattern | what picks the colors from the gradient |
| [Light angle](#light-angle) | 0 to 360, whole numbers | 197 | which side the light comes from |
| [Light height](#light-height) | 20 to 90, whole numbers | 68 | how high the light is |
| [Drift](#drift) (Motion) | −4 to 4, in steps of 0.25 | 0.00 | sets the surface changing |
| [Light circles](#light-circles) (Motion) | −4 to 4, in steps of 0.25 | 0.00 | sets the light going round |

Every dial with a padlock works the same way with the ring and **Randomize**, unless its section says
otherwise: each tile of the ring may change it, **Randomize** gives it a new value at random, and its
padlock keeps both away. See [Locks and Randomize](locks-randomize.md). **Randomize** here picks one
of the skins and moves its dials a little, since dials set purely at random mostly make gray plastic.

## The surface

### Surface

- **Zircon**: every point is a population that breeds under two alternating rules. Where it settles
  down there's a smooth peak; the flats are chaos. Mathematicians call the height a Lyapunov exponent.
- **Seven-sided space**: plates with seven sides, three at every corner. Flat paper has no room for
  that, so this is hyperbolic space, squeezed into a band.
- **Impossible crystal**: waves crossing at five or more angles. It's perfectly ordered and never
  repeats, which crystals weren't supposed to do until one was found.
- **Braided roots**: Newton's way of hunting for an equation's answers, started from every point at
  once. Where two answers pull equally hard, the border braids itself forever.
- **Innards**: slices through gyroids, surfaces that split space into two tangled halves, nested
  four deep.
- **Twin spiral**: a function from number theory that repeats in two directions at once, with a
  whirlpool to infinity in every cell.
- **Singing plate**: sand on a plate that rings at several notes. The ridges are the places that
  don't move.
- **Bubble lace**: in every gap between three touching bubbles sits one more that touches them all,
  and so on down, seen through a lens that bends the plane.

![Surface, once for each of its eight options, on Alien Forge's starting look](shot:strip-alien-surface)

Where each surface begins is set by the look's random [[pattern]]: lock **Pattern** to keep it (see
[Locking the pattern](locks-randomize.md#locking-the-pattern)).

**The ring:** switches Surface now and then. Its padlock is beside its name, above the pictures.

### Strangeness

Strangeness changes a number inside the mathematics, so what it does depends on the surface. In
Impossible crystal it adds directions, from five to eleven; in Seven-sided space it adds sides to the
plates, up to eleven; in Braided roots it bends the braids into spirals; in the others it slides or
bends the whole pattern.

![Strangeness at five values from 0 to 1, on Alien Forge's starting look](shot:strip-alien-strange)

**The ring:** moves it like any slider.

### Zoom

Zoom goes closer or further away. Each whole step up doubles the size of everything. Most surfaces
keep showing detail as you go in, but not without end, as Texture Forge does.

![Zoom at five values from −1 to 4, on Alien Forge's starting look](shot:strip-alien-zoom)

**The ring:** moves it like any slider. The wheel or a pinch on the main image changes it too, about the spot you point at.

### Rotation

Rotation turns the surface about the middle of the picture, in degrees. The light stays where it is.

![Rotation at five values from 0 to 360, on Alien Forge's starting look](shot:strip-alien-rot)

**The ring:** moves it like any slider, stopping at 0 and 360. In Animation Forge it can go round and
round.

### Position X and Position Y

These two move you along the surface. They have no padlock: the ring never changes them, and
**Randomize** sets them back to 0. Zircon and Seven-sided space have edges you can reach, where
they turn flat or smooth.

## The skin's dials

### Peaks

**Raised** takes the surface as it comes. **Sunken** turns it inside out, so hills become hollows.

![Peaks, once for each option, on Alien Forge's starting look](shot:strip-alien-peaks)

**The ring:** switches it now and then.

### Depth

Depth sets how steep the relief is, from flat (0) to cliffs (1).

![Depth at five values from 0 to 1, on Alien Forge's starting look](shot:strip-alien-depth)

**The ring:** moves it like any slider.

### Gloss

Gloss sets how polished the surface is. Low, the shine is a broad haze; high, it's small and sharp,
and reflections are clear.

![Gloss at five values from 0 to 1, on Alien Forge's starting look](shot:strip-alien-gloss)

**The ring:** moves it like any slider.

### Reflection

Reflection sets how much of the room the surface mirrors: a bright sky, a hard horizon, two long
lamps and a warm floor. It shows most at steep angles, and everywhere on metal.

![Reflection at five values from 0 to 1, on Alien Forge's starting look](shot:strip-alien-mirror)

**The ring:** moves it like any slider.

### Metal

Metal turns paint into metal: the surface loses its own shading, and its reflections take its color.
With **Reflection** near 0, metal is dark, as it has nothing to show.

![Metal at five values from 0 to 1, on Alien Forge's starting look, with Reflection at 0.8](shot:strip-alien-metal)

**The ring:** moves it like any slider.

### Oil film

Oil film lays a film over the surface, thinner than light's own wavelength in places, with the colors
of oil on water and soap bubbles. They change with the height and the angle.

![Oil film at five values from 0 to 1, on Alien Forge's starting look](shot:strip-alien-film)

**The ring:** moves it like any slider.

### Translucency

Translucency lets light through, as skin and wax do: shadows soften and the dark side warms.

![Translucency at five values from 0 to 1, on Alien Forge's starting look](shot:strip-alien-soft)

**The ring:** moves it like any slider.

### Pit glow

Pit glow lights the deepest places from inside. It shows best on a dark palette.

![Pit glow at five values from 0 to 1, on Alien Forge's starting look](shot:strip-alien-glow)

**The ring:** moves it like any slider.

### Glow color

Glow color is the color of that light. It shows in the panel only with **Pit glow** above 0.

![Glow color in three colors, on Alien Forge's starting look, with Pit glow at 0.8](shot:strip-alien-glowColor)

**The ring:** shifts it a little, while Pit glow is above 0.

### Color by

Every point takes its color from the gradient. **Pattern** picks it by the surface's own pattern, so
neighboring parts get different colors. **Height** picks it mostly by height: the left end of the
gradient in the pits, the right end on the peaks.

![Color by, once for each option, on Alien Forge's starting look](shot:strip-alien-colorBy)

**The ring:** switches it now and then.

## The light

### Light angle

Light angle is the side the light comes from, in degrees: 0 is from the right, 90 from above, 180
from the left and 270 from below.

![Light angle at five values from 0 to 360, on Alien Forge's starting look](shot:strip-alien-lightAz)

**The ring:** moves it like any slider, stopping at 0 and 360. In Animation Forge it can go round and
round.

### Light height

Light height is how high the light stands over the picture: 90 is straight above its middle, and low
values rake across it from the side. The light is a lamp near the surface, so one side is brighter.

![Light height at five values from 20 to 90, on Alien Forge's starting look](shot:strip-alien-lightEl)

**The ring:** moves it like any slider. A drag on the main image moves the light and sets both dials.

## Alien Forge's motions

These are in the Motion section. Both are speeds: how many times the motion goes round in one
**Loop length**. See [Motion](motion.md).

### Drift

Drift sets the surface itself changing, each in its own way: the crystal's waves slide through each
other, the spirals turn, Innards drifts through its tangle. In **Loop** mode it ends exactly where it
began. A negative speed runs it the other way.

![Drift at speed 1](shot:clip-alien-mDrift)

**The ring:** while the look plays, it may set a still Drift moving, change its speed or stop it.

### Light circles

Light circles sends the light round the picture, once for each 1 of speed.

![Light circles at speed 1](shot:clip-alien-mLight)

**The ring:** the same as Drift.

## Using a look in other forges

On the desktop, right-click the main image for a menu (see
[The right button](navigating.md#the-right-button)). Two uses suit these looks in particular:

- **Add to Layer Forge**, then set the layer's **Job** to **Material** and its **Opacity** to 0: the
  surface becomes the relief of whatever is under it, such as a photo. See
  [The Material job](layer-forge.md#the-material-job).
- **Animate**, to set **Strangeness** or **Light height** swaying.

## Tips

- **Follow a skin with a palette.** Press **Chrome**, then try the palettes: each makes a different
  metal.
- **Light from the side.** A low **Light height** brings out the finest relief.
- **Keep what you like.** Lock **Surface** and **Pattern**, and the ring explores only skins, colors
  and light.
- **Too busy?** Lower **Zoom**, or lower **Depth**; Bubble lace and Zircon calm down most.

## Related

- [Looks, dials and forges](looks-dials-forges.md)
- [Layer Forge](layer-forge.md)
- [Color](color.md)
- [Motion](motion.md)
- [The ring of 12](ring.md)
- [Glossary](glossary.md)
