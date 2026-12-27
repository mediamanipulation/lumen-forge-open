# Troubleshooting

What to do when Lumen Forge doesn't behave as you expect. Each section starts from what you see,
says why it happens, and what helps. Messages are quoted as the app shows them;
[Messages](messages.md) lists every one.

## "Lumen Forge needs WebGL 2"

Lumen Forge shows this page instead of the app when it can't draw with your device's
[[graphics chip]] through [[WebGL 2]]. Nothing else works without it, so the page takes the place
of the whole app. The line under the heading gives the reason, often "WebGL2 is not available on
this machine."

1. Update the [[graphics driver]]: on Windows, through Windows Update or the graphics card maker's
   website.
2. In a browser, check that graphics acceleration is on (in Chrome and Edge, "Use graphics
   acceleration when available"), and restart the browser.
3. Try another browser, or the Windows app.

[What your computer needs](welcome.md#what-your-computer-needs) has the details.

## The pictures stop, or an export says the graphics driver reset

When a graphics chip takes too long over one piece of drawing, Windows restarts its driver to
get the screen back. Lumen Forge draws big exports in squares of 1,024 pixels, one at a time, to
stay clear of that limit, but a very slow chip, or a very heavy look at a large size, can still
reach it. After a reset, Lumen Forge can't draw again until it's reloaded:

- an export in progress stops with "Export failed: the graphics driver reset. Reload the app to
  draw again" (or "Video failed: …" for a video);
- the main image and the tiles stop changing, or go blank;
- in Fluid Lab, stirring does nothing.

What to do:

1. Reload Lumen Forge: in a browser, reload the page; in the Windows app, close it and open it
   again. You lose only each forge's undo history and lineage: every forge's look, your saved
   looks and your settings come back. See
   [What Lumen Forge remembers between visits](settings.md#what-lumen-forge-remembers-between-visits).
2. Try the export again at a smaller **Long edge** (or **Size** for a video). Looks with several
   levels of pictures, or many layers, are the heaviest.
3. If it keeps happening, update the graphics driver, and close other programs that use the
   graphics chip heavily, such as games.

## Fluid Lab is missing

There's no Fluid Lab tab (or chip on a phone), Layer Forge is number key **6**, and saved Fluid
Lab looks say "Can't open on this device". Fluid Lab needs the graphics chip to draw in
high-precision color (float render targets), and a few chips can't. Lumen Forge checks when it
opens, and leaves Fluid Lab out if the chip can't, or if the simulation fails to start. Everything
else works.

A newer graphics driver, or another browser, may give the chip what Fluid Lab needs; otherwise,
use Fluid Lab on another device. Your Fluid Lab looks stay in the Library, and a Library file
takes them to a device that can open them. See
[If Fluid Lab isn't there](fluid-lab.md#if-fluid-lab-isn-t-there).

## The ring is slow to fill, or the tiles stop moving

Lumen Forge always draws the main image first, and fills in the ring's tiles with the time left
over in each frame, so on a slow device the tiles appear one after another. Some looks make every
tile slower:

- **Layer Forge**: every layer with **Ring can change this layer** ticked gets a different look in
  each tile, so each tile draws its own copy of it. With several ticked, the ring fills slowly;
  untick the layers you aren't exploring (see
  [Ring can change this layer](layer-forge.md#ring-can-change-this-layer)).
- **Fluid Lab**, after a reload, a Format change or a change to a material dial, plays your stir
  again from the start before the tiles settle. A long stir takes longer.

While a look plays, Lumen Forge keeps the main image smooth by letting the tiles drop to fewer
frames a second, or hold still, and by drawing the main image at half its size when even that
isn't enough, so it looks a little soft. Pausing puts everything back. See
[On a slow computer or phone](motion.md#on-a-slow-computer-or-phone).

To help a slow device: make the window smaller, pause while you work, and press **Play** only to
check the motion.

## Lumen Forge freezes for a moment

A short pause, up to a second or two on some computers, can happen in a few places:

- **Adding a layer** in Layer Forge, the first time Lumen Forge draws a stack of that many layers
  since it opened, while it prepares to draw the bigger stack. The layer is added at once; the
  picture follows.
- **Dropping several images** on Layer Forge: they become layers one after another, and can appear
  one at a time, with a pause between them. Nothing is lost: each image that can be used becomes a
  layer. See [Dropping image files](layer-forge.md#dropping-image-files).
- **Opening a forge, or pressing Play, for the first time** since Lumen Forge opened, while it
  prepares that forge's drawing.

## A Layer Forge picture is all black

Multiply, Overlay, Soft light and Color all mix a layer with what's below it, and over a black
background there's nothing to mix with but black. So when every layer that shows uses one of
those modes and the **Background** is black (as it is at first), the picture comes out black, or
nearly, unless a layer's **Job** is Recolor. This can happen after you remove the bottom layer,
since every layer after the first comes in on Soft light, or when the ring switches a Blend. A
ring tile can come out black the same way.

- Set the bottom layer's **Blend** to Normal, Screen or Add (see [Blend](layer-forge.md#blend)), or
- pick a lighter **Background** (see [The background](layer-forge.md#the-background)).

## An export fails for lack of memory

An export draws every picture and layer inside the look at the export's full size, all at once,
so a large export of a deep look needs a lot of graphics memory.

- **"Layers are drawn at *N* px to fit in GPU memory"** shows in the Export popover before you
  start: Lumen Forge allows one export about 1 GB, and draws the outermost pictures or layers a
  little smaller to fit. The export still works; only those pictures are a little softer. See
  [Very large layer stacks](export-images.md#very-large-layer-stacks).
- **"Export failed: there isn't enough GPU memory for the picture at this size. Try a smaller
  one"** (or "Video failed: …"): the graphics chip had no room even so. Choose a smaller
  **Long edge** (or **Size**).
- **"Export failed: PNG encode failed"**: the browser couldn't make a PNG that big. Choose a
  smaller **Long edge**.
- **"Video failed: This device can't encode video at this size. Try a smaller one."**: neither
  kind of video can be made at that size and frame rate here. Choose a smaller **Size** or a lower
  **Frame rate**. A video that comes out as WebM instead of MP4 has met a milder form of the same
  limit; see [Format: MP4 or GIF](export-video.md#format-mp4-or-gif).
- {badge:phone} **"Couldn't make the image"** or **"Couldn't make the video"**: the phone doesn't
  say why. It may be memory (a phone has less to draw with) or, for a video, the phone's video
  encoder. Close other apps and browser tabs and try again, or try a GIF.

Closing other programs and browser tabs that draw a lot frees graphics memory too.

## It says "Saved", but the file isn't there

{badge:browser} In a browser, Lumen Forge says "Saved *width*×*height*" (or "Exported *N*" for a
Library file) as soon as it hands the file to the browser as a download. A web page can't tell
whether the download then finished, so the message shows even if you cancelled the download, or
the browser's own Save dialog.

1. Open the browser's list of downloads (**Ctrl+J** in Chrome and Edge, **Ctrl+Shift+Y** in Firefox,
   **Option+Command+L** in Safari) to see whether the file arrived, and where.
2. If it isn't there, export it again, and this time let the download finish.

{badge:windows} In the Windows app, the file goes where you chose in Windows' Save dialog, and
closing that dialog says "Cancelled". See [Where the file goes](export-images.md#where-the-file-goes).

## Only one still of a batch downloads

{badge:browser} In browsers that can't write into a folder (Firefox and Safari, for example),
**Export stills…** downloads each still on its own, one after another. Many browsers ask, at the
second download, whether to let the site download several files.

1. When the browser asks, allow it.
2. If you refused, or missed the question, allow automatic downloads for the site in the
   browser's settings (in Firefox, the site's permissions; in Safari, its settings for websites).
3. In the Library, turn on **Not exported** and click **Export stills…** again: the looks already
   downloaded are marked, so only the rest are exported.

The looks are marked exported as each download is handed to the browser, so a download the
browser blocked still counts as exported; see the next section to put them back. See
[Where the stills go](review-stills.md#where-the-stills-go).

## Looks are marked exported, but their stills never arrived

{badge:browser} {badge:phone} Where stills are downloaded rather than written into a folder (Firefox
and Safari, and phones without a share sheet), Lumen Forge can't tell whether the browser kept each
download. It marks every look exported as its download is handed over, so if the browser blocked
some downloads, or you cancelled them, those looks carry the mark (such as "4K PNG") without a
file.

1. Open the browser's list of downloads (**Ctrl+Shift+Y** in Firefox, **Option+Command+L** in Safari)
   to see which stills arrived.
2. In the Library, pick the tab and filters the batch used, with **Not exported** off, so the
   grid shows the batch's looks again.
3. For each look whose still didn't arrive, open its menu (on a phone, press and hold it) and
   choose **Mark as not exported**.
4. Allow the site to download several files (see the section above), turn **Not exported** on, and
   export again (**Export stills…**, or **Share stills** on a phone): only those looks are
   exported.

Or export the whole batch again with **Not exported** off: each look is exported anew and its mark
replaced. See [Mark as not exported](review-stills.md#mark-as-not-exported).

## Export stills asks for the folder again

- {badge:windows} **In the Windows app**, Lumen Forge may write only in a folder you've picked
  since the app opened. So the first batch after each start opens Windows' folder dialog again,
  at the folder you used last: click **Select Folder**. Later batches go straight there until you
  close the app.
- {badge:browser} **In Edge and Chrome**, the browser forgets its permission for the folder after a
  while, for example when it restarts, and asks again at the next batch: allow it. If you refuse,
  or the folder was moved or deleted, the popover says "Can't write to *folder*: choose the folder
  again"; click **Change…** and pick the folder again.

A batch that stops this way keeps the stills it wrote, and marks them; with **Not exported** on,
the next **Export stills…** does the rest. See
[Where the stills go](review-stills.md#where-the-stills-go).

## A phone won't share a batch of stills

{badge:phone} **Share stills** hands its stills to the share sheet in groups of at most 10 files and
about 100 MB, but some phones and some apps take less at once. If a group's button says "Couldn't
share them", or the app you chose takes only some of the files:

1. Tap the group's button again; nothing was marked, so the button stays.
2. If it fails again, tap **Done**, choose a smaller **Long edge** (**2K** or **1K**) and **JPEG**,
   and render the stills again: the files are much smaller.
3. Or narrow the grid (a forge's tab, **Not exported**) so the batch has fewer looks.

A phone keeps the rendered stills in its memory until they're shared, so a big batch of 4K PNGs
may also fail to render ("Couldn't render the stills"); render fewer, or smaller. See
[Sharing stills from a phone](review-stills.md#sharing-stills-from-a-phone).

## Your saved looks aren't there

The Library lives in one browser on one device, or in the Windows app, and each has its own. If
your looks seem to be gone, check that you're in the same place you saved them:

- **another browser**, another browser profile, or another device has a Library of its own;
- **the Windows app and a browser** on the same PC don't share one;
- **a private or incognito window** throws its Library away when it closes;
- **clearing the browser's site data** for the site deletes the Library, along with your images.

To carry looks from one place to another, use the Library's **Export…** and **Import…**; see
[Where your work is kept](storage.md).

## The Library can't keep your looks

- **"Saved looks can't be kept in this browser. Export… keeps a copy."** shows under the Library's
  header where the browser won't let Lumen Forge store anything (some private windows, and some
  web page previews inside other apps). You can still save looks, but they last only until you
  close or reload the page. Click **Export…** before you leave, or use a regular browser window.
  See [Where the Library is kept](library.md#where-the-library-is-kept).
- **"Couldn't save to the Library"** means one change couldn't be stored, most likely because the
  device's storage is full; the change is taken back. Free some space, or delete looks you don't
  need. On a phone, a rename, favorite or delete that can't be stored is taken back without a
  message.
- **"Couldn't keep that image: storage is full"** is the same for an image you bring in.
- **Two tabs or windows** of Lumen Forge don't see each other's Library changes until you reload
  one. Nothing is lost.

## A phone or tablet is in the wrong layout

The layout is never stuck: a button or a setting always switches it.

**In the desktop layout** {badge:phone} {badge:tablet}, tap **Phone layout**, next to the
[[device badge]] at the top left:

![A phone in the desktop layout, with its Phone layout button](shot:phone-desktop)

1. **Phone layout**, beside the badge that says "Phone" (on a tablet, "Tablet").

**In the phone layout**, tap **⋯** (More), scroll to **Settings**, tap **Layout** and choose
**Desktop** for the desktop layout, or **Automatic** to let Lumen Forge decide: the phone layout on
a phone, the desktop layout on a tablet.

A large phone, 600 pixels or more on its shorter side, counts as a tablet and opens in the desktop
layout; tap **Phone layout** to change that. A computer always shows the desktop layout, even with
a touch screen, and has no **Phone layout** button. See
[Switching layouts](phone.md#switching-layouts).

## The keyboard shortcuts don't work

The keys work only in the desktop layout, and step aside while the Library drawer or gallery is
open (apart from **L** and **Esc**), or while a text box or list has the [[keyboard focus]]. Click
an empty part of the screen, such as the dark space beside the ring, and try again. See
[When the shortcuts don't work](shortcuts.md#when-the-shortcuts-don-t-work).

## Play does nothing

Nothing in the look moves yet: every Motion dial is at 0. Lumen Forge says so ("Nothing moves yet:
turn up a Motion dial, or right-click and Animate"; on a phone, "…or Animate from More"). Turn up
one of the forge's Motion dials, or hand the look to Animation Forge with **Animate**. See
[Play on a look that doesn't move](motion.md#play-on-a-look-that-doesn-t-move).

A stirred Fluid Lab look also holds still while it plays: playing never moves the fluid.

## A picture says "Image missing"

A look that uses one of your images shows a dim gray checkerboard and "Image missing" when the
image isn't kept on this device: the look came from another device without its image, or the
browser's site data was cleared. Replace the image (Texture Forge's **Replace with image…**, or a
layer's **Replace…**). See [Where images are kept](images.md#where-images-are-kept).

## Windows won't run the installer

On some PCs, Windows may show "Windows protected your PC". If it does, click **More info**, then
**Run anyway**: the installers aren't signed with a publisher certificate, so Windows may not know
them yet. If the PC lacks Microsoft Edge WebView2, the installer downloads it, so stay online while
you install.
See [The Windows app](install.md#the-windows-app).

## Related

- [Messages](messages.md)
- [Where your work is kept](storage.md)
- [Welcome to Lumen Forge](welcome.md)
- [Exporting pictures](export-images.md)
- [Motion](motion.md)
- [Lumen Forge on a phone](phone.md)
- [Glossary](glossary.md)
