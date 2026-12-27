# Keyboard shortcuts and gestures

Every key Lumen Forge answers, and every click, drag, pinch, swipe and shake it understands, in
one place. Each row links to the chapter that explains it in full. The keys come first, then the
mouse and touch screen in the desktop layout, then the phone.

A [[keyboard shortcut]] is a key that does something at once, without a click: **Space** grows a
fresh ring, for example. Lumen Forge's shortcuts are single keys pressed on their own, apart from
the undo keys: "**Ctrl+Z**" means hold down **Ctrl**, press **Z**, then let go of both. On a Mac,
**⌘** works in place of **Ctrl**.

## Desktop shortcuts {badge:windows} {badge:browser}

| Key | What it does | See |
|---|---|---|
| **Space** | Grows a fresh ring around the same main image, as **Mutate again** does. In Studio Forge it plays and pauses instead | [Mutate again](ring.md#mutate-again) |
| **R** | **Randomize**: starts over with a random look, keeping the dials you've locked | [Randomize](locks-randomize.md#randomize) |
| **S** | Saves the main image to the Library | [Saving a look](library.md#saving-a-look) |
| **P** | **Play** or **Pause**. On a look where nothing moves, the clock starts anyway and a message says how to make the look move | [Playing and pausing](motion.md#playing-and-pausing) |
| **L** | Opens or closes the Library drawer. In a window 900 pixels wide or less, or while the gallery is open, it opens or closes the gallery instead | [Opening the Library](library.md#opening-the-library) |
| **Esc** | Closes whatever is open: the full-screen viewer, a menu, a popover, the Library | [What Esc closes](#what-esc-closes) |
| **1** to **9**, **0** | Switches forge: **1** Gradient Lab, **2** Spheroid Forge, **3** Texture Forge, **4** Fractal Forge, **5** Signal Rain, **6** Fluid Lab, **7** Layer Forge, **8** Animation Forge, **9** Studio Forge, **0** Alien Forge | [The top bar](tour.md#the-top-bar) |
| **Ctrl+Z** | Undo | [Undo and Redo](undo.md#undo-and-redo) |
| **Ctrl+Y** or **Ctrl+Shift+Z** | Redo | [Undo and Redo](undo.md#undo-and-redo) |

The [[tooltip|tooltips]] of the buttons name their keys: "Grow a fresh ring (Space)" on **Mutate
again**, "Start over with a random look (R)" on **Randomize**, "Save the main image to the Library
(S)" on the rail's **☆**, "Play (P)" and "Pause (P)" on the main image's **▶**, "Library (L)" on
the rail's **▦**, "Undo (Ctrl+Z)" and "Redo (Ctrl+Y)" on the arrows, and each forge tab's tooltip
ends with its number, as in "(1)".

- **Capitals or not**: **Shift** and **Caps Lock** make no difference to the letter keys.
- **The number keys** above the letters work, and so do those on the number pad while **Num Lock**
  is on. They count the forges this device shows: where Fluid Lab can't run (see
  [If Fluid Lab isn't there](fluid-lab.md#if-fluid-lab-isn-t-there)), **6** is Layer Forge, **7**
  Animation Forge, **8** Studio Forge, **9** Alien Forge, and **0** does nothing.
- **The shortcuts act on the forge you're in**: **Ctrl+Z** undoes that forge's last step, and
  **R** randomizes that forge's look.

:::tip
Press the letters on their own. With **Ctrl** held they aren't Lumen Forge's: in a browser,
**Ctrl+R** reloads the page, and a reload forgets your undo history and lineage (see
[What Lumen Forge remembers between visits](settings.md#what-lumen-forge-remembers-between-visits)).
:::

## When the shortcuts don't work

The shortcuts step aside in a few places:

| While | What happens to the keys |
|---|---|
| The Library drawer or gallery is open | Only **L** and **Esc** work, to close it, along with the Library's own keys (see [Keys in the Library](#keys-in-the-library)). Nothing changes out of sight. |
| The full-screen viewer is open | Only the viewer's own keys work (see [Keys in the full-screen viewer](#keys-in-the-full-screen-viewer)). Nothing changes out of sight. |
| A text box has the [[keyboard focus]]: a look's name while you rename it, or a color stop's **Position** box | Every key goes into the box. |
| A list has the keyboard focus, just after you've picked from it: the Format menu, a dial with more than four choices, an Animation Forge **Shape** list | Keys without **Ctrl** choose from the list (**S** picks Square in the Format menu, for example). **Ctrl+Z**, **Ctrl+Y** and **Ctrl+Shift+Z** still undo and redo. |
| A checkbox has the keyboard focus: Layer Forge's **Ring can change this layer** | **Space** ticks or unticks it; the other shortcuts work. |
| The phone layout is showing | There are no shortcuts at all. |

Sliders, color boxes and buttons don't keep the keys: right after you drag a slider, pick a color
or click a button, every shortcut works. A slider you've just clicked still takes the arrow keys,
which aren't shortcuts.

To give the keys back to the shortcuts, click an empty part of the screen, such as the dark space
beside the ring. See also the note in [Sliders](looks-dials-forges.md#sliders).

## What Esc closes

**Esc** (the Escape key, at the top left of the keyboard) closes one thing at a time, the one on
top:

| What's open | What Esc does | See |
|---|---|---|
| The full-screen viewer | Closes it. If the Library is open behind it, the Library stays open. | [The full-screen viewer](review-stills.md#the-full-screen-viewer) |
| The Export popover | Closes it. If the Library is open behind it, the Library stays open. | [The Export popover](export-images.md#the-export-popover) |
| The Export stills popover | Closes it; the Library stays open | [Exporting stills](review-stills.md#exporting-stills) |
| A saved look's menu (its **⋯**) | Closes the menu; the Library stays open | [A look's menu](library.md#a-look-s-menu) |
| A look's name, while you rename it | Cancels the new name; the Library stays open | [Renaming a look](library.md#renaming-a-look) |
| The main image's right-click menu | Closes it | [The right button](navigating.md#the-right-button) |
| A ring tile's right-click menu | Closes it | [A tile's right-click menu](ring.md#a-tile-s-right-click-menu) |
| The drop menu, after you drop an image file | Closes it; the image isn't used | [Dropping files on the window](images.md#dropping-files-on-the-window) |
| Layer Forge's **+ Add** menu | Closes it | [+ Add](layer-forge.md#add) |
| Animation Forge's **Replace…** menu | Closes it | [Replace…](animation-forge.md#replace) |
| The Library drawer or gallery | Closes it | [Opening the Library](library.md#opening-the-library) |

A click anywhere outside the popover, a menu or the drawer (for the drawer, on the dimmed part of
the screen) closes it too; a click outside a name box keeps the new name. The gallery closes with
its **✕**, the **Library** button or a forge tab instead. The right-click menus, the drop menu,
**Replace…** and a saved look's menu also close when you switch to another window.

## Keys in the Library

These work in the desktop drawer and gallery, and in the phone's Library sheet with a keyboard
attached. Press **Tab** until a card is outlined to give it the keyboard focus.

| Key | Where | What it does |
|---|---|---|
| **←** **→** | On a card | Moves to the card before or after |
| **↑** **↓** | On a card | Moves up or down a row |
| **Enter** or **Space** | On a card | Opens the look |
| **K** | On a card | Keeps the look: its verdict becomes Keep |
| **X** | On a card | Rejects the look: its verdict becomes Reject |
| **U** | On a card | Clears the look's verdict, so it's to review again |
| **F2** | On a card | Renames the look |
| **Delete** | On a card | Deletes the look, with 6 seconds to undo |
| **Shift+F10**, or the menu key | On a card | Opens the look's menu |
| **↑** **↓** | In a look's menu | Moves between its items; past the last, **↓** goes round to the first |
| **Enter** | In a look's menu | Chooses the item |
| **Esc** | In a look's menu | Closes the menu |
| **Enter** | In a name box | Keeps the new name |
| **Esc** | In a name box | Cancels it (in a phone's list of actions, it goes back to the list) |
| **Tab**, or a click elsewhere | In a name box | Keeps the new name |
| **L** or **Esc** | Anywhere in the drawer or gallery, outside a menu or a name box | Closes the Library |

With a filter on, a card you mark with **K**, **X** or **U** leaves the grid if it no longer
fits, and the keyboard focus moves to the card that took its place, so you can keep pressing keys
(see [Working through a queue](review-stills.md#working-through-a-queue)).

On a phone, a held card's list of actions takes **Esc** to close it; the arrow keys don't move
through it. See [Keys in the Library](library.md#keys-in-the-library) and
[Renaming a look](library.md#renaming-a-look).

## Keys in the full-screen viewer

These work while the full-screen viewer is open, and the app's other shortcuts don't. The first
six are for looking through the Library's looks (opened with **Review** or a saved look's **View
full screen**); **S** is for one picture (the main image or a ring tile).

| Key | What it does |
|---|---|
| **←** **→** | Shows the look before or after |
| **Home**, **End** | Shows the first look, or the last |
| **K** | Keeps the look shown, then moves on to the next look still to review |
| **X** | Rejects the look shown, then moves on to the next look still to review |
| **U** | Clears the verdict of the look shown, then moves on to the next look still to review |
| **S** | Saves the picture shown (the main image or a ring tile) to the Library |
| **Esc** | Closes the viewer |

When no other look is left to review, **K** and **X** still mark the look shown, "All reviewed"
appears, and the viewer stays where it is. See
[The full-screen viewer](review-stills.md#the-full-screen-viewer).

## Keys in Studio Forge {badge:windows} {badge:browser}

In Studio Forge the keys act on the timeline. **R** does nothing there, as there's no ring.

| Key | What it does | See |
|---|---|---|
| **Space** | Plays or pauses, as **P** does | [Playing](studio-forge.md#playing) |
| **←** and **→** | Move the playhead a second back or on; with **Shift**, a tenth of a second | [Playing](studio-forge.md#playing) |
| **Home** and **End** | Move the playhead to the start or the end of the timeline | [Playing](studio-forge.md#playing) |
| **B** | Splits the selected clip at the playhead | [Editing on the timeline](studio-forge.md#editing-on-the-timeline) |
| **Ctrl+D** | Duplicates the selected clip | [Editing on the timeline](studio-forge.md#editing-on-the-timeline) |
| **Delete** or **Backspace** | Removes the selected clip | [Editing on the timeline](studio-forge.md#editing-on-the-timeline) |
| **Esc** | Deselects the clip | [Editing on the timeline](studio-forge.md#editing-on-the-timeline) |

On the timeline itself: drag a clip to move it, drag its ends to change its length, press the ruler
to move the playhead, and turn the wheel with **Ctrl** held to zoom.

## Keys in menus and on dials

| Key | Where | What it does | See |
|---|---|---|---|
| **Enter** | The right-click menu, the drop menu, **Replace…** | Chooses the item that has the keyboard focus. Each menu opens with the focus on its first item you can choose; **Tab** moves it to the next | [The right button](navigating.md#the-right-button) |
| **←** **→** (or **↑** **↓**) | A slider you've just clicked | Nudges it by its smallest step | [Sliders](looks-dials-forges.md#sliders) |
| **Page Up**, **Page Down** | A slider you've just clicked | Moves it about a tenth of its range | [Sliders](looks-dials-forges.md#sliders) |
| **Home**, **End** | A slider you've just clicked | Jumps to its ends | [Sliders](looks-dials-forges.md#sliders) |
| **↑** **↓**, letters | A list you've just picked from | Chooses another option | [Dropdown lists](looks-dials-forges.md#dropdown-lists) |
| **↑** **↓** | A color stop's **Position** box | Moves the stop by 1 % | [Typing a stop's Position](color.md#typing-a-stop-s-position) |

## Mouse and touch in the desktop layout

These work in the Windows app, in a browser, and on a tablet (with a finger for the mouse).

### The main image

| Gesture | What it does | See |
|---|---|---|
| **Drag** | What the forge's hint says: slides the picture, swings Spheroid Forge's light, or moves Layer Forge's selected layer. In Fluid Lab you [[stir]] the fluid instead, once the pointer has moved more than 4 pixels | [The three gestures](navigating.md#the-three-gestures) |
| **Mouse wheel**, or a two-finger scroll on a touchpad | Zooms or scales, as the hint says. In Fluid Lab it changes **Brush size** | [The hint](navigating.md#the-hint) |
| **Pinch** with two fingers (touch screen) | What the wheel does; moving both fingers along together also does what a drag does | [On a phone or tablet](navigating.md#on-a-phone-or-tablet) |
| **Right-click** | Opens a menu: **View full screen**, **Add to Layer Forge**, **Animate**, **Add to Studio Forge**, and **Warp**, **Relief** or **Blend** under **Open in Texture Forge**. It never drags | [The right button](navigating.md#the-right-button) |
| **Point at it** | Shows the hint along the bottom edge, and the time bar's label | [The hint](navigating.md#the-hint) |
| **Click ▶** at its bottom left | Plays or pauses | [Playing and pausing](motion.md#playing-and-pausing) |

A drag that starts on **▶** or on the time bar doesn't move the picture. Each forge's gestures are
in the table under [The hint](navigating.md#the-hint).

### The time bar

| Gesture | What it does | See |
|---|---|---|
| **Press** or **drag** along it | Pauses the look and shows that moment | [The time bar](motion.md#the-time-bar) |

### The ring and the lineage strip

| Gesture | What it does | See |
|---|---|---|
| **Click a tile** | Adopts it: it becomes the main image, and a fresh ring grows | [Adopting a tile](ring.md#adopting-a-tile) |
| **Point at a tile** | Shows its **★** and **⬇**, and a tooltip with its intensity. On a touch screen the two buttons show all the time | [Saving or exporting a tile](ring.md#saving-or-exporting-a-tile) |
| **Click a tile's ★** | Saves the tile to the Library, leaving the main image as it is | [Saving or exporting a tile](ring.md#saving-or-exporting-a-tile) |
| **Click a tile's ⬇** | Opens the Export popover aimed at the tile | [Exporting a tile or a saved look](export-images.md#exporting-a-tile-or-a-saved-look) |
| **Right-click a tile** | Opens its menu: **View full screen**, **Save to Library**, **Export PNG…** | [A tile's right-click menu](ring.md#a-tile-s-right-click-menu) |
| **Click an ancestor** in the lineage strip | Makes it the main image again (one step for **Undo**) | [The lineage strip](ring.md#the-lineage-strip) |

### The top bar

| Gesture | What it does | See |
|---|---|---|
| **Click a forge tab** | Switches to that forge, and closes the gallery | [The top bar](tour.md#the-top-bar) |
| **Mouse wheel** over the forge tabs | Scrolls them sideways, when they don't all fit (in a window wider than 900 pixels). A sideways scroll on a touchpad, or a swipe on a touch screen, does too | [The top bar](tour.md#the-top-bar) |
| **Click Export** | Opens or closes the Export popover. A click outside it closes it too | [The Export popover](export-images.md#the-export-popover) |
| **Click ?** | Opens this manual: in a new browser tab, or from the Windows app in your web browser | [The top bar](tour.md#the-top-bar) |

### The Gradient section

The line under the color stops says the first two: "Click the bar to add a stop · drag a stop
down to remove it".

| Gesture | What it does | See |
|---|---|---|
| **Click the bar** | Adds a color stop there, and chooses it | [Adding a stop](color.md#adding-a-stop) |
| **Click a stop's tab** | Chooses the stop | [Choosing a stop](color.md#choosing-a-stop) |
| **Drag a stop's tab** sideways | Moves the stop | [Moving a stop](color.md#moving-a-stop) |
| **Drag a stop's tab down**, more than 44 pixels below the bar, and let go | Removes the stop (at least two always stay) | [Removing a stop](color.md#removing-a-stop) |
| **Click a palette** | Gives the look that palette's colors | [The eight palettes](color.md#the-eight-palettes) |

### The Library

| Gesture | What it does | See |
|---|---|---|
| **Click a card's picture** | Opens the look; the Library closes | [Opening a look](library.md#opening-a-look) |
| **Point at a card** | Shows its **☆**, **⬇** and **⋯**, and **✓** and **✕**. On a touch screen they show all the time | [Cards](library.md#cards) |
| **Click a card's ✓ or ✕** | Keeps or rejects the look; clicking the lit one clears its verdict | [Marking a look](review-stills.md#marking-a-look) |
| **Right-click a card** | Opens the look's menu | [A look's menu](library.md#a-look-s-menu) |
| **Click a filter chip** | Shows only the looks it names; clicking a lit chip turns it off | [The filter row](review-stills.md#the-filter-row) |
| **Click Review** | Opens the full-screen viewer on the looks the grid shows | [The full-screen viewer](review-stills.md#the-full-screen-viewer) |
| **Click Export stills…** | Opens the Export stills popover, for the looks the grid shows | [Exporting stills](review-stills.md#exporting-stills) |
| **Double-click a look's name** | Renames it | [Renaming a look](library.md#renaming-a-look) |
| **Click the dimmed screen** beside the drawer | Closes the drawer | [The drawer](library.md#the-drawer) |

### The full-screen viewer

| Gesture | What it does | See |
|---|---|---|
| **Move the mouse** | Brings back the controls and the pointer; they fade after 2 seconds without a move | [The controls fade](review-stills.md#the-controls-fade) |
| **Click ‹ or ›** | Shows the look before or after | [The full-screen viewer](review-stills.md#the-full-screen-viewer) |
| **Click a look in the strip** | Shows that look | [The full-screen viewer](review-stills.md#the-full-screen-viewer) |

### Layer Forge's rows

| Gesture | What it does | See |
|---|---|---|
| **Click a row** | Selects that layer: the main image's gestures and the panel act on it | [The stack](layer-forge.md#the-stack) |
| **Drag a row** and drop it on another row | Moves the layer to that row's place | [Moving a layer up or down](layer-forge.md#moving-a-layer-up-or-down) |

### Dropping image files

Drag image files from File Explorer, the desktop or another app, and drop them anywhere on the
Lumen Forge window:

| Forge you're in | What happens | See |
|---|---|---|
| Layer Forge | Every image becomes a layer, in order, until the stack is full or one can't be used | [Dropping image files](layer-forge.md#dropping-image-files) |
| Texture Forge | The first image becomes the picture, in the mode the picture had (Warp if there was none) | [Opening an image](texture-forge.md#opening-an-image) |
| Any other forge | A menu opens where you let go: **Add to Layer Forge**, or **Warp**, **Relief** or **Blend** under **Open in Texture Forge** | [Dropping files on the window](images.md#dropping-files-on-the-window) |

Files that aren't images are left out; if none is an image, the message is "Lumen can't read that
image". The phone layout has no file dropping.

## Gestures on a phone {badge:phone}

### The tiles

| Gesture | What it does | See |
|---|---|---|
| **Tap a tile** (your finger may drift up to 8 pixels) | Adopts it | [On the tiles](phone.md#on-the-tiles) |
| **Press and hold a tile**, about half a second | Opens its menu: **Save to Library**, **Share**, **Adopt** | [A tile's menu](phone.md#a-tile-s-menu) |
| **Swipe sideways** past a fifth of the tiles' width, or flick | Turns the page (with **Swipe pages** on) | [On the tiles](phone.md#on-the-tiles) |
| **Tap a page dot** | Turns to that page, with **Swipe pages** on or off | [On the tiles](phone.md#on-the-tiles) |
| **Pull down** more than 70 pixels and let go | Grows a fresh ring (with **Pull to refresh** on) | [Pulling for a fresh ring](ring.md#pulling-for-a-fresh-ring) |
| **A second finger** | Cancels what the first was doing | [On the tiles](phone.md#on-the-tiles) |

### The main image and the time bar

| Gesture | What it does | See |
|---|---|---|
| **Drag with one finger** | What the forge's hint says; in Fluid Lab it stirs, once your finger has moved more than 4 pixels | [On the main image](phone.md#on-the-main-image) |
| **Pinch with two fingers** | Zooms or scales, as the hint says, and moves the picture as the fingers move together. In Fluid Lab it sets the brush size | [On the main image](phone.md#on-the-main-image) |
| **Touch the time bar** | Pauses the look and shows that moment | [The time bar](motion.md#the-time-bar) |

### Chips, sheets and menus

| Gesture | What it does | See |
|---|---|---|
| **Tap a forge chip** | Switches forge | [The forge chips](phone.md#the-forge-chips) |
| **Swipe the chips** sideways | Shows the chips that don't fit | [The forge chips](phone.md#the-forge-chips) |
| **Drag a sheet's grip down** more than 80 pixels, or **tap the grip** | Closes the sheet | [Sheets](phone.md#sheets) |
| **Tap the dimmed screen** above a sheet | Closes the sheet | [Sheets](phone.md#sheets) |
| **Tap the dimmed screen** around a tile's menu | Closes the menu (lifting the finger that opened it doesn't) | [A tile's menu](phone.md#a-tile-s-menu) |

### The Library sheet

| Gesture | What it does | See |
|---|---|---|
| **Tap a card** | Opens the look | [Opening a look](library.md#opening-a-look) |
| **Press and hold a card**, about half a second | Opens its actions. Moving your finger more than 10 pixels first makes it a scroll instead, and lifting your finger after the actions open doesn't open the look | [A look's actions on a phone](library.md#a-look-s-actions-on-a-phone) |
| **Tap the dimmed screen** above the actions, or **Cancel** | Closes the actions | [A look's actions on a phone](library.md#a-look-s-actions-on-a-phone) |
| **Swipe the tabs** sideways | Shows the tabs that don't fit | [Tabs](library.md#tabs) |
| **Swipe the filter chips** sideways | Shows the chips that don't fit, with **Review** and **Share stills** at the end | [The filter row](review-stills.md#the-filter-row) |
| **Tap a filter chip** | Shows only the looks it names; tapping a lit chip turns it off | [The filter row](review-stills.md#the-filter-row) |

### The full-screen viewer on a phone

| Gesture | What it does | See |
|---|---|---|
| **Tap the picture** | Shows or hides the controls | [The viewer on a phone](review-stills.md#the-viewer-on-a-phone) |
| **Swipe left or right** across the picture, quickly | Shows the next or the previous look | [The viewer on a phone](review-stills.md#the-viewer-on-a-phone) |
| **Swipe the strip** sideways | Shows the strip's other looks | [The viewer on a phone](review-stills.md#the-viewer-on-a-phone) |

### Shaking

| Gesture | What it does | See |
|---|---|---|
| **A firm shake** (with **Shake to mutate** on) | Grows a fresh ring, at most once a second | [Shaking the phone](phone.md#shaking-the-phone) |

### A keyboard on a phone

The phone layout has no keyboard shortcuts, even with a keyboard attached. Only the Library
sheet's cards answer keys, as in [Keys in the Library](#keys-in-the-library), and so does the
full-screen viewer, as in [Keys in the full-screen viewer](#keys-in-the-full-screen-viewer). A tablet uses the
desktop layout (unless you've switched it to the phone layout), so with a keyboard attached it has
every shortcut.

## Related

- [Moving around the picture](navigating.md)
- [The Library](library.md)
- [Lumen Forge on a phone](phone.md)
- [Settings](settings.md)
- [Messages](messages.md)
- [Glossary](glossary.md)
