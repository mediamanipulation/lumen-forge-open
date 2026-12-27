# The getting-started video

"Lumen Forge: Getting started" is part one of the manual as a 7-minute video, 1920 × 1080, silent,
with captions. It's recorded from the real app, so it can be made again after the app changes.

```bash
npm run build:web        # the app the recording drives
npm run video:record     # each scene, into dist-video/frames/ (about 7 minutes; ONLY=hook,install,forges,tour,walk,phone,play picks some)
npm run video:encode     # -> dist-video/lumen-forge-getting-started.mp4 and chapters.txt (about a minute)
npm run video:check -- 30 200   # plays the file back: its size and length, and JPEGs of those seconds in dist-video/check/
npm run video:thumbs     # -> dist-video/thumbnail-a.jpg and thumbnail-b.jpg
```

On Windows set `CHROME_PATH` to Edge, as for the browser tests. `dist-video/` is git-ignored.

- `getting-started.mjs` is the script: the scenes, their captions and their lengths. Each scene
  keeps to its length with `rec.at(seconds)` and checks that the app did what its caption says.
- `lib.mjs` opens the app in a real window at device scale 1.25 (a screencast of an emulated scale
  comes out at CSS size), keeps the screencast's frames, and draws the pointer, the taps and the
  outlines in the page.
- `plan.mjs` is the order of the segments and the chapters.
- `encode.mjs` and `encoder.html` put the segments together in a hidden Edge: the app's window in
  a frame with the caption under it, the phone with the caption beside it, the rendered loops with
  a title, dissolves between segments, H.264 through Mediabunny. `STILLS=12.5,40` writes JPEGs of
  those moments instead of a video; `ONLY=tour,walk` encodes some segments as `preview.mp4`.

To change a caption, edit it in `getting-started.mjs` and record that session again. The opening
loops are kept between runs; delete `dist-video/frames/loop-*` to render them again.

# The sizzle reel

`dist-video/lumen-forge-sizzle.mp4`: 20 seconds, 1080 × 1350 (4:5, for a LinkedIn feed), with music.
Every look is rendered by the app's own export path, so nothing is a screen recording except the
Studio Forge timeline, which is screenshots of the app a frame at a time.

```bash
npm run build:web
# The shots, into dist-video/sizzle/: run these side by side (20 s; one after another takes a minute).
for o in crystal,coats aliens title,lava,dive,end ring0 ring1 ring2,animate; do
  ONLY=$o node scripts/video/sizzle.mjs &
done; wait
node scripts/video/sizzle-encode.mjs           # cuts, titles, music -> the MP4 (12 s); STILLS=1,7.5 for JPEGs instead
```

- `sizzle-looks.mjs` has the looks, colors and stirring paths. `EVERY=10` renders a quick draft.
- `sizzle.html` has the edit (`CUT`), the titles and the sound: slow pads with a modem placing a call
  faintly under them, each part of the call timed to the pictures (`perform`). It's all made from
  oscillators and noise, so there's nothing to license. 120 beats a minute at 30 fps: a beat is 15
  frames, and every cut falls on one.
- The three sliders in the Animation Forge scene are drawn by the edit, at the places and numbers the
  app's own `dialAt` gives for each frame (`dist-video/sizzle/animate/dials.json`).
- The fourth cut (2026-12-20) opens on Alien Forge's crystal (`CRYSTAL`), then one picture in three
  materials (`COATS`), and has the other seven surfaces in the middle (`ALIENS`), the gold one longest. Its skins are set by pressing the app's own
  buttons. The third cut's opening (`hook`) can still be rendered.
- Fluid Lab shots (`ketchup`, `honey`, `slime`) can still be rendered but aren't in this cut. They are
  stepped two ticks a frame through the `#test` hook instead of following the clock.
