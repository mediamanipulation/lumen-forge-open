# Pictures

Any look, from any forge, can become a [[picture]] in Texture Forge: Texture Forge holds it and
bends it with its own warps, embosses it as a raised surface, or lays its texture over it. This
chapter follows a picture across the app: every way to send one, what a send does, pictures
inside pictures (and the limit of three levels), pictures that move, and what happens when a
picture can't be shown.

Texture Forge's own chapter explains the Picture section's dials one by one; see
[Pictures](texture-forge.md#pictures) in Texture Forge. To use a photo or another image file
instead of a look, see [Your own images](images.md).

## What a picture is

Texture Forge is the one forge that can hold a picture. It holds one at a time, and uses it in one
of three modes:

- **Warp**: the picture in its own colors, bent by the texture's warps and lit by its relief, as if
  printed on a rough surface.
- **Relief**: the picture's light and dark parts become a raised surface, painted with Texture
  Forge's colors or the picture's own.
- **Blend**: Texture Forge's texture laid over the picture.

![Mode, once for each option, on Texture Forge's starting look with a picture (a Gradient Lab look) sent in](shot:strip-textures-picMode)

A picture isn't a snapshot: Texture Forge keeps the whole look it came from, its forge, its dials
and its colors, and draws it again whenever it needs to. So a picture stays sharp at any size,
even in an export 8,192 pixels across, and it's saved with the Texture Forge look in the Library.

The picture is drawn as its own forge would draw it, in the [[format|Format]] you're working in,
and it stays where it is: dragging or zooming Texture Forge's main image moves the texture and its
bends, not the picture under them.

## Sending a picture

A look reaches Texture Forge three ways: the right-click menu, a saved look's menu in the Library,
and the phone's More sheet. An image file has ways of its own; see
[From an image file](#from-an-image-file).

### From the right-click menu

{badge:windows} {badge:browser} On the desktop:

1. Go to the forge whose look you want, for example **Gradient Lab**.
2. Right-click its main image.
3. Under **Open in Texture Forge**, click **Warp**, **Relief** or **Blend**.

![The menu a right-click on Gradient Lab's main image opens, with Warp outlined](shot:textures-send-menu)

The menu opens where you clicked. Its first item, **View full screen**, shows the main image alone,
as large as the screen allows (see
[One picture full screen](review-stills.md#one-picture-full-screen)). The next three send the look
elsewhere: **Add to Layer Forge** makes it a layer (see
[From other forges](layer-forge.md#from-other-forges)), **Animate** takes it to Animation Forge
(see [Animate](motion.md#animate)), and **Add to Studio Forge** makes it a clip on Studio Forge's
timeline (see [Adding clips](studio-forge.md#adding-clips)). Layer Forge's menu
leaves out **Add to Layer Forge**, Animation Forge's leaves out **Animate**, and Studio Forge's
leaves out **Add to Studio Forge**. **Esc**, a click
anywhere else, switching to another window or a change of forge closes the menu without doing
anything.

Lumen Forge switches to Texture Forge, holding the look in the mode you clicked:

![Texture Forge holding Gradient Lab's starting look in Warp mode, right after the send](shot:textures-picture)

1. Texture Forge's tab is now the one pressed.
2. The main image: Gradient Lab's look, bent by the texture's warps and lit by its relief.
3. The **Picture** section, holding the picture.

### What a send does

- **It switches to Texture Forge** and puts the look in as its picture, in the mode you chose. A
  picture Texture Forge held before is replaced.
- **Texture Forge keeps its own dials.** Its Style, Scale, warps, colors and the rest stay as they
  were; only the picture and its **Mode** change.
- **It's one step for Undo** in Texture Forge: **Undo** there brings back what Texture Forge held
  before. The forge you sent from isn't changed, and its own history isn't touched (see
  [One history for each forge](undo.md#one-history-for-each-forge)).
- **The picture is a copy.** Changing the look in its own forge afterwards doesn't change the
  picture. To bring the changes in, send it again.
- **The section says where it came from**: "From" and the forge's name, such as "From Gradient
  Lab". A saved look sent from the Library is named by its forge too, not by the name you gave it.

### From the Library

A look you've saved can be sent without opening it.

{badge:windows} {badge:browser} On the desktop:

1. Click **▦** in the Library rail (or press **L**) to open the Library drawer, or click
   **Library** in the top bar for the gallery.
2. Point at the look, then click its **⋯** (More), or right-click the look. On a touch screen the
   **⋯** is always shown.
3. Under "Send to Texture Forge", click **Warp**, **Relief** or **Blend**.

![A saved look's menu in the Library drawer, with its Warp, Relief and Blend outlined](shot:pictures-library-menu)

The drawer or gallery closes, and Texture Forge holds the saved look as its picture, just as a send
from the right-click menu would. The look in the Library isn't changed. The menu's other items are
in [A look's menu](library.md#a-look-s-menu).

{badge:phone} On a phone, open the Library with **▦** in the bottom bar, press and hold a look, and
tap **Warp**, **Relief** or **Blend** under "Send to Texture Forge" in the list that opens.

The three items are grayed out for a look that already holds three levels of pictures (pointing at
one says "Three layers of pictures is the most"; see [The limit](#the-limit)), and for a look from a
forge this device can't run, such as a Fluid Lab look on a computer without Fluid Lab.

### On a phone

{badge:phone} A phone has no right-click menu: its **⋯ More** sheet holds the same choices, in its
**Picture** section, in every forge.

1. In the forge whose look you want, tap **⋯ More** in the bottom bar.
2. Scroll down to **Picture**.
3. Under "Send to Texture Forge", tap **Warp**, **Relief** or **Blend**.

Lumen Forge switches to Texture Forge with the sheet still open, so you can carry on there:

![The phone's More sheet in Texture Forge, right after Gradient Lab's look was sent in Warp](shot:pictures-phone)

1. "Send to Texture Forge": in Texture Forge, these send Texture Forge's own look, picture and
   all, as a picture of a picture; see [Pictures inside pictures](#pictures-inside-pictures).
2. **Mode**, with the picture's mode lit: tap another to change it. It shows only while Texture
   Forge holds a picture it can read.
3. **Replace with image…** puts an image of your own in the picture's place (**Open image…** when
   there's no picture). It's offered in Texture Forge only.
4. **Remove picture** takes the picture out.

The other picture dials (**Distortion**, **Colors**, **Grain**, **Blend** and **Amount**) can't be
set by hand on a phone; the ring and **Randomize** change them. When a look can't be sent, the
three buttons are grayed out, with no message saying why.

### From an image file

An image of your own becomes a picture in the same way: **Open image…** in Texture Forge's Picture
section, a file dropped on the window, or the menu a dropped file opens in other forges. See
[Your own images](images.md).

## The Picture section

On the desktop, once Texture Forge holds a picture, the **Picture** section (between the Gradient
section and the Texture Forge section) shows it:

- a small picture of it, as it is at the start of its [[loop]] (it doesn't move, even when the
  picture does);
- where it came from: "From" and the forge's name, or an image's file name;
- **Mode**, **Distortion**, and the dials of the mode: **Colors** and **Grain** in Relief,
  **Blend** and **Amount** in Blend;
- **Replace with image…** and **Remove picture**.

Each dial is explained in [The Picture section](texture-forge.md#the-picture-section) and the
sections after it, in Texture Forge's chapter. Before anything is sent, the section only says
"Right-click any forge's image to bring it here, or open an image." above an **Open image…**
button. The mode also decides which of Texture Forge's own color dials show; see
[Dials that appear only in some cases](looks-dials-forges.md#dials-that-appear-only-in-some-cases).

**The ring and Randomize** never change which picture Texture Forge holds, or its **Mode**, which
has no padlock. They vary **Distortion**, **Colors**, **Grain**, **Blend** and **Amount** like any
other dial, unless you lock them. So every tile of the ring holds the same picture, treated a
little differently.

**Remove picture** takes the picture out, and Texture Forge draws its plain texture again. It's
one step for **Undo**, which puts the picture back. See
[Removing the picture](texture-forge.md#removing-the-picture).

## Pictures inside pictures

Texture Forge with a picture can send its own look on, picture and all: right-click its main image
(on a phone, **⋯ More › Picture**) and click **Warp**, **Relief** or **Blend**. Texture Forge then
holds a picture of itself as it was, "From Texture Forge", and that picture holds the one before.
Each time a look goes inside another like this is one **level** of pictures.

Here Gradient Lab's look was sent in Warp, then Texture Forge's look sent on in Relief, then
again in Blend. Each send keeps Texture Forge's own dials, so the same texture is pressed into the
picture once more at each level:

![Gradient Lab's look, then Texture Forge holding it one, two and three levels deep](shot:pictures-nested)

Levels count the same way everywhere a look holds another:

- **A Texture Forge picture** is one level, whether it's a forge's look or an image.
- **A layer in Layer Forge** is one level too: a stack of plain looks is one level deep, and a
  stack whose layer holds a Texture Forge picture is two.
- **Animation Forge** adds no level: it plays the look it holds, which counts as it would on its
  own.

### The limit

Three levels of pictures is the most a look can hold. Once a look holds three, it can't be sent to
Texture Forge again: right-click it and **Warp**, **Relief** and **Blend** are grayed out.

![The right-click menu on a look three levels deep: the picture items, Add to Layer Forge and Add to Studio Forge are grayed out](shot:pictures-limit)

Pointing at a grayed item says why: "Three layers of pictures is the most". **Add to Layer Forge**
is grayed out with the same words, since a layer would be a fourth level; but if Layer Forge's
stack is already full, its reason is "Layer Forge holds 6 layers at most" instead, since that's
checked first. **Add to Studio Forge** is grayed out with the same words too, since a clip would
also be a fourth level. **Animate** still works.
The same goes for the Library's "Send to Texture Forge" items, and for the phone's More sheet,
where the buttons are grayed without a message.

Every level is drawn again inside the next, so a look three levels deep can take a moment longer
to appear.

## Pictures that move

If the look you send has a [[motion]] set (Gradient Lab's **Flow**, say), or is an Animation Forge
look, the picture moves too when you press **Play**, in step with Texture Forge's **Loop length**
and **Mode**: see [Looks inside looks](motion.md#looks-inside-looks). Texture Forge's own
motions act on it as well: **Evolve** changes the noise, and with it the bends that push the
picture around.

While a look plays, a moving picture is drawn at half its usual sharpness, so it can look a little
softer until you pause. Exports always draw it at full size.

A stirred Fluid Lab look makes a picture too. Texture Forge draws it by playing its stir again, so
it can take a moment to appear, and again each time you switch between Fluid Lab and Texture Forge.
The picture keeps the stir it was sent with, even if you stir on in Fluid Lab afterwards. A saved
look that holds a Fluid Lab picture can't be exported from the Library: open it first (see
[Saving and exporting a stirred look](fluid-lab.md#saving-and-exporting-a-stirred-look)).

## Saving and exporting a look with a picture

- **Saving** a Texture Forge look saves its picture inside it, at every level. If the picture is an
  image, the look keeps a reference to the image, which stays on this device; see
  [Where images are kept](images.md#where-images-are-kept).
- **Exporting** draws every picture again at the export's size, so it's as sharp as the rest. A
  look with several levels of pictures, exported very large, can need more graphics memory than
  Lumen Forge allows one export (about 1 GB). Then the outermost pictures are drawn a little
  smaller, and only then does the Export popover say "Layers are drawn at N px to fit in GPU
  memory" (with a size in place of N); those pictures come out a little softer. If the graphics
  chip still has no room, the export stops with "Export failed: there isn't enough GPU memory for
  the picture at this size. Try a smaller one". Choose a smaller **Long edge** and try again. See
  [Very large layer stacks](export-images.md#very-large-layer-stacks).

## When a picture can't be shown

### An image that's missing

If the picture is an image whose file isn't kept on this device (a look brought from another
device, say), Texture Forge draws a dim gray checkerboard in its place:

![The Picture section holding an image this device doesn't have](shot:pictures-missing)

1. The checkerboard that stands in for the image.
2. "Image missing", in place of the file's name.

Click **Replace with image…** and choose an image file to put in its place, in the same mode. See
[Your own images](images.md#where-images-are-kept) for why an image can go missing.

### A picture that can't be read

If the picture is damaged, or comes from a newer version of Lumen Forge, the section says "This
picture can't be read, so Texture Forge draws without it." and offers **Replace with image…** and
**Remove picture**. Texture Forge draws its plain texture. On a phone, the More sheet's Picture
section says "This picture can't be read." above the same two buttons.

## Tips

- **Bend anything.** Send a look with strong shapes, such as Spheroid Forge's orbs, in **Warp**,
  and turn up **Distortion**: the orbs ripple as if seen through water.
- **Emboss it.** **Relief** with **Colors** on Picture turns any look into embossed metal or stone.
- **Keep the picture, vary the texture.** The ring never changes the picture, so press **Space** in
  Texture Forge to try twelve treatments of the same picture.
- **Update a picture.** Changed the look in its own forge? Send it again: the new picture replaces
  the old one, and Texture Forge's dials stay as they were.

## Related

- [Texture Forge](texture-forge.md)
- [Your own images](images.md)
- [Motion](motion.md)
- [Layer Forge](layer-forge.md)
- [Moving around the picture](navigating.md)
- [Glossary](glossary.md)
