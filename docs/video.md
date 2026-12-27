# Video export (animation part 2)

Part 2 of [animation.md](animation.md): save a moving look as a movie file. Pat asked "how do I
render a movie?" and approved this design on 2026-11-07 ("please build out").

## What it does

The Export popover gets two tabs, **Image** (as before) and **Video**. Video offers:

| Choice | Options | Default |
|---|---|---|
| Format | MP4, GIF | MP4 |
| Size | MP4: 720p, 1080p, 4K (long edge 1280, 1920, 3840); GIF: 480, 640, 800 | 1080p; GIF 640 |
| Frame rate | MP4: 24, 30, 60; GIF: always 25 | 30 |
| Length | Loop mode: 1, 2 or 4 loops; Runs free: 10, 30 or 60 s | 1 loop; 10 s |

- The size follows the Format's aspect, as PNG export does: 16:9 at 1080p is 1920×1080. MP4 sizes
  are rounded to even numbers, as video encoders need.
- The line under the choices says what will be made: `1920 × 1080 · 30 fps · 8 s · 240 frames`.
- **Render video** shows `Frame 120 of 240` and a progress bar, with **Cancel**. When it's done, the
  Windows app opens the save dialog, a browser downloads the file, as PNG export does.
- A look that doesn't move gets a hint instead of the button: "This look doesn't move. Turn up a
  Motion dial, or Animate it."
- A ring tile's or a saved look's export (the popover's target) makes a video of that look.
- **Phones**: the More sheet's Motion section gets **Share video** (MP4, 1080p, 30 fps, half the
  desktop's bitrate) and **Share GIF** (480, 25 fps), at the default length but at most 60 s (a
  phone holds the whole file until it's shared).
- **GIFs stop at 20 s** (`GIF_MAX_SECONDS`): the line says "GIFs stop at 20 s, before this loop
  comes round" when that cuts a loop short. Progress shows in the toast with Cancel; when done, a
  "Share video" button opens the share sheet from a fresh tap, as images do.

## How it renders

- **Every frame is drawn on its own** at its moment, through `renderTiled` as a PNG export is: full
  quality, never limited by how fast the app plays live, never dropping a frame.
- **Frame times.** A video starts at frame 0, the look as set.
  - Loop mode, k loops of L s (the outermost look's loop): N = max(1, round(k·L·fps)) frames at
    t_i = i·k·L/N. Frame N would be frame 0 again and isn't included, so a player on repeat shows
    no jump (except Dive, which restarts each loop by design).
  - Runs free, S s: N = round(S·fps) frames at t_i = i/fps.
  - Frame i is stamped i/fps and lasts 1/fps in the file.
- **Playback pauses** while a video renders (live views would only compete for the GPU), and plays
  again afterwards if it was playing.
- **Pictures that don't move** are made once for the whole video, not once a frame: the renderer
  holds an export's pictures between frames until the video ends.
- **Yielding.** An export yields to the page on a new task after about 12 ms of tiles rather than
  after every tile, and once more after its last tile: past the next frame while the window shows
  (then on a new task, not inside the frame's callback), so the page paints its progress and takes
  a Cancel. While the window is hidden no frames come, so it goes on with tasks alone. A video
  therefore renders at most one frame per screen frame. `gl.finish()` still follows every tile, so
  no GPU submission grows (the Windows driver reset).
- **MP4** through WebCodecs and [Mediabunny](https://mediabunny.dev) (MPL-2.0, used unmodified;
  it adds about 260 kB to the web build): H.264, a key frame every 2 s, at a target bitrate
  (`videoBitrate`): 32 Mbit/s for 1080p at 30 fps, scaled by pixels^0.9 and frame rate^0.6, at most
  100 Mbit/s (H.264's level 5.1 allows 240); VP9 asks 0.7 of it, phones half. A target rather than
  Mediabunny's quality levels, which encode at a constant quantizer: on a busy Texture Forge that
  made 720p over 70 Mbit/s. Measured on that look at 1080 px, 30 fps, a mid-loop frame's mean
  error was 7.2 at 14.5 Mbit/s, 5.2 at 28 and 4.1 at 41 (a key frame's, about 3): the target sits
  at the knee. Hardware encoders overshoot a busy look's target by about half. Where H.264 can't be encoded at
  that size and rate, VP9 in WebM, and the done message says "Saved as WebM". Where neither can,
  the export says "This device can't encode video at this size. Try a smaller one."
- **GIF** through [gifenc](https://github.com/mattdesl/gifenc) (MIT): a 256-colour palette per
  frame, an ordered (Bayer 4×4) dither so gradients don't band into stripes, 40 ms frames,
  repeating forever. Each frame's bytes become a Blob part, as the MP4's do.
- **Writing.** The muxer writes into a list of Blob parts, patching earlier bytes where MP4 and
  WebM write their sizes at the end, so a long video isn't one growing buffer. Saving goes through
  `saveBytes` in 8 MB chunks, and on phones through the share sheet.
- **Cancel** stops between frames and discards the file.
- **Errors** (the encoder fails, a lost context, out of GPU memory) end the export with "Video
  failed: …", as PNG export does. A lost context is checked after every tile (`CONTEXT_LOST`):
  drawing on, it would repeat the last good frame and save that.

## Known limits

- GIFs of busy looks are big: a 2 s Texture Forge at 480 px is about 9 MB (each frame's own
  palette and the dither leave LZW little to find).
- A video renders at most one frame per screen frame while the window shows: 400 small frames
  take about 7 s at 60 Hz.
- At 4K, every aspect but 16:9 and 9:16 needs H.264 level 6 (over 36,864 macroblocks: 3:2 is
  38,400, Square 57,600), which hardware encoders may refuse; those then come out as WebM (VP9 in
  software, slower). An encoder that accepts the check but fails when configured ends the export
  with its error, without trying VP9.
- Mediabunny names H.264's level from the frame size alone, so 4K at 60 fps says 5.1 where 5.2
  is due; Edge's encoder takes it (checked: 4K60 encodes and decodes).
- A stirred Fluid Lab waits for its flow to settle on frames, and that waits for screen frames: a
  hidden window holds it.

## Not in this part

Sound, journeys (look to look, steered dives) and a live mode stay in parts 3 and 4. No
estimated file size, no custom lengths or frame rates beyond the table, no export of a range of
the time bar.

## Testing

- **Vitest**: frame counts and times for both modes (loop closure: t_N would equal k·L), even
  sizes for every aspect and size, the Blob-part writer (appends, patches inside and across
  parts, the result's bytes), the dither (a flat colour stays near itself, a level between two
  steps comes out as both in proportion), the codec choice (H.264, else VP9, else none) and the
  bitrate.
- **Browser** (`npm run test:video`, through the `#test` hook and the Export popover):
  - an MP4 of a moving look decodes; its size and frame count are right; its frame 0 matches the
    look at t = 0 and a middle frame matches its moment (lossy, so a small mean difference), and
    differs clearly from frame 0;
  - a GIF of the same decodes with the right frame count, size and 40 ms frames;
  - the popover's Video tab: the hint on a still look, the dims line, Render downloads an `.mp4`,
    Cancel stops it and downloads nothing, playback pauses and resumes;
  - a Texture Forge picture of a still look is made once for the whole video;
  - the phone's Share video gives a "Share video" button.
