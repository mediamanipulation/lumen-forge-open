# Reviewing and exporting stills

Once your [[Library]] holds dozens of looks, two questions come up: which of them are worth
keeping, and which have you already turned into pictures? Lumen Forge helps with both. You can
mark each saved look **Keep** or **Reject**, look through them full screen to decide, and then
export a whole [[batch]] of [[still|stills]] (picture files of your looks) at once, straight into a
folder. On a phone, you share them instead.

This chapter covers the marks on a look, the Library's filter row, the full-screen viewer, Export
stills on the desktop, and Share stills on a phone. The Library itself is in
[The Library](library.md), and exporting one picture at a time in
[Exporting pictures](export-images.md).

## Marks on a look

Every saved look carries two marks of its own, besides its favorite star:

- **Its [[verdict]]**: **Keep**, **Reject**, or none yet. A look with no verdict is
  [[to review]]. Every look starts that way, including the ones you saved before this version of
  Lumen Forge.
- **Its [[exported mark]]**: whether a still of it has been made, and at what size and in which
  file type. Lumen Forge sets it whenever it writes a still of a saved look: in a batch, when you
  export the look on its own from the Library or the viewer, or when a phone shares it. Exporting
  the main image or a ring tile doesn't set it, because they aren't saved looks.

The marks are separate from ★ favorites: a look can be a favorite and rejected, or kept and not a
favorite.

### What the cards show

![Six looks in the Library drawer: two kept, one rejected, one exported, and the pointer on a kept look](shot:stills-grid)

1. **The verdict chips**: **To review**, **✓ Kept** and **✕ Rejected**, each with its count (see
   [The filter row](#the-filter-row)).
2. **Not exported**, with its count.
3. **Review** and **Export stills…**.
4. **A kept look**: a green ✓ at the bottom left of its picture, and a green outline.
5. **A rejected look**: a red ✕ there, and its picture dimmed.
6. **The exported mark**: a small label at the bottom right of the picture, such as "4K PNG" (the
   size of the long edge and the file type of the last still made).
7. **✓ and ✕** on the card under the pointer: the lit one is the look's verdict.

A favorite's gold ★ stays at the top left. A look that can't open on this device (see
[Looks that can't open on this device](library.md#looks-that-can-t-open-on-this-device)) shows "Can't
open on this device" along its bottom, with no ✓ or ✕ badge and no exported label; its verdict
still shows as the green outline or the dimming, and you can still mark it.

### Marking a look

:::desktop
**With the mouse:**

1. Point at the card. **✓** (tooltip "Keep (K)") and **✕** ("Reject (X)") appear at the bottom
   left of its picture, in place of the badge and the label.
2. Click **✓** to keep the look, or **✕** to reject it.

The button of the verdict the look has is lit. Click the lit one again to clear the verdict, so the
look is to review again.

{badge:tablet} On a touch screen (a tablet in the desktop layout), **✓** and **✕** show on every
card all the time, as the card's other buttons do. They then cover the badge and the exported
label: the lit button, the outline and the dimming show the verdict, and the **Not exported** chip
finds the looks without a still.

**With the keyboard:** give a card the keyboard focus (press **Tab** until one is outlined), then
press **K** to keep it, **X** to reject it, or **U** to clear its verdict.

**From its menu:** right-click the card, or click its **⋯**. The menu starts with **View full
screen**, then **Keep**, **Reject** and **Clear verdict**, and, on a look that has been exported,
**Mark as not exported**. The look's verdict has a ✓ at the right end of its item.
:::

:::phone
1. Press and hold the card. Its list of actions opens.
2. Tap **✓ Keep**, **✕ Reject** or **Clear verdict**. The look's verdict has a ✓ at the right end
   of its item.

The list starts with **View full screen**, then those three, and, on a look that has been
exported, **Mark as not exported**. The rest of the list is as before (see
[A look's actions on a phone](library.md#a-look-s-actions-on-a-phone)).
:::

### Mark as not exported

The exported mark describes files on this device. If you delete the stills of a look, or want to
make them again, choose **Mark as not exported** in its menu (on a phone, its list of actions).
The label goes, and the look counts under **Not exported** again. Exporting it again sets a new
mark. Library files don't carry the exported mark (see
[What a Library file holds](library.md#what-a-library-file-holds)), so looks you import count as
not exported.

## The filter row

Under the Library's tabs, in the drawer, the gallery and the phone's Library sheet, a row of chips
narrows down what the grid shows:

- **To review**, **✓ Kept** and **✕ Rejected** show only the looks with that verdict (or with
  none, for **To review**). One of the three can be on at a time: pressing another switches to it,
  and pressing the lit one turns it off, so the grid shows every verdict again.
- **Not exported** shows only the looks that have no exported mark. It's on or off by itself, and
  works together with a verdict chip: **✓ Kept** with **Not exported** shows the kept looks that
  haven't been exported yet.

Each chip's number is how many looks it would show in the tab you're on, with the other filter as
it is. The filters work inside the tab: pick a forge's tab and **To review** to see that forge's
looks to review.

On the desktop, **Review** and **Export stills…** sit at the right end of the row. In a narrow
drawer they move onto a line of their own, still at the right. On a phone, **Review** and **Share
stills** are the last two chips of the row, which scrolls sideways. Both act on exactly the looks
the grid shows. They're grayed out when the grid is empty (pointing at them says "Nothing in the
grid").

Lumen Forge remembers the filters you used last, as it does the tab, and the Library opens with
them next time.

### Working through a queue

With a filter on, a look you mark leaves the grid as soon as it no longer fits the filter. Under
**To review**, that makes the grid a queue: give the first card the keyboard focus and press **K**
or **X**; the card goes, and the focus moves to the card that took its place, so you can carry on
pressing keys. (Clicking ✓ or ✕ marks the look too, but leaves the keyboard focus where it was.)

### When the grid is empty

An empty grid says why:

| Filters | What it says |
|---|---|
| **To review** | "Nothing to review in Fractal Forge" (with the tab's name), or "Nothing to review" in **All** |
| **✓ Kept** | "No kept looks yet" |
| **✓ Kept** and **Not exported** | "No kept looks left to export" |
| **✕ Rejected** | "No rejected looks" |
| **Not exported** alone | "Everything here has been exported" |

With no filter on, the tab's own note shows, as before (see [Tabs](library.md#tabs)).

### Export… follows the filters

The Library's **Export…** button, which writes a [[Library file]], writes the looks the grid
shows. With a filter on, the file holds only those looks: **✓ Kept** on the **All** tab, then
**Export…**, makes a file of your kept looks. With no filter on, it works as before: **All** writes
every look, even ones this version of Lumen Forge can't show. See [Export…](library.md#export).

## The full-screen viewer

The viewer shows a look as large as your screen allows, on black, with nothing else in the way.
It's where you decide the close calls.

### Opening it

- **Review**, in the filter row: the viewer opens on the looks the grid shows, at the card that last
  had the keyboard focus (or the first one). Pointing at **Review** says "Look through these full
  screen".
- **View full screen** in a saved look's menu (on a phone, its list of actions): the viewer opens
  on that look, with the grid's other looks around it to step through.
- **View full screen** in the main image's right-click menu or a ring tile's right-click menu, or
  in **⋯ More › View** on a phone: the viewer shows just that one picture; see
  [One picture full screen](#one-picture-full-screen).

The viewer fills the screen. In the Windows app, the window goes full screen while the viewer is
open, and comes back as it was (maximized or not) when you close it. In a browser, the viewer uses
the browser's full-screen mode where it's allowed, and fills the whole window where it isn't. The picture is drawn afresh in the shape of the [[Format]] you're using, up
to 1,024 pixels on its long side, and enlarged to fill the screen, so on a big screen it's a
little softer than a still exported at full size. A saved look is drawn at its first moment, as
its card and its still show it. While it's being drawn, its card's picture shows, enlarged, so stepping from look to look is
quick.

![The viewer reviewing three looks to review: the second, after K kept the first](shot:stills-viewer)

1. **Where you are**: "2 / 3", then the filters and tab the viewer was opened with, here "To
   review". A look with a verdict shows a green ✓ or a red ✕ before it.
2. **✕** closes the viewer (tooltip "Close (Esc)").
3. **The look's name and its forge.**
4. **✕ Reject** and **✓ Keep** (tooltips "Reject (X)" and "Keep (K)").
5. **⬇** exports this look (tooltip "Export this one"); see [Exporting from the viewer](#exporting-from-the-viewer).
6. **Open** loads the look in its forge (tooltip "Load it in its forge"), and closes the viewer
   and the Library. Like opening it from its card, it's one step for **Undo**.
7. **The strip**: a small picture of each look, the one shown outlined in white. A kept look has a
   green bar under it, a rejected one a red bar. Click one to go to it.
8. **‹** and **›** step to the look before or after.

### The controls fade

After two seconds without the mouse moving, the controls fade away, and the pointer with them,
leaving only the picture:

![The same look with the controls faded](shot:stills-viewer-faded)

Move the mouse and they come back.

### Marking in the viewer

**✓ Keep** (or **K**) keeps the look shown, **✕ Reject** (or **X**) rejects it, and **U** clears
its verdict. A large ✓ or ✕ flashes in the middle of the screen for a moment, and the viewer moves
on to the next look that's still to review, going round to the start if it has to. It skips the
looks you've already decided. When there's none left, "All reviewed" shows beside the look's name,
and the viewer stays on the look you marked.

The viewer's list doesn't change while it's open: it's the looks the grid showed when you opened
it. So, under **To review**, a look you keep stays in the strip (with its green bar), and **←**
takes you back to it. When you close the viewer, the grid catches up.

### Keys in the viewer {badge:windows} {badge:browser}

| Key | What it does |
|---|---|
| **←** **→** | The look before or after |
| **Home**, **End** | The first look, the last look |
| **K** | Keeps the look, then moves on to the next to review |
| **X** | Rejects the look, then moves on to the next to review |
| **U** | Clears the verdict, then moves on to the next to review |
| **Esc** | Closes the viewer |

While the viewer is open, Lumen Forge's other keyboard shortcuts do nothing, so nothing changes
out of sight, and the main image and the ring stop drawing behind it. **Tab** never reaches
the Library or the controls behind the viewer. If the browser leaves full
screen by itself (for example with **F11**), the viewer closes too. See
[Keys in the full-screen viewer](shortcuts.md#keys-in-the-full-screen-viewer).

### Exporting from the viewer

{badge:windows} {badge:browser} **⬇** closes the viewer and the Library and opens the Export
popover aimed at the look, as the card's **⬇** does: pick a **Long edge** and click **Render
PNG**. The PNG sets the look's exported mark. See
[Exporting a picture of a saved look](library.md#exporting-a-picture-of-a-saved-look).

### Looks the viewer can't draw

- **A look that depends on a stir** (a Fluid Lab look, or one that holds one): its stir only plays
  on the main image, so the viewer shows its card's picture with "Open it to see it full size".
  **⬇** is grayed out ("Open it to export: its stir only plays on screen"); **Open** works.
- **A look that can't open on this device**: the viewer shows its card's picture, and **⬇** and
  **Open** are grayed out.

You can still keep or reject both.

### One picture full screen

**View full screen** on the main image or a ring tile shows that one picture, drawn as it is on
screen: moving, if a look is playing. The viewer then has no position, no strip, no **‹** and **›**,
and no **Keep** or **Reject**, since the picture isn't a saved look. Its bottom row holds the
forge's name and two buttons:

- **☆** saves the picture to the Library (tooltip "Save to the Library (S)"). **S** works too.
- **⬇** closes the viewer and opens the Export popover. For the main image, it's the popover as
  **Export** in the top bar opens it, exporting the main image itself. For a ring tile, it's aimed
  at the tile, as the tile's own **⬇** does: the popover says "Exporting this look. The main image
  stays as it is.", and the file's name has `-mutation` in it.

**✕** or **Esc** closes it.

### The viewer on a phone {badge:phone}

The phone's viewer works with your fingers:

- **A tap** on the picture shows or hides the controls. They don't fade by themselves.
- **A swipe** left or right steps to the next or the previous look. Up and down do nothing.
- **✕ Reject**, **✓ Keep**, **Open** and **✕** (close) are buttons, as on the desktop. There's no
  **‹** or **›**.
- **Share**, in place of **⬇**, closes the viewer and makes a PNG of the look, 2,048 pixels on its
  long side, at its first moment, for the share sheet, as **Share image** does (see
  [Sharing a picture from a phone](export-images.md#sharing-a-picture-from-a-phone)). Sharing a
  saved look sets its exported mark.

To see the main image full screen on a phone, open **⋯ More** and tap **View full screen**, in its
**View** section. Some phones' browsers (Safari on an iPhone, for one) don't offer full-screen
mode to web pages: there, the viewer fills the browser's page.

{badge:tablet} On a touch screen in the desktop layout (a tablet, or a computer whose screen takes
touch), the viewer follows what you used last. Opened with a tap, or once you tap the picture, it
works with taps and swipes as on a phone: no **‹** or **›**, bigger buttons, and controls that
don't fade by themselves. Move the mouse and it works as with a mouse again: **‹** and **›** come
back, and the controls fade after two seconds. Its **⬇** stays **⬇** either way and opens the
Export popover, as described above.

## Exporting stills {badge:windows} {badge:browser}

A batch exports exactly the looks the grid shows, each as its own still, into a folder you choose.
So the tab and the filters are how you choose the looks.

1. Open the Library (**▦**, **L**, or **Library** in the top bar).
2. Pick a tab and filters so the grid shows the looks you want: for example **✓ Kept** and **Not
   exported**, for the kept looks you haven't exported yet.
3. Click **Export stills…** at the right end of the filter row (tooltip "Export these as stills").
   A popover opens under it.
4. Under **Long edge**, click **1K**, **2K**, **4K** or **8K**.
5. Under **File**, click **PNG** or **JPEG**.
6. Under **Shape**, choose one of the six Formats.
7. Check the **Folder** line. Click **Change…** to choose another folder.
8. Click **Export 2 stills** (it gives the number of stills).

![The Export stills popover, for the two kept looks not yet exported](shot:stills-panel)

1. **"Export 2 stills"** and, under it, the filters and tab in words: here "Kept · Not exported".
   With no filter on, it says "All looks", or the tab's name.
2. **Long edge**: the size of the stills' longer side, from 1,024 to 8,192 pixels.
3. **File**: [[PNG]] keeps every detail; [[JPEG]] makes smaller files, with a little loss you
   rarely see (quality 0.92).
4. **Shape** and the size line under it, "4096 × 4096 px": the stills' shape is one of the six
   Formats (Square, 16:9, 3:2, 4:3, 4:5 and 9:16), whatever Format you're working in. See
   [Format](format.md).
5. **Folder**: the name of the folder the stills go into, and **Change…**; see
   [Where the stills go](#where-the-stills-go).
6. **Export 2 stills** starts the batch.

The popover first shows the Format you're using as the **Shape**, then remembers your choices of
**Long edge**, **File** and **Shape** between visits. It closes when you press **Esc**, click
outside it, or click **Export stills…** again.

Looks that can't be exported from the Library are left out of the batch and counted on the button:
"Export 11 stills · 1 can't be exported here". They are looks that depend on a Fluid Lab stir (open
one, then export the main image) and looks of a forge this device can't run. When nothing in the
grid can be exported, the button is grayed out ("Nothing here can be exported").

Each look is drawn at its first moment, as its card shows it, at the full size you chose. Pictures
and images inside it are drawn at full size too, as in a single export (see
[Very large layer stacks](export-images.md#very-large-layer-stacks)).

### While it runs

The popover closes, and the progress shows in the filter row:

![A batch of two, held while the first still is written](shot:stills-progress)

1. **The look being exported**: its card's picture.
2. **How far it's got**: "Exporting 1 of 2 · Signal Rain 1", and the time left, such as "2 s left"
   (or "3 min left"), once there's enough to go on.
3. **Cancel** stops the batch.

Meanwhile you can browse the Library, mark looks and review them: the batch exports the looks the
grid showed when you clicked, whatever you do afterward. Closing the Library or opening a look
doesn't stop it; the drawer and the gallery show the progress again when you open them. A look you
delete before its turn is skipped.

Each look is marked exported as its file is written. So if you cancel, or something goes wrong
partway, the looks already written are marked, and with **Not exported** on, **Export stills…**
does just the rest.

Only one export runs at a time. While a batch runs, **Export stills…** is grayed out ("A batch of
stills is running"), and so are the Export popover's **Render PNG** ("Stills are being exported")
and **Render video**. While a single picture or video is being made, **Export stills…** is grayed
out with "Another export is running".

### When it's done

A line under the Library's header says how it went. It stays until you click its **✕** or start
another batch:

| Message | What happened |
|---|---|
| "Saved 12 stills to Lumen stills" | Every still was written, into the folder named. |
| "Saved 11 · 1 skipped: Dusk Fold *reason*" | The others were written; that look couldn't be drawn, for the reason given. Several skipped looks are listed with ";" between them. |
| "Cancelled after 3 of 12" | You clicked **Cancel** after three stills were written. |
| "Can't write to Lumen stills: choose the folder again" | The folder can't be written to any more: it was moved or deleted, or the browser's permission for it was refused. The batch stopped, and the popover opens again with **Change…** ready: pick the folder again. |
| "Stopped after 3 of 12 at Dusk Fold: *reason*" | A file couldn't be written (the disk may be full), or the graphics chip stopped drawing. The batch stopped; the three stills before it were written and marked. |
| "Stopped: *reason*" | Something else went wrong and the batch stopped. The looks written before it are marked. |

See [In the Library](messages.md#in-the-library) in Messages.

### File names

Each still is named after its look: `Prism Bloom 3.png`, or `.jpg` for a JPEG. Names are made safe
for Windows:

- the characters `< > : " / \ | ? *` are left out, and so are dots and spaces at the end;
- names Windows keeps for itself, such as `CON`, `PRN`, `AUX`, `NUL`, `COM1` or `LPT1`, get a `_`
  after them, before any dot: `CON_.png`, and `con_.x.png` for a look named "con.x" (Windows
  keeps `con.x` for itself too);
- a name with nothing left becomes `Untitled`.

A still is never written over another file. If the folder already has a file of that name, or two
looks in the batch have the same name, the next one gets a number: `Prism Bloom 3 (2).png`, then
`(3)`, and so on. To get good file names, rename your looks before you export them (see
[Renaming a look](library.md#renaming-a-look)).

### Where the stills go

Where the stills go depends on where you run Lumen Forge.

{badge:windows} **In the Windows app**, the first batch after you open the app asks for a folder in
Windows' folder dialog. Pick a folder and click **Select Folder**. Clicking **Cancel** starts
nothing. The batch then writes straight into that folder, and later batches go there without
asking until you close the app. The next time you open the app, the first batch asks again,
starting at the same folder:

![Windows' "Select Folder" dialog, opened at the folder "Lumen stills" after the app was reopened, with "Lumen stills" in the Folder box](shot:win-stills-folder)

In the Windows app, the **Folder** line shows the folder's name (point at it to see the whole
path), or "Not chosen yet" before the first batch. **Change…** picks another folder at any
time. Lumen Forge can write only in the folder you picked, not in the folders inside it, and only
until the app closes.

{badge:browser} **In Edge and Chrome**, the first batch opens the browser's folder picker. Pick a
folder; the browser then asks whether to let the site edit files in it: allow it. Lumen Forge
remembers the folder, and the **Folder** line shows its name (or "Not chosen yet").
A later batch, after the browser has been closed, may ask once more for permission. If you refuse
it, the popover says "Can't write to Lumen stills: choose the folder again" and **Change…** has the
keyboard focus: click it and pick the folder again.

{badge:browser} **In other browsers** (Firefox and Safari, for example), there's no folder to
choose: each still is downloaded, one after another, into your downloads folder, and the **Folder**
line says "Your downloads folder". The browser may ask once whether to let the site download
several files: allow it. The browser names duplicates itself, usually with a number. Lumen Forge
can't tell whether a download was cancelled, so the looks are marked exported as each download is
handed over. If the browser blocked some of the downloads, those looks are marked all the same:
choose **Mark as not exported** on each of them, or export the batch again; see
[Looks are marked exported, but their stills never arrived](troubleshooting.md#looks-are-marked-exported-but-their-stills-never-arrived).

If a folder can't be used (the picker or the browser gives an error), the popover says "Couldn't
use that folder:" and the reason, and nothing starts. Where the browser can't remember the folder
(in a private window, for example), choosing one with **Change…** shows "This browser can't remember
the folder: the next batch asks for it again" in the popover; the batch still goes into the folder you
picked.

Where Lumen Forge can't save files at all (inside a preview pane), the popover says "This preview
runs in a sandbox that can't save files. Export works in the Windows app or a regular browser tab."
in place of the button. See
[If Export says it can't save files](install.md#if-export-says-it-can-t-save-files).

## Sharing stills from a phone {badge:phone}

A phone can't write into a folder, so it hands stills to the phone's [[share sheet]], from where you
can save them to your photos or send them to a cloud drive (iCloud Drive, Google Drive, Dropbox,
OneDrive) or another app. Phones open the share sheet only straight from a tap, so it takes two
steps: render the stills, then share them.

![The Library sheet with three kept looks and one rejected, the chip row scrolled to its end](shot:stills-phone-chips)

1. **The chips**: **To review**, **✓ Kept**, **✕ Rejected** and **Not exported**, scrolled here to
   show the end of the row.
2. **Review** opens the viewer on the looks the grid shows.
3. **Share stills** shares them.
4. **A kept look**: the green ✓ and outline.
5. **A rejected look**: the red ✕, dimmed.

To share stills:

1. Tap **▦** (Library) in the bottom bar.
2. Pick a tab and filters so the grid shows the looks you want.
3. Swipe the chip row to its end and tap **Share stills**. The Share stills sheet opens: "Renders
   them here first, then hands them to the share sheet."
4. Under **Long edge**, tap **1K**, **2K** or **4K**. Phones don't offer 8K: a picture that big is
   more than a phone's memory can draw. (On a tablet that chose 8K in the desktop layout, the phone
   layout starts at 4K.)
5. Under **File**, tap **PNG** or **JPEG**.
6. Under **Shape**, choose a Format. The size line shows the stills' size.
7. Tap **Render 12 stills** (it gives the number). The message "Rendering 3 of 12 · Gradient Lab 4"
   counts through them, with **Cancel**.
8. When they're ready, the sheet says "Share 12 stills". Tap **Share 12 stills**, and choose where
   they go in the share sheet.

![Twelve stills rendered, ready to share in two groups](shot:stills-phone-share)

1. **Share 1–10** shares the first ten stills.
2. **Share 11–12** shares the last two.
3. **Done** closes the sheet.

A large batch is shared in groups, so each share stays small enough for the share sheet: at most
10 files, and about 100 MB, in a group. Each group gets its own button; tap them in turn. A batch
that fits in one group has a single button, **Share 12 stills**. When the last group has been
shared, the message says "Shared 12 stills" and the sheet closes. **Done** closes it sooner, and
the stills not yet shared are let go.

- **The marks**: the looks in a group are marked exported once its share has gone through. If you
  close the share sheet without choosing, nothing is marked and the group's button stays, so you
  can try again.
- **The choices**: the phone starts at 2K JPEG in the Format you're using, and remembers your
  choices between visits.
- **What's left out**: looks that can't be exported here are counted on the button, as on the
  desktop: "Render 11 stills · 1 can't be exported here".
- **Cancel** stops the rendering ("Cancelled after 3 of 12"); the stills already rendered are
  still offered for sharing. **Closing the sheet** while the stills are being rendered stops them
  too, and then nothing is offered, downloaded or marked.
- **Without a share sheet**: where the browser can't share files, the stills are downloaded one by
  one instead, and the message says "Saved 12 stills".

The phone keeps the rendered stills in its memory until you've shared them. For a big batch, pick
**2K** and **JPEG**, which take far less room than 4K PNGs.

## Tips

- **Review in a queue.** Turn on **To review**, give the first card the keyboard focus, and press
  **K** or **X** for each look; the grid moves on by itself. For a closer look, press **Review**
  and do the same full screen.
- **Export what's left.** Keep **✓ Kept** and **Not exported** on: each **Export stills…** then
  exports just the looks you've kept since the last batch.
- **Try a small batch first.** Export two or three looks at 1K to check the shape and the file
  type, then the rest at full size. Rejected looks you export by mistake can be deleted, and
  **Mark as not exported** puts them back in the queue.
- **8K takes time.** Each 8K still is drawn in tiles and can take a few seconds to make and write,
  so a long batch at 8K runs for minutes. You can carry on working in the Library meanwhile.
- **Name before you export.** File names come from the looks' names.

## Related

- [The Library](library.md)
- [Exporting pictures](export-images.md)
- [Lumen Forge on a phone](phone.md)
- [Keyboard shortcuts and gestures](shortcuts.md)
- [Messages](messages.md)
- [Where your work is kept](storage.md)
- [Glossary](glossary.md)
