# A tour of the screen

This chapter names every part of Lumen Forge's screen, so that the rest of the manual can say
"the inspector" or "the bottom bar" and you know where to look. It covers the desktop screen,
the phone screen, a tablet and a small window. You don't need to remember it all: come back to
it when a name is new.

## How Lumen Forge picks its layout

Lumen Forge has two [[layout|layouts]]:

- The **desktop layout**, for a mouse or a large touch screen: the Windows app, a browser on a
  computer, and tablets.
- The **phone layout**, for a thumb on a small screen: phones.

It picks one by itself. A phone (a touch screen less than 600 pixels on its shorter side) gets
the phone layout; everything else gets the desktop layout. You can change that on phones and
tablets:

- In the desktop layout on a phone or a tablet, a **Phone layout** button sits next to the
  device badge at the top left. It switches to the phone layout.
- In the phone layout, the **More** sheet's **Settings** section has a **Layout** menu:
  **Automatic** (pick by itself), **Phone** or **Desktop**. Choose **Desktop** to get the desktop
  layout on a phone; the **Phone layout** button brings you back. On a tablet, choose
  **Automatic** to go back to the desktop layout.

Lumen Forge remembers the choice on that device. On a computer, even one with a touch screen,
Lumen Forge always shows the desktop layout, and there's no **Phone layout** button. See
[Switching layouts](phone.md#switching-layouts) for what changes when you switch.

## The desktop screen

![The desktop screen in a browser, with its six regions numbered](shot:tour-desktop)

1. The **top bar**: the forges, the Library, **Undo** and **Redo**, the Format, **Export** and
   **?** (this manual).
2. The **Library rail**: open the Library, and save the main image to it.
3. The **ring**: twelve [[mutation|mutations]] of the main image, one per [[tile]].
4. The **main image**: the [[look]] you're working on.
5. The **lineage strip**: the looks you adopted this one from.
6. The **inspector**: every [[dial]] of the look, and the buttons that grow the ring.

In the Windows app the window is titled "Lumen Forge"; the screen inside it is the same.

### The top bar

![The left end of the top bar: the logo and name, the device badge, and the Library button](shot:tour-topbar-left)

From left to right:

- **The logo and the name** "Lumen Forge".
- **The device badge**: "Windows app", "Browser", "Tablet" or "Phone", with a tooltip saying more.
  See [The device badge](welcome.md#the-device-badge).
- **Phone layout**, on phones and tablets only: switches to the phone layout.
- **Library**: opens the Library across the whole work area (the **gallery**); its tooltip is
  "Browse the Library". It stays lit while the gallery is open, and a second click closes it.
- **The forge tabs**: Gradient Lab, Spheroid Forge, Texture Forge, Fractal Forge, Signal Rain,
  Fluid Lab, Layer Forge, Animation Forge, Studio Forge and Alien Forge. In a window under 1,600 pixels wide
  they go by shorter names, without "Forge" or "Lab". Click one to switch to that [[forge]]; the lit tab
  is the forge you're in. Point at a tab to see the forge's own description and its number key,
  for example "Gradient Lab: Shaped, swirled and distorted color sweeps (1)": the keys **1** to **9**,
  then **0**, switch forges too. Each forge remembers its own look, history and locks while you visit the others.
  Clicking a tab also closes the gallery.

![The right end of the top bar: Undo, Redo, the Format menu, Export and ?](shot:tour-topbar-right)

- **Undo** and **Redo**, two arrows (tooltips "Undo (Ctrl+Z)" and "Redo (Ctrl+Y)";
  **Ctrl+Shift+Z** redoes too, and on a Mac **⌘** works in place of **Ctrl**). Each forge has its own history. An arrow is grayed out when there's
  nothing to undo or redo.
- **The Format menu** (it has no label of its own; it shows "Square" at first): the [[Format]],
  that is the shape of every picture: one of Square, 16:9, 3:2, 4:3, 4:5 or 9:16. It changes the
  main image, the ring and every export.
- **Export**: opens the Export popover, with an **Image** tab for PNG pictures and a **Video**
  tab for moving looks. **Esc** (the Escape key, at the top left of the keyboard), a click
  anywhere outside the popover, or **Export** again closes it. See
  [Exporting pictures](export-images.md) and [Exporting videos and GIFs](export-video.md).
- **?** (tooltip "Manual"): opens this manual. In a browser it opens in a new tab, from the same
  website as Lumen Forge. In the Windows app it opens the online manual,
  **https://mediamanipulation.com/lumen/manual/**, in your web browser, so it needs an internet
  connection. On a phone, the same is **Manual** at the end of the More sheet.

In a narrower window the rest of the bar makes room, so that every forge's tab stays in view. Under
about 1,220 pixels the device badge goes and the **Library** button shows only its picture; under
about 1,080 the name "Lumen Forge" goes too:

![The top bar in a window 1,060 pixels wide: all ten forge tabs, with Export and ? at the right end](shot:tour-topbar-narrow)

1. The last tab, **Alien**. If the tabs still can't all fit, because your browser shows larger text,
   the strip scrolls sideways and its edge fades where more tabs hide: turn the mouse wheel over it,
   or swipe it on a touch screen.

Whenever you choose a forge another way (with its number key, or by opening a saved look), its tab
scrolls into view. At 900 pixels or less the top bar folds onto two rows instead; see
[A small window](#a-small-window).

### The Library rail

The narrow column down the left edge holds three things, top to bottom:

- **▦** opens the Library drawer (tooltip "Library (L)"). It pulses for a moment each time you save
  a look, to show where it went.
- **The count** of looks in your [[Library]]. It's blank for a moment while the Library loads.
- **☆** saves the main image to the Library (tooltip "Save the main image to the Library (S)").

### The ring

The twelve tiles around the main image are the ring. Each is a mutation: a copy of the main image
with some dials changed at random. They run clockwise from the top left corner, from the gentlest
(the top left tile, closest to the main image) to the wildest (the tile just below it on the left
side). A colored bar along the bottom of each tile, the [[heat bar]], shows how far that tile
strays; it gets longer the further around the ring the tile is.

- Point at a tile to see its tooltip, which gives its intensity as a percentage: "Adopt this
  mutation (intensity 16%)" for the first tile when the **Gentle–Wild** slider is where it starts.
  Two buttons appear in its top right corner: **★** saves that tile to the Library without changing
  the main image, and **⬇** exports it. On a touch screen the two buttons are always shown.
  Right-click a tile for a menu: **View full screen**, **Save to Library** and **Export PNG…**.
- Click a tile to [[adopt]] it: it becomes the main image, and a new ring grows around it.

A new ring grows by itself a moment after the main image changes.

### The main image

The large picture in the middle is the main image: the look you're working on. Everything you
change shows here first.

- **Point at it** and a hint appears along its bottom edge, saying what dragging and the mouse
  wheel do in this forge, such as "Drag to move the center · scroll to scale" in Gradient Lab.
- **Drag** across it, or **turn the mouse wheel** over it, to do what the hint says. In Fluid Lab a
  drag stirs the fluid instead.
- **The Play button** in its bottom left corner (tooltip "Play (P)") sets looks in motion; it shows
  ❚❚ ("Pause (P)") while playing.
- **The time bar** appears along its bottom edge when the look has something that moves. Press or
  drag on it to go to a moment of the motion; that pauses playback. See [Motion](motion.md).
- **Right-click it** for a menu: **View full screen**, which shows it alone as large as the screen
  allows (see [The full-screen viewer](review-stills.md#the-full-screen-viewer)), then **Add to
  Layer Forge**, **Animate**, and **Open in Texture Forge** with **Warp**, **Relief** and
  **Blend**, which send the look to another forge (see [Pictures](pictures.md)). Esc, a click elsewhere, switching to another window or a change of
  forge closes the menu.

### The lineage strip

Under the ring, the strip labeled "Lineage" collects the looks you've adopted from (their
[[lineage]]), oldest on the left. Until you adopt a tile it says "Pick a mutation from the ring; its ancestors collect
here." Click an ancestor (tooltip "Return to this ancestor") to make it the main image again. It
keeps up to 24 ancestors for each forge, and starts empty each time you open Lumen Forge.

### The inspector

The [[inspector]], down the right side, shows the look's dials and the buttons that drive the
ring. It's divided into sections, and scrolls when they don't all fit. Which sections you see depends
on the forge; Texture Forge shows the most:

![The top of the inspector in Texture Forge](shot:tour-inspector)

1. **Mutation**, with the forge's description beside the heading. It holds the
   **Gentle–Wild** slider, which sets how far the ring's mutations stray, and three buttons:
   **Mutate again** grows a fresh ring (tooltip "Grow a fresh ring (Space)"), **Randomize** starts
   over with a random look ("Start over with a random look (R)"), and **Pattern** locks the random
   pattern ("Keep the same random pattern while mutating"). In Fluid Lab a fourth button,
   **Clear stir**, starts over with still fluid ("Start over with still fluid").
2. **Gradient**: the look's colors, its [[gradient]], as a bar of color stops you can edit, with
   eight ready-made [[palette|palettes]] below it.
3. **Picture**, in Texture Forge only: a picture from another forge, or an image file, for the
   texture to bend, light or blend with. Until it holds one it says "Right-click any forge's image
   to bring it here, or open an image." above an **Open image…** button.
4. **The forge's own section**, headed with its name: every dial of the look. Each dial shows its
   name, its value, and a padlock that [[lock|locks]] it so the ring leaves it alone. A few dials
   that you set by dragging the main image have no padlock. In Fluid Lab this section starts with
   buttons for six fluid materials.

Scroll to the end of the inspector for the last section:

![The end of the inspector in Texture Forge](shot:tour-inspector-end)

1. **Motion**: **Loop length** and **Mode**, which set how a moving look repeats its [[motion]]
   (neither has a padlock), then the forge's own motion dials, each a speed with a padlock. At 0
   nothing moves.

Two forges change the list. Layer Forge adds a **Layers** section after Mutation, listing the
looks and images it stacks. Animation Forge replaces the forge's own section with an **Animation
Forge** section, where you choose how each dial of a look moves; its Gradient section edits the
colors of the look it animates.

### The Library drawer and gallery

The [[Library]] is where saved looks live. There are two ways to see it on the desktop.

**The drawer** opens over the left part of the screen when you click **▦** in the rail or press
**L**:

![The Library drawer, open over the screen](shot:tour-drawer)

1. The drawer: the Library's buttons (**☆ Save current**, **Import…**, **Export…** and **✕**),
   tabs for all looks ("All"), favorites ("★ Favourites") and each forge, a row of filters
   (**To review**, **✓ Kept**, **✕ Rejected**, **Not exported**, then **Review** and **Export
   stills…**), and your saved looks, newest first.
2. The rest of the screen, dimmed. Click it to close the drawer.

**✕** ("Close the Library"), **Esc** and **L** close the drawer too. While it's open, the other
keyboard shortcuts do nothing, so nothing changes out of sight.

**The gallery** opens when you click **Library** in the top bar. It fills the space of the ring,
the main image and the inspector, so you see more looks at once:

![The Library gallery](shot:tour-gallery)

Close it with its **✕**, **Esc**, **L**, the **Library** button again, or a click on any forge tab.
Everything you can do in the drawer and the gallery is in [The Library](library.md) and
[Reviewing and exporting stills](review-stills.md).

### Messages and pop-ups

- **Messages** appear in a small box at the bottom center of the screen, and clear themselves
  after 4 seconds. For example, pressing Play on a look with nothing to move says "Nothing moves
  yet: turn up a Motion dial, or right-click and Animate". [Messages](messages.md) lists every
  one.
- **The Export popover** hangs below the **Export** button.
- **The right-click menu** opens where you right-click the main image, and a smaller one where you
  right-click a ring tile.
- **The full-screen viewer** covers the whole screen, on black, when you choose **View full
  screen** or **Review**; see [The full-screen viewer](review-stills.md#the-full-screen-viewer).
- **The drop menu** opens where you drop an image file on the window, and asks what to do with
  the image: **Add to Layer Forge**, or **Open in Texture Forge** as **Warp**, **Relief** or
  **Blend**. In Layer Forge and Texture Forge, a dropped image goes straight in without the menu.

## The phone screen

![The phone screen, with its five parts numbered](shot:tour-phone)

1. **The forge chips**: one per forge, with short names (Gradient, Spheroid, Texture, Fractal,
   Signal Rain, Fluid, Layer, Animation). The lit chip is the forge you're in. The row scrolls
   sideways for the ones that don't fit; tap a chip to switch.
2. **The tile pager**: four of the ring's twelve mutations at a time.
3. **The page dots**: which of the three pages you're on.
4. **The main image**: the look you're working on, shown whole.
5. **The bottom bar**: the buttons.

The phone layout always fills the screen exactly and never scrolls. It has no keyboard shortcuts,
no right-click menu and no device badge. [Lumen Forge on a phone](phone.md) describes all of it in
full: every gesture, every section of the More sheet, and every setting.

### The tile pager

The ring's twelve tiles come in three pages of four: the gentlest first, then medium, then the
wildest. The dots under the tiles show the page; tap a dot to go to its page. They're buttons,
labeled "Page 1 of 3" and so on for screen readers.

- **Tap** a tile to adopt it.
- **Swipe** sideways across the tiles, or tap a page dot, to turn the page.
- **Pull down** on the tiles for a fresh ring. As you pull, "Pull for new mutations" appears, and
  changes to "Release for new mutations" once you've pulled far enough.
- **Press and hold** a tile for a menu: **Save to Library**, **Share** and **Adopt**.

Swiping and pulling can be turned off in **More › Settings** (**Swipe pages**, **Pull to
refresh**). While a look plays, only the page on screen moves.

### The phone's main image

The main image works as on the desktop, with your fingers: drag it, or pinch it with two
fingers. A hint like "Drag to move the center · pinch to scale" shows for four seconds when
Lumen Forge opens. In Fluid Lab a drag stirs. There's no Play button on the image (Play is in the bottom bar) and no
right-click menu; the time bar appears when the look moves.

### The bottom bar

![The bottom bar's seven buttons, numbered](shot:tour-phone-bar)

1. **Undo** (the curved arrow). There's no Redo on a phone.
2. **☆ Save to Library**: saves the main image.
3. **▦ Library**: opens the Library sheet.
4. **▶ Play** (❚❚ while playing).
5. **Mutate**: grows a fresh ring. You can hide it in **More › Settings › Mutate button**. On a
   very narrow phone (380 pixels or less) it shows only its spark icon.
6. **⬇ Share**: makes a PNG picture of the main image to send to another app; see
   [Sharing a picture from a phone](export-images.md#sharing-a-picture-from-a-phone).
7. **⋯ More**: opens the More sheet.

### Sheets

The **More** and **Library** buttons open a [[sheet]]: a panel that slides up from the bottom of
the screen and covers up to 60 % of it. While a sheet is open, the tiles step aside and the main
image moves up, so you can watch what your changes do.

![The More sheet open](shot:tour-phone-more)

1. **The grip**. Drag it down, or tap it, to close the sheet. A tap on the screen above the sheet
   closes it too.
2. **The main image**, moved up above the sheet.
3. **The sheet**, which scrolls if it's taller than the screen.

The **More** sheet holds, in order: **Mutation** (the **Gentle–Wild** slider, **Randomize**, and
**Clear stir** in Fluid Lab), **Motion** (the motion dials, **Animate** except in Animation
Forge, **Share video** and **Share GIF**), **Layers** (Layer Forge only), **Material** (Fluid Lab only), **Format**,
**View** (**View full screen**), **Palettes**, **Picture**, **Settings**, and last a **Manual**
button that opens this manual.

The **Library** sheet holds your saved looks, three across, under a row of tabs and a row of
filter chips:

![The Library sheet open, with no saved looks yet](shot:tour-phone-library)

### Messages on a phone

- **Messages** appear as a small pill above the bottom bar, sometimes with a button in it, such as
  **Undo**, **Rename** or **Cancel**. Most vanish after two to six seconds; one that tracks
  progress, like "Making video… 40%", stays until the next.
- **The "ready" bar** appears in the same place when a picture or video you're sharing is ready:
  "Image ready" (or "Video ready", "GIF ready") with a **Share image** (or **Share video**,
  **Share GIF**) button, and **✕** to dismiss it. Phones open their share sheet only straight
  from a tap, which is why sharing takes this second tap.

### Sideways and narrow phones

Turn the phone sideways and the screen rearranges: the tiles on the left, the main image in the
middle, and the bottom bar down the right edge, with **Mutate** as an icon. Sheets then slide in
from the left instead of up from the bottom, so the main image stays in view.

On phones 430 pixels wide or less, the bar's round buttons are a little smaller so that all seven
fit.

## A tablet

A tablet gets the desktop layout. On a tablet held sideways, 1,024 by 768 pixels:

![The desktop layout on a tablet held sideways](shot:tour-tablet)

1. **Phone layout** switches to the phone layout.
2. **The tile buttons** (★ and ⬇) are always shown, since there's no pointer to hover with. So
   are the ☆, ⬇ and ⋯ buttons on the Library's cards, and their ✓ and ✕.
3. **The forge tabs** all fit. To make room, the name and the device badge (which reads "Tablet")
   are hidden at this width.

Held upright, most tablets are 900 pixels wide or less, and the screen becomes the
[small-window layout](#a-small-window), with the forge tabs on a row of their own. If you switch to
the phone layout, open **More › Settings › Layout** and choose **Automatic** to come back.

Everything else works as on a computer, with your fingers: tap where you'd click, drag and pinch
the main image. Hints on the main image say "pinch" instead of "scroll". With a keyboard and mouse
attached, the keyboard shortcuts and the right-click menu work too.

## A small window

When the window (or the screen) is 900 pixels wide or less, the desktop layout stacks its parts
from top to bottom, and the whole page scrolls:

![The desktop layout in a window 900 pixels wide](shot:tour-narrow)

1. **The top row**: the logo, the device badge, **Library**, **Undo**, **Redo**, the Format,
   **Export** and **?**.
2. **The forge tabs**, on a row of their own across the full width. If they don't fit, the row
   scrolls sideways.
3. **The ring and the main image**, as wide as the window.

Below them come the lineage strip and then the inspector, at full width; scroll down to reach
them. There's no Library rail, so **L** opens the gallery instead of the drawer. The hint on the
main image shows without pointing at it, for four seconds when the screen appears, then fades.

The Windows app's window can't be made this narrow: its smallest size is 1,000 by 640 pixels.

## Related

- [Welcome to Lumen Forge](welcome.md)
- [Installing and opening](install.md)
- [Your first look in ten minutes](first-look.md)
- [Keyboard shortcuts and gestures](shortcuts.md)
- [Messages](messages.md)
- [Glossary](glossary.md)
