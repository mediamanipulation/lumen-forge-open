# Studio Forge: design spec

## Goal

Cut looks together into one video. Pat asked (2026-12-04) for a "studio forge" where clips sit on
a timeline with six or seven basic transitions, can be made longer or shorter in the timeline, on
five layers, and render out up to 5 minutes; and for "anything else you think would help". The ask
came from wanting a dive longer than the Video tab's 60 seconds.

This is part 3 of the animation plan ([animation.md](animation.md), "Journeys": a sequence of
looks with transitions), grown into an editor. Sound stays in part 4.

Pat handed over the design ("I think you are focused, please continue"), so the choices below are
Claude's, listed for review under [Decisions](#decisions).

## What it is

Studio Forge is the ninth forge (key **9**), on the desktop layout only. Its screen has no ring:
a timeline is edited, not mutated.

- **The picture** at the playhead, with Play and the time bar, where the other forges have the
  main image and ring.
- **The timeline** under it: a toolbar, a ruler, and five tracks. Track 1 is the bottom; higher
  tracks cover lower ones.
- **The panel**: the timeline's summary, and the selected clip's settings.

A **clip** is a look (any forge's, or an imported image) with a place on the timeline:

| Setting | Range | Starts at | What it does |
|---|---|---|---|
| Starts at | 0 to 300 s | the end of its track | where the clip begins |
| Length | 0.5 to 300 s | one loop of a looping look (2 to 20 s), 8 s running free, 5 s still | how long it shows |
| Speed | 0.25× to 4× | 1× | how fast the look's own clock runs |
| Look starts at | any time | 0 | the look's own time at the clip's start |
| Opacity | 0 to 1 | 1 | how much of it shows over the tracks below |
| Blend | Layer Forge's eight modes | Normal | how it mixes with the tracks below |
| Arrives | a transition, 0.1 to 5 s, a direction | Crossfade 1 s after another clip, else Cut | how it comes in |
| Leaves | the same | Cut | how it goes out |

The timeline holds at most 5 minutes (300 s, a look's longest Loop length) and 200 clips. Clips on
one track never overlap.

### Transitions

Cut, and eight more: **Crossfade**, **Dip to black**, **Dip to white**, **Wipe**, **Push**,
**Zoom**, **Iris**, **Blur**. Wipe and Push move Right, Left, Up or Down.

- A clip's **Arrives** plays over its own first seconds. When the clip starts exactly where
  another ends on its track, that clip keeps playing underneath until the arrival is done (looks
  are generated, so there's always more of them), which makes it a transition between the two.
  With nothing before it, the clip arrives over the tracks below, or over black.
- A clip's **Leaves** plays over its last seconds, to the tracks below or black. It's skipped when
  the next clip meets it with an arrival of its own, which takes over.
- A clip's two transitions together never last longer than the clip.

### Editing

- **Drag a clip** to move it, to another track too. Its ends snap to other clips' ends, to the
  playhead and to 0 (within 8 px). Dropped onto another clip it lands in the nearest gap that
  fits; with no gap long enough on that track it stays where it was.
- **Drag a clip's end** to make it longer or shorter; it stops at the next clip and at 0.5 s.
  Dragging the start trims the front: what the clip shows at each moment stays the same.
- **Split** (B) cuts the selected clip in two at the playhead (or the top clip under the playhead
  when none is selected). The halves play as the clip did.
- **Duplicate** (Ctrl+D) puts a copy straight after the clip where there's room, else at the end
  of its track, else on the first track with room.
- **Delete** (Delete or Backspace) removes the selected clip.
- **Close gaps** moves the selected clip's track (or every track, with none selected) up to meet,
  from 0.
- **A track's dot** switches the track off: it isn't drawn, in the picture or the video.
- **The ruler**, or an empty stretch of a track, moves the playhead. Space plays and pauses; ← →
  step a second (with Shift, a tenth); Home and End go to the ends; Esc deselects.
- **Zoom**: −, Fit and +, or Ctrl + wheel; a plain wheel scrolls the timeline sideways.
- Every edit is one undo step. A drag reaches the look when it ends.

### Adding clips

- **+ Add clip** in the toolbar: any other forge's current look, an image file, or a saved look
  (the newest 60; the menu stays open). **All ✓ Kept looks** adds every kept look, oldest first,
  on one track with Crossfades, until the timeline is full.
- **Add to Studio Forge** in every other forge's right-click menu and in a saved look's menu.
- A new clip goes at the end of the selected clip's track, or of track 1, and is selected.
- The panel's **Open in <forge>** opens a clip's look in its forge; **Take <forge>'s look** puts
  that forge's current look back in the clip.

Refused, with a message: a Studio Forge look as a clip; a look three pictures deep (a clip is one
level of pictures itself); a second, different stir (the one simulation shows one stir); a clip
past 5 minutes (the last one is cut short there instead, when there's room for 0.5 s).

### The video

The Studio's look always loops, and its Loop length is the timeline's length. So the Export
popover's Video tab needs nothing new: **1 loop** is the whole timeline, up to 5 minutes. A GIF
still stops at 20 s. Saved to the Library, a timeline is one look: opening it brings the whole
edit back. Its card shows its first frame.

Opening on an example: Gradient Lab (Flow), Texture Forge (Evolve) and Spheroid Forge (Float), 6 s
each, the second arriving by a Crossfade and the third by a Wipe.

## How it's built

**The timeline** (`src/engine/studio.ts`, pure, so Vitest covers it) is JSON in the Studio look's
hidden `timeline` param: `{ clips, off }`. `readTimeline` sanitizes it (corrupt JSON reads as
empty; a clip that can't be read or overlaps an earlier one is left out), the edits (`addClip`,
`moveClip`, `trimClip`, `splitClip`, `duplicateClip`, `setClip`, `closeGaps`, `fitStart`, `snap`)
return new timelines, and `withTimeline` writes one back with `loop` set to its length. Times are
kept to a thousandth of a second, so edits that should meet do.

**Drawing** follows Animation Forge: Studio Forge has no shader and a `resolve` hook.
`frameAt(tl, t)` lists the clips on screen at a moment, bottom first, as slots: on each track that's
on, the clip there, and under it, while it arrives, the clip it follows. Each slot carries what its
transition has done to it (opacity, position, scale, a wipe or iris and how far along it is, a veil
of black or white over everything so far, blur). `resolve` turns the slots into a genome of the
hidden `studioFrame` effect (`src/effects/studio.ts`, registered in `EFFECTS` but not
`EFFECT_LIST`, like `image`), whose shader, variant `CLIPS n` for n = 0 to 10, samples each clip's
picture and blends them with Layer Forge's blend modes. Blur is a mip bias; a Push moves both
clips; a Dip veils the whole picture so blend modes on the arriving clip stay continuous.

**Each clip is a picture on its own clock.** A clip's look is drawn into a picture texture
([pictures.md](pictures.md)) at the clip's own time, `offset + (t − start) × speed`, on the look's
own Loop length and Mode, so a looping look loops as itself and a Dive dives on. That needed three
things of the renderer:

- `GpuInfo.picture(json, res, clock?)` draws a source at a moment of its own, and
  `EffectDef.sourceClock(g, key)` tells `pictureTree` the same, so exports prepare each clip at its
  moment (`PictureNode.clock`).
- `exportPictureScale` and `imagesReady` take the moment too: a timeline's sources change with it.
- A video holds its pictures between frames (`hold`). For a timeline that would keep every clip's
  export-sized picture until the end, so after each held frame `dropUnused` lets go of the big
  pictures and images that frame didn't use (`frameUse`). A look that's the same in every frame
  uses all of its own each time and keeps them, as before.

A frame's clip sources are tagged with the clip's id (`clipSource`), so two clips of one look, each
at its own moment, are two pictures.

**Sources.** `EffectDef.sources` gives `sourcesOf` the clips' looks, so `stirSource`, `layers`
(a clip counts as a level: `step` in `picture.ts`), `moves`, `canRethumb` and the image cleanup see
them. A Studio look can itself be Texture Forge's picture or a layer, where it plays on the
holder's clock, looping. It can't be animated: Animation Forge moves dials, and a timeline has none
(`animateReason`).

**The screen.** `StudioStage` (the picture, `MainImage` without nav, over `StudioTimeline`) takes
the Stage's place and `StudioSection` the inspector's sections, in `DesktopLayout`. `useLumen` holds
`timeline`, `selectedClip`, `setTimeline`, `clipReason` and `addClip`; `studioActions` and
`studioKey` (`src/components/studio/actions.ts`) are the toolbar's buttons and the keys. A drag
edits a draft from the timeline as it was when the drag began and commits it on release: one undo
step. The playhead and the time readout are their own components, so the clock's ticks don't
re-render the timeline.

**Phones.** `useLumen(phone)` leaves Studio Forge out of `effects` in the phone layout: no chip, a
Studio look in the Library reads "Can't open on this device", and a session left in Studio Forge
opens on the first forge.

**The top bar.** Nine tabs fit the default 1,440-pixel window: the tabs' side padding went from 10
to 5 pixels, the gap between them from 2 to 1, and the bar's gap from 12 to 10. The tabs start to
scroll below about 1,385 pixels in a browser.

## Decisions

Made by Claude, for Pat to redirect:

1. **A forge, not a separate mode.** The timeline is a look, so undo, the session, the Library,
   the viewer and both exports work with no new storage. (Rejected: a project file beside the
   looks, which every one of those would have needed teaching about.)
2. **Clips arrive and leave**, rather than transitions as objects between clips. One model covers
   a cut between neighbors, a fade from black and a clip appearing on an upper track.
3. **Eight transitions plus Cut**, one more than asked: Blur came free with the pictures' mipmaps.
4. **Clips hold a copy of their look**, not a link to the Library. Deleting or changing a saved
   look never changes a timeline; "Take <forge>'s look" is how a clip is updated.
5. **Desktop only.** A timeline needs a wide screen and a precise pointer.
6. **No picture-in-picture, keyframes or sound.** A clip fills the frame; its look's own motion and
   Animation Forge do the moving. Sound is part 4 of [animation.md](animation.md).
7. **One stir per timeline**, as Layer Forge has one per stack.
8. **The 5 minutes is a look's longest loop** (300 s), so nothing about the clock changed.

## Testing

- `src/engine/studio.test.ts`: the JSON, every edit, `frameAt` for each transition, the frame's
  shader for every count of clips, each clip's clock.
- `npm run test:studio` (`scripts/studio-tests.mjs`), against `dist-web`: `forge` (the tab, keys,
  playhead), `frames` (pixels of every transition, tracks, opacity, blend, speed, a tiled export),
  `edit` (drag, trim, split, duplicate, delete, undo, gaps, tracks, zoom), `panel`, `add`,
  `export` (an MP4 decoded against the timeline's own frames; export-sized pictures let go),
  `nest`, `phone`. `ONLY=long` renders a whole 5-minute timeline of 60 clips at 720p (several
  minutes; not part of the default run).

## Open

- **4K at 5 minutes** would be a file of several gigabytes, held as Blob parts until it's saved.
  Only 720p was rendered for the full 5 minutes; see HANDOFF.md for the measurement.
- **The Windows app** hasn't been run with Studio Forge.
- **Stirred Fluid Lab clips** follow Layer Forge's path through the live simulation; they have a
  unit test for the refusal rule but no browser test.
- **Sound**, a track's volume and markers wait for part 4.
