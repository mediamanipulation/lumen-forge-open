# Settings

Lumen Forge has only a handful of [[setting|settings]], all on the phone: how the tiles respond to
your finger, whether the bottom bar has a **Mutate** button, shaking, and which layout to show.
Beyond those, it remembers some of your choices for you: the Format, the Gentle–Wild slider, your
locks, the Library tab you used last, and where you left off in every forge. This chapter lists
every setting, where you change it and how it starts, then what Lumen Forge remembers between
visits and what it forgets.

## The phone's settings {badge:phone}

The settings are near the end of the phone's [[More sheet]]:

1. Tap **⋯** (More) in the bottom bar.
2. Scroll down the sheet to **Settings**, just above **Manual** at its end.
3. Tap a checkbox to turn its setting on or off, or tap **Layout** and choose from its list.

![The Settings section, near the end of the More sheet, with Manual below it](shot:phone-settings)

1. **Swipe pages**.
2. **Pull to refresh**.
3. **Mutate button**.
4. **Shake to mutate**.
5. **Layout**.
6. **Manual**, which isn't a setting: it opens this manual.

| Setting | At first | What it does | See |
|---|---|---|---|
| **Swipe pages** | on | A sideways swipe across the tiles turns the page. Turned off, a sideways drag does nothing; the page dots still turn the pages. | [On the tiles](phone.md#on-the-tiles) |
| **Pull to refresh** | on | Pulling down on the tiles more than 70 pixels and letting go grows a fresh ring. Turned off, pulling does nothing. | [Pulling for a fresh ring](ring.md#pulling-for-a-fresh-ring) |
| **Mutate button** | on | Shows **Mutate** in the bottom bar. Turned off, the bar has six buttons. | [The bottom bar](phone.md#the-bottom-bar) |
| **Shake to mutate** | off | A firm shake grows a fresh ring. On an iPhone or iPad, turning it on should ask your permission to use the motion sensor; if you refuse, it stays off. | [Shaking the phone](phone.md#shaking-the-phone) |
| **Layout** | **Automatic** | Which layout Lumen Forge shows: **Automatic** (the phone layout on a phone, the desktop layout on anything else), **Phone** or **Desktop**. | [Switching layouts](phone.md#switching-layouts) |

A change takes effect at once. Settings aren't [[undo]] steps, aren't part of any look, and don't
travel in Library files: they belong to the device, and to the browser on it.

## Layout on other devices

The desktop layout has no settings screen. What you can change depends on the device:

- {badge:windows} {badge:browser} **On a computer**, Lumen Forge always shows the desktop layout,
  and has nothing to set. Even a computer with a touch screen gets no **Phone layout** button.
- {badge:tablet} **On a tablet**, the desktop layout shows a **Phone layout** button next to the
  [[device badge]]. Tapping it sets **Layout** to **Phone**. To go back to the desktop layout,
  open **More › Settings › Layout** and choose **Automatic** or **Desktop**.
- {badge:phone} **On a phone set to Desktop**, the same **Phone layout** button brings the phone
  layout back. On a phone, **Phone** and **Automatic** look the same.

See [Switching layouts](phone.md#switching-layouts) and
[How Lumen Forge picks its layout](tour.md#how-lumen-forge-picks-its-layout).

## Choices Lumen Forge keeps for you

These aren't on a settings screen; you set them as you work, and Lumen Forge keeps them for you,
some between visits and some only while it's open:

| Choice | Where you change it | At first | Kept | See |
|---|---|---|---|---|
| The [[Format]] | The Format menu in the top bar; **More › Format** on a phone | Square | Between visits | [Choosing the Format](format.md#choosing-the-format) |
| The Gentle–Wild slider ([[strength]]) | The Mutation section; **More › Mutation** on a phone | A little left of the middle | Between visits | [The Gentle–Wild slider](ring.md#the-gentle-wild-slider) |
| Each forge's padlocks (each a [[lock]]): its dials', the colors', **Pattern** and Animation Forge's motion locks | The padlocks | All unlocked | Between visits | [Locks and Randomize](locks-randomize.md) |
| The Library's tab | The Library's tabs | All | Between visits | [Tabs](library.md#tabs) |
| The Library's filters (**To review**, **✓ Kept**, **✕ Rejected**, **Not exported**) | The filter row under the tabs | None on | Between visits | [The filter row](review-stills.md#the-filter-row) |
| **Long edge**, **File** and **Shape** for batches of stills | The Export stills popover; on a phone, the Share stills sheet | 4K, PNG and the Format in use; on a phone 2K, JPEG and the Format in use | Between visits | [Exporting stills](review-stills.md#exporting-stills) |
| The folder for batches of stills | **Change…** in the Export stills popover, or the first batch | None: the first batch asks | Between visits; the Windows app asks again, at the same folder, for the first batch after each start | [Where the stills go](review-stills.md#where-the-stills-go) |
| **Long edge**, in the Export popover's **Image** tab | The Export popover | 4K | Until Lumen Forge is closed or reloaded | [Long edge and the size line](export-images.md#long-edge-and-the-size-line) |
| The Export popover's tab, **Image** or **Video** | The Export popover | Image | Until Lumen Forge is closed or reloaded | [The Export popover](export-images.md#the-export-popover) |
| **Format**, **Size**, **Frame rate** and **Length**, in the **Video** tab | The Export popover | MP4, 1080p (640 for a GIF), 30, 1 loop (or 10 s when the look runs free) | Until Lumen Forge is closed or reloaded | [Your choices are kept](export-video.md#your-choices-are-kept) |

The Library switches its tab to **All** by itself when you save with **☆ Save current**, or tap
**Rename** after saving on a phone, and the new look isn't in the tab you're on; the next visit
then opens on **All** too.

**Loop length** and **Mode**, in every forge's Motion section, look like settings but are dials of
the look: they're kept with it, saved with it, and **Undo** takes them back. See
[Loop length and Mode](motion.md#loop-length-and-mode).

## What Lumen Forge remembers between visits

When you close Lumen Forge and open it again (or reload the page), it opens where you left off.
That's your [[session]]:

- **The forge you were in.**
- **Every forge's current look**: all its dials and colors, and with them Fluid Lab's stir and
  brush size, Texture Forge's picture, Layer Forge's layers, and the look Animation Forge holds,
  with its motions. Fluid Lab plays its stir again from the start to show the fluid as you left it.
- **Every forge's locks.**
- **The Gentle–Wild slider** and **the Format**.

The settings, the Library's tab and filters, and your choices for batches of stills are kept too. Your saved looks and the images you've brought in
are kept separately, until you delete them; see
[Where the Library is kept](library.md#where-the-library-is-kept) and
[Where images are kept](images.md#where-images-are-kept).

Lumen Forge writes the session down a moment after each change (four tenths of a second), so a
change made in the instant before you close it may not be kept. Settings are written at once.

**Not remembered:**

- **The Undo and Redo history** of every forge. See [Undo and redo](undo.md).
- **The lineage strip**: it starts empty. See [The lineage strip](ring.md#the-lineage-strip).
- **The ring**: a fresh one grows around each forge's look, with new tiles. To keep a tile, save
  it.
- **Playing**: Lumen Forge always opens paused, with the clock at its start, even in Animation
  Forge. See [The one clock](motion.md#the-one-clock).
- **The Export popover's choices**: **Long edge**, the tab, and the **Video** tab's choices go back
  to how they start.
- **Which layer is selected** in Layer Forge: the top one is selected again.
- **What was open**: the Library drawer, the gallery, a sheet, a menu, the Export popover or the
  full-screen viewer. On a phone, the tiles open on their first page.
- **A batch of stills that was running**: closing or reloading Lumen Forge stops it. The looks
  already written keep their exported marks, so **Export stills…** with **Not exported** on does
  the rest.

:::tip
To keep a look for good, save it to the Library (**S**, or **☆**). The session holds only the one
current look of each forge, and the next change replaces it.
:::

## When remembered things are lost

- **Each browser, each device and the Windows app** keep their own session, settings and Library.
  Nothing is shared between them; Library files carry looks from one to another (see
  [Library files](library.md#library-files)). The Windows app keeps them in its own data on the
  PC; see [Where your work is kept](storage.md).
- **A stored session that can't be read** (damaged, say) is ignored, and Lumen Forge starts as it
  did the first time: Gradient Lab, every forge's starting look, no locks, the slider where it
  starts, Square. A moment later it writes a fresh session over the damaged one. A single forge's
  look that can't be read goes back to that forge's starting look, and a setting that can't be
  read takes its value at first.

:::careful
Clearing the site's data in your browser's settings puts the settings and the session back as
they were at first, and also deletes your saved looks and images. Export your Library first if
you want to keep them (see [Library files](library.md#library-files) and
[Clearing the data](storage.md#clearing-the-data)).
:::

## Related

- [Lumen Forge on a phone](phone.md)
- [The Library](library.md)
- [Undo and redo](undo.md)
- [Keyboard shortcuts and gestures](shortcuts.md)
- [Messages](messages.md)
- [Where your work is kept](storage.md)
- [Glossary](glossary.md)
