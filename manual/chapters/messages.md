# Messages

Every message Lumen Forge can show, word for word, grouped by where it appears, with when it shows
and what to do about it. Where a message holds a name or a number that changes, this chapter puts
a word in *italics* in its place: "Saved *width*×*height*" stands for "Saved 4096×4096", for
example. Each row links to the chapter that explains it in full.

## How messages appear

Messages show up in four ways:

- **A message box** {badge:windows} {badge:browser}: a small box at the bottom center of the
  screen, in the desktop layout. It clears itself after 4 seconds.
- **A message pill** {badge:phone}: a small pill above the phone's bottom bar. Most clear
  themselves after about 2 seconds; a few stay longer, as their rows say. Some carry a button
  after a dot, such as **Rename** in "Saved · Rename": tap it while the message shows.
- **A note in place**: a line of text inside a section of the inspector, the Export popover or the
  Library, which stays as long as it's true.
- **A reason on a grayed-out item**: a menu item or button that can't be used is grayed out, and
  pointing at it shows a [[tooltip]] saying why. On a touch screen there's no pointer to rest on
  an item, so these reasons don't show.

![A message in the desktop layout, at the bottom center of the screen](shot:motion-nothing)

![A message on a phone, above the bottom bar, with its Rename button](shot:first-save-phone)

## When Lumen Forge can't start

| Message | When | What to do |
|---|---|---|
| "Lumen Forge needs WebGL 2", then the reason (usually "WebGL2 is not available on this machine."), then "Update your graphics driver, or check that hardware acceleration is enabled." | The computer or browser can't draw with WebGL 2, which Lumen Forge needs for every picture. This page takes the place of the whole app. | Update the graphics driver, turn on hardware acceleration (graphics acceleration) in the browser's settings, or try another browser. See [What your computer needs](welcome.md#what-your-computer-needs). |

## On the main image

| Message | When | What to do |
|---|---|---|
| "Nothing moves yet: turn up a Motion dial, or right-click and Animate" | {badge:windows} {badge:browser} You pressed **Play** (or **P**) on a look where nothing moves. The clock starts anyway. Shows for 4 seconds. | Turn up one of the forge's Motion dials, or right-click the main image and choose **Animate**. See [Play on a look that doesn't move](motion.md#play-on-a-look-that-doesn-t-move). |
| "Nothing moves yet: turn up a Motion dial, or Animate from More" | {badge:phone} The same, from **▶** in the bottom bar. Shows for 3 seconds. | The same; **Animate** is in **⋯ More › Motion**. |
| "Stir log full · Clear stir to start over" | Fluid Lab has kept about three minutes of stirring, its limit. New strokes are ignored. It stays on the main image until the stir is cleared. | Save the look if you like it, then click **Clear stir**, or **Undo** back past the limit. See [When the stir log is full](fluid-lab.md#when-the-stir-log-is-full). |
| Each forge's hint, such as "Drag to move the center · scroll to scale" | While the pointer is on the main image, or for 4 seconds when the screen appears in a small window and on a phone. On a touch screen it says "pinch" instead of "scroll". | Nothing: it says what dragging and the wheel do here. Every forge's hint is in [The hint](navigating.md#the-hint). |

## In the inspector and the More sheet

| Message | When | What to do |
|---|---|---|
| "Pick a mutation from the ring; its ancestors collect here." | {badge:windows} {badge:browser} The lineage strip is empty: you haven't adopted a tile or pressed **Randomize** in this forge since Lumen Forge opened. | Click a tile to adopt it. See [The lineage strip](ring.md#the-lineage-strip). |
| "Closest: *material*" | Under Fluid Lab's material buttons, when its dials sit between materials. | Nothing; press a material to set its dials exactly. See [Materials](fluid-lab.md#materials). |
| "Right-click any forge's image to bring it here, or open an image." | Texture Forge's Picture section, when it holds no picture. | Send it a picture, or click **Open image…**. See [The Picture section](pictures.md#the-picture-section). |
| "From *forge or file name*" | Texture Forge's Picture section: where its picture came from. | Nothing. |
| "Image missing" | Texture Forge's Picture section, or a layer's row in Layer Forge: the image isn't kept on this device, so a dim gray checkerboard stands in for it. | Click **Replace with image…** (Texture Forge) or the layer's **Replace…**, and choose an image. See [An image that's missing](pictures.md#an-image-that-s-missing) and [A missing image](layer-forge.md#a-missing-image). |
| "This picture can't be read, so Texture Forge draws without it." | Texture Forge's picture is damaged, or comes from a newer version of Lumen Forge. | Click **Remove picture**, or **Replace with image…**. See [A picture that can't be read](pictures.md#a-picture-that-can-t-be-read). |
| "This picture can't be read." | {badge:phone} The same, in **⋯ More › Picture**. | The same. |
| "Add an image, or any forge's look." | Layer Forge has no layers. | Add one with **+ Add** (on a phone, **Add image** or **Add look…**). See [Adding layers](layer-forge.md#adding-layers). |
| "Hidden: it neither shows nor does its job." | The selected layer is hidden. | Click its eye to show it again. See [Hiding a layer](layer-forge.md#hiding-a-layer). |
| "Can't be read" | In place of a layer's name: the layer's look is damaged, or from a newer version. It draws nothing. | Remove it with **Remove layer**. See [A missing image](layer-forge.md#a-missing-image). |
| "This look can't be read" | Animation Forge's held look is damaged, or from a newer version. | Click **Replace…** and choose a forge's look. See [When the look can't be read](animation-forge.md#when-the-look-can-t-be-read). |

## Why an item is grayed out

Point at a grayed-out item to see one of these:

| Reason | Where | What to do |
|---|---|---|
| "Layer Forge holds 6 layers at most" | **Add to Layer Forge** (in the right-click menu, a saved look's menu and the drop menu), the items of Layer Forge's **+ Add**, the phone's **Add image**. Also a message, when images you drop on Layer Forge fill the stack. | Remove a layer first. See [When a layer can't be added](layer-forge.md#when-a-layer-can-t-be-added). |
| "Only one layer can hold a stir" | **Add to Layer Forge** and **+ Add**, for a Fluid Lab look (or one holding one) when the stack already has one. | Remove the other Fluid Lab layer first. See [When a layer can't be added](layer-forge.md#when-a-layer-can-t-be-added). |
| "A Layer Forge look can't be a layer" | Hardly ever: Lumen Forge doesn't offer a Layer Forge look anywhere you add a layer. | See [When a layer can't be added](layer-forge.md#when-a-layer-can-t-be-added). |
| "Three layers of pictures is the most" | **Warp**, **Relief** and **Blend** under **Open in Texture Forge** or **Send to Texture Forge**, and **Add to Layer Forge**: the look already holds three levels of pictures. | Send or add a look with fewer levels. See [The limit](pictures.md#the-limit). |
| "A Studio Forge look has no dials to animate" | **Animate** in a saved Studio Forge look's menu. | Animate the looks before you add them as clips. See [Elsewhere in Lumen Forge](studio-forge.md#elsewhere-in-lumen-forge). |
| "A Studio Forge look can't be a clip" | **Add to Studio Forge** and the items of Studio Forge's **+ Add clip**, for a Studio Forge look. | A timeline can't go inside a timeline. See [What can't be a clip](studio-forge.md#what-can-t-be-a-clip). |
| "Only one stirred look fits on a timeline" | **Add to Studio Forge** and **+ Add clip**, for a Fluid Lab look (or one holding one) when the timeline already has one with a different stir. | Remove the other stirred clip first. See [What can't be a clip](studio-forge.md#what-can-t-be-a-clip). |
| "This look can't open on this device" | **Add to Layer Forge** and **Animate**, for a look of a forge this device can't run (Fluid Lab, on a device without it). | Use it on a device that can run it. See [Looks that can't open on this device](library.md#looks-that-can-t-open-on-this-device). |
| "Open it to export: its stir only plays on screen" | A saved look's **⬇** and **Export PNG…** (and **Share image** on a phone), and the full-screen viewer's **⬇** (**Share** on a phone), when the look is a Fluid Lab look or holds one, stirred or not. | Open the look, then export the main image. See [Exporting a picture of a saved look](library.md#exporting-a-picture-of-a-saved-look). |
| "Nothing in the grid" | **Review** and **Export stills…** in the Library's filter row, when the grid shows no looks. | Pick another tab, or turn a filter off. See [The filter row](review-stills.md#the-filter-row). |
| "A batch of stills is running" | **Export stills…**, while a batch runs. | Wait for it, or click **Cancel** beside its progress. See [While it runs](review-stills.md#while-it-runs). |
| "Another export is running" | **Export stills…** and the Export stills popover's button, while a single picture or video is being made. | Wait for it to finish. |
| "Nothing here can be exported" | The Export stills popover's button (on a phone, **Render**), when every look in the grid depends on a stir or can't run on this device. | Open such a look and export the main image instead. See [Exporting stills](review-stills.md#exporting-stills). |
| "Stills are being exported" | **Render PNG** in the Export popover, while a batch of stills runs. | Wait for the batch, or cancel it. |
| "This look doesn't move" | {badge:phone} **Share video** and **Share GIF** in **⋯ More › Motion**. | Turn up a Motion dial, or **Animate**. See [A look that moves](export-video.md#a-look-that-moves). |

The phone's grayed-out **Warp**, **Relief** and **Blend** in **⋯ More › Picture**, and the grayed
forges in its **Add look…** list, carry no reason; the rows above say what holds them back.

## In the Export popover {badge:windows} {badge:browser}

| Message | When | What to do |
|---|---|---|
| "Exporting this look. The main image stays as it is." | The popover is aimed at a ring tile or a saved look, shown above it. | Export it, or click **Use main image** to export the main image instead. See [Exporting a tile or a saved look](export-images.md#exporting-a-tile-or-a-saved-look). |
| "Layers are drawn at *N* px to fit in GPU memory" | A very large stack of layers or pictures would need more graphics memory than an export may use, so its layers are drawn smaller. | Nothing, or pick a smaller size to keep every layer at full detail. See [Very large layer stacks](export-images.md#very-large-layer-stacks). |
| "This preview runs in a sandbox that can't save files. Export works in the Windows app or a regular browser tab." | Lumen Forge is running inside another web page that can't hand you files. Both tabs show it in place of their buttons. | Open Lumen Forge in a browser tab of its own, or use the Windows app. See [When Lumen Forge can't save files](export-images.md#when-lumen-forge-can-t-save-files). |

### The Image tab

| Message | When | What to do |
|---|---|---|
| "Encoding PNG…" | The picture is drawn, and the file is being made. | Wait. |
| "Saved *width*×*height*" | Done. In a browser it means the file was handed to the browser as a download: it shows even if you then cancel the download. | Find the file in your downloads, or where you saved it. See [Where the file goes](export-images.md#where-the-file-goes). |
| "Cancelled" | {badge:windows} You closed Windows' Save dialog without saving. | Nothing was written. Click **Render PNG** again. |
| "Export failed: there isn't enough GPU memory for the picture at this size. Try a smaller one" | A picture or layer inside the look didn't fit in the graphics chip's memory. | Pick a smaller **Long edge**. |
| "Export failed: the graphics driver reset. Reload the app to draw again" | Windows restarted the graphics driver during the export. | Reload Lumen Forge (close and reopen the Windows app), then try again, perhaps smaller. |
| "Export failed: PNG encode failed" | The browser couldn't make a PNG that big. | Pick a smaller **Long edge**. |
| "Export failed:" followed by another reason | Something else went wrong, such as a file that couldn't be written. | Try again, saving somewhere else or at a smaller size. |

See [Messages](export-images.md#messages) in Exporting pictures.

### The Video tab

| Message | When | What to do |
|---|---|---|
| "This look doesn't move. Turn up a Motion dial, or Animate it." | In place of the whole tab, on a look where nothing moves. | Turn up a Motion dial, or **Animate** the look. See [A look that moves](export-video.md#a-look-that-moves). |
| "GIFs play at 25 frames a second" | In place of the frame rates, when **GIF** is chosen. | Nothing. |
| "GIFs stop at 20 s, before this loop comes round" | A GIF longer than 20 seconds would be cut short partway through a loop, so it jumps when it starts over. | Choose fewer loops or a shorter **Loop length**. See [GIFs stop at 20 seconds](export-video.md#gifs-stop-at-20-seconds). |
| "GIFs stop at 20 s" | The same, for a look that runs free. | Choose a shorter **Length**. |
| "Frame *i* of *n*", with **Cancel** | While the video renders. | Wait, or click **Cancel**. |
| "Saving…" | The frames are done, and the file is being finished. | Wait. |
| "Saved *width*×*height*" | Done. In a browser it shows even if you cancel the download. | Find the file in your downloads, or where you saved it. |
| "Saved *width*×*height* as WebM" | Done, as a WebM video: this device can't make MP4 at that size. | Nothing; see [Format: MP4 or GIF](export-video.md#format-mp4-or-gif). |
| "Cancelled" | You clicked **Cancel**, or {badge:windows} closed Windows' Save dialog without saving. | Nothing was saved. |
| "Video failed: This device can't encode video at this size. Try a smaller one." | This device can make neither kind of video at that size and frame rate. | Choose a smaller **Size** or a lower **Frame rate**. |
| "Video failed: there isn't enough GPU memory for the picture at this size. Try a smaller one" | A picture or layer inside the look didn't fit in the graphics chip's memory. | Choose a smaller **Size**. |
| "Video failed: the graphics driver reset. Reload the app to draw again" | Windows restarted the graphics driver. | Reload Lumen Forge, then try again. |
| "Video failed:" followed by another reason | Something else went wrong. | Try again, perhaps smaller. |

Each tab's last message stays until your next export there, or until Lumen Forge is closed or
reloaded. See [Messages](export-video.md#messages) in Exporting videos and GIFs.

## In the Library

| Message | When | What to do |
|---|---|---|
| "Saved looks appear here. Save the main image with ☆ or S, or a ring tile with its ★." | The **All** tab, with no saved looks. | Save a look. On a phone, use **☆** in the bottom bar or **Save to Library** in a tile's menu. See [Saving a look](library.md#saving-a-look). |
| "Hover a look and press ☆ to keep it here." | The **★ Favourites** tab, with no favorites. | Point at a card and click its **☆**. On a phone, press and hold a card and tap **Favourite**. See [Favorites](library.md#favorites). |
| "No *forge* looks yet." | A forge's tab, with no looks of that forge. | Save one in that forge. See [Tabs](library.md#tabs). |
| "Saved looks can't be kept in this browser. Export… keeps a copy." | Under the Library's header, when this browser can't store the Library (some private windows, some web page previews inside other apps). Looks saved now last only until you close or reload the page. | Click **Export…** before you leave, or use a regular browser window. See [Where the Library is kept](library.md#where-the-library-is-kept). |
| "Can't open on this device" | Over a card whose forge this device can't run. | Open it on another device; it can still be renamed, made a favorite or deleted. See [Looks that can't open on this device](library.md#looks-that-can-t-open-on-this-device). |
| "Deleted '*name*'", with **Undo** | After you delete a look. On the desktop, a bar under the cards, until 6 seconds pass or you close the Library; on a phone, a message for 6 seconds. | Click **Undo** to bring the look back. See [Deleting a look and Undo](library.md#deleting-a-look-and-undo). |
| "Couldn't save to the Library" | A save, rename, favorite, delete or Undo couldn't be stored (the device's storage may be full), and the change is taken back. On the desktop, as a message box; on a phone, only after **☆** or a tile's **Save to Library**. After **Import…**, on the line under the header: nothing was added. | Free some space on the device, or delete looks you don't need, then try again. See [Saving a look](library.md#saving-a-look). |
| "Imported *N*" | After **Import…**, under the header: *N* looks were added. | See [Import…](library.md#import). |
| "Imported *N* · skipped *M* this version can't open" | After **Import…**: *M* looks were left out, because their forge isn't in this version of Lumen Forge or they're damaged. | Import the file in a newer version of Lumen Forge. |
| "That file isn't a Lumen Forge library" | After **Import…**: the file isn't a Library file, or it's damaged. Nothing was added. | Choose a file Lumen Forge's **Export…** made. |
| "Exported *N*" | After **Export…**, under the header: the file holds *N* looks. In a browser it shows even if you cancel the download. | See [Export…](library.md#export). |
| "Exported *N* · includes *K* images · *X* MB" | The same, when the looks use images of your own: the file carries them ("1 image" for one). | Nothing. |

The lines under the header stay until you close the Library.

## Reviewing and exporting stills

These are about the Library's marks, the full-screen viewer and batches of stills; see
[Reviewing and exporting stills](review-stills.md).

### In the Library's grid and the viewer

| Message | When | What to do |
|---|---|---|
| "Nothing to review in *tab*", or "Nothing to review" | The grid is empty under **To review**: every look in the tab (named, unless it's **All**) has a verdict. | Nothing left to decide. Turn **To review** off to see them all. See [When the grid is empty](review-stills.md#when-the-grid-is-empty). |
| "No kept looks yet" | The grid is empty under **✓ Kept**. | Keep some looks first. |
| "No kept looks left to export" | The grid is empty under **✓ Kept** and **Not exported**: every kept look has been exported. | Nothing; keep more looks, or turn **Not exported** off. |
| "No rejected looks" | The grid is empty under **✕ Rejected**. | Nothing. |
| "Everything here has been exported" | The grid is empty under **Not exported** alone. | Nothing; **Mark as not exported** puts a look back. |
| "All reviewed" | In the full-screen viewer, beside the look's name, after a mark left no look in its list to review. | Close the viewer, or step back to change a mark. See [Marking in the viewer](review-stills.md#marking-in-the-viewer). |
| "Open it to see it full size" | In the full-screen viewer, over a saved look that depends on a stir: its card's picture is shown instead. | Click **Open** to see it on the main image. See [Looks the viewer can't draw](review-stills.md#looks-the-viewer-can-t-draw). |

### Exporting stills {badge:windows} {badge:browser}

| Message | When | What to do |
|---|---|---|
| "Export *N* stills", "Export 1 still" | The Export stills popover's title and button: how many looks the batch will export. | Click the button to start. |
| "Export *N* stills · *K* can't be exported here" | The button, when *K* looks in the grid depend on a stir or can't run on this device: they're left out. | Nothing, or open those looks and export them one at a time. |
| "Not chosen yet" | The popover's **Folder** line, before you've picked a folder (in the Windows app, or in Edge and Chrome). | The first batch asks for one; or click **Change…**. |
| "Your downloads folder" | The **Folder** line, in a browser that can't write into folders: each still is downloaded. | Nothing. See [Where the stills go](review-stills.md#where-the-stills-go). |
| "Couldn't use that folder: *reason*" | In the popover, when the folder picker (or the browser's permission for a remembered folder) fails with an error. Nothing starts. | Click **Change…** and pick a folder again, perhaps another one. See [Where the stills go](review-stills.md#where-the-stills-go). |
| "This browser can't remember the folder: the next batch asks for it again" | In the popover, after you pick a folder with **Change…** in a browser that can't keep it (a private window, for example). The batch still goes into it. | Nothing; pick it again next time. |
| "Can't write to *folder*: choose the folder again" | In the popover, when the browser's permission for the remembered folder was refused; or under the Library's header, when a batch stopped because the folder was moved, deleted or refused. | Click **Change…** (it has the keyboard focus) and pick the folder again. |
| "Exporting *i* of *n* · *name* · *N* s left" (or "*N* min left") | In the filter row while a batch runs: the look being exported and the time left, once there's enough to go on. | Wait, carry on in the Library, or click **Cancel**. See [While it runs](review-stills.md#while-it-runs). |
| "Saved *N* stills to *folder*", "Saved 1 still to *folder*" | Under the Library's header: the batch is done. | Click its **✕** to dismiss it. |
| "Saved *N* · *K* skipped: *name* *reason*" | The same, when some looks couldn't be drawn; each is named with the reason, with ";" between them. | Open a skipped look and export it on its own, perhaps smaller. |
| "Cancelled after *N* of *total*" | You clicked **Cancel**. The *N* stills written are kept and marked. | **Export stills…** again with **Not exported** on does the rest. |
| "Stopped after *N* of *total* at *name*: *reason*" | A file couldn't be written (the disk may be full), or the graphics chip stopped drawing. The stills before it are kept and marked. | Free some space, or reload Lumen Forge, then export the rest. |
| "Stopped: *reason*" | Something else went wrong, and the batch stopped. | Try again. |

## Bringing in images

These show as a message box on the desktop, or a message pill on a phone:

| Message | When | What to do |
|---|---|---|
| "Lumen can't read that image" | The file isn't an image your browser can read, or none of the files you dropped is an image. | Try another file, or save the image as PNG or JPEG in another app first. |
| "That image is over 100 MB" | The file is bigger than 100 MB. | Make a smaller copy of it first. |
| "Couldn't keep that image: storage is full" | The device's storage for Lumen Forge has no room left. | Free some space, or delete saved looks you don't need. |
| "Images won't be kept after you close Lumen" | The first image you bring in where the browser can't keep anything. Shown once. | The image works until you close Lumen Forge; use a regular browser window to keep images. |
| "Layer Forge holds 6 layers at most" | Images you dropped on Layer Forge filled the stack; the ones after are left out. | Remove a layer first. |

See [Messages](images.md#messages) in Your own images.

## On a phone {badge:phone}

These are the phone's own, in the message pill unless the row says otherwise. "Couldn't save to
the Library", "Nothing moves yet…" and "Deleted '*name*'" are in the sections above.

| Message | When | What to do |
|---|---|---|
| "Saved · **Rename**" | After **☆** in the bottom bar, or **Save to Library** in a tile's menu. Shows for 4 seconds. | Tap **Rename** to name the look. See [The bottom bar](phone.md#the-bottom-bar). |
| "Preparing image…" | While a picture to share is drawn. Stays until it's ready. | Wait. |
| "Image ready", with **Share image** and **✕** | A bar in place of the message: the picture is ready. | Tap **Share image** to open the phone's [[share sheet]], or **✕** to drop it. See [Sharing a picture from a phone](export-images.md#sharing-a-picture-from-a-phone). |
| "Image saved" | This browser can't share files, so the picture was downloaded instead. | Find it in your downloads. |
| "Couldn't make the image" | The picture couldn't be drawn. | Try again. |
| "Couldn't share it" | After **Share image**, **Share video** or **Share GIF**: the share sheet couldn't take the file, and downloading it instead failed too. | Try again. |
| "Making video…", then "Making video… *N*%", with **Cancel** | While a video or GIF is made. Stays until it's done. | Wait, or tap **Cancel**. See [Sharing a video or GIF from a phone](export-video.md#sharing-a-video-or-gif-from-a-phone). |
| "Video ready" or "GIF ready", with **Share video** or **Share GIF** and **✕** | A bar in place of the message: the video or GIF is ready. | Tap **Share video** (or **Share GIF**), or **✕** to drop it. |
| "Video saved", "GIF saved" | This browser can't share that file, so it was downloaded instead. | Find it in your downloads. |
| "Cancelled" | You tapped **Cancel** while a video or GIF was made. | Nothing was made. |
| "Couldn't make the video" | The video or GIF couldn't be made. | Try again, or try a GIF. |
| "Pull for new mutations", then "Release for new mutations" | At the top of the tiles while you pull down on them. | Let go after it says "Release" to grow a fresh ring. See [Pulling for a fresh ring](ring.md#pulling-for-a-fresh-ring). |
| "Motion access was refused, so shake stays off" | You turned on **Shake to mutate** on an iPhone or iPad, and the request to use the motion sensor was refused. | Turn it on again and allow it, if you want it. See [Shaking the phone](phone.md#shaking-the-phone). |
| "Renders them here first, then hands them to the share sheet." | A note at the top of the Share stills sheet. | Choose the size and file type, then tap **Render**. See [Sharing stills from a phone](review-stills.md#sharing-stills-from-a-phone). |
| "Rendering 1 of *n*…", then "Rendering *i* of *n* · *name*", with **Cancel** | While **Share stills** renders a batch. Stays until it's done. | Wait, or tap **Cancel**. |
| "Share *N* stills", or "Share 1–10", "Share 11–12" and so on | The Share stills sheet, once the stills are rendered: one button for the whole batch, or one per group. | Tap each button in turn to open the share sheet. |
| "Rendered *N* · *K* skipped" | After rendering, when *K* looks couldn't be drawn. Shows for 4 seconds. | Share the rest; open a skipped look to share it on its own. |
| "Cancelled after *N* of *total*" | You tapped **Cancel** while stills were rendered. Shows for 4 seconds. | The *N* rendered can still be shared. |
| "Stopped after *N* of *total* at *name*: *reason*" | Rendering stopped at that look. Shows for 4 seconds. | Share the ones rendered, then try the rest smaller. |
| "Nothing could be rendered", "Couldn't render the stills" | No still could be made. Shows for 4 seconds. | Try a smaller **Long edge**. |
| "Saved *N* stills" | This browser can't share files, so the stills were downloaded one by one. Shows for 4 seconds. | Find them in your downloads. |
| "Shared *N* stills" | The last group has been shared; the sheet closes. Shows for 3 seconds. | Nothing. |
| "Couldn't share them" | The share sheet couldn't take a group of stills. Shows for 3 seconds. | Try again, or render them smaller (**2K**, **JPEG**) so the group is smaller. See [A phone won't share a batch of stills](troubleshooting.md#a-phone-won-t-share-a-batch-of-stills). |

See [Messages](phone.md#messages) in Lumen Forge on a phone.

## When there's no message

A few things happen without a word:

- **In a browser, a cancelled download** still reports "Saved…" (or "Exported…"), because a web
  page can't tell that you cancelled.
- **Closing the phone's share sheet** without sharing says nothing; the file isn't kept. If the
  share sheet can't take the file, Lumen Forge downloads it instead, also without a message.
- **On a phone, a rename, favorite or delete** that can't be stored is quietly taken back, and
  **☆ Save current** in the Library sheet does nothing if the look can't be stored.
- **In the Windows app, closing the Library's Open or Save dialog** says nothing.
- **Pressing S in a window 900 pixels wide or less** saves the look, but with no Library rail on
  screen nothing shows it, apart from the counts on the Library's tabs.
- **A grayed-out item on a touch screen** doesn't say why; see
  [Why an item is grayed out](#why-an-item-is-grayed-out).

## Related

- [A tour of the screen](tour.md)
- [Exporting pictures](export-images.md)
- [Exporting videos and GIFs](export-video.md)
- [The Library](library.md)
- [Lumen Forge on a phone](phone.md)
- [Keyboard shortcuts and gestures](shortcuts.md)
- [Settings](settings.md)
- [Troubleshooting](troubleshooting.md)
- [Glossary](glossary.md)
