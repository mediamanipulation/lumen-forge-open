# Where your work is kept

Lumen Forge keeps everything on the device you use it on: nothing goes to a server, and there's
no account. This chapter says what it keeps, where each platform keeps it, how to back up your
looks and move them to another device, and what clearing the data loses.

## What Lumen Forge keeps

| What | What it holds | Written | Kept until |
|---|---|---|---|
| Where you left off (the [[session]]) | the forge you were in, every forge's current look and locks, the Gentle–Wild slider and the Format | a moment after each change | the next change replaces it |
| Settings | the phone's five settings; the Library tab and filters you used last; the **Long edge**, **File** and **Shape** of batches of stills; and, in the Windows app, the last folder they went to | at once | you change them |
| The [[Library]] | your saved looks: each one's name, recipe, star, [[verdict]], [[exported mark]] and card picture; and, in Edge and Chrome, the folder for batches of stills | at once, one look at a time | you delete the look |
| Your images | a copy of each image you've brought in | as it comes in | nothing uses it any more (see [When unused images are cleared](images.md#when-unused-images-are-cleared)) |

Lumen Forge doesn't keep the undo history, the lineage, the ring, whether a look was playing, or
the Export popover's choices: they last only until you close or reload it. See
[What Lumen Forge remembers between visits](settings.md#what-lumen-forge-remembers-between-visits).

The pictures, stills, videos and Library files you export are ordinary files, kept wherever you
saved them. They aren't part of Lumen Forge's data, and clearing that data doesn't touch them.

:::tip
The session holds only the one current look of each forge, and your next change replaces it. To
keep a look for good, save it to the Library (**S**, or **☆**).
:::

## Where each platform keeps it

### In the Windows app {badge:windows}

The Windows app keeps all four in its own data folder, in your Windows user account:

`%LOCALAPPDATA%\com.mediamanipulation.lumenforge`

Inside it, the folder `EBWebView` belongs to Microsoft Edge [[WebView2]], the part of Windows the
app draws its window with: WebView2 keeps the app's data there as a browser keeps a website's. So:

- **Each Windows user account** has its own Library, even when the app was installed for everyone
  with the MSI.
- **Edge, the browser, doesn't share it.** Clearing Edge's browsing data doesn't touch the
  Windows app's data, and Lumen Forge in Edge has a Library of its own.
- **The files in that folder are databases**, not files you can open or copy looks out of. To back
  up or move looks, use the Library's **Export…** (see [Backing up your looks](#backing-up-your-looks)).
- **Updating** the app keeps it, as long as you leave "Delete the application data" unticked if
  the old version's uninstaller opens. **Uninstalling** keeps it too, unless you tick that box in
  the setup program's uninstaller. See [Updating](install.md#updating) and
  [Uninstalling](install.md#uninstalling).

### In a browser {badge:browser}

A browser keeps Lumen Forge's data with the website, mediamanipulation.com, in its
[[site data]] (where websites keep cookies, too). So:

- **Each browser keeps its own.** Lumen Forge in Chrome and in Edge, or in two browser profiles,
  or on two computers, has two separate Libraries.
- **A private or incognito window** starts empty and throws everything away when you close it.
  Some won't keep anything even while open: then the Library says "Saved looks can't be kept in
  this browser. Export… keeps a copy." (see
  [Where the Library is kept](library.md#where-the-library-is-kept)).
- **Two tabs** of Lumen Forge keep one Library and one stored session between them. A look saved
  in one shows in the other after a reload. Each tab writes where it left off as you work, so the
  next visit opens where the last change was made, in whichever tab.

The first time you save a look, Lumen Forge asks the browser to keep its data for good, so that the
browser doesn't clear it to make room when the device runs short of space. Some browsers ask you
first whether to allow it: allow it. Others decide by themselves, and may clear a site's data
they think you no longer use.

### On a phone or tablet {badge:phone} {badge:tablet}

Lumen Forge on a phone or tablet is a web page, so it keeps its data in the browser, as above:
each browser on the phone has its own, and so does each device. A phone's browser can be quicker
to clear a site's data than a computer's, when space runs short or when you haven't visited the
site for a while. Export your Library now and then, so that a copy is safe (see
[Backing up your looks](#backing-up-your-looks)).

### The names of the stores

For the curious, or for a browser's developer tools, these are the names Lumen Forge stores under:

| What | Kind of storage | Name |
|---|---|---|
| Where you left off | local storage | `lumen.session` |
| Settings | local storage | `lumen.settings` |
| The Library | an IndexedDB database | `lumen`, store `looks` |
| The folder for batches of stills, in Edge and Chrome | the same database | `lumen`, store `meta`, under `stillsFolder` |
| Your images | an IndexedDB database | `lumen-images`, store `images` |
| The Library of versions before 0.2.0 | local storage | `lumen.presets`, copied into the Library once and left in place |

## Backing up your looks

A Library file is the one way to keep a copy of your looks outside Lumen Forge. Make one now and
then, and keep it somewhere safe: another drive, a cloud folder, an email to yourself.

1. Open the Library (**▦**, or **L**).
2. Click the **All** tab, and turn off any filter chip that's lit, so the file holds every look.
3. Click **Export…**.
4. {badge:windows} In the Windows app, choose a folder in Windows' Save dialog and click **Save**.
   {badge:browser} {badge:phone} In a browser, the file is downloaded as `lumen-looks.json`.

The file holds every saved look (with its name, star, verdict and card picture) and, once each, the
images the looks use, so it can be large if you use big images. It holds even the looks this
version can't show. It doesn't hold:

- **the session**: each forge's current look, if you haven't saved it. Save the ones you want
  first;
- your locks, the Format, the settings, or the undo history;
- the exported marks, which describe files on this device: imported looks count as not exported.

See [Library files](library.md#library-files) for the file names of the other tabs and the
message after an export.

## Moving looks to another device

1. On the old device (or browser, or the Windows app), back up as above: **All**, no filter, then
   **Export…**.
2. Take the file across: copy it to a USB stick, put it in a cloud folder, or email it to yourself.
3. On the new one, open the Library and click **Import…**.
4. Pick the file.

The looks are added to the Library, with their names, stars and images, and a line under the
header says how many: "Imported 9", for example. Importing adds and never replaces: a look you
have already comes in as a second copy. See [Import…](library.md#import).

The same steps move looks between the Windows app and a browser on the same PC, since each has
its own Library.

A look whose forge the new device can't run (Fluid Lab, on some devices) comes in all the same: it
shows "Can't open on this device", and opens where its forge runs.

## Clearing the data

There's no button in Lumen Forge that clears everything. You can delete saved looks one at a time
(see [Deleting a look and Undo](library.md#deleting-a-look-and-undo)), and images that nothing
uses any more are cleared by themselves.

To clear everything:

- {badge:browser} {badge:phone} {badge:tablet} **In a browser**, clear the site data for
  mediamanipulation.com in the browser's settings, or clear your browsing data with "cookies and
  other site data" ticked. Clearing only the cache ("cached images and files") or the history
  leaves Lumen Forge's data alone.
- {badge:windows} **In the Windows app**, uninstall it with the setup program's uninstaller and
  tick "Delete the application data", or, with the app closed, delete the folder
  `%LOCALAPPDATA%\com.mediamanipulation.lumenforge`.

Either way, Lumen Forge then opens as it did the first time:

- **Your saved looks are gone**, with their marks, and so are **your images**. A Library file you
  exported before brings both back, with the verdicts but not the exported marks. Stills you
  exported stay where they were saved.
- **Every forge** is back at its starting look, with no locks, and Lumen Forge opens on Gradient
  Lab, Square, with the Gentle–Wild slider where it starts.
- **The settings** are back as they were at first.

:::careful
Clearing the data can't be undone. Export your Library first (**All**, then **Export…**) if you
might want your looks again: **Import…** brings them back.
:::

## When storage is full

The space a browser gives a website depends on the browser and on the free space on the device.
When it runs out:

- saving, renaming, starring or deleting a look says "Couldn't save to the Library", and the
  change is taken back (on a phone, only a save says so);
- bringing in an image says "Couldn't keep that image: storage is full".

Images take far more room than looks. Delete saved looks you don't need, especially ones that
use big images: an image that no look uses, and that isn't one of the 12 you brought in or
picked last, is deleted the next time Lumen Forge opens (see
[When unused images are cleared](images.md#when-unused-images-are-cleared)). Freeing space on the
device helps too.

## Related

- [The Library](library.md)
- [Your own images](images.md)
- [Settings](settings.md)
- [Installing and opening](install.md)
- [Troubleshooting](troubleshooting.md)
- [Glossary](glossary.md)
