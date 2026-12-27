# Exporting pictures

To [[export]] a look is to draw it as a picture file that you can keep, print, post or send. Lumen
Forge makes [[PNG]] pictures, at the size you choose, up to 8,192 pixels across. Because a look is a
recipe rather than a picture, it's drawn afresh at that size, so a big export is as sharp as the
main image, with more detail, not a blown-up copy.

On the desktop, pictures are made in the **Export** popover's **Image** tab. On a phone, the **⬇**
button shares a picture with another app. This chapter covers both. For moving looks, the popover's
**Video** tab makes videos and GIFs: see [Exporting videos and GIFs](export-video.md). To export
many saved looks at once, each as its own picture file, see
[Reviewing and exporting stills](review-stills.md).

## The Export popover {badge:windows} {badge:browser}

**Export** is at the right end of the top bar, just left of **?**. Click it, and the popover hangs
below it, with two tabs: **Image** for a PNG and **Video** for a video or GIF. It opens on the tab
you used last since Lumen Forge opened (the **Image** tab at first).

The popover closes when you:

- press **Esc**;
- click or tap anywhere outside it;
- click **Export** again.

An export that's under way carries on when the popover closes, and its message is waiting when you
open the popover again.

## Exporting a PNG {badge:windows} {badge:browser}

1. Click **Export** in the top bar. The popover opens on its **Image** tab.
2. Under **Long edge**, click a size: **1K**, **2K**, **4K** or **8K**. The line under the sizes
   says what you'll get, such as "4096 × 4096 px · Square".
3. Click **Render PNG**.

While Lumen Forge draws the picture and makes the file, the popover shows how far it has got:

![An 8K PNG of Texture Forge, just after the picture is drawn (the bar is full), while the PNG file is made](shot:export-progress)

1. **Long edge**, here **8K**.
2. **The size line**: the picture's width and height in pixels, and the Format.
3. **The progress bar**, in place of **Render PNG**. It fills as the picture is drawn. Here it is
   full: the drawing is done.
4. **The message**: "Encoding PNG…" once the picture is drawn and Lumen Forge is making the PNG file
   from it.

When it's done, the message says "Saved", with the size, and **Render PNG** is back:

![The popover after a 4K PNG is saved](shot:first-export)

Where the file goes depends on where you run Lumen Forge: see
[Where the file goes](#where-the-file-goes).

### Long edge and the size line

**Long edge** sets the picture's [[long edge|longer side]]; the [[Format]] sets its shape, and so
the other side.
4K is chosen at first. Lumen Forge keeps your choice until it's closed or reloaded.

| Format | 1K | 2K | 4K | 8K |
|---|---|---|---|---|
| Square | 1024 × 1024 | 2048 × 2048 | 4096 × 4096 | 8192 × 8192 |
| 16:9 | 1024 × 576 | 2048 × 1152 | 4096 × 2304 | 8192 × 4608 |
| 3:2 | 1024 × 683 | 2048 × 1365 | 4096 × 2731 | 8192 × 5461 |
| 4:3 | 1024 × 768 | 2048 × 1536 | 4096 × 3072 | 8192 × 6144 |
| 4:5 | 819 × 1024 | 1638 × 2048 | 3277 × 4096 | 6554 × 8192 |
| 9:16 | 576 × 1024 | 1152 × 2048 | 2304 × 4096 | 4608 × 8192 |

The size line under the buttons always shows the size for the Format you're using, followed by the
Format's name: "4096 × 2304 px · 16:9", for example. To change the shape, change the Format in the
top bar (see [Format](format.md#exports)).

Which size to pick:

- **1K** (1,024 pixels): quick, small files, for a look at the result or a message.
- **2K** (2,048 pixels): about right for a phone or computer screen, and for posting online.
- **4K** (4,096 pixels): sharp on large screens, and enough for a photo-quality print about 35 cm
  (14 inches) across.
- **8K** (8,192 pixels): for large prints and close crops. The file can be very big.

### What the picture shows

- **The main image**, exactly as the recipe draws it, at the size you chose. Pictures inside it (in
  Texture Forge) and layers (in Layer Forge) are drawn again at full size too, so nothing in it is
  soft.
- **For a look that moves**, the moment the clock shows when you click **Render PNG**. Pause and
  drag the [[time bar]] to the moment you want first. See
  [Saving and exporting a moving look](motion.md#saving-and-exporting-a-moving-look).
- **For a stirred Fluid Lab look**, the fluid as it is: Lumen Forge waits for it to come to rest
  before drawing. See [Saving and exporting a stirred look](fluid-lab.md#saving-and-exporting-a-stirred-look).
- The picture has no frame, hint or button on it: only the look.

### While it's made

- Lumen Forge draws a big picture in squares of 1,024 pixels, one after another, and the progress
  bar fills as they're done. An 8K picture has 64 of them.
- Then it says "Encoding PNG…" while it packs the pixels into a PNG file. For a big picture this
  takes longer than the drawing. PNG files keep every pixel exactly, so they're large: at 8K, from a
  few megabytes for a smooth look to 80 MB or more for a detailed one.
- There's no Cancel for a PNG: once started, it runs to the end.
- **Render video**, on the **Video** tab, is grayed out until the PNG is done, and **Render PNG**
  is grayed out while a video renders: one export at a time. While a batch of stills is being
  exported from the Library, both are grayed out (pointing at **Render PNG** says "Stills are being
  exported"); see [While it runs](review-stills.md#while-it-runs).
- You can close the popover and keep working; the picture is still saved, and it's of the look as
  it was when you clicked **Render PNG**.

### Messages

| Message | What it means |
|---|---|
| "Encoding PNG…" | The picture is drawn; the file is being made. |
| "Saved 4096×4096" | Done: the file is saved (or, in a browser, handed over as a download). |
| "Cancelled" | {badge:windows} You closed Windows' Save dialog without saving. Nothing was written. |
| "Export failed: there isn't enough GPU memory for the picture at this size. Try a smaller one" | The graphics chip ran out of memory for a picture or layer inside the look. Pick a smaller **Long edge**. |
| "Export failed: the graphics driver reset. Reload the app to draw again" | Windows restarted the graphics driver during the export. Reload Lumen Forge (or close and reopen the Windows app), then try again, perhaps at a smaller size. |
| "Export failed: PNG encode failed" | The browser couldn't make a PNG that big. Pick a smaller **Long edge**. |

The last message stays in the popover until your next export, or until Lumen Forge is closed or
reloaded. If an export keeps failing, see
[An export fails for lack of memory](troubleshooting.md#an-export-fails-for-lack-of-memory) and
[The pictures stop, or an export says the graphics driver reset](troubleshooting.md#the-pictures-stop-or-an-export-says-the-graphics-driver-reset).

## Where the file goes

### In the Windows app {badge:windows}

When the picture is ready, Windows' own Save dialog, "Save As", opens, with the file name filled in
and "PNG image (*.png)" as the type. Choose a folder, change the name if you like, and click
**Save**. Lumen Forge then writes the file and says "Saved" with its size: "Saved 1024×576" for a
1K picture in the 16:9 Format, for example. If you click **Cancel** in the dialog, nothing is
written and the popover says "Cancelled".

![Windows' "Save As" dialog for a 1K PNG of Texture Forge, with the file name filled in and the type "PNG image (*.png)"](shot:win-save)

Lumen Forge can only write the file you pick in that dialog; it can't see the rest of your files.

### In a browser {badge:browser}

The file is downloaded, as any download from a website is: usually straight into your Downloads
folder, or, if your browser is set to ask, through its own Save dialog.

:::note
In a browser, Lumen Forge says "Saved" as soon as it hands the file to the browser. If you then
cancel the download, or the browser's Save dialog, it still says "Saved", because a website can't
tell. Check your downloads if a file seems to be missing.
:::

### File names

Every export is named after its forge and the moment it was made:

`lumen-<forge>-<year>-<month>-<day>-<hours>-<minutes>-<seconds>.png`

For example `lumen-spheroid-forge-2026-11-09-14-05-31.png`. The forges' parts of the name are
`gradient-lab`, `spheroid-forge`, `texture-forge`, `fractal-forge`, `signal-rain`, `fluid-lab`,
`layer-forge` and `animation-forge`.

- **The time is in UTC** (Coordinated Universal Time), not your own clock's time, so it can be
  hours ahead or behind. Names still sort in the order the files were made.
- **A ring tile's export** has `-mutation` after the forge:
  `lumen-gradient-lab-mutation-2026-11-09-14-05-31.png`.
- **A saved look's export** is named after its forge too, not after its name in the Library. (A
  batch of stills is named after the looks instead; see
  [File names](review-stills.md#file-names) in Reviewing and exporting stills.)
- **The main image exported from the full-screen viewer** (its **⬇**) is named as the main image
  is, without `-mutation`; a ring tile's has it. See
  [One picture full screen](review-stills.md#one-picture-full-screen).

### When Lumen Forge can't save files

When Lumen Forge runs inside another web page, such as a preview pane, it may not be allowed to
hand you files. Then the **Image** tab shows "This preview runs in a sandbox that can't save files.
Export works in the Windows app or a regular browser tab." in place of **Render PNG**. See
[If Export says it can't save files](install.md#if-export-says-it-can-t-save-files).

## Exporting a tile or a saved look {badge:windows} {badge:browser}

The popover can export a look other than the main image, without changing the main image:

- **A ring tile**: point at the tile and click its **⬇** (tooltip "Export this mutation…"), or
  right-click the tile and choose **Export PNG…** (see
  [A tile's right-click menu](ring.md#a-tile-s-right-click-menu)).
- **A saved look**: in the Library, point at its card (on a touch screen its buttons are always
  shown) and click **⬇** ("Export PNG"), or choose
  **Export PNG…** from its menu. The Library closes. The full-screen viewer's **⬇** does the same
  for the look it shows (see [Exporting from the viewer](review-stills.md#exporting-from-the-viewer)).

The popover then opens with the look at its top:

![The Export popover aimed at a ring tile](shot:ring-export-tile)

1. **The look being exported**, in the Format's shape.
2. **The note**: "Exporting this look. The main image stays as it is."
3. **Use main image** aims the popover back at the main image. It's grayed out while a PNG renders.

Then export as usual, on the **Image** tab or the **Video** tab. The differences:

- **A tile** is drawn at the moment the clock shows, like the main image; its preview moves while a
  look plays. Its file name has `-mutation` in it.
- **A saved look** is drawn at its first moment, as its Library card shows it, whatever the clock
  says; its preview stays still. Looks that depend on a Fluid Lab stir can't be exported this way:
  open them first (see [Exporting a picture of a saved look](library.md#exporting-a-picture-of-a-saved-look)).
  Once its PNG is saved, the look gets an [[exported mark]]: its card shows a label such as "4K
  PNG", and it no longer shows under the Library's **Not exported** filter (see
  [Marks on a look](review-stills.md#marks-on-a-look)). A video of it doesn't set the mark.

Closing the popover forgets the look: **Export** opens on the main image next time. Switching to
another forge forgets it too.

## Very large layer stacks

An export draws every picture inside a look (Texture Forge's [[picture]], Layer Forge's
[[layer|layers]], and pictures inside those) at the export's full size, and they all have to fit
in the graphics chip's memory at once. Lumen Forge allows them about 1 GB. When a look would need more,
it draws its outermost pictures or layers a little smaller, all by the same amount, and the
**Image** tab says so above **Render PNG**:

![A stack of six layers at 8K: "Layers are drawn at 7059 px to fit in GPU memory"](shot:export-layers-fit)

The number is the long edge the layers are drawn at, instead of the export's own. The picture is
still the full size you chose; only the layers inside it are a little less sharp. The note shows
only at sizes where it applies (here, with six layers, only at 8K), so if you'd rather avoid it,
pick a smaller **Long edge**, or use fewer layers. The **Video** tab shows the same note when a
video's frames need it.

If even that doesn't fit, the export stops with "Export failed: there isn't enough GPU memory for
the picture at this size. Try a smaller one".

## Sharing a picture from a phone {badge:phone}

A phone has no Export popover. Its **⬇** button makes a PNG and hands it to the phone's
[[share sheet]], the panel where you choose an app to send it to or a place to save it.

1. In the bottom bar, tap **⬇** (Share). The message "Preparing image…" shows while Lumen Forge
   draws the picture.
2. When the bar above the buttons says "Image ready", tap **Share image**:

![The Image ready bar with its Share image button](shot:first-share-phone)

3. In the share sheet, choose where the picture goes: your photos, a message, another app.

The phone has to see a fresh tap before it opens the share sheet, and drawing the picture takes
longer than that allows; that's why sharing takes the second tap. Tap **✕** on the "Image ready"
bar to throw the picture away instead. If you close the share sheet without choosing, nothing is
sent and no message shows; tap **⬇** again for another go.

- **The size**: 2,048 pixels on the long side, in the Format's shape. There's no size choice on a
  phone.
- **What it shows**: the main image at the moment the clock shows.
- **A ring tile**: press and hold the tile and tap **Share**.
- **A saved look**: in the Library, press and hold its card and tap **Share image**. It's drawn at
  its first moment, and once it's shared, the look is marked exported. To share many saved looks
  at once, see [Sharing stills from a phone](review-stills.md#sharing-stills-from-a-phone).
- **The file name** is as on the desktop (see [File names](#file-names)), without `-mutation`
  for a tile.
- **One at a time**: while a picture or video is being made, **⬇**, **Share** and the video
  buttons do nothing.
- **Full screen**: the full-screen viewer's **Share** does the same for the look it shows, at its
  first moment (see [The viewer on a phone](review-stills.md#the-viewer-on-a-phone)).

If the phone's browser can't hand files to the share sheet, the picture is downloaded instead and
the message says "Image saved". If the picture can't be made, the message is "Couldn't make the
image"; if it can be neither shared nor saved, "Couldn't share it".

## Tips

- **Try it small first.** A 1K export takes a moment and shows how the look holds up; then make
  the 4K or 8K one.
- **Pick the moment.** For a moving look, pause and drag the time bar to the frame you like, then
  click **Render PNG**.
- **Change the Format before you export**, not after: the shape of the picture comes from it.
- **Export straight from the Library.** A saved look's **⬇** exports it without touching what you're
  working on.
- **Many at once.** For more than a few looks, **Export stills…** in the Library exports them all in
  one go, into a folder; see [Exporting stills](review-stills.md#exporting-stills).

## Related

- [Reviewing and exporting stills](review-stills.md)
- [Exporting videos and GIFs](export-video.md)
- [The Library](library.md)
- [Format](format.md)
- [Your first look in ten minutes](first-look.md)
- [Installing and opening](install.md)
- [Glossary](glossary.md)
