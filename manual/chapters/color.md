# Color

Every look is painted from one run of colors: its [[gradient]]. This chapter covers how a forge
uses those colors, the Gradient section that edits them (adding, moving, recoloring and removing
color stops, and the tools along its heading), the eight ready-made palettes with their exact
colors, and the phone's Palettes buttons.

## The gradient

A gradient is a strip of colors that blend into one another from its left end to its right end,
like the bar at the top of the Gradient section. A forge paints with it the way a map is shaded
from its key: it works out a number for every point of its picture, from the low end to the high
end, and gives the point the color at that place along the bar. The low end takes the left-hand
color, the high end the right-hand one, and everything in between takes the colors in between.

What decides each point's place along the bar is up to the forge: in Gradient Lab it's the
point's place in the sweep, in Fractal Forge how quickly the point escapes from the set, in
Texture Forge the height of the texture there. So the same colors look quite different in
different forges:

![The Ember palette, with Gradient Lab's, Texture Forge's and Fractal Forge's starting looks drawn in it side by side](shot:color-palette-ember)

The colors are set by [[color stop|color stops]]: a stop is one color pinned to one place along
the bar. Its place is its **Position**, from 0 % at the left end to 100 % at the right end.
Between two stops the colors blend evenly from one to the other; before the first stop and after
the last, the bar keeps that stop's color.

Each forge has its own gradient, kept while you visit the other forges, and it's part of the look:
it's saved with it in the Library and comes back with it.

Several forges have dials that change how they use the gradient: how many times the colors repeat
across the picture (Gradient Lab's **Repeats**, the **Color cycles** of Texture Forge and Fractal
Forge), where along the bar they start (**Offset**, **Color phase**), and what happens past the
bar's ends (**Edges**, or Fractal Forge's **Bands**). Each forge's chapter explains them.

### Where the gradient doesn't show

In a few cases the gradient is there but leaves the picture as it is:

- **Layer Forge**: each layer keeps its own colors. Layer Forge's own gradient colors only a
  layer whose **Job** is **Recolor**, so with no such layer, changing it changes nothing you can
  see.
- **Texture Forge with a picture** in **Warp** mode, or in **Relief** mode with **Colors** on
  **Picture**: the picture's own colors show instead.
- **Animation Forge**: on the desktop, its Gradient section edits the colors of the look it holds,
  so there the gradient shows as usual. On a phone, see [On a phone](#on-a-phone).

## The Gradient section

On the desktop, the colors are edited in the inspector's **Gradient** section, the second section
from the top (the third in Layer Forge, after **Layers**):

![The Gradient section in Gradient Lab, with the middle stop chosen](shot:color-editor)

1. **The bar**: the gradient itself. Click it to add a stop.
2. **A stop's tab**, under the bar, filled with its color and pointing up at its place. The
   chosen stop's tab has an amber edge; here it's the middle one, at 50 %.
3. **The chosen stop's color**. Click it to pick another.
4. **Its Position**, in percent along the bar.
5. **Remove** takes the chosen stop away.
6. **The eight palettes**: click one to use its colors.

Under the boxes, a hint sums up the mouse work: "Click the bar to add a stop · drag a stop down
to remove it".

At the right end of the section's heading are four buttons. Point at one to see its name:

![The Gradient section's heading and its four tools](shot:color-tools)

1. **Random palette** (the dice): a new set of colors at random.
2. **Reverse** (⇄): the colors the other way round.
3. **Space stops evenly** (⋯): the stops spread out evenly along the bar.
4. **The lock** (the padlock): keeps the colors as they are when the ring grows and when you
   press **Randomize**.

Every change in this section shows in the main image at once, and the ring grows again around it
a moment later. Each is a step that **Undo** reverses; quick changes to the same stop join into
one step (see
[Quick changes to the same thing make one step](undo.md#quick-changes-to-the-same-thing-make-one-step)).

## Color stops

### Choosing a stop

1. Click a stop's tab.

Its edge turns amber, and the boxes under the bar show its color and its Position. Choosing a
stop changes nothing in the look.

### Adding a stop

1. Click the bar where you want the new color.

![A stop added 38 % of the way along the bar](shot:color-add)

1. The new stop. It's chosen at once.
2. Its Position: 38 %, where the bar was clicked.

The new stop takes the color the bar already had at that point, so the picture doesn't change yet:
move the stop or give it another color and the picture follows. The stop appears as soon as you
press the mouse button; dragging along the bar doesn't move it, so drag its tab instead. There's
no limit to the number of stops.

### Moving a stop

1. Drag the stop's tab sideways.

The stop follows the pointer, and the picture's colors follow the stop. A stop can't leave the
bar: past either end it waits at 0 % or 100 %. Stops can pass one another; the colors simply
follow the stops' new order along the bar. The whole drag is one step for **Undo**.

:::tip
Two stops at the same Position make a sharp edge between their two colors instead of a blend:
bands, stripes or outlines, depending on the forge.
:::

### Changing a stop's color

1. Choose the stop.
2. Click the color box below the bar.
3. Pick a color in the color chooser that opens: your browser's own, or Edge's in the Windows app.

The stop's tab, the bar and the main image follow as you pick.

### Typing a stop's Position

1. Choose the stop.
2. Click the **Position** box and type a number from 0 to 100.

The stop moves as you type. The box shows whole numbers; a number above 100 or below 0 is held
at 100 or 0, and emptying the box puts the stop at 0 for the moment. While the box has the cursor,
the up and down arrow keys move the stop by 1 %.

:::note
While you type in the **Position** box, every key goes to the box, so the keyboard shortcuts
(**Ctrl+Z**, **Space** and the rest) don't work. Click an empty part of the screen, such as the
dark space beside the ring, to give the keys back to them.
:::

### Removing a stop

There are two ways:

- **Remove**: choose the stop, then click **Remove**.
- **Tear it off**: press the stop's tab and drag it straight down, away from the bar. Once the
  pointer is more than 44 pixels below the bar, the tab fades to show the stop will go. Let go
  and it's gone.

![A stop being torn off: the mouse button is still down, well below the bar](shot:color-tear)

1. The stop being torn off, faded. Until you let go it still counts, and the bar still shows its
   yellow; move the pointer back up, closer than 44 pixels, and the tab comes back to life.

![After letting go: five stops are left, where they were](shot:color-torn)

A gradient always keeps at least two stops. With two left, **Remove** is grayed out, and dragging
a stop down doesn't fade it or take it away. After a stop goes, Lumen Forge chooses another one
for you (the amber edge shows which), so check before you change a color.

## The tools

### Random palette

1. Click **Random palette** (the dice) at the right of the Gradient section's heading.

The whole gradient is replaced by a new one, made at random in one of three ways:

- **Cosine** (a little under half the time): six to eight evenly spaced stops whose colors rise
  and fall in smooth waves, often passing through several unrelated hues.
- **Hue harmony** (two times in five): four to six stops, from a color that's almost black,
  through rich colors that step round the color wheel, by a little or by a lot, to a pale, bright
  last color. The stops between the ends sit a little off even spacing.
- **Metal** (about one time in seven): five to seven evenly spaced stops that take turns between
  dark and light in a single hue, gray or lightly tinted, like polished metal.

![Three palettes the dice made, one of each kind, with Gradient Lab's starting look drawn in each](shot:color-kinds)

Each click is a step that **Undo** reverses. **Random palette** works even when the colors are
locked: the lock only holds against the ring and **Randomize**. **Randomize** makes its new
colors the same three ways.

### Reverse

1. Click **Reverse** (⇄).

Every stop moves to the mirror place on the other side of the bar: a stop at 30 % goes to 70 %.
The colors run the other way, so the parts of the picture that took the left-hand colors take the
right-hand ones, and the other way round:

![Aurora, and Aurora after Reverse, drawn side by side with Gradient Lab's starting look in each](shot:color-reverse)

Click **Reverse** again to turn the colors back.

### Space stops evenly

1. Click **Space stops evenly** (⋯).

The stops keep their colors and their order along the bar, and spread out evenly from 0 % to
100 %. Here's the gradient from [Removing a stop](#removing-a-stop) after a click:

![The same five stops after Space stops evenly: they sit at 0, 25, 50, 75 and 100 %](shot:color-spread)

It's a quick way to tidy up after adding and removing stops.

### The lock

The padlock at the right end of the heading locks the colors: every tile of the ring then has
exactly the main image's colors, and **Randomize** keeps them. Its tooltip is "Lock colors
against mutation", or "Colors locked against mutation" while it's closed. You can still change
locked colors yourself, with the bar, the stops, the tools and the palettes. See
[Locking the colors](locks-randomize.md#locking-the-colors).

## The eight palettes

A [[palette]] is a ready-made gradient. Below the hint, the Gradient section shows eight, in two
rows of four: **Ember**, **Lagoon**, **Aurora** and **Chrome**, then **Gold leaf**, **Neon**,
**Moss** and **Spectrum**. Point at one to see its name.

1. Click a palette.

The gradient is replaced by the palette's colors, evenly spaced. It's a step that **Undo**
reverses, and from there you can change the colors as you like: the palette itself stays as it
was.

Below, each palette's colors from left to right, written as the six-figure codes a color chooser
understands (#rrggbb), with three forges' starting looks drawn in it.

### Ember

Black-red to dark red, red-orange, orange and pale gold, like embers: #0b0302, #4a0c06, #c2330c,
#ff8a1f, #ffe7a3. Fractal Forge and Layer Forge start with it.

![Ember, with Gradient Lab's, Texture Forge's and Fractal Forge's starting looks drawn in it side by side](shot:color-palette-ember)

### Lagoon

Near-black blue to deep blue, teal, aqua and a white touched with green: #020b16, #05396b,
#0f8b8d, #7be0c3, #f2fff9. Texture Forge, Fluid Lab and Animation Forge start with it.

![Lagoon, with Gradient Lab's, Texture Forge's and Fractal Forge's starting looks drawn in it side by side](shot:color-palette-lagoon)

### Aurora

Near-black violet to purple, teal-green, lemon yellow and pink: #07031a, #3b0f70, #1ec1a4,
#f5f066, #ff5f9e. Gradient Lab starts with it.

![Aurora, with Gradient Lab's, Texture Forge's and Fractal Forge's starting looks drawn in it side by side](shot:color-palette-aurora)

### Chrome

Six grays that take turns between dark and light, like polished chrome: #0d0d10, #d7dbe2,
#2b2e35, #f6f7fa, #3a3d45, #bfc4cc.

![Chrome, with Gradient Lab's, Texture Forge's and Fractal Forge's starting looks drawn in it side by side](shot:color-palette-chrome)

### Gold leaf

Six golds, from dark brown to bright gold, pale cream, bronze and gold again: #1a0f02, #6b4410,
#e0b34a, #fff2c2, #8a5a12, #f2cd6a. Spheroid Forge starts with it.

![Gold leaf, with Gradient Lab's, Texture Forge's and Fractal Forge's starting looks drawn in it side by side](shot:color-palette-gold-leaf)

### Neon

Near-black to hot pink, electric blue, cyan and an icy white: #05000d, #ff2bd6, #3a00ff,
#00e5ff, #eaffff.

![Neon, with Gradient Lab's, Texture Forge's and Fractal Forge's starting looks drawn in it side by side](shot:color-palette-neon)

### Moss

Near-black to dark olive, moss green, pale green and cream: #070a03, #2c3b12, #6f8f2a, #c9d77e,
#f4f1d0.

![Moss, with Gradient Lab's, Texture Forge's and Fractal Forge's starting looks drawn in it side by side](shot:color-palette-moss)

### Spectrum

The colors of the rainbow, red, orange, yellow, green, blue and violet, and back to red: #ff2040,
#ff9a20, #f3f020, #30e060, #20a0ff, #8040ff, #ff2040. Because it ends on the color it starts
with, it repeats without a seam wherever a forge's colors repeat.

![Spectrum, with Gradient Lab's, Texture Forge's and Fractal Forge's starting looks drawn in it side by side](shot:color-palette-spectrum)

Signal Rain starts with none of the eight: its own navy-to-lavender colors are #02030c, #0b1238,
#1c2a72, #53609e, #aab3f5, #e4e7ff, and once you've changed them there's no button that brings
them back (**Undo** does, while it reaches that far).

## On a phone

A phone has no Gradient section. Its colors are changed with the **Palettes** buttons:

1. In the bottom bar, tap **⋯** (More).
2. Scroll down to **Palettes**.
3. Tap a palette.

![The More sheet's Palettes buttons, with Ember tapped](shot:color-phone)

1. The eight palettes, in the same order as on the desktop: Ember, Lagoon, Aurora and Chrome, then
   Gold leaf, Neon, Moss and Spectrum.
2. The main image, now in Ember. It sits above the sheet, so you see each palette as you tap it.

A tap does what clicking a palette does on the desktop, and **Undo** in the bottom bar takes it
back. A phone can't add, move or remove color stops, make a random palette, reverse the colors or
lock them; the ring and **Randomize** still change the colors as on the desktop. On a tablet,
which has the desktop layout, the Gradient section works with your fingers: tap the bar to add a
stop, and drag a stop's tab to move it or tear it off.

:::note
In **Animation Forge** on a phone, the Palettes buttons don't recolor the picture: they change a
set of colors Animation Forge keeps for itself, not the colors of the look it sets in motion. A
tap still counts as a step for **Undo**. To change those colors, use the desktop layout's Gradient
section.
:::

## Related

- [Looks, dials and forges](looks-dials-forges.md)
- [Locks and Randomize](locks-randomize.md)
- [The ring of 12](ring.md)
- [Undo and redo](undo.md)
- [Glossary](glossary.md)
