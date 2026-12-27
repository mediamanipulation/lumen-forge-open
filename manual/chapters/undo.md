# Undo and redo

Every change you make to a look can be taken back. **Undo** steps back to the look as it was
before your last change, and **Redo** steps forward again. This chapter covers where they are,
what counts as one step, what isn't a step at all, and the few times **Undo** seems not to work.

## Undo and Redo

On the desktop, **Undo** and **Redo** are the two arrows near the right end of the top bar:

![Undo and Redo, both available after one step was undone](shot:undo-buttons)

- **Undo**, the arrow curving left (tooltip "Undo (Ctrl+Z)"), or press **Ctrl+Z**.
- **Redo**, the arrow curving right (tooltip "Redo (Ctrl+Y)"), or press **Ctrl+Y** or
  **Ctrl+Shift+Z**.

On a Mac, **⌘** works in place of **Ctrl**. An arrow is grayed out when there's nothing to undo or
redo. The keys work right after you've used a dial: drag a slider, pick from a list or a color,
then press **Ctrl+Z**.

Press **Undo** several times to go back several steps, and **Redo** to come forward again. Redo
only lasts until you change something: a new change after an undo clears the steps you could have
redone.

## One history for each forge

[[undo|Undo]] works through a history of the looks a forge has had, and each forge has its own:

- **Undo** and **Redo** act on the forge on screen. To undo something in another forge, switch to
  it first.
- Each forge's history keeps the last 100 steps. Past that, the oldest step is dropped.
- Switching forges keeps every forge's history as it is.
- The histories aren't kept when you close Lumen Forge (or reload the page): it always opens with
  nothing to undo. Your looks are kept; only the steps that led to them go.

Some actions take you to another forge as they happen: opening a saved look, sending a picture
to Texture Forge, **Add to Layer Forge** and **Animate**. Each is one step in the forge it takes
you to. **Undo** there brings back that forge's look from before, and leaves you in that forge;
the forge you came from is unchanged.

## What makes one step

Each of these is one step:

- adopting a tile, and going back to an ancestor in the lineage strip (see
  [The ring of 12](ring.md));
- **Randomize** (see [Randomize](locks-randomize.md#randomize));
- changing a dial: dragging a slider, clicking an option, picking from a list or a color;
- changing the colors: a palette, **Random palette**, **Reverse**, **Space stops evenly**, or any
  change to a color stop;
- dragging, wheeling or pinching the main image;
- opening a saved look;
- in Fluid Lab, each stroke you stir, each **Material** button and **Clear stir**;
- in Texture Forge, sending it a picture or opening an image, and removing the picture;
- in Layer Forge, adding, moving, hiding and removing a layer, and changing a layer's dials;
- in Animation Forge, changing how a dial moves.

### Quick changes to the same thing make one step

When you change the same thing several times in quick succession, the changes join into one step,
so that **Undo** takes back the whole movement and not each tiny piece of it. Changes join as
long as each comes within about a second of the one before:

- Dragging a slider from one end to the other is one step, however long the drag, as long as you
  keep moving. So are several clicks on the same dial's buttons, the arrow keys on a slider, and
  picking a color in its chooser.
- Dragging, wheeling and pinching the main image join into one step, even one after the other.
- In the Gradient section, dragging a color stop (or tearing it off) is one step; so is picking a
  stop's color, and typing its **Position**.

A pause of a second or more starts a new step, and so does changing something else in between.
Each click of a palette, of **Random palette**, **Reverse**, **Space stops evenly** or **Remove**,
and each stop added by clicking the bar, is a step of its own.

## What isn't an undo step

These change nothing that **Undo** takes back:

- **Locks.** Locking or unlocking a dial, the colors or the pattern. Click the padlock again
  instead; see [What locks don't do](locks-randomize.md#what-locks-don-t-do).
- **The Gentle–Wild slider** and **Mutate again**. They change only the ring, and a ring that's
  gone can't be brought back.
- **The Format** menu, the shape of every picture. Choose the old one again to go back.
- **Switching forges.**
- **Play**, **Pause** and the time bar.
- **Saving** a look to the Library and **exporting**.
- **Choosing a layer** in Layer Forge, and anything in the phone's **Settings**.

Deleting a saved look from the Library has an **Undo** of its own, for a few seconds after the
delete; it's separate from this history. See
[Deleting a look and Undo](library.md#deleting-a-look-and-undo).

## Undo, the ring and the lineage

- **The ring grows again.** After **Undo** or **Redo**, a new ring grows around the main image.
  It's a new set of mutations, not the ring you had before.
- **The lineage strip stays.** Undoing an adopt brings the old main image back, but the look stays
  in the lineage strip too. **Undo** never takes anything out of the strip.

## When Undo seems not to work

- **You're typing in a text box.** While you rename a saved look or type a color stop's
  **Position**, every key goes to the box, **Ctrl+Z** included. Click an empty part of the screen,
  such as the dark space beside the ring, then press **Ctrl+Z** again; or click the **Undo**
  arrow.
- **The Library drawer or gallery is open.** While it is, the keyboard shortcuts do nothing. Close
  it first (**Esc**). See [When the shortcuts don't work](shortcuts.md#when-the-shortcuts-don-t-work).
- **You're still stirring.** In Fluid Lab, **Undo**, **Redo** and **Clear stir** do nothing while
  you're still drawing a stroke. Let go of the mouse button (or lift your finger), then press again.
- **The step was a lock, the slider or the Format.** These aren't undo steps; see
  [What isn't an undo step](#what-isn-t-an-undo-step).
- **The change was in another forge.** Each forge has its own history; switch to it first.
- **Lumen Forge was closed or reloaded.** The history starts empty each time.

## On a phone

A phone's **Undo** is the curved arrow at the left end of the bottom bar. It's grayed out when
there's nothing to undo.

![Undo in the phone's bottom bar, after adopting a tile](shot:undo-phone)

1. **Undo**.

A phone has no **Redo** and no keyboard shortcuts. Everything else works as on the desktop: one
history for each forge, of up to 100 steps.

## Related

- [The ring of 12](ring.md)
- [Locks and Randomize](locks-randomize.md)
- [Looks, dials and forges](looks-dials-forges.md)
- [A tour of the screen](tour.md)
- [Glossary](glossary.md)
