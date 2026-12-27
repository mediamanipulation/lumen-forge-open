# Your own images

Lumen Forge can work with images of your own, such as photos or drawings, as well as the looks its
forges make. An image can go to two places: Texture Forge, as its [[picture]], to be bent,
embossed or blended with a texture; and Layer Forge, as a [[layer]] in a stack. This chapter
covers every way to bring an image in, what Lumen Forge does with the file, where it keeps it, when
it clears it away, and the messages you may see.

## Where an image can go

- **Texture Forge** holds one image (or one look) as its picture, in Warp, Relief or Blend mode.
  See [Pictures](pictures.md), and [Pictures](texture-forge.md#pictures) in Texture Forge for its
  dials.
- **Layer Forge** stacks up to six layers, and any of them can be an image. See
  [Your images](layer-forge.md#your-images) in Layer Forge.

Here an image, a sunset drawn for this manual, is shown as it came in and then as Texture Forge's
picture in each mode, with Texture Forge's starting look:

![An image as opened, then as Texture Forge's picture in Warp, in Relief (with Colors on Gradient, then on Picture) and in Blend](shot:images-modes)

An image isn't a look of its own: no forge opens it, and it can't be saved to the Library on its
own. It's saved as part of the Texture Forge or Layer Forge look that uses it.

## Bringing an image in

### Opening a file

Each of these opens your computer's file picker (on a phone, its choice of photos, camera or
files), which shows image files only. Choose one image.

| Where | Button | What the image becomes |
|---|---|---|
| Texture Forge, Picture section | **Open image…** (**Replace with image…** once it holds a picture) | the picture, in Warp mode, or in the mode the picture it replaces was in |
| Layer Forge, Layers section | **+ Add**, then **Open file…** | a new layer, on top of the stack |
| Layer Forge, a layer whose image is missing | **Replace…** in its row | that layer's image, keeping its settings |
| {badge:phone} Texture Forge, **⋯ More › Picture** | **Open image…** (**Replace with image…**) | the picture, as on the desktop |
| {badge:phone} Layer Forge, **⋯ More › Layers** | **Add image** | a new layer, on top of the stack |

Each of these is one step for **Undo**. See [Opening an image](texture-forge.md#opening-an-image)
and [Your images](layer-forge.md#your-images) for what follows in each forge.

### Images you've used lately

Layer Forge's **+ Add** menu lists the images you've brought in lately, as small pictures, under
**Open file…**. Click one to add it again as a layer, without opening the file:

![The + Add menu, after one image has been opened](shot:layers-add-menu)

1. **Open file…** opens a file.
2. An image brought in before. Point at it to see its file name.
3. The looks of the other forges, under "Current look of".

The list holds up to 12 images, the most recently brought in or picked from this list first. It's
empty until you've opened an image. Texture Forge has no such list: open the file again (it isn't
stored twice; see [The rules](#the-rules)).

### Dropping files on the window

{badge:windows} {badge:browser} {badge:tablet} In the desktop layout, you can drag image files
from your computer (from File Explorer, the desktop or another app) and drop them anywhere on the
Lumen Forge window. What happens depends on the forge you're in:

- **Texture Forge**: the first image becomes the picture, in the mode the picture had (Warp if
  there was none). A picture it held before is replaced.
- **Layer Forge**: every image becomes a layer, one after another in the order they came, until
  the stack is full or one can't be used. Then a message says why, and the images after it are
  left out.
- **Any other forge**: a small menu opens where you let go, for the first image only.

![The menu that opens when an image file is dropped on Gradient Lab, with Relief outlined](shot:images-drop-menu)

In the menu:

- Under "Layer Forge", **Add to Layer Forge** adds the image as a layer on top of Layer Forge's
  stack and switches there. When the stack is full it's grayed out, and pointing at it says "Layer
  Forge holds 6 layers at most".
- Under "Open in Texture Forge", **Warp**, **Relief** and **Blend** make it Texture Forge's
  picture in that mode and switch there, replacing any picture Texture Forge held.

**Esc**, a click anywhere else, switching to another window or a change of forge closes the menu,
and the image isn't used.

Files that aren't images are left out of a drop. If none of the dropped files is an image, the
message "Lumen can't read that image" shows and nothing changes.

A phone has no file dropping: use the buttons above.

## The rules

When an image comes in, Lumen Forge reads it, checks it and keeps a copy of it on this device:

- **Formats**: any image file your browser can read, such as JPEG, PNG, WebP, GIF, AVIF or BMP.
  SVG drawings can't be used. An animated GIF shows only its first frame.
- **File size**: up to 100 MB. A bigger file brings "That image is over 100 MB" and isn't used.
- **Pixels**: an image more than 8,192 pixels on its long side (4,096 on a phone) is scaled down to
  that size as it comes in. Smaller images keep their size.
- **How the copy is kept**:
  - PNG, WebP and GIF files within that size are kept exactly as they are.
  - A PNG that has to be scaled down stays a PNG, so its transparent parts stay transparent.
  - Every other image, including a JPEG photo and a WebP or GIF that has to be scaled down, is
    saved again as a JPEG at high quality. A photo taken with the camera turned on its side should
    come in the right way up, as your browser shows it.
- **The same file twice** is kept only once, even under another file name. The copy keeps the name
  it first came in with: that's the name Texture Forge's Picture section and the **+ Add** list
  show. A layer is named after the file you added, though.

How the image fills the frame: it's centered and cropped to the [[format|Format]] you're working
in, so a wide photo loses its sides in a square or tall Format (see
[Your images](format.md#your-images) in Format). In the figure above, the 3:2 sunset lost its sides
to fit the square. In Layer Forge, **Position**, **Scale** and **Rotate** then move the layer as a
whole.

## Where images are kept

Lumen Forge keeps your images on this device, in its own storage, next to the
[[Library]] but apart from it: in the Windows app, in the app's own storage on this computer; in a
browser, in the storage that browser keeps for the Lumen Forge site. Each browser, each device and
the Windows app keep their own images (see [Where your work is kept](storage.md)).

A look doesn't contain its image: it holds a reference to the copy kept on this device. So:

- **A look you save** to the Library refers to its image; the image isn't copied again.
- **A Library file** made with **Export…** carries the images its looks use, and **Import…** on
  another device brings them back with the looks. The message after an export says how many it
  took: "Exported 3 · includes 1 image · 2 MB", for example. See
  [Library files](library.md#library-files).
- **A look brought over without its image** shows "Image missing" where the image should be, and
  draws a dim gray checkerboard instead. Replace the image to use the look again: **Replace with
  image…** in Texture Forge (see [An image that's missing](pictures.md#an-image-that-s-missing)),
  **Replace…** in a Layer Forge layer's row (see
  [A missing image](layer-forge.md#a-missing-image)).
- **Clearing the site's data** in your browser deletes the images along with everything else Lumen
  Forge keeps there. Looks that used them then show "Image missing".

Where the browser can't keep anything for the site (some private windows do this), images last
only until you close Lumen Forge, and the first image you bring in says so: "Images won't be kept
after you close Lumen".

### When unused images are cleared

Lumen Forge doesn't keep every image forever. Each time it starts, once the Library has loaded, it
deletes the images nothing needs any more. It keeps:

- every image used by any forge's current look, at any depth (a picture of a picture of an image
  counts);
- every image used by any look saved in the Library;
- the 12 images brought in or picked from **+ Add**'s list most recently, used or not.

Others are deleted. If the Library couldn't read all its looks that time, nothing is deleted. To be
sure an image stays, save a look that uses it.

## Messages

| Message | When | What to do |
|---|---|---|
| "Lumen can't read that image" | the file isn't an image your browser can read (an SVG drawing, a damaged file), or none of the dropped files is an image | try another file, or save the image as PNG or JPEG in another app first |
| "That image is over 100 MB" | the file is bigger than 100 MB | make a smaller copy of it first |
| "Couldn't keep that image: storage is full" | the device's storage for Lumen Forge has no room left | free some space, or delete saved looks you don't need; images no look uses are cleared at the next start |
| "Images won't be kept after you close Lumen" | the first image you bring in where the browser can't keep anything | the image works until you close Lumen Forge; use a regular browser window to keep images |
| "Layer Forge holds 6 layers at most" | images you dropped on Layer Forge filled the stack; the ones after are left out (the drop menu's **Add to Layer Forge** is grayed out when the stack is full, with the same words when you point at it) | remove a layer first |
| "Image missing" | in Texture Forge's Picture section or a Layer Forge layer's row: the image isn't kept on this device | replace the image |

On the desktop, a message shows at the bottom of the screen for 4 seconds; on a phone, in a small
pill above the bottom bar, for about 2 seconds.

## Tips

- **Photos look their best** in Texture Forge's **Relief** mode with **Colors** on Picture, or in
  **Warp** with a low **Distortion**.
- **Choose the Format first.** The image is cropped to the Format, so pick the shape you want before
  judging the crop.
- **Moving looks to another device?** Use the Library's **Export…**: it takes the images along.
- **Keep the images you care about** in saved looks, so they're never cleared.

## Related

- [Pictures](pictures.md)
- [Texture Forge](texture-forge.md)
- [Layer Forge](layer-forge.md)
- [Format](format.md)
- [Where your work is kept](storage.md)
- [Glossary](glossary.md)
