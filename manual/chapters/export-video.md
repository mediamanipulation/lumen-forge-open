# Exporting videos and GIFs

A look that moves can be exported as a video: an [[MP4]] file, which any phone, computer or video
site plays, or a [[GIF]], the small looping animation that messages and web pages show by
themselves. On the desktop, the **Export** popover's **Video** tab makes them; on a phone, **Share
video** and **Share GIF** in the More sheet do.

Like a picture, every frame of a video is drawn afresh at the size you choose, at its own moment,
so the video is as sharp as the look, and no frame is skipped however slowly your computer plays
the look on screen.

## A look that moves

Only a look with [[motion]] can be a video: one with a motion dial above 0, such as Gradient Lab's
**Flow**, or a look from Animation Forge. See [Motion](motion.md) for how to set a look moving.

For a look that doesn't move, the **Video** tab shows only a hint:

![The Video tab on a still look](shot:video-still)

"This look doesn't move. Turn up a Motion dial, or Animate it." On a phone, **Share video** and
**Share GIF** are grayed out instead ("This look doesn't move"). Fluid Lab's stirring doesn't count
as motion: a stir doesn't play with the clock.

## Making a video {badge:windows} {badge:browser}

1. Set the look moving (see above). You don't need to press Play.
2. Click **Export** in the top bar.
3. Click the **Video** tab.
4. Choose the **Format**, **Size**, **Frame rate** and **Length** (or leave them as they are).
5. Click **Render video**.

![The Video tab for a moving Gradient Lab look, as it first opens](shot:video-tab)

1. **Format**: **MP4** for a video, **GIF** for an animated GIF.
2. **Size**: how big the video is.
3. **Frame rate**: how many pictures (frames) make each second.
4. **Length**: how much of the motion the video holds.
5. **The size line**: what you'll get.
6. **Render video** starts making it.

The **Format** row here is the kind of file. The shape of the video comes from the [[Format]] menu
in the top bar, as a picture's does, and its name ends the size line ("Square" here).

### Format: MP4 or GIF

- **MP4** (chosen at first) is a proper video file, in the H.264 kind of video that nearly
  everything plays. It's the one to pick for anything longer than a few seconds, for sharp
  detail, and for video sites.
- **GIF** is an animated picture that plays over and over by itself, in messages, on web pages and
  in chats. It's limited to 256 colors per frame (Lumen Forge adds a fine, even dither so that
  color sweeps don't break into bands), it always plays at 25 frames a second, it stops at 20
  seconds, and it makes much bigger files than an MP4 of the same size.

Where the computer can't make H.264 video at the size and frame rate you chose, Lumen Forge makes
a [[WebM]] video instead (in the VP9 kind of video), and says "as WebM" when it's done. Most
browsers and video players play WebM. This can happen with 4K in the Square, 3:2, 4:3 and 4:5
Formats, which some graphics chips can't encode as H.264.

### Size

The **Size** buttons set the video's longer side. The Format sets its shape:

| Format | MP4 720p | MP4 1080p | MP4 4K | GIF 480 | GIF 640 | GIF 800 |
|---|---|---|---|---|---|---|
| Square | 1280 × 1280 | 1920 × 1920 | 3840 × 3840 | 480 × 480 | 640 × 640 | 800 × 800 |
| 16:9 | 1280 × 720 | 1920 × 1080 | 3840 × 2160 | 480 × 270 | 640 × 360 | 800 × 450 |
| 3:2 | 1280 × 854 | 1920 × 1280 | 3840 × 2560 | 480 × 320 | 640 × 427 | 800 × 533 |
| 4:3 | 1280 × 960 | 1920 × 1440 | 3840 × 2880 | 480 × 360 | 640 × 480 | 800 × 600 |
| 4:5 | 1024 × 1280 | 1536 × 1920 | 3072 × 3840 | 384 × 480 | 512 × 640 | 640 × 800 |
| 9:16 | 720 × 1280 | 1080 × 1920 | 2160 × 3840 | 270 × 480 | 360 × 640 | 450 × 800 |

**1080p** is chosen for MP4 at first, and **640** for GIF. The names 720p, 1080p and 4K are the
usual video sizes for 16:9; in other Formats they set the longer side to the same 1,280, 1,920 or
3,840 pixels. MP4 sizes are always even numbers, as video files need.

### Frame rate

How many frames make each second of video: **24**, **30** (chosen at first) or **60** for MP4. More
frames make smoother motion, larger files and a longer wait. 24 has the feel of cinema; 30 is usual
for online video; 60 suits fast motion.

For a GIF there's no choice, and the row says "GIFs play at 25 frames a second".

### Length

What the **Length** row offers depends on the look's **Mode** (in its Motion section; see
[Loop length and Mode](motion.md#loop-length-and-mode)):

- **In Loop mode**: **1 loop** (chosen at first), **2 loops** or **4 loops**, each as long as the
  look's **Loop length** (8 seconds at first). The video ends just before the loop comes round to
  the start again, so a player set to repeat it shows no jump.
- **Running free**: **10 s** (chosen at first), **30 s** or **60 s**.

A video always starts at the start of the motion, the look as you set it, wherever the time bar is.

For a video longer than these, or one made of several looks, use Studio Forge: its timeline is
one loop of up to 5 minutes. See [Making the video](studio-forge.md#making-the-video).

### The size line

The line under the choices says exactly what **Render video** will make: the size in pixels, the
frame rate, how long it lasts, how many frames that is, and the Format. For example "1920 × 1920 ·
30 fps · 8 s · 240 frames · Square" is a square 1080p video of one 8-second loop.

### GIFs stop at 20 seconds

A GIF longer than 20 seconds is cut short at 20 seconds, and the tab says so. Here, 4 loops of an
8-second look would be 32 seconds:

![GIF chosen, with 4 loops: the GIF stops at 20 seconds](shot:video-gif)

1. The **Frame rate** row's note: "GIFs play at 25 frames a second".
2. The size line: 20 seconds, 500 frames.
3. "GIFs stop at 20 s, before this loop comes round": the GIF ends partway through a loop, so it
   jumps when it starts over. Running free, the note is just "GIFs stop at 20 s".

For a GIF that repeats smoothly, keep its length to whole loops within 20 seconds: shorten the
look's **Loop length**, or choose fewer loops.

### Your choices are kept

The Video tab keeps your **Format**, **Size**, **Frame rate** and **Length** while Lumen Forge is
open, even when you close the popover; they go back to MP4, 1080p, 30 and 1 loop (or 10 s) when
it's closed or reloaded. The MP4 and GIF sizes are kept apart, so switching between MP4 and GIF
keeps each one's size, and so are the loop and seconds lengths.

## While it renders

![A video being made: frame 89 of 1,920](shot:video-progress)

- **The progress bar** fills and **Frame 89 of 1920** counts the frames as they're drawn.
- **Cancel** stops it. Nothing is saved, and the tab says "Cancelled".
- **The choices are grayed out** until it's done or cancelled.
- **Playback pauses** while the video renders, so the screen doesn't compete with it for the
  graphics chip. If the look was playing, it plays again afterwards.
- **You can close the popover** and keep working: the video carries on. Open **Export** again to
  see how far it has got, or to cancel it. The video is of the look as it was when you clicked
  **Render video**, whatever you change meanwhile.
- **One export at a time**: **Render PNG**, on the **Image** tab, is grayed out while a video
  renders, and **Render video** while a PNG does.

**How long it takes.** While Lumen Forge's window is on screen, it draws at most one frame each time
the screen refreshes, usually 60 times a second. So a 240-frame video takes at least 4 seconds, and
60 seconds at 60 frames a second (3,600 frames) at least a minute. Large sizes, detailed looks and
slower graphics chips take longer. GIFs take a little longer again, while each frame is packed.

When the file is finished, the message is "Saving…" while Lumen Forge saves it.

## When it's done

The tab says "Saved", with the size: "Saved 1920×1920", or "Saved 1920×1920 as WebM" if it had to
make a WebM.

- {badge:windows} **In the Windows app**, Windows' Save dialog, "Save As", opens when the file is
  finished ("Saving…"), with the name filled in and the type "MP4 video (*.mp4)", "WebM video
  (*.webm)" or "GIF image (*.gif)". Those type names come from Lumen Forge, which hands the
  dialog "MP4 video", "WebM video" or "GIF image", just as it hands "PNG image" for a picture.
  It's the same dialog a PNG gets (see [Where the file goes](export-images.md#where-the-file-goes)).
  Click **Save**. If you click **Cancel**, the video is thrown away and the tab says "Cancelled".
- {badge:browser} **In a browser**, the file is downloaded. Lumen Forge says "Saved" even if you
  cancel the download, because it can't tell.

![Windows' "Save As" dialog, here for a PNG: for a video, the name ends in .mp4, .webm or .gif and the type says so](shot:win-save)

The file is named like a picture (see [File names](export-images.md#file-names)), ending in `.mp4`,
`.webm` or `.gif`: for example `lumen-gradient-lab-2026-11-09-14-05-31.mp4`. A ring tile's video has
`-mutation` after the forge's name.

### Messages

| Message | What it means |
|---|---|
| "Frame 89 of 1920" | The frames drawn so far, of all of them. |
| "Saving…" | The frames are done; the file is being finished and saved. |
| "Saved 1920×1080" | Done. |
| "Saved 1920×1080 as WebM" | Done, as a WebM video instead of an MP4. |
| "Cancelled" | You pressed **Cancel**, or {badge:windows} closed Windows' Save dialog without saving. Nothing was saved. |
| "Video failed: This device can't encode video at this size. Try a smaller one." | This computer can't make either kind of video at that size and frame rate. Choose a smaller **Size** or a lower **Frame rate**. |
| "Video failed: there isn't enough GPU memory for the picture at this size. Try a smaller one" | A picture or layer inside the look didn't fit in the graphics chip's memory. Choose a smaller **Size**. |
| "Video failed: the graphics driver reset. Reload the app to draw again" | Windows restarted the graphics driver. Reload Lumen Forge (or close and reopen the Windows app) and try again. |

A note "Layers are drawn at N px to fit in GPU memory" can show above **Render video** for a very
large stack of layers, as on the **Image** tab; see
[Very large layer stacks](export-images.md#very-large-layer-stacks). If a video keeps failing, see
[An export fails for lack of memory](troubleshooting.md#an-export-fails-for-lack-of-memory).

### How big the files are

- **MP4** files are made at a set rate of data: about 4 MB for each second of a 16:9 video at
  1080p and 30 frames a second. Larger sizes, square and upright Formats (which have more pixels)
  and higher frame rates use more, up to about 12 MB a second at 4K. A detailed look can come out
  somewhat over its rate. A WebM is made at a lower rate. For example, one 8-second loop of a
  moving Gradient Lab, Square at 1080p and 30 frames a second, made a 36 MB file.
- **GIF** files are big for their size, because every frame has its own colors: the same 8 seconds
  as a 640 × 640 GIF made 35 MB, and even 2 seconds of a detailed Texture Forge look at 480 come to
  about 9 MB.

## Exporting a tile or a saved look as a video

The **Video** tab works on whatever the popover is aimed at: the main image, a ring tile (its
**⬇**), or a saved look (its **⬇** in the Library). The look's preview sits at the top of the
popover, with "Exporting this look. The main image stays as it is."; see
[Exporting a tile or a saved look](export-images.md#exporting-a-tile-or-a-saved-look). Like any
video, it starts at the start of the motion.

## Sharing a video or GIF from a phone {badge:phone}

1. Set the look moving: tap **⋯** (More) and turn up a motion dial in the **Motion** section.
2. Scroll down to the end of the **Motion** section and tap **Share video** (an MP4) or **Share
   GIF**.
3. The More sheet closes, and the message counts up while the video is made:

![Making a video on a phone: "Making video… 16%" with Cancel](shot:video-phone-making)

4. When the bar says "Video ready" (or "GIF ready"), tap **Share video** (or **Share GIF**).
5. In the phone's [[share sheet]], choose where it goes.

The message starts as "Making video…" and then gives the percentage done, "Making video… 16%". Tap
**Cancel** in it to stop: nothing is kept, and the message says "Cancelled". Tap **✕** on the
"ready" bar to throw the finished video away instead of sharing it.

What a phone makes, with no choices:

| | Share video | Share GIF |
|---|---|---|
| Size | 1080p: 1,920 pixels on the long side | 480 pixels on the long side |
| Frame rate | 30 frames a second | 25 frames a second |
| Length | 1 loop in Loop mode, or 10 seconds running free | the same |
| At most | 60 seconds | 20 seconds |

The video is made at half the desktop's rate of data, so the file is smaller. A loop longer than
60 seconds (or 20, for a GIF) is cut short there. It's always a video of the main image: a phone
can't make one of a ring tile or a saved look. Playback pauses while it's made.

If the phone can't make H.264 video, it makes a WebM, still shared with **Share video**. If the
phone's browser can't hand that kind of file to the share sheet, the file is downloaded instead and
the message says "Video saved" (or "GIF saved"). If something goes wrong, the message is "Couldn't
make the video", for a GIF too.

While a video, a GIF or a picture is being made, the share buttons do nothing: wait for it to
finish, or cancel it.

## Tips

- **Loop mode for loops.** Keep the look's **Mode** on Loop and export 1 loop: the video repeats
  without a seam on any player set to repeat.
- **Short GIFs.** For a GIF to send in a message, keep it short and small: a loop of 2 to 5
  seconds (set the look's **Loop length**) at 480.
- **Try a small one first.** 720p at 24 frames a second renders quickly and shows whether the
  motion is right; then make the 1080p or 4K one.
- **Slow it down with Loop length.** A video moves at the speed the look moves on screen. If it's
  too fast, make **Loop length** longer rather than turning the speeds down; see
  [Motion's tips](motion.md#tips).

## Related

- [Motion](motion.md)
- [Exporting pictures](export-images.md)
- [Animation Forge](animation-forge.md)
- [The Library](library.md)
- [Format](format.md)
- [Glossary](glossary.md)
