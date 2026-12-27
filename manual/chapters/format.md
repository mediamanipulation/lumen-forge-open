# Format

The [[Format]] is the shape of every picture Lumen Forge draws: square, wide or tall. This chapter
covers the six Formats, where you choose one, what changes with it (the main image, the ring,
exports, Fluid Lab's fluid) and what doesn't.

## What the Format is

A picture's shape is given by its [[aspect ratio]]: how wide it is for how high, written as two
numbers with a colon. 16:9 means 16 wide for every 9 high, the shape of a widescreen TV; 9:16 is
the same shape stood on end, like a phone held upright. Square is 1:1.

There's one Format for the whole app. It applies to every forge and every picture: the main
image, the ring's tiles, the lineage strip and every export. Lumen Forge remembers it on the
device, so it's still set next time you open the app. At first it's Square.

## The six Formats

| Format | Shape | A PNG exported at the 4K size | Often used for |
|---|---|---|---|
| Square | as wide as high | 4096 × 4096 pixels | album covers, profile pictures, square posts |
| 16:9 | wide | 4096 × 2304 | widescreen TVs and monitors, video, desktop wallpaper |
| 3:2 | a little less wide | 4096 × 2731 | photo prints and many cameras' photos |
| 4:3 | slightly wide | 4096 × 3072 | older screens, many tablets, slides |
| 4:5 | slightly tall | 3277 × 4096 | tall posts on photo-sharing apps |
| 9:16 | tall | 2304 × 4096 | phone screens held upright, stories and short videos |

Here's one look, Gradient Lab's starting look, in all six:

![Gradient Lab's starting look in each of the six Formats, all the same height, drawn side by side](shot:format-six)

The look isn't stretched or squashed to fit a new shape. It keeps its height: a wider Format shows
more of the picture at the sides, and a taller one shows less at the sides, a narrower slice of
the same picture. The middle of the picture stays in the middle. A few forges also arrange their
picture to fill the frame: Spheroid Forge's **Scatter** layout, for one, spreads its orbs across
the whole width.

## Choosing the Format

:::desktop
1. In the top bar, click the Format menu, between **Redo** and **Export**. It has no label of its
   own; it shows the Format in use.
2. Choose a Format.

![The Format menu after choosing 16:9](shot:format-menu)

1. The Format menu, showing 16:9.
:::

:::phone
1. In the bottom bar, tap **⋯** (More).
2. Under **Format**, tap one of the six buttons.

![The More sheet's Format buttons, with 16:9 tapped](shot:format-phone)

1. The Format buttons, in two rows of three. The lit one is the Format in use.
2. The main image, now wide.
:::

The main image and the ring change shape at once.

:::note
On the desktop, after you choose from the Format menu, the menu keeps the keyboard: letter keys
and the arrow keys choose another Format instead of working as shortcuts (**S** picks Square
rather than saving the look). Click an empty part of the screen, such as the dark space beside
the ring, to give the keys back to the shortcuts. **Ctrl+Z** and **Ctrl+Y** still undo and redo.
:::

## What the Format changes

### The screen

The main image takes the Format's shape, and so does each of the ring's twelve tiles, so the
whole ring grows wider or taller around it:

![The desktop screen in 16:9](shot:format-wide)

![The desktop screen in 9:16](shot:format-tall)

The pictures in the lineage strip, the layer thumbnails in Layer Forge's **Layers** section, the
picture in Texture Forge's **Picture** section and, when you export a tile or a saved look, its
preview in the Export popover take the shape too. On a phone, the tiles in the tile pager and the main image do.

### Exports

Every export comes out in the Format's shape. In the Export popover's **Image** tab, the **Long
edge** you pick sets the longer side, and the Format sets the other; the line under the sizes
spells it out:

![The Export popover's Image tab in 16:9](shot:format-export)

1. The size line: "4096 × 2304 px · 16:9", the size of the PNG that **Render PNG** makes.

Videos and GIFs from the **Video** tab are the Format's shape too, and so is the picture a phone's
**⬇ Share** makes. Every size in every Format is listed in
[Long edge and the size line](export-images.md#long-edge-and-the-size-line) and, for videos, in
[Size](export-video.md#size).

### Your images

An image you bring into Layer Forge or Texture Forge is cropped to fill the frame. In another
Format it's cropped differently: a wide landscape photo keeps most of itself in 16:9 but loses
its sides in 9:16. See [Your own images](images.md).

### Fluid Lab's fluid

Fluid Lab works out its fluid on a grid the shape of the Format. When you choose another Format,
it works the fluid out again in the new shape: your stir is replayed from the start, and you may
see the fluid move for a moment while it catches up.

![Fluid Lab in Square, stirred with one wave across the middle](shot:format-fluid-square)

![The same stir after choosing 16:9](shot:format-fluid-wide)

Each stroke keeps its place relative to the edges of the frame, so in a wider Format it stretches
with the frame, and the swirls come out a little differently. Your stir itself doesn't change:
choose the old Format again and the fluid is as it was.

## What the Format doesn't change

- **The look.** None of its dials, colors or pattern change; only the frame around them does.
- **The ring.** The same twelve mutations are redrawn in the new shape; no new ring grows.
- **Saved looks.** The Format isn't part of a look, so a look saved to the Library doesn't keep
  it: opening a saved look shows it in the Format you're using now. The Library's own thumbnails
  are always square.
- **Undo.** Choosing a Format isn't a step that **Undo** reverses; choose the old one again
  instead. Locks and **Randomize** don't touch it either.

## Related

- [A tour of the screen](tour.md)
- [Moving around the picture](navigating.md)
- [Color](color.md)
- [Undo and redo](undo.md)
- [Glossary](glossary.md)
