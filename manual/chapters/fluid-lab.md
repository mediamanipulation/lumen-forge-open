# Fluid Lab

Fluid Lab fills the picture with a liquid, soft blobs of color floating in it, and you
[[stir]] it by dragging across the main image. The fluid moves the way a real one would: it
swirls round your strokes, drifts on for a moment after you let go, and turns along the edges of
the picture as if they were the sides of a dish. Six [[material|materials]] make it behave like
water, honey, ketchup, oobleck, toothpaste or slime: honey moves slowly, ketchup gets runnier as
you stir it, oobleck stiffens, toothpaste stays put until you push hard enough, and slime springs
partway back. Its tab's tooltip sums it up: "Stir thick and thin fluids".

It's the sixth [[forge]]: the sixth tab in the desktop top bar (key **6**), and the **Fluid** chip
on a phone. On the few devices that can't run it, it isn't there at all; see
[If Fluid Lab isn't there](#if-fluid-lab-isn-t-there).

## What Fluid Lab makes

Before you stir, Fluid Lab shows soft blobs of color from the look's [[gradient]], sitting still.
When you stir, Fluid Lab works out where every bit of the fluid moves, the way a real liquid would
flow, and draws the blobs carried along to their new places. It doesn't smear paint around: it
draws the blobs afresh, bent by the fluid, so a stirred look stays sharp at any size you export
it.

![Six Fluid Lab looks: the starting look and five stirred ones, drawn side by side](shot:fluid-gallery)

Under each picture are the material and the main dials that differ from the [[starting look]],
how it was stirred, and then the palette. The starting look is still fluid, not yet stirred, in
the Lagoon palette.

Where the blobs lie comes from the look's random [[pattern]]: lock **Pattern** to keep them while
the ring varies the rest (see [Locking the pattern](locks-randomize.md#locking-the-pattern)).

## Stirring

To stir the fluid:

1. Click the **Fluid Lab** tab, or press **6**.
2. Drag across the main image.

The fluid moves under the pointer as you drag. When you let go, it drifts on and then holds
still: Fluid Lab works the fluid out for 3 seconds after each stroke and then stops until your
next one, even if a thin fluid hadn't quite come to rest.

![Fluid Lab after one figure-eight stroke across the main image](shot:fluid-stirred)

1. The main image, stirred.
2. A tile of the ring. Every tile shows your stir, with its own blobs, colors and dials; see
   [The ring and Randomize](#the-ring-and-randomize).
3. **Clear stir**, now that there's a stir to clear. See [Clear stir](#clear-stir).
4. **Undo**, which takes the stroke back.

Some things about stirring:

- **A stroke** starts once the pointer has moved more than 4 pixels with the button down, and
  ends when you let go, when another window takes the focus, or when you switch to another forge.
  Holding the button down without moving still counts as stirring time (see
  [When the stir log is full](#when-the-stir-log-is-full)).
- **Each stroke is one step** for **Undo**. **Undo**, **Redo** and **Clear stir** do nothing
  while you're in the middle of a stroke.
- **The stir is part of the look.** Fluid Lab keeps every stroke you make, with the brush size it
  had, and plays them again whenever it needs to: when you reopen Lumen Forge, open a saved look,
  change the material, or choose another Format. Playing a long stir again takes a moment, and
  you may see the fluid move while it catches up. When you pause between strokes, Fluid Lab keeps
  up to 3 seconds of the pause: the fluid had stopped by then anyway.
- **The picture can't be slid or zoomed.** Dragging stirs, and the wheel or a pinch changes the
  brush. The right mouse button never stirs; while you're stirring, it doesn't open the menu.
- **The Format** sets the shape of the fluid's dish: choose another and your stir is played again
  in the new shape, so the swirls come out a little differently. See
  [Fluid Lab's fluid](format.md#fluid-lab-s-fluid).

The gestures are also in [Fluid Lab: dragging stirs](navigating.md#fluid-lab-dragging-stirs), in
"Moving around the picture".

### Brush size

Brush size sets how wide a path each stroke stirs, from 0.01 to 0.2: it's the brush's reach as a
share of the picture's longer side, so the starting 0.050 reaches a twentieth of that side.
To change it, turn the mouse wheel over the main image (away from you for a wider brush, toward
you for a narrower one), pinch it on a touch screen (fingers apart for wider), or drag its slider
at the end of the Fluid Lab section.

A new brush size changes nothing on screen: the next stroke you stir uses it. Each stroke keeps
the size it was stirred with, so changing the brush never changes strokes you've already made.
Here is the same stroke, a wave across the middle, stirred into the still starting look three
times, with **Clear stir** between:

![The same wave stirred with a thin brush, the starting brush and a wide brush](shot:fluid-brush)

A thin brush barely stirs a fluid this thick; the starting brush pulls a wave through it; a wide
one sets the whole picture turning.

**The ring:** never changes Brush size, so it has no padlock, and a tile you adopt takes your
brush as it is now. Unlike the other dials without a padlock, it's kept by **Randomize** too. A
change of brush alone doesn't grow a new ring, since it changes how stirring works, not the
picture. Animation Forge can't set it moving.

### Clear stir

**Clear stir**, in the Mutation section, starts over with still fluid (its tooltip: "Start over
with still fluid"). It takes away every stroke, and keeps the material, the other dials, the
colors and the brush. It's grayed out until you've stirred, and it's one step for **Undo**, so
**Undo** brings the stir back. On a phone it's in **⋯ More › Mutation**.

### When the stir log is full

A look can hold about 3 minutes of stirring: 10,800 moments of a sixtieth of a second each, counted
only while a stroke is under way, not while you pause between strokes. When it's full, the stroke
you're making stops stirring, new strokes are ignored, and the hint along the bottom of the main
image changes to "Stir log full · Clear stir to start over" and stays up, even when the pointer is
elsewhere:

![A look whose stir log is full](shot:fluid-full)

1. The hint, which stays up while the log is full.

To stir again, press **Clear stir**, or press **Undo** until the log has room (the hint goes back
to the usual one). To keep the full look as it is, save it to the Library first.

## Materials

A material is a kind of fluid: how thick it is, and how it changes as you stir it. Five dials set
it (**Thickness**, **Stir response**, **Memory**, **Yield** and **Springiness**; see
[The material dials](#the-material-dials)), and six buttons above them set all five at once:
**Water**, **Honey**, **Ketchup**, **Oobleck**, **Toothpaste** and **Slime**.

![Fluid Lab's section of the inspector, showing the starting look's values](shot:fluid-panel)

1. The six material buttons. The material nearest the dials shows as pressed.
2. The caption "Closest: Water". It appears whenever the dials aren't exactly one material's.
3. **Thickness**, **Stir response**, **Memory**, **Yield** and **Springiness**: the material
   dials.
4. **Blob size**, **Softness** and **Contrast**: how the blobs look. See [The blobs](#the-blobs).
5. **Brush size**, with no padlock. See [Brush size](#brush-size).

To choose a material:

1. In the Fluid Lab section, click **Water**, **Honey**, **Ketchup**, **Oobleck**, **Toothpaste**
   or **Slime**.

The button sets all five material dials to that material's values. It's one step for **Undo**,
and it sets locked dials too: a padlock keeps the ring and **Randomize** away from a dial, not the
material buttons. Until you stir, a material changes nothing you can see, since still fluid looks
the same whatever it's made of. If you've stirred, Fluid Lab plays your whole stir again in the
new material, and the swirls come out as that material would have made them.

The pressed button is always the material nearest the dials, and the caption names it when the
dials don't quite match it: "Closest: Honey", say, after you choose Honey and then move
**Thickness** a little. The starting look reads "Closest: Water", because its Thickness is 0.300 where
Water's is 0: it's a fluid a little thicker than water. When the dials are within a hair of one
material's (0.02 all told), that button is pressed and the caption is empty.

| Material | Thickness | Stir response | Memory | Yield | Springiness |
|---|---|---|---|---|---|
| Water | 0 | 0 | 0 | 0 | 0 |
| Honey | 0.85 | 0 | 0 | 0 | 0 |
| Ketchup | 0.55 | −0.7 | 0.7 | 0.35 | 0 |
| Oobleck | 0.6 | 1 | 0 | 0.32 | 0 |
| Toothpaste | 0.3 | −1 | 0 | 0.6 | 0 |
| Slime | 0.3 | −0.2 | 0.3 | 0 | 0.4 |

Each clip below starts from the still starting look, presses the material's button and stirs a
figure eight over the middle of the picture, then shows the fluid for half a second more.

### Water

Every dial at 0: the thinnest fluid there is. It flows furthest, swirls right out to the edges of
the picture, and keeps moving after you let go.

![Water stirred with a figure-eight drag over 4 seconds](shot:clip-fluid-water)

### Honey

Thick (Thickness 0.85) and nothing else. A stroke carries it about a third as far as Water,
in smoother, softer shapes, and it slows to a stop soon after you let go.

![Honey stirred with the same figure eight over 4 seconds](shot:clip-fluid-honey)

### Ketchup

Fairly thick (Thickness 0.55), but it gets runnier as you stir it (Stir response −0.7), stays
runny for a while after (Memory 0.7), and needs a little push before it moves at all (Yield 0.35).
The faster you stir, the runnier it gets; in the clip it runs a little further than Honey.

![Ketchup stirred with the same figure eight over 4 seconds](shot:clip-fluid-ketchup)

### Oobleck

Oobleck, cornstarch stirred into water, stiffens where you stir it (Stir response 1), and a small
Yield (0.32) lets it come to rest. The faster you stir, the stiffer it gets: a quick stroke hardly
moves it. Stir slowly and it gives a little, but even the slow stir in the clip, twice as long as
the others, only smears it.

![Oobleck stirred with a slow figure eight over 8 seconds](shot:clip-fluid-oobleck)

### Toothpaste

Toothpaste holds still until you push hard enough (Yield 0.6). A gentle stroke barely moves it; a
strong one makes it flow, all the runnier for being stirred (Stir response −1); and it stops dead
when you stop.

![Toothpaste stirred with the same figure eight over 4 seconds](shot:clip-fluid-toothpaste)

### Slime

Slime flows when you stir it, and then springs partway back toward where it was (Springiness 0.4),
softened a little by stirring (Stir response −0.2, Memory 0.3). At the end of the clip, compare
its tight curls on the right with Honey's long tongues there: Slime has pulled partway back.

![Slime stirred with the same figure eight over 4 seconds](shot:clip-fluid-slime)

## The dials at a glance

| Dial | Range or options | Starts at | What it does |
|---|---|---|---|
| [Thickness](#thickness) | 0 to 1 | 0.300 | how thick the fluid is: water at 0, honey at 0.85 |
| [Stir response](#stir-response) | −1 to 1 | 0.000 | whether stirring thins the fluid (below 0) or stiffens it (above 0) |
| [Memory](#memory) | 0 to 1 | 0.000 | how long stirring keeps the fluid thinned before it recovers |
| [Yield](#yield) | 0 to 1 | 0.000 | how hard you must push before the fluid moves at all |
| [Springiness](#springiness) | 0 to 1 | 0.000 | how far the fluid springs back after you stir |
| [Blob size](#blob-size) | 1 to 10 | 3.00 | how many blobs there are: higher makes more, smaller ones |
| [Softness](#softness) | 0 to 1 | 0.350 | how soft the blobs' edges are |
| [Contrast](#contrast) | 0.3 to 3 | 1.20 | how far the blobs' colors reach toward the gradient's ends |
| [Brush size](#brush-size) | 0.01 to 0.2 | 0.050 | how wide a path each stroke stirs; no padlock |

Every dial with a padlock works the same way with the ring and **Randomize**, unless its section
says otherwise: each tile of the ring may change it (a slider moves a little, more toward
**Wild**), **Randomize** gives it a new value at random, and its padlock keeps both away. See
[Locks and Randomize](locks-randomize.md), and, for what's special about the ring here,
[The ring and Randomize](#the-ring-and-randomize).

Fluid Lab has no motions of its own; see
[Fluid Lab doesn't move on its own](#fluid-lab-doesn-t-move-on-its-own).

## The material dials

The five material dials have no dial strips: until you stir, they change nothing you can see. The
material clips above show what they do together. Each dial changes how your stir plays: move one
after stirring and Fluid Lab plays the whole stir again with the new value, so the swirls re-form
as you drag the slider. The ring changes them like any slider, but a tile shows the change only
once you adopt it; see [The ring and Randomize](#the-ring-and-randomize). Animation Forge can't
set any of them moving, since the fluid isn't worked out while a look plays.

### Thickness

Thickness sets how thick the fluid is, from water at 0 to thicker than honey at 1 (Honey is 0.85).
A thicker fluid moves less far under the same stroke and stops sooner: compared with water, a
stroke carries it about 70 % as far at the starting 0.3, about half as far at 0.6, and less than a
quarter as far at 1. It also moves in smoother shapes.

**The ring:** moves it like any slider.

### Stir response

Stir response sets how stirring changes the fluid's thickness, where you stir. At 0 it doesn't:
the fluid is as thick fast as slow, like water or honey. Below 0, stirring thins it, the more the
faster you stir: Ketchup is at −0.7 and Toothpaste at −1. Above 0, stirring stiffens it, the more
the faster you stir: Oobleck is at 1, so a fast stroke hardly moves it.

**The ring:** moves it like any slider, so a tile you adopt may have crossed 0, turning a
thinning fluid into one that stiffens, or the other way round.

### Memory

Memory sets how long the fluid stays thinned after you stir it. At 0 it has no memory: stirring
changes it only while you stir. Above 0, stirring wears the fluid down so it's runnier where
you've stirred, and at rest it slowly thickens again, over about 7 seconds at 0.7 (Ketchup) and
about 10 at 1. Since Fluid Lab stops working the fluid out 3 seconds after each stroke
(see [Stirring](#stirring)), a fluid with a long memory is still part worn down when your next
stroke begins.

**The ring:** moves it like any slider.

### Yield

Yield sets how hard you must push before the fluid moves at all, like toothpaste in its tube.
At 0 any touch moves it. The dial starts gently, so low values make little difference: Ketchup's
0.35 holds back its slow strokes a little, and Oobleck's 0.32 helps it come to rest. At
Toothpaste's 0.6, a gentle stroke barely moves the fluid and a strong one does. From about 0.7
up, even a strong stroke moves it very little.

**The ring:** moves it like any slider. High values make a stiff fluid, so lock Yield low if you
want every tile to stir freely.

### Springiness

Springiness makes the fluid spring back toward where it was after you stir it, like slime or
jelly. At 0 it stays where you leave it. Slime's 0.4 lets it flow and then pull partway back. The
dial starts gently, and near 1 the fluid hardly moves at all.

**The ring:** moves it like any slider.

## The blobs

Three dials set how the blobs look, stirred or not. Their strips show the still starting look.

### Blob size

Blob size sets how many blobs fill the picture. Despite its name, the higher it goes, the smaller
and more numerous the blobs: at 1 a single blob fills half the picture, at 10 there are dozens.

![Blob size at five values from 1 to 10, on Fluid Lab's starting look](shot:strip-fluid-blobSize)

**The ring:** moves it like any slider. In Animation Forge, Blob size can be set moving.

### Softness

Softness sets how soft the blobs' edges are. At 0 the edges are hard, a clean cut between the
gradient's two ends; the higher it goes, the wider and hazier the blend from one to the other, and
at 1 the blobs are soft clouds with hardly an edge.

![Softness at five values from 0 to 1, on Fluid Lab's starting look](shot:strip-fluid-softness)

**The ring:** moves it like any slider. In Animation Forge, Softness can be set moving.

### Contrast

Contrast sets how far the blobs' colors reach toward the two ends of the gradient. At 0.3 they keep
to its middle, in muted tones with no darks or lights; at the starting 1.20 they reach both ends;
higher still, more of each blob takes an end's color and the edges look harder.

![Contrast at five values from 0.3 to 3, on Fluid Lab's starting look](shot:strip-fluid-contrast)

**The ring:** moves it like any slider. In Animation Forge, Contrast can be set moving.

## The ring and Randomize

The ring varies Fluid Lab's material dials, its blob dials, its colors and its pattern, as it does
any forge's dials. It never changes your stir or your brush: every tile shows your stir. A tile
you adopt keeps your stir and your brush as they are now.

But a tile can't show how its own material would stir. Working the fluid out takes time, so
Fluid Lab does it once, for the main image, and draws every tile through that same fluid, with
the tile's own blobs, colors and pattern. When you adopt a tile whose material differs from yours,
Fluid Lab plays your stir again in the tile's material, and the swirls change:

![A tile of the ring, and the same tile once adopted: the stir played again in its material, which is near Slime](shot:fluid-adopt)

The lineage strip's pictures are drawn through your fluid as it is now too, so an earlier look
with a different stir shows the current one until you click it.

**Randomize** (or **R**) in Fluid Lab picks one of the six materials at random and nudges each of
its five dials by up to 5 % of the dial's range, so the caption usually reads "Closest: …" with
the material it picked. Dials you've locked keep their values. **Blob size**, **Softness** and
**Contrast** get new values, mostly near the middle of their ranges, and the colors and the
pattern change unless they're locked. Your stir and your brush stay as they are; **Clear stir** is
how to start over with still fluid. See [Randomize](locks-randomize.md#randomize).

## Fluid Lab doesn't move on its own

Fluid Lab has no motions of its own: its Motion section holds only **Loop length** and **Mode**.
Pressing **Play** starts the clock but changes nothing, and says "Nothing moves yet: turn up a
Motion dial, or right-click and Animate" (on a phone, "Nothing moves yet: turn up a Motion dial,
or Animate from More"). The fluid doesn't play your stir with the clock either: a stirred fluid
holds still while a look plays. Playing a stir back as you stirred it isn't built. See
[Motion](motion.md) for **Play**, the time bar, Loop length and Mode.

So the Export popover's Video tab says "This look doesn't move. Turn up a Motion dial, or Animate
it." (see [A look that moves](export-video.md#a-look-that-moves)), and on a phone **Share video** and **Share GIF** are grayed out ("This look doesn't move").
To make a Fluid Lab look move, take it to Animation Forge: right-click the main image and click
**Animate** (on a phone, **⋯ More › Motion › Animate**). There, **Blob size**, **Softness** and
**Contrast** can be set moving, while the stirred fluid holds still. The material dials and
**Brush size** can't move, and you can't stir the look there.

## Saving and exporting a stirred look

- **Saving** works as in any forge (☆, **S**, or a tile's ★). The look's picture in the Library is
  taken from the fluid as it is when you save, and kept as it is: Lumen Forge never draws it
  again, even when the look comes in from a Library file.
- **A tile you save with ★** is pictured as the tile showed it, through your fluid. Open it later
  and its stir plays in the tile's own material, so it can look different from its picture.
- **Opening a saved look** plays its stir again, which takes a moment for a long stir.
- **Exporting the main image** works as in any forge. The export waits until the fluid has
  settled, then draws the picture at full size, sharp at any size.
- **Exporting from the Library** can't be done: a Fluid Lab look's ⬇ button and its **Export
  PNG…** item are grayed out, and pointing at them says "Open it to export: its stir only plays on
  screen". On a phone, the look's **Share image** is grayed out. Open the look first, then use
  **Export**. This goes for every Fluid Lab look, stirred or not, and for looks that hold one,
  such as a Texture Forge look with a Fluid Lab picture. See
  [Exporting a picture of a saved look](library.md#exporting-a-picture-of-a-saved-look).

## Using a look in other forges

On the desktop, right-click the main image for a menu (see
[The right button](navigating.md#the-right-button)):

- **View full screen** shows the main image alone, as large as the screen allows; see
  [One picture full screen](review-stills.md#one-picture-full-screen).
- **Add to Layer Forge** puts the look on top of Layer Forge's stack of layers, and switches to
  Layer Forge. A stack can hold only one Fluid Lab look, stirred or not, since there's only one
  fluid to stir: if it has one already, the item is grayed out, and pointing at it says "Only one
  layer can hold a stir". When the stack is full, it says "Layer Forge holds 6 layers at most".
- **Add to Studio Forge** puts the look on Studio Forge's timeline as a clip, and switches to
  Studio Forge; see [Adding clips](studio-forge.md#adding-clips).
- **Animate** takes the look to Animation Forge, switches there and starts playing; see
  [Fluid Lab doesn't move on its own](#fluid-lab-doesn-t-move-on-its-own).
- **Warp**, **Relief** and **Blend**, under **Open in Texture Forge**, send the picture to Texture
  Forge, to bend, emboss or blend it with a texture; see [Pictures](pictures.md).
  The picture keeps the stir it was sent with, even if you stir on in Fluid Lab afterwards.
  Texture Forge draws it by playing that stir again, so it can take a moment to appear, and again
  each time you switch between Fluid Lab and Texture Forge.

On a phone, **Animate** is in **⋯ More › Motion**, and **Warp**, **Relief** and **Blend** are in
**⋯ More › Picture**, under "Send to Texture Forge".

## On a phone

On a phone, Fluid Lab is the **Fluid** chip. Drag one finger across the main image to stir, and
pinch to change the brush size: the hint reads "Drag to stir · pinch to change the brush". No
stroke starts while two fingers are down, and once you're stirring with one finger, a second is
ignored.

The phone shows none of Fluid Lab's dials: its controls are in the **⋯ More** sheet.

![Fluid Lab on a phone, stirred, with the More sheet open at its Material buttons](shot:fluid-phone)

1. **Clear stir**, in the Mutation section.
2. The six material buttons, under **Material**: the phone's only way to choose how the fluid
   behaves.
3. The "Closest:" caption, as on the desktop.

The ring, **Randomize** and the **Palettes** buttons change the rest. **Undo** is in the bottom
bar; a phone has no **Redo**.

## If Fluid Lab isn't there

Fluid Lab works the fluid out on the graphics chip, and needs a kind of drawing (float render
targets) that a few graphics chips can't do. On those, Fluid Lab's tab and chip aren't there, the
forges after it move up a place (Layer Forge becomes key **6** and Animation Forge **7**), and saved
Fluid Lab looks show "Can't open on this device" in the Library. See
[Fluid Lab needs a little more](welcome.md#fluid-lab-needs-a-little-more).

If the graphics driver resets while Lumen Forge is open, the fluid stops: strokes do nothing until
you reload Lumen Forge.

## Tips

- **Start slow.** Stir with the starting brush and a few slow strokes, then look at the ring before
  stirring more.
- **Try a material on the same stir.** Stir once, then click each material button in turn: the
  same stroke plays out six ways. **Undo** goes back through them.
- **Clean shapes.** Set **Softness** to 0 for blobs with hard edges, which show every fold of the
  stir.
- **Big swirls.** Lower **Blob size** to 1 or 2 and stir with a wide brush.
- **Fine marbling.** Raise **Blob size** to 8 or more, choose **Water** and stir with small,
  quick strokes.
- **Oobleck needs patience.** Stir it slowly: fast strokes only stiffen it.
- **Keep a stir while you explore.** The ring never changes your stir, so press **Space** for new
  colors and blobs on the same swirls; lock the material dials to keep the material too.
- **Save, then clear.** A look holds about 3 minutes of stirring. When it's full, save it to the
  Library, then press **Clear stir** to start a new one.

## Related

- [Moving around the picture](navigating.md)
- [Format](format.md)
- [The ring of 12](ring.md)
- [Locks and Randomize](locks-randomize.md)
- [Undo and redo](undo.md)
- [Color](color.md)
- [Texture Forge](texture-forge.md)
- [Glossary](glossary.md)
