# Studio Forge

Studio Forge cuts looks together into one video. You put looks on a [[timeline]] as [[clip]]s,
set how long each one shows, choose how each arrives and leaves, and export the whole thing as a
single video of up to 5 minutes. Its tab's tooltip sums it up: "Cut looks together on a timeline".

It's the ninth [[forge]]: the ninth tab in the desktop top bar (key **9**, or **8** on the few
devices without Fluid Lab). {badge:windows} {badge:browser}

Studio Forge is for a computer's screen. The phone layout doesn't have it: there's no Studio chip,
and a Studio Forge look saved in the Library says "Can't open on this device" on a phone.

## What Studio Forge makes

A timeline is a strip of time, read left to right. Each clip is one look, from any other forge or
an image you've brought in, shown for a stretch of that time. While its clip is on screen, a look
that moves plays its own [[motion]]: a clip of a diving Texture Forge look dives for as long as the
clip lasts.

There are five [[track]]s, one above another. A clip on a higher track covers the clips under it,
or mixes with them if you lower its **Opacity** or change its **Blend**.

Studio Forge opens on an example: three moving looks from Gradient Lab, Texture Forge and Spheroid
Forge, 6 seconds each. The second arrives by a Crossfade and the third by a Wipe.

![Studio Forge as it opens, on its example](shot:studio-start)

1. Studio Forge's tab, pressed.
2. The picture at the [[playhead]], with its ▶ button and [[time bar]].
3. The toolbar: **Play**, the time, **+ Add clip**, the editing buttons and the zoom.
4. The ruler. Press it to move the playhead.
5. The five tracks. Track 1 is the bottom one.
6. A clip, with a small picture of its look, its name and its length.
7. The playhead: the amber line at the moment the picture shows.
8. The panel: how many clips there are and how long the timeline is.

Studio Forge has no [[ring]], no **Mutation** section and no **Randomize**: a timeline is edited,
not mutated. Undo and redo work as everywhere else, and every edit is one step.

## Playing

- Press **Play** in the toolbar, the ▶ button on the picture, or **Space**. Press again to pause.
- The timeline [[loop]]s: when the playhead reaches the end of the last clip it starts again.
- Press the ruler, or an empty stretch of a track, to move the playhead there. Drag to scrub.
- **←** and **→** move the playhead a second; with **Shift**, a tenth of a second. **Home** goes to
  the start and **End** to the end.

The dashed line after the last clip marks where the video ends.

## Adding clips

Click **+ Add clip** in the toolbar:

![The + Add clip menu](shot:studio-add)

1. **Current look of**: the look each other forge shows now.
2. **Image**: **Open file…** brings an image in as a clip (see [Images](images.md)).
3. **From the Library**: your saved looks, newest first (the newest 60). Click one to add it.

The menu stays open, so you can add several clips in a row; **Esc** or a click elsewhere closes it.
When any saved looks are marked ✓ Kept (see [Reviewing and batch stills](review-stills.md)), the
menu also has **All ✓ Kept looks**, which adds every kept look as a clip, oldest first, one after
another, until the timeline is full.

A new clip goes at the end of the selected clip's track, or of track 1 when no clip is selected,
and is selected itself. It lasts:

- one loop of a look that loops (at least 2 seconds, at most 20),
- 8 seconds for a look that runs free,
- 5 seconds for a look that doesn't move, or an image.

When it follows another clip, it arrives by a 1-second Crossfade; change that in the panel.

You can also add a look from where it is:

- In any other forge, right-click the [[main image]] and click **Add to Studio Forge**.
- In the [[Library]], right-click a saved look and click **Add to Studio Forge**.

Both take you to Studio Forge with the new clip selected.

### What can't be a clip

An item that can't be added is grayed out, and its tooltip says why:

| Message | What it means |
|---|---|
| "A Studio Forge look can't be a clip" | A timeline can't go inside a timeline. |
| "Three layers of pictures is the most" | The look already holds pictures inside pictures three deep; a clip counts as one more. |
| "Only one stirred look fits on a timeline" | The timeline already has a stirred Fluid Lab look with a different stir. Clips of the same stir are fine. |
| "The timeline holds 5 minutes at most" | The track is full. A clip that would pass 5 minutes is cut short there instead, when at least half a second is left. |
| "The timeline holds 200 clips at most" | Remove a clip first. |

## Editing on the timeline

Click a clip to select it: it gets an amber outline, and the panel shows its settings.

- **Move a clip**: drag it left or right, or up or down onto another track. Its ends snap to the
  ends of other clips, to the playhead and to the start. Clips on one track never overlap: dropped
  onto another clip, yours lands in the nearest gap that fits, and if no gap on that track is long
  enough it stays where it was.
- **Make a clip longer or shorter**: drag its right end. It stops at the next clip on its track,
  and can't be shorter than half a second.
- **Trim the front of a clip**: drag its left end. The clip starts later (or earlier), and what it
  shows at each moment stays the same.
- **Split**, or **B**, cuts the selected clip in two at the playhead. With no clip selected it
  cuts the top clip under the playhead. The two halves play exactly as the clip did, and the second
  is selected.
- **Duplicate**, or **Ctrl+D**, copies the selected clip straight after it where there's room,
  otherwise at the end of its track, otherwise onto the first track with room.
- **Delete**, or the **Delete** key, removes the selected clip.
- **Close gaps** slides the clips of the selected clip's track together so each starts where the
  one before ends, from the start. With no clip selected it does that on every track.
- **A track's dot**, beside its number, switches the track off. Its clips dim, and they aren't
  drawn in the picture or the video until you switch it on again.
- **Esc** deselects.

![The timeline after a split, with the second clip moved up a track](shot:studio-edit)

### Zooming the timeline

**Fit** shows the whole timeline. **+** shows less time, larger, and **−** more; so does turning
the mouse wheel with **Ctrl** held. A plain turn of the wheel scrolls the timeline sideways when
it's wider than the window.

## A clip's settings

Select a clip to see its settings in the panel:

![The panel for the example's second clip](shot:studio-clip)

| Setting | Range | Starts at | What it does |
|---|---|---|---|
| [Name](#name) | up to 60 letters | the forge's or the saved look's name | the label on the clip |
| [Starts at](#starts-at-and-length) | 0 to 300 s | the end of its track | where the clip begins |
| [Length](#starts-at-and-length) | 0.5 to 300 s | see [Adding clips](#adding-clips) | how long it shows |
| [Speed](#speed) | 0.25× to 4× | 1.00× | how fast the look moves |
| [Look starts at](#look-starts-at) | any time, in seconds | 0 | where in its own motion the look begins |
| [Opacity](#opacity-and-blend) | 0 to 1 | 1.00 | how much of the clip shows over the tracks below |
| [Blend](#opacity-and-blend) | 8 modes | Normal | how it mixes with the tracks below |
| [Arrives](#arrives-and-leaves) | 9 transitions | Crossfade, or Cut | how the clip comes in |
| [Leaves](#arrives-and-leaves) | 9 transitions | Cut | how the clip goes out |

### Name

The label on the clip in the timeline. It doesn't change the look.

### Starts at and Length

The same as dragging the clip and its right end, typed as numbers. **Starts at** can't put the clip
on top of another: it goes to the nearest place it fits. **Length** stops at the next clip.

### Speed

How fast the look's own motion runs in this clip: 2.00× plays it twice as fast, 0.50× at half
speed. It has no effect on a look that doesn't move.

### Look starts at

The look's own time at the clip's first moment. At 0 the clip begins with the look as you set it.
Raise it to begin part way through the motion: a diving look with **Look starts at** 30 begins 30
seconds into its dive. Trimming the front of a clip changes this for you.

### Opacity and Blend

A clip on track 1 with nothing under it shows over black. A clip on a higher track covers what's
under it; lower **Opacity** to let that show through, or choose a **Blend**: Normal, Multiply,
Screen, Overlay, Soft light, Difference, Add or Color. They're Layer Forge's modes; see
[Blend](layer-forge.md#blend).

### Arrives and Leaves

How the clip comes in over its first moments and goes out over its last. Choose a [[transition]];
then, unless it's Cut, **Arrives for** (or **Leaves for**) sets how long it takes, 0.1 to 5
seconds, and for Wipe and Push **Arrives moving** sets the way: Right, Left, Up or Down.

| Transition | What you see |
|---|---|
| Cut | The clip is simply there, or gone. |
| Crossfade | It fades in over what was showing. |
| Dip to black | The picture fades to black, then the clip fades in from black. |
| Dip to white | The same, through white. |
| Wipe | An edge sweeps across, uncovering the clip. |
| Push | The clip slides in and pushes the one before it out. |
| Zoom | The clip before swells and the new one settles into place. |
| Iris | A circle opens from the middle. |
| Blur | The picture goes soft, and comes back sharp as the new clip. |

![The example's third clip, half way through its Wipe](shot:studio-wipe)

- **Between two clips.** When a clip starts exactly where another ends on its track, its
  **Arrives** is the transition between them: the earlier clip keeps playing underneath until the
  new one has arrived. Snapping makes clips meet exactly.
- **With nothing before it**, a clip arrives over the tracks below, or over black.
- **Leaves** plays to the tracks below, or to black. When the next clip meets this one with an
  arrival of its own, that arrival takes over and the panel says "The next clip's own arrival
  takes over here."
- A clip's two transitions together never last longer than the clip.

An amber wedge at a clip's start, and a green one at its end, show how long its transitions take.

### Changing a clip's look

A clip holds its own copy of its look. Changing or deleting the look in its forge or in the
Library doesn't change the clip. To change it:

1. Select the clip and click **Open in** followed by its forge's name, for example **Open in
   Texture Forge**. The look opens in that forge.
2. Change it there.
3. Go back to Studio Forge, select the clip, and click **Take Texture Forge's look**.

The clip keeps its place, length and transitions.

## Making the video {badge:windows} {badge:browser}

1. Click **Export** in the top bar, then the **Video** tab.
2. Leave **Length** on **1 loop**: one loop is the whole timeline.
3. Choose the **Format**, **Size** and **Frame rate**, and click **Render video**.

Everything else is as in [Exporting videos and GIFs](export-video.md). The shape of the video comes
from the [[Format]] menu in the top bar. A GIF stops at 20 seconds.

**How long and how big.** A 5-minute timeline at 720p and 30 frames a second is 9,000 frames. On
the computer this manual was made on it took about 2½ minutes to render and made a 194 MB file.
Larger sizes take longer and make larger files: at 1080p a video is about 4 MB for each second,
which is over 1 GB for 5 minutes (see
[How big the files are](export-video.md#how-big-the-files-are)). Try a small size first.

The **Image** tab exports the picture at the playhead as a PNG, as for any look.

## Saving a timeline

**S**, or ☆ in the Library rail, saves the whole timeline to the [[Library]] as one look. Its card
shows the timeline's first moment. Opening it brings the timeline back, with every clip.

Studio Forge keeps the timeline you're working on between visits, like every forge's look.

## Elsewhere in Lumen Forge

A Studio Forge look can be sent on: right-click the picture and choose **Add to Layer Forge**, or
**Warp**, **Relief** or **Blend** under **Open in Texture Forge**. There it plays as a moving
picture. It can't be animated in Animation Forge, as a timeline has no dials to move: Studio
Forge's menu has no **Animate**, and in the Library a saved Studio Forge look's **Animate** is
grayed out ("A Studio Forge look has no dials to animate").

## Tips

- **A longer dive.** Texture Forge's **Dive** in **Runs free** mode dives for as long as its clip
  lasts: add the look and drag the clip's end out to 5 minutes.
- **A slideshow.** Mark the looks you like ✓ Kept in the Library, then **+ Add clip** and **All ✓
  Kept looks**.
- **A glow over everything.** Put a soft, bright look on track 5, set its **Blend** to Screen or
  Add and lower its **Opacity**.
- **Fade in and out.** Give the first clip **Arrives**: Dip to black, and the last clip
  **Leaves**: Dip to black.

## Related

- [Motion](motion.md)
- [Exporting videos and GIFs](export-video.md)
- [Animation Forge](animation-forge.md)
- [Layer Forge](layer-forge.md)
- [The Library](library.md)
- [Keyboard shortcuts](shortcuts.md)
