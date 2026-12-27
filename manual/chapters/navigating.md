# Moving around the picture

The main image isn't only for looking at. Drag across it, turn the mouse wheel over it or pinch it
with two fingers, and you move around inside the picture: slide it, zoom into it, swing a light
round it. Each forge decides what the gestures do. This chapter covers the gestures, the hint
that names them, what they do in each forge that has a main image to move, Texture Forge's endless zoom, Fractal
Forge's zoom into the pointer, Layer Forge's selected layer, Fluid Lab's stirring, and the right
mouse button.

## The three gestures

- **Drag**: press the mouse button on the main image, move the mouse, and let go. With a finger:
  touch the image, slide, and lift.
- **Turn the mouse wheel** over the main image: away from you (up) or toward you (down). On a
  laptop's touchpad, a two-finger scroll up or down does the same.
- **Pinch** (on a touch screen): put two fingers on the main image and move them apart or
  together. Moving both fingers along together does what a drag does at the same time.

Only the main image takes these gestures: the ring's tiles and the lineage strip don't (a phone's
tiles have swipes of their own; see [The ring on a phone](ring.md#the-ring-on-a-phone)). A few
more things worth knowing:

- **A drag carries on past the edge.** Once a drag has started on the main image, it goes on
  following the pointer outside the image until you let go.
- **Play and the time bar have presses of their own.** A drag that starts on the Play button or
  on the time bar doesn't move the picture. The wheel still works over them.
- **The right mouse button never drags.** It opens a menu instead; see
  [The right button](#the-right-button).
- **In a small window** (900 pixels wide or less) the page scrolls, but the wheel over the main
  image acts on the picture instead of scrolling the page. To scroll, turn the wheel with the
  pointer somewhere else.

Gestures change dials. Most forges show those dials in the inspector, so you can watch their
sliders move as you drag, and set them exactly with the sliders instead. A drag, a turn of the
wheel and a pinch, one after the other, make one step for **Undo** as long as each follows within
about a second (see
[Quick changes to the same thing make one step](undo.md#quick-changes-to-the-same-thing-make-one-step)).
A moment after you stop, the ring grows again around the main image.

In Gradient Lab, Texture Forge, Fractal Forge and Signal Rain, the gestures set dials that only
say where you're looking (see
[Dials without a padlock](looks-dials-forges.md#dials-without-a-padlock)). The ring never changes
those, so every tile shows the same view as the main image, and **Randomize** puts them back where
the forge starts: the picture centered and unzoomed again. In Spheroid Forge and Layer Forge the
gestures set the look's own dials, which the ring and **Randomize** do change.

## The hint

Point at the main image and a [[hint]] appears along its bottom edge, saying what the gestures do in
this forge:

![The main image in Gradient Lab, with the pointer over it](shot:nav-hint)

1. The hint: "Drag to move the center · scroll to scale".

The hint fades when the pointer leaves the image. In a window 900 pixels wide or less, and on a
phone, it shows by itself for four seconds when the screen appears, then fades (if you've asked
your computer or phone to reduce motion, it stays). On anything with a touch screen, the hint says
"pinch" where it would say "scroll", even on a computer that also has a mouse.

| Forge | The hint | Dragging | The wheel or a pinch |
|---|---|---|---|
| Gradient Lab | "Drag to move the center · scroll to scale" | moves the center of the sweep (Center X, Center Y) | changes Scale |
| Spheroid Forge | "Drag to move the light · scroll to resize orbs" | swings the light round (Light angle) and up or down (Light height) | changes Size |
| Texture Forge | "Drag to slide the texture · scroll to zoom in or out forever" | slides the texture | zooms in or out, without end |
| Fractal Forge | "Drag to pan · scroll to zoom into the cursor" | slides the picture (Center X, Center Y) | zooms about the pointer (Zoom (log₂)) |
| Signal Rain | "Drag to slide the streaks · scroll to scale" | slides the streaks (Offset X, Offset Y) | changes Scale |
| Fluid Lab | "Drag to stir · scroll to change the brush" | stirs the fluid | changes Brush size |
| Layer Forge | "Drag to move the selected layer · scroll to scale it" | moves the selected layer (its Position X, Position Y) | changes the selected layer's Scale |
| Animation Forge | "Drag to move the look · scroll to zoom" | what it does in the forge of the look it holds | what it does in that forge |
| Alien Forge | "Drag to move the light · scroll to zoom" | moves the light over the surface (Light angle, Light height) | zooms about the pointer (Zoom, Position X, Position Y) |

On a touch screen, for example, Gradient Lab's hint reads "Drag to move the center · pinch to
scale". The sections below take the forges one at a time.

## Gradient Lab

- **Drag** to move the center of the sweep: the point the colors swirl round follows the pointer.
  It changes **Center X** (from −1 to 1) and **Center Y** (from −0.5 to 0.5), and stops at their
  ends.
- **The wheel or a pinch** changes **Scale** (from 0.2 to 3). In Gradient Lab, turning the wheel
  away from you, or spreading your fingers, lowers Scale and makes the sweep smaller; turning it
  toward you, or pinching your fingers together, makes the sweep larger. That's the other way
  round from the other forges, where away from you makes things bigger.

Center X, Center Y and Scale are all in the Gradient Lab section too. Center X and Center Y have
no padlock; Scale has one, since it's one of the look's own dials that the ring changes.

## Spheroid Forge

Spheroid Forge's gestures move its light and resize its orbs:

- **Drag sideways** to swing the light round the orbs: it changes **Light angle**, which goes
  round and round from 0 to 360. A drag the whole height of the image turns the light two-thirds
  of the way round.
- **Drag up or down** to raise or lower the light: it changes **Light height**, from 5 (low, from
  the side) to 85 (high, from almost straight above). Up raises it.
- **The wheel or a pinch** changes **Size**, from 0.2 to 2.5: every orb grows or shrinks together.
  Away from you, or fingers apart, makes them bigger.

![Spheroid Forge before and after a drag up and to the right, a quarter of the image each way, drawn side by side](shot:nav-spheroid)

These are the look's own dials, with padlocks, and the ring changes them like any other. A
padlock doesn't stop a drag: you can always move a locked dial yourself.

## Texture Forge: endless zoom

Texture Forge can zoom into its texture, or out of it, as far as you like. Its [[endless zoom]]
never runs out of detail: as you go deeper, finer detail fades in and the coarsest fades out, so
the texture never turns blurry or blocky.

- **Drag** to slide the texture. It follows the pointer, whatever the texture's **Rotation** and
  **Stretch**.
- **The wheel or a pinch** zooms in (away from you, or fingers apart) or out (toward you, or
  fingers together) about the point under the pointer, which stays where it is.

![Texture Forge's starting look, then 10 and 30 doublings in, drawn side by side](shot:nav-texture-zoom)

A "doubling" is a zoom to twice as close: 10 doublings in is 1,024 times closer, 30 doublings
about a billion times. The texture at each depth is new, but always of the same kind.

The depth and the place you've zoomed to belong to the look, so they're saved with it in the
Library and exported exactly. They have no slider in the panel, and the gestures leave the
panel's dials alone: **Scale** still sets the size of the texture's features, and **Offset X** and
**Offset Y** still slide it, on top of wherever you've zoomed to (far zoomed in, the smallest move
of those two sliders jumps a very long way).

- **The limits** are 4,096 doublings in (a magnification with over 1,200 digits) and 1,000 out,
  far past anything you'd reach with the wheel.
- **Zooming out** works the same way: however far out you go, the texture stays a texture.
- **The ring** shows its tiles at your depth.
- **Getting back** to where the forge started: there's no button for it. Zoom back by hand,
  press **Undo** (each burst of gestures is one step), click an ancestor in the lineage strip, or
  press **Randomize**, which centers and unzooms the view along with changing everything that
  isn't locked.

Texture Forge's **Dive** dial, in its Motion section, zooms by itself while the look plays. Mid-dive,
a drag or a turn of the wheel acts on the picture as you see it at that moment.

## Fractal Forge: zooming into the cursor

- **Drag** to slide the picture. It follows the pointer, also when **Rotation** has turned it.
- **The wheel or a pinch** zooms in or out about the point under the pointer (for a pinch, the
  point between your fingers): that point stays where it is while everything else grows or shrinks
  around it. Away from you, or fingers apart, zooms in.

To look closer at one part of the set, put the pointer on it and turn the wheel away from you:

![Fractal Forge's starting look, the pointer resting on the "seahorse valley" between the set's two largest parts](shot:nav-fractal-before)

1. The point under the pointer.

![Four doublings later: 16 times closer, the same point still under the pointer](shot:nav-fractal-after)

1. The same point, now in the middle of a valley of spirals.

The view is three dials in the Fractal Forge section, none with a padlock: **Center X**,
**Center Y** and **Zoom (log₂)**. Each step of 1 on **Zoom (log₂)** is a doubling: twice as
close. It runs from −1 (twice as far out as the forge starts) to 17 (131,072 times closer), and
the wheel stops at those limits. Dragging isn't held to the Center sliders' range (−2.5 to 2.5):
past it, the slider waits at its end while its number and the picture go on moving.

## Signal Rain

- **Drag** to slide the streaks: it changes **Offset X** and **Offset Y**, each from −50 to 50, and
  stops at their ends. With **Angle** at 0 the streaks follow the pointer; at another angle they
  slide at a slant to it.
- **The wheel or a pinch** changes **Scale**, from 0.5 to 4. Away from you, or fingers apart,
  makes the streaks bigger and fewer; toward you, smaller and more of them.

Scale, Offset X and Offset Y are in the Signal Rain section, without padlocks.

## Fluid Lab: dragging stirs

In Fluid Lab the main image is a fluid, and a drag [[stir|stirs]] it instead of moving the
picture:

- **Drag** to stir. The fluid moves with the pointer, and goes on moving for a moment after you
  let go, then settles. A press only becomes a stroke once the pointer has moved more than a few
  pixels.
- **The wheel or a pinch** changes **Brush size**, from 0.01 to 0.2: how wide a path each stroke
  stirs. Away from you, or fingers apart, makes it wider. It changes nothing on screen; the next
  stroke you stir uses it. The ring doesn't grow again for it.

![Water stirred with a figure-eight drag across the main image](shot:clip-fluid-water)

Fluid Lab's picture can't be slid or zoomed. Some things about stirring:

- **Each stroke is one step** for **Undo**. A stroke ends when you let go, when another window
  takes the focus, or when you switch to another forge.
- **Clear stir**, in the Mutation section, starts over with still fluid.
- **The stir has a limit**: about three minutes of stirring in all. After that, new strokes are
  ignored, and the hint changes to "Stir log full · Clear stir to start over" and stays up until
  you clear the stir (or **Undo** back past the limit).
- **On a touch screen**, a pinch sets the brush size, and no stroke starts until all your fingers
  are lifted; while you stir with one finger, a second finger is ignored.

[Fluid Lab](fluid-lab.md#stirring) explains stirring, the brush and the six materials in full.

## Layer Forge: moving the selected layer

Layer Forge stacks layers (other looks and your own images), and its gestures move and resize
one of them: the selected layer, the one whose row is lit in the inspector's **Layers** section.
At first that's the top layer. To choose another, click its row.

- **Drag** to move the layer: it follows the pointer. It changes the layer's **Position X** and
  **Position Y**, each from −1 to 1 (one image-height from the middle), and stops at their ends.
- **The wheel or a pinch** changes the layer's **Scale**, from 0.25 to 4, about the point under
  the pointer, which stays where it is. Away from you, or fingers apart, makes the layer bigger.

![Layer Forge with its Gradient Lab layer selected, made half its size with the wheel and dragged up and to the right](shot:nav-layers)

1. The selected layer's row, lit.
2. The main image. The Gradient Lab layer is now half as big, and with its **Edges** on
   **Mirror**, mirrored copies of it fill the space around it.
3. The layer's **Position X**, now 0.250. **Position Y** below it is 0.250 too.
4. The layer's **Scale**, now 0.50.

With no layers, the gestures do nothing. A hidden layer moves too, though you can't see it.
**Rotate** has no gesture: use its slider. On a phone, choose the layer in **⋯ More › Layers**,
close the sheet (tap above it), then drag or pinch the main image.

## Animation Forge

Animation Forge's hint is always "Drag to move the look · scroll to zoom", but the gestures do
what they do in the forge of the look it holds: drag an animated Texture Forge look and the
texture slides; turn the wheel and it zooms without end. The changes go into the held look, and
each burst is one step for **Undo** in Animation Forge.

A few held looks don't take gestures: a Layer Forge stack and one of your images don't move at
all, and a Fluid Lab look can't be stirred here (the wheel changes only the brush size it keeps).

## The right button

The right mouse button never drags, zooms or stirs. On the desktop, a right-click on the main
image opens a menu where you clicked:

![The menu a right-click on the main image opens](shot:nav-menu)

**View full screen** shows the main image alone, as large as the screen allows (see
[One picture full screen](review-stills.md#one-picture-full-screen)). **Add to Layer Forge** adds
the look as a layer in Layer Forge, **Animate** takes it to Animation Forge to set its dials
moving, **Add to Studio Forge** puts it on Studio Forge's timeline as a clip (see
[Adding clips](studio-forge.md#adding-clips)), and **Warp**, **Relief** and **Blend**, under **Open in Texture Forge**, send it to Texture
Forge as a picture (see [Pictures](pictures.md)). Layer Forge's menu
leaves out **Add to Layer Forge**, Animation Forge's leaves out **Animate**, and Studio Forge's
leaves out **Add to Studio Forge**. An item that can't
be used for this look is grayed out; point at it to see why. **Esc**, a click anywhere else, switching to
another window or a change of forge closes the menu. While you're stirring in Fluid Lab, the right
button doesn't open it. A ring tile has a right-click menu of its own; see
[A tile's right-click menu](ring.md#a-tile-s-right-click-menu).

A phone has no menu on the main image: the **⋯ More** sheet holds **Animate** (under **Motion**)
and **Send to Texture Forge** (under **Picture**), and in Layer Forge its **Layers** section adds
looks.

## On a phone or tablet

Your fingers do what the mouse does:

- **One finger** drags (or, in Fluid Lab, stirs).
- **Two fingers** pinch: apart or together to do what the wheel does, and moving along together
  to do what a drag does, both at once. Forges that zoom about the pointer zoom about the point
  between your fingers.

On a phone, the browser's own pinch-to-zoom is turned off, so a pinch always acts on the picture.
The hint says "pinch" instead of "scroll", and shows for four seconds when the screen appears. A
tablet works the same way in the desktop layout; with a mouse attached, the wheel and the right
button work as on a computer.

## Related

- [A tour of the screen](tour.md)
- [Looks, dials and forges](looks-dials-forges.md)
- [Undo and redo](undo.md)
- [Format](format.md)
- [Color](color.md)
- [Glossary](glossary.md)
