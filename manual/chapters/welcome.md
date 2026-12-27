# Welcome to Lumen Forge

Lumen Forge makes pictures, still or moving. You pick a starting point, Lumen Forge shows you
twelve variations of it, and you keep the ones you like. A few minutes of picking and nudging
turns a plain swirl of color into something of your own, which you can save, export as a large
image, or turn into a video.

This manual explains everything Lumen Forge does, for someone who has never used it or any app
like it. Every word it uses for a part of the app is explained the first time it comes up, and
gathered in the [glossary](glossary.md).

To open this manual from Lumen Forge, click **?** at the right end of the top bar, or on a phone
tap **⋯** (More) and then **Manual** at the end of the sheet.

## What Lumen Forge makes

Every picture comes from a [[forge]]: a small picture-making machine with its own style. Lumen
Forge has ten. Each describes itself in a few words, which the app shows when you point at its
name:

| Forge | Number key | What it makes, in its own words |
|---|---|---|
| Gradient Lab | 1 | "Shaped, swirled and distorted color sweeps" |
| Spheroid Forge | 2 | "Lit, glassy, gradient-mapped orbs" |
| Texture Forge | 3 | "Warped noise, marble, cells and wood with relief lighting" |
| Fractal Forge | 4 | "Mandelbrot, Julia, Burning Ship and Tricorn sets" |
| Signal Rain | 5 | "Smeared video streaks, dashes and halos" |
| Fluid Lab | 6 | "Stir thick and thin fluids" |
| Layer Forge | 7 | "Stack looks and images that bend, mask, light, recolor and coat each other" |
| Animation Forge | 8 | "Set any look's dials in motion" |
| Studio Forge | 9 | "Cut looks together on a timeline" |
| Alien Forge | 0 | "Surfaces from stranger math, in chrome, oil, bone and living skin" |

A picture made by a forge is called a [[look]]. A look is really a recipe: the forge, plus the
setting of each of the forge's [[dial|dials]] (how many orbs, how much twist, which colors).
Because a look is a recipe and not a fixed picture, Lumen Forge can draw it at any size, from a
small tile on the screen to an image 8,192 pixels across.

![Fractal Forge open on the desktop: the main image in the middle, twelve variations around it, and the dials on the right](shot:welcome-screen)

You work with looks in a few simple ways:

- **Mutate.** Around the [[main image]], Lumen Forge shows a [[ring]] of twelve
  [[mutation|mutations]]: copies of your look with some dials changed at random. The ones near
  the top left change a little; the ones further around change a lot.
- **Adopt.** Click (or tap) a mutation you like, and it becomes the main image. A new ring grows
  around it, and you carry on from there.
- **Adjust.** Change any dial yourself, and [[lock]] the ones you want mutations to leave alone.
- **Keep.** Save looks to the [[Library]], export them as PNG images, or export moving looks as
  MP4 videos or GIFs. Mark saved looks to keep or reject, look through them full screen, and export
  the keepers all at once. See [The Library](library.md),
  [Reviewing and exporting stills](review-stills.md), [Exporting pictures](export-images.md) and
  [Exporting videos and GIFs](export-video.md).

Looks can move, too. Most forges have dials that set parts of the look in motion, and Animation
Forge can set any dial of any look in motion (see [Motion](motion.md)).

![Texture Forge's starting look with its Dive motion turned up: the picture zooms into itself](shot:clip-textures-mDive)

[A tour of the screen](tour.md) names every part of the screen, and
[Your first look in ten minutes](first-look.md) walks you through making and saving a look.

## Three ways to run it

Lumen Forge is the same app in three places. Your looks travel between them as files (the
Library's **Export…** and **Import…**), but each place keeps its own Library.

### The Windows app {badge:windows}

A program you install on a Windows PC. It opens in its own window, saves files where you choose
in Windows' own Save dialog, and keeps its Library on that PC.
[Installing and opening](install.md#the-windows-app) explains which installer to pick.

### In a web browser {badge:browser}

The same app as a web page, at **https://mediamanipulation.com/lumen/**. There's nothing to
install. Exports arrive as browser downloads, and the Library is kept in that browser on that
computer. See [In a web browser](install.md#in-a-web-browser).

### On a phone {badge:phone}

Open the same web address in the phone's browser. Lumen Forge sees that it's on a phone and
shows the **phone layout**: a screen made for a thumb, with four mutations at a time, the main
image, and a bar of buttons along the bottom. Pictures and videos go to the phone's share sheet,
so you can send them to a photo app, a message or a friend. See
[The phone screen](tour.md#the-phone-screen), and [Lumen Forge on a phone](phone.md) for all of it.

### On a tablet {badge:tablet}

A tablet uses the web address too, but gets the full **desktop layout**, made for touch, with a
**Phone layout** button in case you prefer the phone's. See [A tablet](tour.md#a-tablet).

## What differs between them

Almost everything works everywhere. These are the differences:

| | Windows app | Browser on a computer | Tablet | Phone |
|---|---|---|---|---|
| Screen | desktop layout | desktop layout | desktop layout, plus a **Phone layout** button | phone layout |
| Device badge | "Windows app" | "Browser" | "Tablet" | none (the phone layout has no badge) |
| Saving a PNG or video | Windows' Save dialog; cancel it and Lumen Forge says "Cancelled" | a browser download; Lumen Forge says "Saved…" even if you cancel the download, because it can't tell | as a browser | the share sheet, after a "Share image" (or "Share video") button; where the browser can't share files, a download |
| The Library's **Import…** | Windows' Open dialog | the browser's file picker | the browser's file picker | the browser's file picker |
| The Library's **Export…** | Windows' Save dialog | a download | a download | a download |
| A batch of stills | **Export stills…**, into a folder picked in Windows' folder dialog | **Export stills…**: into a folder in Edge and Chrome, as downloads in other browsers | as a browser | **Share stills**, through the share sheet, in groups; up to 4K |
| The full-screen viewer | fills the screen | fills the screen | fills the screen | fills the screen where the browser allows it, else the page; taps and swipes |
| Opening an image file | the file picker | the file picker | the file picker | the file picker |
| Dropping image files on the window | yes | yes | yes | no |
| Keyboard shortcuts | all | all | all, with a keyboard | none |
| Right-click menus on the main image and the ring's tiles | yes | yes | with a mouse | no: the **More** sheet and the press-and-hold menus take their place |
| Dials | all | all | all | only the Motion dials; colors as palette buttons, Fluid Lab's materials and Alien Forge's surfaces and skins as buttons |
| Sharpness on screen: the most pixels on the long edge of the main image, and of a tile | 1,024 and 384 | 1,024 and 384 | 900 and 256 | 720 and 200 |
| Largest image you can bring in | 8,192 pixels on the long edge | 8,192 | 8,192 | 4,096 |

The sharpness row is only about drawing on the screen, which phones and tablets keep lighter so
they stay quick. Exports are drawn at the size you ask for.

On anything with a touch screen, the hints on the main image say "pinch" where a computer's say
"scroll", and the buttons on the ring's tiles are always shown instead of only when you point at
a tile.

On an iPhone (or an iPad switched to the phone layout), turning on **Shake to mutate** in **More ›
Settings** should ask your permission to use the motion sensor. If you refuse, the setting stays off
and Lumen Forge says "Motion access was refused, so shake stays off".

In the Windows app, each Save or Open dialog lets Lumen Forge read or write only the one file you
pick there. It can't look at anything else on your PC.

:::note
Your saved looks stay where you saved them. In the Windows app they live in Lumen Forge's own
data on that PC; in a browser, in that browser's data for the Lumen Forge site. Neither moves to
another computer by itself: the Library's **Export…** writes a file you can take anywhere and
**Import…** on the other side. See [Where your work is kept](storage.md).
:::

## What your computer needs

Lumen Forge draws everything with your device's graphics chip, through a feature of browsers and
of the Windows app called [[WebGL 2]]. Most computers, phones and tablets made in recent years
have it. Nothing else is needed: no account, no sign-in, and no internet connection once the app
is open, except to fetch the web page in the first place.

If WebGL 2 isn't available, Lumen Forge shows this instead of the app:

![The screen Lumen Forge shows on a machine without WebGL 2](shot:welcome-webgl)

The middle line gives the reason, so on your machine it can read differently from the one shown
here. To fix it:

1. Update your graphics driver (on Windows, through Windows Update or the graphics card maker's
   website).
2. In a browser, check that graphics acceleration is on. In Chrome and Edge the setting is
   called "Use graphics acceleration when available" (under **System** in Chrome, **System and
   performance** in Edge); restart the browser after turning it on.
3. Try another browser.

[Troubleshooting](troubleshooting.md) covers this and the other things that can go wrong.

### Fluid Lab needs a little more

Fluid Lab simulates a real liquid on the graphics chip, and for that it needs to draw in
high-precision color, which graphics people call float render targets. A few graphics chips can't.
On those, or if the simulation fails to start for another reason:

- Fluid Lab's tab isn't there at all, so the forges after it move up a place: Layer Forge is
  number key 6, Animation Forge 7, Studio Forge 8 and Alien Forge 9 (and 0 does nothing).
- Saved Fluid Lab looks show "Can't open on this device" in the Library.
- If you last left Lumen Forge on Fluid Lab, it opens on Gradient Lab instead.

Everything else works as usual.

## The device badge

In the desktop layout, next to the name "Lumen Forge" at the top left, a small badge, the
[[device badge]], says what Lumen Forge thinks it's running on (in a window under about 1,220 pixels
wide it's hidden, to make room for the forge tabs):

- **Windows app** (in teal): the installed Windows program.
- **Browser** (in gray): a web browser on a computer.
- **Tablet** (in amber): a browser on a device whose main input is a touch screen, at least 600
  pixels on its shorter side.
- **Phone** (in amber): the same, but less than 600 pixels on its shorter side. You see this
  badge only if a phone has been switched to the desktop layout; the phone layout has no badge.

A laptop with a touch screen counts as a computer, because its main input is the trackpad or
mouse: its badge says **Browser**.

Point at the badge with the mouse to see its tooltip, which reads "Running as:" and the badge's
word, then:

- " · touch input" if the device has a touch screen, even one that isn't its main input;
- " · file saving unavailable" if Lumen Forge is running inside another web page that won't let
  it hand you files (see [If Export says it can't save files](install.md#if-export-says-it-can-t-save-files)).

So a touch-screen laptop's badge says "Running as: Browser · touch input".

## Related

- [Installing and opening](install.md)
- [A tour of the screen](tour.md)
- [Your first look in ten minutes](first-look.md)
- [Troubleshooting](troubleshooting.md)
- [Glossary](glossary.md)
