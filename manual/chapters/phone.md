# Lumen Forge on a phone

On a phone, Lumen Forge shows its phone [[layout]]: a screen made for a thumb, for exploring. You
flip through [[mutation|mutations]], adopt the ones you like, save them to your [[Library]], sort
your saved looks into keepers and rejects, and send pictures, videos and whole batches of stills to
other apps. The deep editing (every [[dial]], the color stops, most
locks) stays with the desktop layout on a computer or tablet.

This chapter is the phone's whole reference in one place: every part of the screen, every
gesture and how far it has to go, every section of the More sheet, every setting, turning the
phone sideways, and what the phone leaves out. Where a feature has its own chapter, this one
links to it rather than saying it all again.

## When you get the phone layout

Lumen Forge looks at the device when it opens. A touch screen less than 600 pixels on its shorter
side counts as a phone and gets the phone layout; a larger touch screen counts as a tablet and
gets the desktop layout. Most phones are 360 to 430 pixels across when held upright, as a browser
counts pixels. A computer always gets the desktop layout, even one with a touch screen.

You can choose for yourself with the **Layout** setting, in **⋯ More › Settings**: see
[Switching layouts](#switching-layouts). [How Lumen Forge picks its layout](tour.md#how-lumen-forge-picks-its-layout)
in the tour says the same for every device.

## The screen

![The phone screen, with its five parts numbered](shot:tour-phone)

1. **The [[forge chip|forge chips]]**: one per [[forge]], in a row that scrolls sideways.
2. **The [[tile pager]]**: four of the [[ring]]'s twelve mutations at a time.
3. **The page dots**: which of the three pages of tiles is showing. Tap one to turn to its page.
4. **The [[main image]]**: the [[look]] you're working on.
5. **The [[bottom bar]]**: seven buttons, with **Mutate** in the middle.

The phone layout fills the screen exactly and never scrolls, so the main image is always in
view. It keeps clear of the notch and the home indicator. While it's showing, the browser's own
pull-down-to-reload and two-finger page zoom are turned off, so that pulling and pinching act on
the pictures instead. It has no device badge, no keyboard shortcuts and no right-click menu.

### The forge chips

The row across the top has a chip for each forge, named without "Lab" or "Forge": **Gradient**,
**Spheroid**, **Texture**, **Fractal**, **Signal Rain**, **Fluid**, **Layer**, **Animation** and **Alien**.
The lit chip is the forge you're in.

- **Tap** a chip to switch to that forge. Each forge keeps its own look, history and locks while
  you visit the others, as on the desktop.
- **Swipe** the row sideways to reach the chips that don't fit. Its right edge is always faded,
  as a sign that the row scrolls.

On a phone that can't run Fluid Lab, there's no **Fluid** chip; see
[If Fluid Lab isn't there](fluid-lab.md#if-fluid-lab-isn-t-there).

### The tile pager

The ring's twelve tiles come in three pages of four, in a square of two by two:

| Page | Tiles | How far they stray |
|---|---|---|
| 1 | 1 to 4 | the least: the gentlest, closest to the main image |
| 2 | 5 to 8 | further |
| 3 | 9 to 12 | the most: the wildest |

On each page the tiles run left to right along the top row, then along the bottom row. Each tile
is a mutation of the main image, like the desktop's ring; see [The ring of 12](ring.md).

The three dots under the tiles are buttons, one for each page. The lit dot is the page you're on;
tap another to turn straight to its page. They're labeled "Page 1 of 3", "Page 2 of 3" and
"Page 3 of 3" for screen readers, which also hear which one is the current page.

Phone tiles have no [[heat bar]], no tooltip and no **★** or **⬇** buttons: a
[[press and hold|long press]] opens a menu that does their work. The pager stays on the page it
shows when a fresh ring grows, when you adopt a tile and when you switch forge. While a look
plays, only the page on screen moves, at up to 30 frames a second, and the tiles stop while a
sheet covers them (see [On a slow computer or phone](motion.md#on-a-slow-computer-or-phone)).

[Gestures on the tiles](#on-the-tiles) lists everything your fingers can do here.

### The main image

The main image shows the whole picture, in the shape of the [[Format]], as large as it fits
between the tiles and the bottom bar. In 16:9 it's a wide band; in 9:16 it's tall and narrow.
Everything you change shows here first.

- **Drag** it with one finger, or **pinch** it with two, to move around the picture as the
  forge's hint says. In Fluid Lab, a drag stirs the fluid instead. In Layer Forge, dragging and
  pinching move and size the selected layer. See [On a phone or tablet](navigating.md#on-a-phone-or-tablet).
- **The hint**, for example "Drag to move the center · pinch to scale" in Gradient Lab, shows
  along the bottom of the image for four seconds when the screen appears, then fades.
- **The [[time bar]]** runs along the bottom of the image while the look moves. Tap or drag it to
  go to a moment of the motion, which pauses the clock. See [The time bar](motion.md#the-time-bar).

There's no **Play** button on the image (**▶** is in the bottom bar) and no right-click menu: the
More sheet's **Picture** and **Motion** sections hold the menu's choices.

The phone draws the main image at most 720 pixels on its long side, and each tile at most 200,
so that it stays quick. Pictures and videos you share are drawn afresh at their own size.

### The bottom bar

![The bottom bar's seven buttons, numbered](shot:tour-phone-bar)

1. **Undo**, the curved arrow: takes back your last change in this forge. It's grayed out when
   there's nothing to take back. There's no **Redo** on a phone; see [On a phone](undo.md#on-a-phone)
   in Undo and redo.
2. **☆** (Save to Library): saves the main image as a new look in the Library. The message
   "Saved · Rename" shows for four seconds; tap **Rename** in it to name the look, and the Library
   sheet opens with the new name ready to change. If the look can't be saved, the message is
   "Couldn't save to the Library". See [Saving a look](library.md#saving-a-look).
3. **▦** (Library): opens the Library sheet; see [The Library sheet](library.md#the-library-sheet)
   and [The Library sheet's filters](#the-library-sheet-s-filters), below.
4. **▶** (Play): sets moving looks in motion; it shows ❚❚, lit, while they play, and a tap
   pauses them. There's one clock for the whole app. On a look where nothing moves the clock
   starts anyway, and the message "Nothing moves yet: turn up a Motion dial, or Animate from More"
   shows for three seconds. See [Motion](motion.md).
5. **Mutate**, with its spark: grows a fresh ring around the same main image, as **Mutate
   again** does on the desktop. You can hide it with **More › Settings › Mutate button**; the
   other six buttons then spread out along the bar. On narrow phones and with the phone sideways
   it shows only its spark.
6. **⬇** (Share): makes a PNG picture of the main image, 2,048 pixels on its long side, to send to
   another app. See [Sharing a picture from a phone](export-images.md#sharing-a-picture-from-a-phone).
7. **⋯** (More): opens the [[More sheet]].

On phones 430 pixels wide or less, the round buttons are a little smaller (40 pixels across
rather than 48) so that all seven fit; see [Narrow phones](#narrow-phones).

### Messages

Messages appear in a small pill just above the bottom bar, in the middle of the screen. Most
clear themselves after about two seconds. Some carry a button after a dot, such as **Rename** in
"Saved · Rename": tap it while the message shows. These are the messages of the phone's own
buttons and gestures ([Messages](messages.md#on-a-phone) has every message, with what to do):

| Message | When | How long it stays |
|---|---|---|
| "Saved · **Rename**" | after **☆**, or **Save to Library** in a tile's menu | 4 seconds |
| "Couldn't save to the Library" | a save didn't work | about 2 seconds |
| "Nothing moves yet: turn up a Motion dial, or Animate from More" | **▶** on a look where nothing moves | 3 seconds |
| "Preparing image…" | while a picture to share is drawn | until it's ready |
| "Image saved" | the phone's browser can't share files, so the picture was downloaded | about 2 seconds |
| "Couldn't make the image" | a picture to share couldn't be drawn | about 2 seconds |
| "Making video…", then "Making video… 16%" and so on, with **Cancel** | while a video or GIF is made | until it's done |
| "Video saved", "GIF saved" | the browser can't share that file, so it was downloaded | about 2 seconds |
| "Cancelled", "Couldn't make the video" | a video or GIF was cancelled, or went wrong | about 2 seconds |
| "Couldn't share it" | after **Share image**, **Share video** or **Share GIF**: the share sheet couldn't take the file, and downloading it failed too | about 2 seconds |
| "Deleted '*name*' · **Undo**" | after you delete a look in the Library sheet | 6 seconds |
| "Rendering 3 of 12 · *name*" · **Cancel** | while **Share stills** renders a batch | until it's done |
| "Shared 12 stills" | after the last group of a batch has been shared | 3 seconds |
| "Couldn't share them" | the share sheet couldn't take a group of stills | 3 seconds |
| "Motion access was refused, so shake stays off" | an iPhone or iPad wasn't allowed to read its motion | about 2 seconds |

Bringing in an image shows the same messages as on the desktop, in this pill; see
[Messages](images.md#messages) in Your own images.

When a picture, video or GIF you're sharing is ready, a bar takes the message's place:

![The Image ready bar with its Share image button](shot:first-share-phone)

It says "Image ready" (or "Video ready", "GIF ready"), with a **Share image** (or **Share
video**, **Share GIF**) button that opens the phone's [[share sheet]], and **✕** to throw the file
away. It stays until you tap one of them, or start another picture or video. Phones open the share
sheet only straight from a tap, and drawing takes longer than that allows; that's why sharing
takes this second tap.

### Sheets

**⋯** and **▦** open a [[sheet]]: a panel over the lower part of the screen.

![The More sheet open](shot:tour-phone-more)

1. **The grip**, the short bar at the top of the sheet.
2. **The main image**, moved up above the sheet, so you see what your changes do.
3. **The sheet**. It's up to 60 % of the screen's height, and you scroll it with a finger when its
   contents are taller.

While a sheet is open, the tiles step aside (and stop playing) and the rest of the screen is
dimmed. A tap anywhere on the dimmed part closes the sheet rather than pressing what's under it:
to tap a chip or a bar button, close the sheet first. Messages and the "ready" bar stay above the
sheet, and their buttons work.

To close a sheet:

- **drag the grip down** more than 80 pixels and let go (a shorter drag springs back);
- **tap the grip**; or
- **tap the dimmed screen** above it.

The Library sheet also closes when you open a look from it. With the phone sideways, a sheet comes
in from the left instead; see [Turning the phone sideways](#turning-the-phone-sideways).

The two main sheets are the **More** sheet ([The More sheet](#the-more-sheet), below) and the
**Library** sheet ([The Library sheet](library.md#the-library-sheet)). The Library's **Share
stills** opens a third, over it; see
[Sharing stills from a phone](review-stills.md#sharing-stills-from-a-phone).

### The Library sheet's filters

Under its tabs, the Library sheet has a second row that scrolls sideways: the filter chips **To
review**, **✓ Kept**, **✕ Rejected** and **Not exported**, then **Review** and **Share stills**.
The chips narrow the grid down to the looks you've kept, rejected or not yet decided on, or that
haven't been exported; **Review** shows the grid's looks full screen, to keep or reject with a tap;
and **Share stills** renders them all and hands them to the share sheet. Kept looks have a green ✓
and outline, rejected ones a red ✕ and a dimmed picture, and exported ones a label such as "2K
JPEG". A held card's list of actions starts with **View full screen**, **✓ Keep**, **✕ Reject**
and **Clear verdict**. All of it is in [Reviewing and exporting stills](review-stills.md).

## Gestures

Everything on a phone is a tap, a drag, a pinch or a press and hold, and one setting adds a shake.
Closing a sheet is under [Sheets](#sheets).

### On the tiles

| Gesture | What it does | How far, how long |
|---|---|---|
| Tap a tile | adopts it: it becomes the main image, and a fresh ring grows around it | your finger may drift up to 8 pixels |
| Press and hold a tile | opens the tile's menu | about half a second (450 milliseconds), moving no more than 8 pixels |
| Swipe sideways | turns the page | past a fifth of the tiles' width, or a quick flick (faster than about 300 pixels a second) |
| Tap a page dot | turns to that page | works whether **Swipe pages** is on or off |
| Pull down | grows a fresh ring | more than 70 pixels, then let go |
| A second finger | cancels whatever the first was doing | |

Once your finger has moved more than 8 pixels, Lumen Forge decides what the drag is: mostly
sideways, it's a swipe; mostly up or down, it's a pull. A drag doesn't adopt the tile it started
on.

- **Swiping.** One swipe turns one page. On the first page a swipe to the right, and on the last
  a swipe to the left, has nowhere to go: the tiles follow your finger a third as far and spring
  back. With **Swipe pages** turned off in **More › Settings**, a sideways drag does nothing:
  tap the page dots to turn the page instead.
- **The page dots.** A tap on a dot turns to its page, with **Swipe pages** on or off. A press on
  the dots never adopts a tile, opens a menu or starts a pull.
- **Pulling.** As you pull down, "Pull for new mutations" fades in at the top of the tiles. Past 70
  pixels it changes to "Release for new mutations": let go then, and a fresh ring grows, as
  **Mutate** grows one. Let go before the words change, and nothing happens. Pulling up does
  nothing. With **Pull to refresh** turned off, pulling does nothing at all. Despite its name, a
  pull never reloads the page.

![Pulled far enough: "Release for new mutations"](shot:ring-phone-pull)

1. The words at the top of the tiles. Let go now and a fresh ring grows.

[The ring on a phone](ring.md#the-ring-on-a-phone) shows a swipe to the third page.

### A tile's menu

Press and hold a tile, without moving your finger, and its menu opens while your finger is still
down:

![The menu of a held tile](shot:ring-phone-menu)

1. **Save to Library** saves the tile as a new look, and leaves the main image as it is. The
   message "Saved · Rename" appears.
2. **Share** makes a PNG of the tile, at the moment the clock shows, for the share sheet, as
   **⬇** does for the main image.
3. **Adopt** makes the tile the main image, as a tap does.

The menu acts on the tile you held, even if a fresh ring grows while it's open. Lifting the finger
that opened it doesn't close it: to close it without choosing, tap the dimmed screen around it.

### On the main image

- **One finger** drags: it moves the picture, as the forge's hint says. In Fluid Lab it stirs,
  once your finger has moved more than 4 pixels.
- **Two fingers** pinch: apart or together to do what the mouse wheel does on a computer (usually
  zoom or scale), and moving along together to move the picture, both at once. In Fluid Lab a
  pinch sets the brush size instead.

The phone's own pinch-to-zoom is off in the phone layout, so a pinch always acts on the picture.
Each forge's gestures are in [Moving around the picture](navigating.md), and Fluid Lab's in
[On a phone](fluid-lab.md#on-a-phone) in Fluid Lab.

### Shaking the phone

With **Shake to mutate** turned on in **More › Settings**, a firm shake grows a fresh ring, as
**Mutate** does. It takes more than 15 m/s² of movement, not counting gravity (about one and a
half times gravity's own pull): a deliberate shake, not a bump. Shakes count at most once a
second, so one shake grows one ring. It works whenever the phone layout is showing, even with a
sheet open.

It's off at first. On an iPhone or iPad, turning it on should ask your permission to use the
motion sensor, straight from that tap. If you refuse, the setting stays off and the message says
"Motion access was refused, so shake stays off". Other phones don't ask.

## The More sheet

Tap **⋯** (More) in the bottom bar. The More sheet holds the phone's controls, in sections, top to
bottom. Scroll it to reach the lower ones. Which sections show depends on the forge:

| Section | Shown in |
|---|---|
| Mutation | every forge |
| Motion | every forge |
| Layers | Layer Forge only |
| Material | Fluid Lab only |
| Format | every forge |
| View | every forge |
| Palettes | every forge |
| Picture | every forge |
| Settings | every forge |
| Manual | every forge |

What you change here shows at once on the main image above the sheet. **Undo** takes back
changes to the look; the **Gentle–Wild** slider, the padlocks, the Format and the settings aren't
undo steps (see [What isn't an undo step](undo.md#what-isn-t-an-undo-step)).

### Mutation

![The More sheet's Mutation section](shot:ring-phone-mutation)

1. **Gentle–Wild**: how far the ring's mutations stray, the same slider as the desktop's, shared
   by every forge. See [The Gentle–Wild slider](ring.md#the-gentle-wild-slider).
2. **Randomize**: starts over with a random look, leaving locked dials as they are. See
   [Randomize](locks-randomize.md#randomize).

In Fluid Lab, **Clear stir** follows **Randomize**: it starts over with still fluid, and it's
grayed out until you've stirred. The phone has no **Mutate again** here (it's **Mutate** in the
bottom bar) and no **Pattern** lock.

### Motion

**Loop length** and **Mode**, then the forge's own motion dials, each with its padlock: the only
dials of a look that a phone shows as sliders. Turn a motion dial above 0 and tap **▶** to see it
move. Below them:

- **Animate** puts the look in Animation Forge, switches there and plays. It isn't shown in
  Animation Forge itself. See [Animate](motion.md#animate).
- **Share video** and **Share GIF** make a video or a GIF of the main image for the share sheet.
  They're grayed out while the look doesn't move. See
  [Sharing a video or GIF from a phone](export-video.md#sharing-a-video-or-gif-from-a-phone).

Fluid Lab, Layer Forge and Animation Forge have no motion dials of their own, so their Motion
section holds only **Loop length**, **Mode** and the buttons. See [On a phone](motion.md#on-a-phone) in Motion and
[Locks and Randomize on a phone](locks-randomize.md#locks-and-randomize-on-a-phone).

### Layers

In Layer Forge only: the stack of layers, top layer first, without their dials. Tap a row to
select its layer; the selected row has **↑**, **↓**, an eye and **✕**. Under the rows, **Add
image** opens the phone's picker and **Add look…** adds another forge's current look. See
[On a phone](layer-forge.md#on-a-phone) in Layer Forge.

### Material

In Fluid Lab only: six buttons, **Water**, **Honey**, **Ketchup**, **Oobleck**, **Toothpaste**
and **Slime**, with the "Closest:" caption under them. They're the phone's only control of how the
fluid behaves. See [On a phone](fluid-lab.md#on-a-phone) in Fluid Lab and
[Materials](fluid-lab.md#materials).

### Format

Six buttons in two rows: **Square**, **16:9**, **3:2**, **4:3**, **4:5** and **9:16**. The lit one is
the Format in use. Tap another and the main image and the tiles change shape at once. It changes
every forge's pictures and isn't an undo step. See [Format](format.md).

### View

**View full screen** closes the sheet and shows the main image alone, as large as the screen
allows. Tap the picture to show or hide its buttons; **Share** shares it, and **✕** closes it. See
[The viewer on a phone](review-stills.md#the-viewer-on-a-phone).

### Palettes

Eight color strips: **Ember**, **Lagoon**, **Aurora** and **Chrome**, then **Gold leaf**,
**Neon**, **Moss** and **Spectrum**. Tap one to give the look those colors. This is the phone's
only way to choose colors; see [On a phone](color.md#on-a-phone) in Color, which also explains
why they don't recolor a look in Animation Forge.

### Picture

- **Send to Texture Forge**: **Warp**, **Relief** or **Blend** takes this look into Texture Forge
  as a [[picture]] and switches there, with the sheet still open. The three buttons are grayed out,
  with no message, when the look can't be sent, because pictures would nest more than three deep
  (see [The limit](pictures.md#the-limit)).
- **Mode**, with **Warp**, **Relief** and **Blend**: in Texture Forge, while it holds a picture
  it can read. The lit one is the picture's mode; tap another to change it. If the picture can't
  be read, the words "This picture can't be read." show instead.
- **Open image…** (or **Replace with image…** when there's a picture): in Texture Forge only,
  picks an image of your own from the phone.
- **Remove picture**: while Texture Forge holds a picture.

See [On a phone](pictures.md#on-a-phone) in Pictures.

### Settings

The section before last holds the phone's settings:

![The Settings section, near the end of the More sheet, with Manual below it](shot:phone-settings)

1. **Swipe pages**, on at first: swiping sideways across the tiles turns the page. Turned off, a
   sideways drag does nothing; the page dots still turn the pages, so all twelve tiles stay in
   reach.
2. **Pull to refresh**, on at first: pulling down on the tiles grows a fresh ring. Turned off,
   pulling does nothing.
3. **Mutate button**, on at first: shows **Mutate** in the bottom bar. Turned off, the bar has six
   buttons.
4. **Shake to mutate**, off at first: a firm shake grows a fresh ring. See
   [Shaking the phone](#shaking-the-phone).
5. **Layout**, **Automatic** at first: which layout Lumen Forge shows. See
   [Switching layouts](#switching-layouts).
6. **Manual**, the last section: see [Manual](#manual), below.

With swiping, pulling and the **Mutate** button all off, a fresh ring still grows by itself
whenever the main image changes, and a shake grows one if that's on.

The settings belong to the device (to this browser on it), not to your looks. They take effect at
once, Lumen Forge remembers them between visits (with the Library tab you used last), and they
aren't undo steps. They aren't saved with looks and don't travel in Library files. See
[Settings](settings.md) for what else Lumen Forge remembers.

:::careful
Clearing the site's data in the browser's settings puts the settings back as they were at first,
and also deletes your saved looks and images. Export your Library first if you want to keep them
(see [Library files](library.md#library-files) and [Clearing the data](storage.md#clearing-the-data)).
:::

### Manual

At the very end of the sheet, **Manual** opens this manual in a new tab of your browser, from
the same website as Lumen Forge. Switch back to Lumen Forge's tab when you're done: it's just as
you left it.

## Switching layouts

The **Layout** setting has three choices:

- **Automatic**: the phone layout on a phone, the desktop layout on anything else. This is how
  Lumen Forge starts.
- **Phone**: the phone layout, even on a tablet.
- **Desktop**: the desktop layout, even on a phone.

To use the desktop layout on a phone:

1. Tap **⋯** (More).
2. Scroll down the sheet to **Settings**, near its end.
3. Tap **Layout** and choose **Desktop**.

The screen changes at once. On a phone, the desktop layout takes its form for small windows (see
[A small window](tour.md#a-small-window)): the parts are stacked, and the page scrolls. You get
every dial with its padlock, the color stops, Redo, the lineage strip and the Export popover, at
the cost of small buttons.

![A phone switched to the desktop layout: the badge says Phone, outlined, and the Phone layout button sits beside it](shot:phone-desktop)

1. **Phone layout**: tap it to go back to the phone layout.

The **Phone layout** button shows in the desktop layout on any phone or tablet, next to the
[[device badge]], which reads "Phone" on a phone. Tapping it sets **Layout** to **Phone**. On a
phone, **Phone** and **Automatic** look the same; choose **Automatic** in **More › Settings ›
Layout** if you'd like Lumen Forge to decide again.

Switching layouts keeps everything: the look, the ring, the history and the clock carry on.
What the device can do doesn't change either: in the desktop layout a phone still draws the main
image at its phone size and still brings in images at most 4,096 pixels on their long edge. In the
desktop layout the browser's own pull-down-to-reload and page zoom are meant to work again, except
on the main image.

## Turning the phone sideways

Turn the phone on its side and the screen rearranges at once:

![The phone held sideways](shot:phone-landscape)

1. **The forge chips**, across the top. On most phones they all fit this way round.
2. **The tiles**, on the left, still four at a time with the page dots under them.
3. **The main image**, in the middle.
4. **The bottom bar**, now a column down the right edge, with **Mutate** as its spark alone.

Everything works as it does upright: the same gestures, buttons and messages. A sheet comes in
from the left, the full height of the screen and at most 380 pixels wide, so it covers the tiles
and leaves the main image in view:

![The More sheet open with the phone sideways](shot:phone-landscape-sheet)

1. **The More sheet**, down the left side. Drag its grip down, tap the grip, or tap the dimmed
   screen to close it.
2. **The main image**, still in view beside it.

On the largest phones turned sideways (more than 900 pixels wide), the hint on the main image
doesn't show by itself when the screen appears; touch the image to see it.

## Narrow phones

On phones 430 pixels wide or less (most phones, held upright) the bar's round buttons are 40
pixels across instead of 48, and closer together. On phones 380 pixels wide or less, **Mutate**
shows only its spark, as a round button like the others:

![A phone 360 pixels wide](shot:phone-narrow)

1. **Mutate**, as its spark alone. It works the same.

On wider screens held upright (the phone layout on a tablet, say) the buttons are full size and
**Mutate** shows its name.

## What the phone leaves out

The phone layout is made for exploring, so it leaves these out. Switch to the desktop layout
([Switching layouts](#switching-layouts)), or use a tablet or computer, when you need them.

- **Keyboard shortcuts**: none in the phone layout, even with a keyboard attached. Only the cards
  in the Library sheet should answer a keyboard's keys, as in
  [Keys in the Library](library.md#keys-in-the-library); see
  [A keyboard on a phone](shortcuts.md#a-keyboard-on-a-phone).
- **The right-click menu**: none. Its choices are in the More sheet (**Picture** for sending to
  Texture Forge, **Motion** for **Animate**); to add the look to Layer Forge, use **Add look…** in
  Layer Forge's **Layers** section, or a saved look's actions in the Library.
- **Dropping files** on the window: not on a phone. **Add image** and **Open image…** pick files
  instead.
- **Redo**: none. **Undo** is in the bottom bar.
- **Dials**: only the Motion dials, plus buttons for Fluid Lab's materials and a picture's Mode.
  The other dials change through the ring and **Randomize**.
- **Locks**: padlocks only on the Motion dials. No **Pattern** lock, no gradient lock; locks set
  in the desktop layout on the same device still hold.
- **The gradient editor**: only the eight palettes. No color stops, **Random palette**,
  **Reverse** or **Space stops evenly**.
- **The lineage strip**: none. **Undo** goes back through what you adopted.
- **The Export popover**: no choices of size or length. A picture is 2,048 pixels on its long
  side; a video is 1080p at 30 frames a second, at most 60 seconds; a GIF is 480 pixels, at most
  20 seconds. A video is always of the main image, never of a tile or a saved look, and a saved
  look has **Share image** instead of **Export PNG…**. There's no **Export stills…** either:
  **Share stills** shares a batch of stills instead, at most 4K, with no folder to choose.
- **The Library rail, drawer and gallery**: the Library sheet takes their place, with the same
  tabs, filters, cards, **Import…** and **Export…**; a long press on a card opens its actions.
- **In Layer Forge**: no layer dials, no **Replace…** for a missing image, no "Ring can change
  this layer", and rows don't drag (use **↑** and **↓**).
- **In Animation Forge**: none of the Animation Forge section (shapes, Amount, Speed, Offset) and
  no **Replace…**; the ring and **Randomize** set the motions.
- **Studio Forge**: not in the phone layout at all. There's no Studio chip, and a saved Studio
  Forge look says "Can't open on this device"; see [Studio Forge](studio-forge.md).
- **The device badge**: the phone layout has none.

Two things a phone might be expected to do aren't part of Lumen Forge at all: it doesn't install
itself as a home-screen app (you open it in the browser each time; see
[On a phone or tablet](install.md#on-a-phone-or-tablet)), and a look can't be sent as a link. To
move looks between devices, use a [[Library file]]: **Export…** in the Library sheet on one, and
**Import…** on the other (see [Library files](library.md#library-files)).

## Tablets

A tablet gets the desktop layout, made for touch, with the device badge reading "Tablet" and the
**Phone layout** button beside it. Everything in the desktop layout works with your fingers; see
[A tablet](tour.md#a-tablet).

To use the phone layout on a tablet, tap **Phone layout**. It's the same phone layout as on a
phone, only larger: the buttons are full size, and held sideways the tablet uses the sideways
arrangement, with the sheets coming in from the left. To go back, open **⋯ More › Settings ›
Layout** and choose **Automatic** (or **Desktop**).

A tablet in the phone layout keeps a tablet's abilities: it draws the main image at up to 900
pixels and the tiles at up to 256, and brings in images up to 8,192 pixels on their long edge. On
an iPad, **Shake to mutate** should ask for permission as on an iPhone.

## Related

- [A tour of the screen](tour.md#the-phone-screen)
- [Your first look in ten minutes](first-look.md)
- [The ring of 12](ring.md#the-ring-on-a-phone)
- [Moving around the picture](navigating.md#on-a-phone-or-tablet)
- [The Library](library.md#the-library-sheet)
- [Exporting pictures](export-images.md#sharing-a-picture-from-a-phone)
- [Exporting videos and GIFs](export-video.md#sharing-a-video-or-gif-from-a-phone)
- [Settings](settings.md#the-phone-s-settings)
- [Gestures on a phone](shortcuts.md#gestures-on-a-phone)
- [Glossary](glossary.md)
