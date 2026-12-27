# Locks and Randomize

A [[lock]] tells the ring and **Randomize** to leave something alone, so you can keep the parts of
a look you like while everything else varies. This chapter covers the three kinds of lock (a
dial's, the colors' and the pattern's), what a lock doesn't do, and **Randomize**, which starts
over with a random look while keeping whatever is locked.

## What a lock does

A locked dial, a locked set of colors or a locked pattern stays as it is in every tile of the
ring and through every **Randomize**. Nothing else changes about it:

- You can still change a locked dial yourself, with its slider, buttons or list, or by dragging
  the main image.
- Locking or unlocking grows a new ring a moment later, so the tiles follow the change.

## Locking a dial

1. In the inspector, find the dial.
2. Click the padlock at the right end of its name's row.

![Count unlocked, and Layout locked on Grid, in Spheroid Forge](shot:lock-dial)

1. An open padlock: Count isn't locked. Its tooltip is "Lock against mutation".
2. A closed padlock: Layout is locked. Its tooltip is "Locked: mutations leave this alone".
3. A locked dial's name turns amber, and a locked slider dims a little.

To unlock it, click the padlock again.

A few dials have no padlock, because the ring never changes them anyway; see
[Dials without a padlock](looks-dials-forges.md#dials-without-a-padlock).

## Locking the colors

The look's colors, its [[gradient]], have one padlock for the whole set, at the right end of the
Gradient section's heading:

1. In the inspector's **Gradient** section, click the padlock after the **⋯** button.

![The Gradient section's heading with its padlock closed](shot:lock-gradient)

1. The colors' padlock, closed. Its tooltip is "Colors locked against mutation"; open, it's "Lock
   colors against mutation".

With the colors locked, every tile has exactly the main image's colors, and **Randomize** keeps
them. You can still change them yourself: click a palette, use the Gradient section's tools, or
edit a color stop.

## Locking the pattern

Much of what a forge draws is placed at random: where Spheroid Forge's orbs sit, the shape of
Texture Forge's noise, the grain in Gradient Lab's distortion, where Signal Rain's streaks fall,
the blobs in Fluid Lab's fluid. A look keeps the random number behind all of that as its
[[pattern]]. The same dials with another pattern give a picture of the same kind, laid out
differently:

![Spheroid Forge's starting look with its own pattern and with another, drawn side by side](shot:pattern-two)

The ring gives a tile a new pattern now and then (more often toward **Wild**), and **Randomize**
always picks a new one. To keep the pattern:

1. In the Mutation section, click **Pattern** (tooltip "Keep the same random pattern while
   mutating").

![Pattern locked in the Mutation section](shot:lock-pattern)

1. **Pattern**, locked: its padlock is closed and it turns amber.

Now every tile keeps the main image's pattern, and so does **Randomize**. Click **Pattern** again
to unlock it.

Pattern changes nothing in three forges:

- **Fractal Forge** draws nothing at random, so it has no pattern to keep.
- **Layer Forge** draws each layer with the layer's own pattern, and **Pattern** doesn't reach
  into the layers.
- **Animation Forge**'s ring and **Randomize** never change the pattern of the look it holds, with
  or without the lock.

## Locks in Animation Forge and Layer Forge

- **Animation Forge** has a padlock for each dial that moves, which locks that dial's motion
  against the ring (tooltip "Lock this motion against the ring"); see
  [Motion locks](animation-forge.md#motion-locks). Its
  Gradient section edits the colors of the look it holds, but that section's padlock does nothing:
  the ring and **Randomize** never change those colors anyway.
- **Layer Forge**: the locks on a layer's dials move with the layer when you move it up or down
  the stack or remove it. Undoing that move doesn't move the locks back, since locks aren't part
  of the Undo history.

## What locks don't do

- **Locking isn't an undo step.** **Undo** never locks or unlocks anything; click the padlock
  again instead. And **Undo** can still bring back an earlier value of a locked dial, since it
  restores the whole look as it was.
- **Locks don't stop you.** Besides changing a locked dial or the locked colors yourself, these
  replace locked settings too: clicking an ancestor in the lineage strip, opening a saved look,
  **Undo** and **Redo**, and in Fluid Lab, the **Material** buttons.
- **Locks aren't part of a look.** Saving a look to the Library doesn't save its locks, and
  opening a saved look keeps the locks you have.
- **Locks belong to a forge.** Each forge has its own, kept while you visit the others.
- **Locks are remembered.** Lumen Forge keeps each forge's locks when you close it, so they're
  still set next time. Unlock what you no longer need, or the ring will go on leaving it alone.
- **A hidden dial stays locked.** When the panel hides a dial (see
  [Dials that appear only in some cases](looks-dials-forges.md#dials-that-appear-only-in-some-cases)),
  its lock stays as it was.

## Randomize

[[Randomize]] throws the look away and draws a new one at random, keeping only what's locked and
a few settings it never touches.

1. In the Mutation section, click **Randomize** (tooltip "Start over with a random look (R)"), or
   press **R**.

Here's Spheroid Forge before, with its Layout locked on Grid and its colors locked:

![Before Randomize: Layout and the colors locked](shot:randomize-before)

And after:

![After Randomize: every unlocked dial has a new value](shot:randomize-after)

1. Layout is still Grid, because it's locked.
2. The colors' padlock is closed, so the colors are exactly the same.
3. The look before **Randomize**, now in the lineage strip.

Everything else is new: the number of orbs, their size, the coloring, the light, the background
and the pattern.

What **Randomize** does to each part of the look:

| Part of the look | What Randomize does |
|---|---|
| A slider | picks a new value at random, more often near the middle of its range than at the ends |
| Segmented buttons or a list | picks any option, each as likely as the others |
| A color dial | picks any color |
| The colors (gradient) | a new random set of colors |
| The pattern | a new random pattern |
| Dials you set by moving the main image | back to where the forge starts: the view is centered and unzoomed again |
| Loop length, Mode, Texture Forge's picture and its Mode | kept as they are |
| Dials the panel is hiding | kept as they are |
| The forge's motion dials | kept as they are while paused; while the look plays, each unlocked one is set still half the time, or to a speed of 0.5 to 2 |
| Anything locked | kept as it is |

**Randomize** is one step that **Undo** reverses. Like adopting a tile, it puts the look you leave
into the lineage strip, and a new ring grows around the new look.

:::careful
**Randomize** replaces every unlocked dial at once. To get the look you had back, press **Undo**
(**Ctrl+Z**) straight away, or click it in the lineage strip. Lock what you want to keep before you
press **R**.
:::

Some forges keep more:

- **Fluid Lab** picks one of its six materials at random and nudges each of its five material
  dials by up to 5 % of its range, keeping any you've locked. Your stir and brush size stay as
  they are; **Clear stir** starts the fluid over.
- **Texture Forge** keeps the picture it holds.
- **Layer Forge** sets each shown layer's dials (its blend, its job and its placement) at random,
  and gives a new random look to each layer marked "Ring can change this layer"; see
  [The ring and Randomize](layer-forge.md#the-ring-and-randomize) in Layer Forge.
- **Animation Forge** keeps the look it holds exactly as it is, colors and pattern included. It
  keeps the motions you've locked, drops the others, and sets two to four more of the look's dials
  moving at random.

## Locks and Randomize on a phone

A phone has padlocks only on the Motion dials, in **⋯ More › Motion**:

![Flow locked and Evolve unlocked in the phone's More sheet](shot:lock-phone-motion)

1. Flow's padlock, closed; Flow's name turns amber.
2. Evolve's padlock, open.

There's no padlock for the other dials, the colors or the pattern. Locks you set in the desktop
layout on the same device (a tablet that switches layouts, say) still hold in the phone layout,
since they belong to the forge, not to the layout.

**Randomize** is in **⋯ More**, under **Mutation**; it works as on the desktop. There's no **R**
key on a phone.

## Related

- [Looks, dials and forges](looks-dials-forges.md)
- [The ring of 12](ring.md)
- [Undo and redo](undo.md)
- [Your first look in ten minutes](first-look.md)
- [Glossary](glossary.md)
