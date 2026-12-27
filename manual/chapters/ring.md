# The ring of 12

The ring is how Lumen Forge suggests ideas. Around the main image it shows twelve variations of
it, from nearly the same to very different. You pick the one you like best, and the ring grows
again around your pick. This chapter covers everything about the ring: the order of its tiles,
how far each one strays, the **Gentle–Wild** slider, **Mutate again**, adopting a tile, the
lineage strip, and a tile's own **★** and **⬇** buttons, on the desktop and on a phone.

## What the ring is

Each of the twelve [[tile|tiles]] is a [[mutation]]: a copy of the main image with some of its
[[dial|dials]] changed at random, and sometimes its colors and its random pattern too. The tiles
run clockwise from the top left corner, from the gentlest to the wildest:

![The ring around the main image, its tiles numbered in order](shot:ring-order)

1. Tile 1, at the top left: the gentlest, at 16 % when Lumen Forge starts.
2. Tile 2: 21 %.
3. Tile 3: 26 %.
4. Tile 4, at the top right: 32 %.
5. Tile 5: 37 %.
6. Tile 6: 42 %.
7. Tile 7, at the bottom right: 48 %.
8. Tile 8: 53 %.
9. Tile 9: 58 %.
10. Tile 10, at the bottom left: 64 %.
11. Tile 11: 69 %.
12. Tile 12, just below tile 1: the wildest, at 74 %.

The percentages are each tile's [[intensity]]: how far it strays from the main image. They're
set by the **Gentle–Wild** slider, described below; the figures above are for the slider where it
starts.

The ring is grown afresh, at random, each time: twelve new mutations. A ring that's gone can't be
brought back.

## Intensity and the heat bar

Point at a tile to see its intensity in its tooltip, for example "Adopt this mutation (intensity
16%)". The colored bar along the tile's bottom edge, its [[heat bar]], shows the same thing at a
glance: it's as long as the intensity, running nearly the full width of the tile at 100 %. Every
bar shades from mint green through amber to red along its length.

![Tile 1 above tile 12, with their heat bars](shot:ring-heat)

1. Tile 1's heat bar: short, at 16 %.
2. Tile 12's heat bar: much longer, at 74 %.

When the pointer is over a tile, the tile grows a little and gets an amber edge, to show which
one a click will adopt.

### What a mutation changes

The higher a tile's intensity, the more of the look it changes and the further it moves each
thing. For each tile, Lumen Forge goes through the look like this:

- **Each dial** has a chance of changing: a little under half of them change at the lowest
  intensity, nearly all at 100 %.
- **A slider** that changes moves by a random amount, larger at higher intensity: at 100 %, about
  a fifth of its range on average. Now and then, more often at higher intensity, it leaps three
  times as far.
- **A choice** (segmented buttons or a list) that changes switches to a random option, with a
  chance of up to 30 % at 100 % intensity. The random option can be the one it already had.
- **A color dial** shifts its hue, how vivid it is and its brightness a little.
- **The colors (the gradient)** shift together in hue, each color varies a little, and the colors
  in the middle slide along the bar. Sometimes a color is added (up to ten) or one taken out (at
  least three stay). At high intensity there's a chance of a whole new random set of colors: close
  to one in two at 100 %, but only about one in fifty at 20 %.
- **The random pattern** is replaced by a new one now and then: at 100 % intensity, more than
  half the time.

Some things a mutation never changes:

- dials and colors you've [[lock|locked]], and the pattern while **Pattern** is locked (see
  [Locks and Randomize](locks-randomize.md));
- dials you set by moving the main image, such as Gradient Lab's Center X and Center Y, and
  **Loop length** and **Mode** (see
  [Dials without a padlock](looks-dials-forges.md#dials-without-a-padlock));
- dials the panel is hiding at the moment (see
  [Dials that appear only in some cases](looks-dials-forges.md#dials-that-appear-only-in-some-cases));
- the forge's motion dials, unless the look is playing (see
  [The ring while a look plays](#the-ring-while-a-look-plays));
- Fluid Lab's stir: a tile shows your stir as it is.

### In Layer Forge and Animation Forge

Two forges hold other looks, and their rings work a little differently:

- **Layer Forge**'s ring may swap two neighboring layers, more often toward Wild, and changes the
  looks of the layers you've marked "Ring can change this layer"; see
  [The ring and Randomize](layer-forge.md#the-ring-and-randomize) in Layer Forge.
- **Animation Forge**'s ring changes only how the look moves: the shapes, amounts, speeds and
  offsets of its moving dials, which dials move, and the speeds of the look's own motion dials. It
  never changes the look's other dials, its colors or its pattern.

## The Gentle–Wild slider

The [[strength|Gentle–Wild slider]] at the top of the Mutation section sets how far the whole
ring strays. Drag it toward **Gentle** for tiles that fine-tune your look, toward **Wild** for
tiles that try something new.

![The Mutation section of the inspector](shot:ring-mutation)

1. The **Gentle–Wild** slider.
2. **Mutate again** grows a fresh ring (see [Mutate again](#mutate-again)).
3. **Randomize** starts over with a random look (see
   [Randomize](locks-randomize.md#randomize)).
4. **Pattern** locks the random pattern (see
   [Locking the pattern](locks-randomize.md#locking-the-pattern)).

In Fluid Lab a fourth button, **Clear stir** (tooltip "Start over with still fluid"), sets the
fluid still again. It's grayed out until you've stirred, and it's one step that **Undo** can
reverse.

The slider doesn't show a number; the tiles' tooltips show its effect. The ring always runs from
about a third of the slider's strength at tile 1 to about one and two-thirds of it at tile 12,
never above 100 %:

| Slider | Tile 1 | Tile 12 |
|---|---|---|
| At **Gentle** (all the way left) | 2 % | 8 % |
| Where it starts | 16 % | 74 % |
| At **Wild** (all the way right) | 35 % | 100 %, and so are tiles 7 to 11 |

The same main image with the slider all the way to **Gentle**, then all the way to **Wild**:

![The ring at Gentle: twelve tiles that are hard to tell apart](shot:ring-gentle)

![The ring at Wild: every tile goes its own way](shot:ring-wild)

A moment after you stop moving the slider, a new ring grows at the new strength. The slider is
shared by every forge, and Lumen Forge remembers where you left it. Moving it isn't a step that
**Undo** reverses.

## Mutate again

When none of the twelve tiles appeals, ask for twelve more:

1. Click **Mutate again** in the Mutation section, or press **Space**.

A new ring grows from the same main image. The main image doesn't change, nothing is added to
**Undo**, and the old ring is gone for good. Press **Space** as often as you like.

You don't always need to ask: the ring grows again by itself, a moment later, whenever

- the main image changes: you change a dial or the colors, adopt a tile, press **Undo** or
  **Redo**, drag the main image, or open a saved look;
- you move the **Gentle–Wild** slider;
- you lock or unlock anything;
- you switch to another forge.

In Fluid Lab, changing only the brush size keeps the ring, since the brush changes how stirring
feels, not the picture.

:::note
**Space** works right after you've dragged a slider or clicked a button. It doesn't grow a ring
while the key has another job: just after you've picked from a list (**Space** would open the
list), just after you've clicked a checkbox, such as Layer Forge's "Ring can change this layer"
(**Space** would tick it), or while you type in a text box. Click an empty part of the screen, such
as the dark space beside the ring, and press **Space** again.
:::

## Adopting a tile

To [[adopt]] a tile is to make it the main image:

1. Click the tile.

The tile's look becomes the main image, the look it replaces goes into the lineage strip, and a
new ring grows around your new main image. Adopting is one step that **Undo** reverses.

In Fluid Lab, an adopted tile keeps your stir and your brush size as they are now. While a look
plays, the tiles move with it; see [The ring while a look plays](#the-ring-while-a-look-plays).

## The lineage strip

The strip labeled "Lineage", under the ring, collects the looks you adopted from: your look's
[[lineage]]. Each time you adopt a tile, or press **Randomize**, the look you leave is added at
the right-hand end, so the oldest is on the left and the newest on the right. Until then the strip
says "Pick a mutation from the ring; its ancestors collect here."

![The lineage strip after five tiles were adopted one after another](shot:ring-lineage)

1. The first look adopted from: the oldest [[ancestor]].
2. The last look adopted from: the newest ancestor.

To go back to an ancestor:

1. Click it in the strip (its tooltip says "Return to this ancestor").

It becomes the main image and a new ring grows around it. Going back is one step that **Undo**
reverses, and it doesn't change the strip: every ancestor stays where it was, so you can go back
and forth between them.

- The strip keeps up to 24 ancestors for each forge. Adopt a 25th time and the oldest drops off
  the left end. When there are more than fit across the screen, scroll the strip sideways.
- Each forge has its own strip, kept while you visit the other forges.
- **Undo** doesn't take ancestors out of the strip.
- The strip starts empty each time you open Lumen Forge: ancestors aren't remembered. Save a look
  to the Library to keep it.

## Saving or exporting a tile

Point at a tile and two buttons appear in its top right corner. On a touch screen (a tablet in
the desktop layout) they're always shown.

![Tile 2 saved, and the pointer on tile 3](shot:ring-tile-actions)

1. **★** saves the tile to the Library (tooltip "Save to Library (keeps the main image)").
2. **⬇** exports the tile (tooltip "Export this mutation…").
3. A **★** that has saved its tile stays lit, even when the pointer moves away; its tooltip says
   "Saved to Library".

**★** saves the tile's look without adopting it: the main image and the ring stay as they are.
The look gets the same kind of name as any saved look, such as "Gradient Lab 1", the count in the
Library rail goes up by one, and **▦** pulses. A lit **★** does nothing more when clicked; it goes
out when the ring grows again. See [The Library](library.md).

**⬇** opens the Export popover, aimed at that tile instead of the main image:

![The Export popover aimed at tile 3](shot:ring-export-tile)

1. The tile being exported.
2. The popover's note: "Exporting this look. The main image stays as it is."
3. **Use main image** aims the popover back at the main image.

Export it as you would the main image: the **Image** tab makes a PNG, and the **Video** tab a
video, if the tile moves. While a look plays, the tile is exported at the moment the clock shows,
as the main image would be. The file's name has "-mutation" in it, such as
`lumen-gradient-lab-mutation-2026-11-08-21-30-05.png`. Closing the popover, or switching to
another forge, forgets the tile: **Export** opens on the main image again. See
[Exporting a tile or a saved look](export-images.md#exporting-a-tile-or-a-saved-look).

### A tile's right-click menu {badge:windows} {badge:browser}

Right-click a tile, and a menu opens where you clicked:

![The menu a right-click on tile 4 opens](shot:ring-tile-menu)

- **View full screen** shows the tile alone, as large as the screen allows, moving if a look is
  playing; see [One picture full screen](review-stills.md#one-picture-full-screen).
- **Save to Library** saves the tile, as its **★** does, keeping the main image. Unlike **★**, it
  doesn't light the tile's star.
- **Export PNG…** opens the Export popover aimed at the tile, as its **⬇** does.

**Esc**, a click anywhere else, switching to another window, a change of forge or a fresh ring
closes the menu without doing anything. A tile's menu has no **Adopt**: click the tile instead.

## The ring on a phone

A phone shows the ring as a [[tile pager|tile pager]]: three pages of four tiles, above the main
image. The first page holds tiles 1 to 4 (the gentlest), the second tiles 5 to 8, and the third
tiles 9 to 12 (the wildest). On each page the tiles run left to right, then the second row.

Phone tiles have no heat bar, no tooltip and no **★** or **⬇**; a long press does their work.

- **Tap** a tile to adopt it. A finger that drifts a little (up to 8 pixels) still counts as a tap.
- **Swipe** sideways across the tiles to turn the page: drag past a fifth of the width, or flick.
  The pages stop at both ends, with a little give.
- **Tap a dot** under the tiles to go straight to its page. The lit dot is the page you're on.
- **Pull down** on the tiles and let go to grow a fresh ring, or tap **Mutate** in the bottom bar.
- **Press and hold** a tile for its menu.

After you adopt a tile, the pager stays on the same page, now showing the new ring's tiles.

![The third page of tiles: the wildest four](shot:ring-phone-wild)

1. The third dot is lit: this is page 3 of 3.

### Pulling for a fresh ring

1. Put your finger on the tiles and drag it down. "Pull for new mutations" appears above the
   tiles.
2. Keep pulling until it says "Release for new mutations".
3. Let go.

![Pulled far enough: "Release for new mutations"](shot:ring-phone-pull)

1. The words above the tiles. Let go now and a fresh ring grows.

If you let go before the words change, nothing happens. A second finger on the tiles cancels a
pull, a swipe or a long press.

### A tile's menu

1. Press and hold a tile for about half a second, without moving your finger.

![The menu of a held tile](shot:ring-phone-menu)

1. **Save to Library** saves the tile, keeping the main image. The message "Saved" appears, with
   a **Rename** button beside it.
2. **Share** makes a PNG of the tile to send to another app, as the bottom bar's **⬇** does for
   the main image (see [Sharing a picture from a phone](export-images.md#sharing-a-picture-from-a-phone)).
3. **Adopt** makes the tile the main image, as a tap does.

The menu acts on the tile you held, even if the ring grows again while it's open. To close it
without choosing, tap the dimmed screen around it.

### The Gentle–Wild slider and Randomize on a phone

1. In the bottom bar, tap **⋯** (More).

![The More sheet's Mutation section](shot:ring-phone-mutation)

1. The **Gentle–Wild** slider, the same as on the desktop.
2. **Randomize**; see [Randomize](locks-randomize.md#randomize).

In Fluid Lab, **Clear stir** follows **Randomize**. A phone has no **Pattern** button.

### Settings that change the ring on a phone

In **⋯ More › Settings**:

- **Swipe pages** (on at first) turns swiping between pages on or off. With it off, tap the page
  dots to turn the page.
- **Pull to refresh** (on at first) turns pulling down for a fresh ring on or off.
- **Mutate button** (on at first) shows or hides **Mutate** in the bottom bar. On phones 380
  pixels wide or less, and with the phone sideways, it shows only its spark icon.
- **Shake to mutate** (off at first) grows a fresh ring when you shake the phone firmly, at most
  once a second. On an iPhone, turning it on should ask for permission to read the phone's
  motion; if you refuse, it says "Motion access was refused, so shake stays off".

## The ring while a look plays

When a look plays (**Play** on the main image, **P**, or **▶** in the phone's bottom bar), the
tiles play too, and a ring grown while playing also varies the forge's own motion dials: a still
one may start moving, and a moving one may change speed or stop. A paused ring leaves those dials
alone, since a still tile couldn't show them.

The tiles play at up to 30 frames a second, and at fewer (or hold still) when the computer is
busy, so that the main image stays smooth. On a phone only the page on screen plays. See
[The ring while a look plays](motion.md#the-ring-while-a-look-plays) in Motion, and
[On a slow computer or phone](motion.md#on-a-slow-computer-or-phone).

## Related

- [Looks, dials and forges](looks-dials-forges.md)
- [Locks and Randomize](locks-randomize.md)
- [Undo and redo](undo.md)
- [A tour of the screen](tour.md)
- [Your first look in ten minutes](first-look.md)
- [Glossary](glossary.md)
