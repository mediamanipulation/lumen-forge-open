# A README that shows Lumen Forge off (2026-12-27)

## Intent

The public repo (github.com/mediamanipulation/lumen-forge-open) is the second link in Pat's
LinkedIn post. Visitors arrive from it: recruiters, who should be wowed in one screen, and
developers, who scroll on to judge the engineering. Pat: "this is a high tech graphics app we can
do way better than that", and, on the design, "we are visual consumers". So the README leads with
moving pictures and keeps words short; the metrics are one compact strip.

## Goals, non-goals

- Goals: a looping hero picture at the top; every forge shown; the app's screen; the engineering
  told mostly through pictures (a diagram and a few visual proofs), each with a line or two of text;
  how it was built, with the numbers; the existing reference text kept, folded.
- Non-goals: a new site, a video player, anything the README can't show on GitHub.
- Anti-goals: a wall of text; claims the code doesn't back; Fluid Lab as the lead; any hint of a job
  pitch.

## Approaches

1. **Animated WebP, rendered by the app (chosen).** Every frame drawn by the app's own export path
   through the `#test` hook (as the reel and manual are), encoded in Edge as WebP frames and put
   together as animated WebP. Full color at about a fifth of a GIF's size; GitHub shows them as
   images. Motion loops are whole cycles, so they repeat without a seam.
2. **GIF.** Plays everywhere, but 256 colors band on lit surfaces, and a hero GIF runs 5 to 10 MB.
3. **Video.** GitHub plays only videos uploaded through its web page, not files in the repo.

## The design

1. Hero: a seamless loop of Alien Forge (Pat's crystal), the name, one line ("Generative art from
   pure math, live on your GPU. No AI inside."), badges (live demo, MIT, WebGL2, Tauri, TypeScript).
2. Try it: the live app, the manual, the Windows build.
3. The app's screen (desktop, an Alien look ringed by its mutations), and the phone layout.
4. Gallery: the ten forges as a grid of small loops (Studio Forge as its timeline screen), each
   captioned in a line.
5. Under the hood, mostly pictures: a Mermaid diagram of how a look becomes pixels; the endless
   zoom (the Dive, moving); one picture made into materials; looks nested in looks; an 8K export
   with its 1024-px tiles drawn over it. Each with one or two lines for graphics developers.
6. Built with Claude Code: the numbers in one strip (about 65 hours, 26 days, 206 changes, about
   37,000 lines, 336 unit tests, 10 browser test suites, a 461-page manual), Pat's role, where the
   designs and plans are.
7. Folded: controls, phones, building, project layout, adding an effect, the manual; then the
   license.

## Constraints

- The pictures live in the repo (`docs/readme/`), under about 15 MB in all, retaken by a committed
  script (`scripts/readme/shots.mjs`) from the web build.
- Every claim in the text checked against the code.
- The README goes into the private repo first; `npm run public:export`, then a push, updates the
  public one (Pat approved the public repo).

## Left to the builder

The looks, sizes, frame rates and qualities, the captions' wording, the badges' style.
