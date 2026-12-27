# Animation Forge

Animation Forge sets a look in [[motion]]. It holds one look from any other forge and lets you move
any of that look's sliders over time: swing a dial back and forth, send an angle round and round,
make a value pulse, or let it wander. The look keeps everything else as it was. Its tab's tooltip
sums it up: "Set any look's dials in motion".

It's the eighth [[forge]]: the eighth tab in the desktop top bar (key **8**, or **7** on the few
devices without Fluid Lab), and the **Animation** chip on a phone.

## What Animation Forge makes

A moving look plays in a **loop**: a stretch of time, 8 seconds at first, that starts again when
it ends. Each moving dial has a [[shape]], which says how it moves (Sway, Cycle, Pulse or Wander),
and a speed, which says how many times it goes through its movement in one loop. At the first
moment of the loop every dial is exactly where you set it; from there each one moves away and
comes back.

Animation Forge starts playing as soon as you switch to it, and it opens on an example: Texture
Forge's starting look, its **Rotation** going round once a loop (Cycle) and its **Warp** swaying
twice a loop (Sway).

![Animation Forge just after its tab was clicked, playing its opening example](shot:animate-start)

1. Animation Forge's tab, pressed.
2. The main image, playing. The ❚❚ button in its corner pauses it.
3. The time bar, along the bottom of the main image, showing how far through the loop it is.
4. The look Animation Forge holds, Texture Forge's, at the top of its section.
5. **Warp**, one of the look's dials, set to sway: an amber line runs down the left of each moving
   dial.

To bring in the look you want, right-click any forge's main image and click **Animate**; see
[Bringing a look in](#bringing-a-look-in).

## The panel

On the desktop, Animation Forge's inspector has three sections below Mutation:

- **Gradient**: the colors of the look it holds; see [The look's colors](#the-look-s-colors).
- **Animation Forge**: the look, then every one of its dials with its motion; see below.
- **Motion**: Animation Forge's own **Loop length** and **Mode**; see [Playing](#playing).

Here is the top of the Animation Forge section, paused, with the opening example:

![The top of Animation Forge's section, holding Texture Forge's look](shot:animate-panel)

1. A small picture of the look as you've set it, without its motions.
2. Its name: the forge's name, or the name of the saved look you animated.
3. **Replace…** brings in another forge's look. See [Replace…](#replace).
4. **Scale**'s Shape list, on Still: Scale could move, but doesn't.
5. **Detail** has no Shape list: it takes only whole numbers, so it can't move.
6. **Warp**'s Shape list, on Sway.
7. Warp's padlock, which locks its motion against the ring. See [Motion locks](#motion-locks).
8. **Amount**: how far Warp moves.
9. **Speed**: how many times it moves in a loop, here ×2.
10. **Offset**: where in its movement it starts.

Each dial shows its usual slider or buttons first, then, if it can move, its Shape list, and once
it moves, its **Amount**, **Speed** and **Offset**. The list goes on below with the rest of the
look's dials: scroll the inspector to see them all.

:::note
{badge:phone} A phone shows none of these dials: in Animation Forge, the ring and **Randomize** set
the motions. See [On a phone](#on-a-phone).
:::

## The held look

Animation Forge holds one look at a time: a copy, so changing the look in its own forge later
doesn't change it. Its small picture and name head the section.

### Replace…

**Replace…** swaps the look for another forge's current look:

1. Click **Replace…**.
2. Under "Animate the look of", click a forge.

![The Replace… menu, listing every other forge](shot:animate-replace)

The menu lists every forge except Animation Forge itself, Layer Forge included. Choosing one does
just what **Animate** in that forge would (see [Bringing a look in](#bringing-a-look-in)): it's one
step for **Undo**, it starts playing, and motions on dials the new look also has are kept. **Esc**,
a click anywhere else or switching to another window closes the menu. An item for a look this
device can't open would be grayed out, saying "This look can't open on this device".

### Changing the look's dials

Every dial in the list is the held look's own, and you can change it as in its own forge: drag
**Warp**'s slider and the warp changes, here. The value you set is where the dial starts each loop,
and where it moves from. These changes go into the look Animation Forge holds, not into the forge
it came from. Each is a step for **Undo** in Animation Forge.

The dials have no padlocks of their own here, since Animation Forge's ring never changes them: the
padlocks in this section lock motions (see [Motion locks](#motion-locks)).

### The look's colors

On the desktop, the Gradient section above shows the held look's colors, and changing them (a
palette, a color stop, **Random palette**) changes the look's colors. Its padlock does nothing in
Animation Forge: the ring and **Randomize** never change the held look's colors anyway. See
[Color](color.md).

### When the look can't be read

If the held look is damaged, or comes from a newer version of Lumen Forge, the section says only
"This look can't be read", with **Replace…** beside it:

![Animation Forge's section with a look it can't read](shot:animate-unreadable)

Nothing moves and no dials show. Click **Replace…** to bring in another look.

## The look's dials

The section lists the look's dials as its own forge does, with the dials that appear only in some
cases appearing here in the same cases. It leaves out the look's Loop length and Mode (Animation
Forge has its own) and anything the forge keeps hidden. The dials come in groups:

- **The forge's main dials** come first, with no heading.
- **"Picture"**: for a Texture Forge look holding a picture, the picture's dials.
- **"<Forge>'s motions"**, such as "Texture Forge's motions": the look's own motion dials. See
  [The look's own motions](#the-look-s-own-motions).
- **"Layer 1"**, **"Layer 2"** and so on: for a Layer Forge stack, each layer's dials (Blend,
  Opacity, Job and the rest), followed by the stack's **Background** at the end. Layer 1 is the
  bottom layer, so this list runs from the bottom of the stack up, the other way round from Layer
  Forge's Layers list. A layer's own look's dials aren't listed.

### Which dials can move

Any slider can move, except these:

- dials that take only whole numbers: Gradient Lab's **Frequency**, Spheroid Forge's **Count**,
  Texture Forge's **Detail**, Fractal Forge's **Power** and **Iterations**, Signal Rain's
  **Columns** and **Posterize**;
- Fluid Lab's five material dials and its **Brush size**;
- the look's own motion dials, which are speeds already.

Choices (buttons and lists such as **Style** or **Edges**) and colors can't move either. A dial
that can't move shows just its control, with no Shape list.

Sliders without a padlock in their own forge, the ones you set by dragging the main image, can
move: Gradient Lab's **Center X** and **Center Y**, Fractal Forge's **Center X**, **Center Y** and
**Zoom (log₂)**, Signal Rain's **Scale**, **Offset X** and **Offset Y**, and Texture Forge's
**Offset X** and **Offset Y**.

### The look's own motions

At the end of the list, under "<Forge>'s motions", are the motion dials the look has in its own
forge, such as Texture Forge's **Evolve**, or here Spheroid Forge's **Float** and **Light
circles**:

![The end of Animation Forge's section, holding Spheroid Forge's look: its own motions](shot:animate-motions)

1. The heading, "Spheroid Forge's motions".
2. **Float**'s padlock.

They're speeds already, so they have no Shape list: set them as in their own forge, and they play
with Animation Forge's loop. Each has a padlock that keeps the ring from changing that speed (see
[The ring and Randomize](#the-ring-and-randomize)). Forges with no motions of their own (Fluid Lab,
Layer Forge) have no such group.

## Shapes

To set a dial moving:

1. Find the dial in the Animation Forge section.
2. Click the Shape list under it (it reads **Still**), and click a shape.
3. Adjust its **Amount**, **Speed** and **Offset** if you like.

If the look isn't playing, press **Play** on the main image, or **P**, to watch it.

Each change of shape is one step for **Undo**. The clips below were made with each shape on one of
Texture Forge's dials, at **Amount** 0.30 and **Speed** ×1, in a 4-second loop.

A dial that doesn't go round stops at its lowest and highest values: if a motion would take it
further, it waits there until the motion comes back. A dial that goes round (an angle, say) goes
on past its end and comes back in at the other.

### Still

**Still** is no motion: the dial stays where you set it. It's how every dial starts. Choosing
Still for a moving dial stops it and forgets its Amount, Speed and Offset.

### Sway

**Sway** swings the dial smoothly back and forth, like a pendulum: up from where you set it, back
down past it by the same distance, and back up to where it began, once a cycle. **Amount** is the
dial's whole swing, from its lowest to its highest point, as a share of its range, so it swings half
of that each way: at 0.30, Warp (0 to 1.5) swings 0.225 either side of its 0.600.

![Sway on Warp, on Texture Forge's starting look: the texture's bends swell and ease once a loop](shot:clip-shape-sway)

### Cycle

**Cycle** sends the dial all the way round its range, once a cycle: up from where you set it to
the top, round to the bottom and up again to where it began. It's offered only for the dials that
go round: Gradient Lab's **Angle** and **Offset**; Spheroid Forge's **Orbit spin** and **Light
angle**; Texture Forge's and Fractal Forge's **Color phase** and **Rotation**; Signal Rain's
**Angle**; and each layer's **Light from** and **Rotate** in a Layer Forge stack. Cycle always goes
the whole way round, so it has no **Amount** or **Offset**: only **Speed**.

![Cycle on Rotation, on Texture Forge's starting look: the texture turns once a loop](shot:clip-shape-cycle)

For example, to send Spheroid Forge's light round its orbs:

1. Right-click Spheroid Forge's main image and click **Animate**.
2. Under **Light angle**, choose **Cycle** in the Shape list.

![Light angle on Cycle, in Animation Forge holding Spheroid Forge's look](shot:animate-cycle)

1. The Shape list, on Cycle.
2. **Speed**, the one setting Cycle has.

:::note
On some of these dials, the two ends of the range aren't the same picture, so Cycle makes the
picture **jump** once each time round:

- **Gradient Lab's Offset**, and **Texture Forge's** and **Fractal Forge's Color phase**, unless
  their **Edges** (in Fractal Forge, **Bands**) is on Repeat. On Mirror, the start for all three,
  the end of the range shows the colors reversed, so as the dial comes round they snap back from
  reversed to the start; on Clamp, they snap back from the gradient's last color.
- **Signal Rain's Angle**: −90 and 90 both lay the streaks flat, but turned half round, so the
  streaks and blotches jump to another arrangement each time the angle passes 90.

For colors that slide round smoothly, use the forge's own **Flow** or **Color flow** motion instead,
or set **Edges** to Repeat. The angles (Rotation, Angle in Gradient Lab, Orbit spin, Light angle,
Light from, Rotate) go round without a jump.
:::

### Pulse

**Pulse** gives the dial a quick rise and a slow fall: in the first fifth of each cycle it climbs
from where you set it, by up to **Amount** of the dial's whole range (at **Offset** 0), then eases
back down by the end of the cycle. At 0.30 on Texture Forge's **Scale** (0.5 to 12), it climbs from 3.00 to about
6.45 and back.

![Pulse on Scale, on Texture Forge's starting look: the texture shrinks quickly, then grows back slowly, once a loop](shot:clip-shape-pulse)

### Wander

**Wander** moves the dial up and down smoothly but irregularly, as if at random. As for Sway,
**Amount** is the widest it can go, from its lowest to its highest point, as a share of the range;
but the band isn't always centered on where you set it, so it may wander further one way than the
other, and it seldom uses the whole band. It's three swings of different speeds added together, in
a mix of its own for each dial and each look's [[pattern]]. In Loop mode it repeats every cycle;
with **Mode** on Runs free it never repeats.

![Wander on Turbulence, on Texture Forge's starting look: the veins roughen and smooth unevenly over a loop](shot:clip-shape-wander)

## The motion settings

| Setting | Range | A new motion starts at | What it does |
|---|---|---|---|
| Shape | Still, Sway, Cycle (dials that go round), Pulse, Wander | Still | how the dial moves |
| Amount | 0 to 1, in steps of 0.01 | 0.30 | how far it moves, as a share of the dial's range; not for Cycle |
| Speed | −4 to 4, in steps of 0.25, shown as "×1" | ×1 | how many times it moves through its shape in a loop |
| Offset | 0 to 1, in steps of 0.01 | 0.00 | where in its shape it starts; not for Cycle |

A dial set moving starts with these values. Changing it to another shape keeps its Amount, Speed
and Offset. Each change is a step for **Undo**; a drag of one slider makes one step.

### Amount

Amount says how far the dial moves, as a share of its whole range, from 0 (not at all) to 1:

- **Sway**: its whole swing, from lowest to highest point, is that share of the range, half of it
  each way of where you set it; at 1, half the range each way.
- **Pulse** climbs by up to that share of the range (at **Offset** 0).
- **Wander** stays within a band at most that share of the range wide, though not always centered
  on where you set it.

The dial still stops at its ends, so a big Amount on a dial set near one end spends time waiting
there. Cycle has no Amount.

### Speed

Speed says how many times the dial goes through its shape in one loop, from −4 to 4 in steps of
0.25: at ×1, once a loop (once every 8 seconds at the starting **Loop length**); at ×2, twice. A
negative speed runs the shape backwards: Sway swings down first, Cycle goes round downward. At ×0
the dial holds still, though it keeps its shape.

While **Mode** is on Loop, each speed is rounded to a whole number of times round, at least once,
so that every motion is back where it started when the loop ends: ×0.25 and ×0.5 both go round
once, ×1.5 twice. With **Mode** on Runs free, speeds play as set and the motions drift out of step
with one another.

### Offset

Offset says where in its shape the dial starts, as a share of one cycle, from 0 to 1. The first
moment of the loop always shows the dial where you set it; Offset changes which way it goes from
there. For Sway:

- **0**: it swings up first, then down past where you set it.
- **0.25**: it swings only below where you set it, and back.
- **0.5**: it swings down first.
- **0.75**: it swings only above, and back.

Two dials swaying at the same speed with Offsets a quarter apart trace a circle: for example, in
a held Layer Forge stack, a layer's **Position X** at Offset 0 and **Position Y** at 0.25, with the
same Amount, send the layer round a ring. Cycle has no Offset.

## Motion locks

A moving dial has a padlock beside its Shape list, and so does each of the look's own motion
dials. Its tooltip says "Lock this motion against the ring"; closed, it says "Locked: the ring
leaves this motion alone":

- **A locked moving dial** keeps its shape, Amount, Speed and Offset through the ring and
  **Randomize**.
- **A locked motion dial of the look's own** (such as Evolve) keeps its speed.

The lock stays with the dial even if you set it back to Still (its padlock hides until the dial
moves again): the ring and **Randomize** then leave that dial still. Locking isn't a step for **Undo**. See
[Locks in Animation Forge and Layer Forge](locks-randomize.md#locks-in-animation-forge-and-layer-forge).

The other padlocks have nothing to do here: the Gradient section's padlock does nothing, since
the ring never changes the held look's colors, and **Pattern** does nothing, since the ring never
changes its pattern either.

## The ring and Randomize

Animation Forge's ring changes only how the look moves. Each tile may:

- change a moving dial's speed in half steps, by up to 1 either way at full **Wild** (but never to
  0), nudge its Amount and Offset, and now and then switch its shape;
- set one more dial moving, swaying or wandering;
- stop one moving dial, as long as another keeps moving;
- change the speeds of the look's own motion dials (Evolve, Flow and the like): start a still one,
  speed one up or slow it down, or stop it.

All of this happens more toward **Wild**, and never to a locked motion. The ring never changes the
look's dials themselves, its colors or its pattern, so a paused tile at the very start of the loop
looks just like the main image: the tiles play along with the main image, and their differences
show as they move. Unlike in the other forges, the ring changes the look's own motion speeds
whether or not the look is playing (see
[The ring while a look plays](ring.md#the-ring-while-a-look-plays)).

**Randomize** keeps the look exactly as it is. It keeps the locked motions, drops the others, and
sets two to four of the look's dials moving at random, each with a random shape, an Amount between
0.10 and 0.50, a Speed of ×1, ×2 or ×3, and a random Offset. It doesn't change the look's own motion
speeds. Like everywhere, it's one step for **Undo** (see [Randomize](locks-randomize.md#randomize)).

## Playing

Animation Forge starts playing whenever you switch to it, from another forge, by **Animate**, or by
**Replace…**. (When Lumen Forge opens straight into Animation Forge, it starts paused, as it does
everywhere.) **Play** and **Pause** work as in every forge: the button in the main image's corner,
or **P**. Dragging along the time bar pauses and moves to that moment.

Animation Forge's own **Loop length** (2 to 300 seconds) and **Mode** (Loop, or Runs free), in
the Motion section, rule every motion in the look, the look's own motion dials included. When a
look comes in, Animation Forge takes its Loop length and Mode from it. In Loop mode, the look's own
motions are rounded so that they come round with the loop, as the moving dials are. See
[Motion](motion.md) for the clock, the time bar, Loop length and Mode.

## Moving around the picture

Point at the main image and the hint along its bottom edge reads "Drag to move the look · scroll
to zoom" ("pinch to zoom" on a touch screen). Whatever the hint says, a drag, a turn of the wheel
or a pinch does what it does in the held look's own forge: drag an animated Texture Forge look
and the texture slides, turn the wheel and it zooms without end. The changes go into the held look,
and each burst is one step for **Undo**. A held Layer Forge stack doesn't move at all, and a held
Fluid Lab look can't be stirred here (the wheel changes only the brush size it keeps). See [Animation Forge](navigating.md#animation-forge) in "Moving around the
picture".

## Bringing a look in

Any forge's look can come to Animation Forge, and there are several ways in:

- {badge:windows} {badge:browser} **The right-click menu**: right-click the main image of any other
  forge and click **Animate**. (The menu's first item, **View full screen**, shows the main image
  alone; see [One picture full screen](review-stills.md#one-picture-full-screen).)
- **The Library**: a saved look's **⋯** menu (on a phone, its action sheet) has **Animate**; see
  [A look's menu](library.md#a-look-s-menu).
- {badge:phone} **On a phone**: **⋯ More › Motion › Animate**, in any other forge.
- **Replace…**, in Animation Forge itself; see [Replace…](#replace).

![Spheroid Forge's right-click menu, with Animate outlined](shot:animate-menu)

Each one:

- **switches to Animation Forge and starts playing**, holding a copy of the look; the forge you
  came from isn't changed;
- **is one step for Undo** in Animation Forge, which brings back the look it held before;
- **takes the look's Loop length and Mode** from the look;
- **keeps the motions of dials with the same name**: if Animation Forge was turning Texture
  Forge's **Rotation** and you animate a Fractal Forge look, Fractal Forge's **Rotation** turns
  too. Motions of dials the new look doesn't have are dropped.

**Animate** on a saved Animation Forge look opens it as it is, motions and all, rather than
setting it in motion a second time. Animation Forge's own right-click menu and More sheet have no
**Animate**. A saved look from a forge this device can't run, such as Fluid Lab on a device
without it, can't be animated: the item is grayed out, saying "This look can't open on this
device".

## Using a moving look elsewhere

An Animation Forge look is a look like any other:

- **Save it** to the Library with ☆ or **S**. Its card shows the first moment of the loop.
- **Export a picture**: a PNG is the moment on screen when you export; see
  [Exporting pictures](export-images.md).
- **Export a video or GIF**: the Export popover's **Video** tab makes a video of the loop; on a
  phone, **Share video** and **Share GIF** are in **⋯ More › Motion**. See
  [Exporting videos and GIFs](export-video.md).
- **Add it to Layer Forge** from the right-click menu: it becomes a layer that moves when Layer
  Forge plays. An Animation Forge look holding a Layer Forge stack can be added too, so a stack can
  go into another stack this way. See [Layer Forge](layer-forge.md).
- **Send it to Texture Forge** with **Warp**, **Relief** or **Blend** under **Open in Texture
  Forge**: the picture moves when Texture Forge plays. See [Pictures](pictures.md).

## On a phone

On a phone, Animation Forge is the **Animation** chip, and it shows none of the look's dials. The
ring sets the motions: swipe through its tiles and tap one you like, or pull for a fresh ring, as
in every forge (see [The ring on a phone](ring.md#the-ring-on-a-phone)). **⋯ More › Randomize**
sets two to four dials moving at random. **⋯ More › Motion** holds **Loop length**, **Mode**,
**Share video** and **Share GIF**, but no **Animate**.

Dragging or pinching the main image acts on the held look, as on the desktop. The **Palettes**
buttons in the More sheet don't recolor the look; see [On a phone](color.md#on-a-phone) in Color.

## Tips

- **Start with the ring.** Animate a look, then press **Space** a few times: each tile tries
  different motions, and you can adopt the one you like.
- **Slow and gentle.** Small Amounts (0.05 to 0.15) at ×1 make a look breathe rather than dance.
- **Spin something.** **Cycle** on an angle (Rotation, Light angle, a layer's Rotate) at ×1 turns
  it once a loop, seamlessly.
- **Make a loop that never repeats.** Set **Mode** to Runs free and use **Wander**, or speeds like
  ×0.75 and ×1.25.
- **Circles.** In a held Layer Forge stack, sway a layer's **Position X** and **Position Y** at
  the same Speed and Amount, with Offsets 0 and 0.25: the layer travels round a circle.
- **Keep what works.** Lock the motions you like before pressing **Space** or **Randomize**.
- **Move a whole stack.** Animate a Layer Forge look to slide, fade or turn its layers: their
  Position, Opacity and Rotate can all move.

## Related

- [Looks, dials and forges](looks-dials-forges.md)
- [The ring of 12](ring.md)
- [Locks and Randomize](locks-randomize.md)
- [Moving around the picture](navigating.md)
- [Texture Forge](texture-forge.md)
- [Layer Forge](layer-forge.md)
- [Motion](motion.md)
- [Glossary](glossary.md)
