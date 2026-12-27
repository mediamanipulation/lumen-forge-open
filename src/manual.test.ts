// The manual leaves nothing out (docs/manual.md, "Testing"): each forge's chapter has a row in its
// dial table for every dial a reader can see, linked to the dial's section, and names every option
// of each choice; a few chapters name the app's other lists. And manual/contents.json lists the
// 35 chapters in their parts.
// `-t <forge id>` runs one forge's checks; `-t color` and `-t motion` the others; `-t contents` the
// contents; `-t review` the review and stills chapter and its keys (docs/review-stills.md).
import { describe, expect, it } from "vitest";
import { EFFECT_LIST } from "./effects";
import { MATERIALS } from "./effects/materials";
import { QUICK_MATERIALS } from "./effects/quickMaterials";
import { SKINS } from "./effects/skins";
import { PALETTES } from "./engine/gradient";
import { JOBS, MODES } from "./engine/layers";
import { MOTION_PARAMS, SHAPES } from "./engine/motion";
import { BLENDS, DIRECTIONS, REFUSALS, TRANSITIONS } from "./engine/studio";

/** Every chapter's Markdown, by path. Read through Vite's glob rather than node:fs: src has no Node
 *  types, so `tsc --noEmit` (part of every build) would reject a node:fs import here. */
const FILES = import.meta.glob<string>("../manual/chapters/*.md", { query: "?raw", import: "default", eager: true });

/** The forge chapter of each effect id (the plan's Global Constraints). */
const CHAPTER_OF: Record<string, string> = {
  gradient: "gradient-lab",
  spheroids: "spheroid-forge",
  textures: "texture-forge",
  fractals: "fractal-forge",
  streaks: "signal-rain",
  fluid: "fluid-lab",
  layers: "layer-forge",
  animate: "animation-forge",
  studio: "studio-forge",
  alien: "alien-forge",
};

/** A dial's entry in its chapter's dial table: its label, exactly, as a link to a heading on the
 *  page. The site build fails on a link to a heading that doesn't exist, so this also proves the
 *  dial has its section. */
const tableLink = (label: string) => `[${label}](#`;

/** A name as a whole word: not part of a longer word, so "Repeat" isn't found in "Repeats". */
const wholeWord = (name: string) =>
  new RegExp(`(?<![\\p{L}\\p{N}_])${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\p{L}\\p{N}_])`, "u");

/** What text lacks: each label without its table link (shown as "[label](#…)"), then each name
 *  that isn't there as a whole word. */
function lacks(text: string, labels: string[], names: string[]): string[] {
  const noLink = [...new Set(labels)].filter((l) => !text.includes(tableLink(l))).map((l) => `${tableLink(l)}…)`);
  return [...noLink, ...[...new Set(names)].filter((n) => !wholeWord(n).test(text))];
}

/** What a chapter lacks; a chapter that isn't written lacks everything. */
function missing(chapter: string, labels: string[], names: string[]): string[] {
  const text = FILES[`../manual/chapters/${chapter}.md`];
  if (text === undefined) return [`(manual/chapters/${chapter}.md doesn't exist)`, ...lacks("", labels, names)];
  return lacks(text, labels, names);
}

const isLoop = (key: string) => MOTION_PARAMS.some((p) => p.key === key);

describe("the manual names", () => {
  it("matching: a dial needs its table link, and a name must stand as a whole word", () => {
    const text = "| [Repeats](#repeats) | 0.25 to 8 |\n\n### Edges\n\nClamp, or Mirror (Gold leaf).";
    expect(lacks(text, ["Repeats", "Edges"], ["Repeat", "Clamp", "Mirror", "Gold leaf", "Gold"])).toEqual(["[Edges](#…)", "Repeat"]);
  });

  it.each(EFFECT_LIST.map((e) => [e.id, CHAPTER_OF[e.id], e] as const))("%s: %s.md, every dial and option", (_id, chapter, e) => {
    expect(chapter, `${e.id} has no chapter in CHAPTER_OF`).toBeDefined();
    const shown = e.params.filter((p) => p.kind !== "text" && !isLoop(p.key));
    const options = shown.flatMap((p) => (p.kind === "choice" ? p.options : []));
    expect(missing(chapter, shown.map((p) => p.label), options)).toEqual([]);
  });

  it("fluid: fluid-lab.md, every material", () => {
    const names = Object.keys(MATERIALS).map((m) => m[0].toUpperCase() + m.slice(1));
    expect(missing("fluid-lab", [], names)).toEqual([]);
  });

  it("alien: alien-forge.md, every skin", () => {
    expect(missing("alien-forge", [], Object.values(SKINS).map((s) => s.label))).toEqual([]);
  });

  it("layers: layer-forge.md, every Blend mode, Job and quick material", () => {
    expect(missing("layer-forge", [], [...MODES, ...JOBS, ...Object.values(QUICK_MATERIALS).map((m) => m.label)])).toEqual([]);
  });

  it("animate: animation-forge.md, every shape", () => {
    expect(missing("animation-forge", [], SHAPES)).toEqual([]);
  });

  it("studio: studio-forge.md, every setting, transition, direction, blend and refusal", () => {
    // A clip's settings are the panel's own (StudioSection.tsx), not params, so they're listed here.
    const settings = ["Name", "Starts at", "Length", "Speed", "Look starts at", "Opacity", "Blend", "Arrives", "Leaves"];
    const buttons = ["+ Add clip", "Split", "Duplicate", "Delete", "Close gaps", "Fit", "Open file…", "All ✓ Kept looks", "Add to Studio Forge", "Arrives for", "Leaves for", "Arrives moving"];
    const refusals = Object.entries(REFUSALS).filter(([k]) => k !== "room").map(([, v]) => v);
    expect(missing("studio-forge", settings, [...TRANSITIONS, ...DIRECTIONS, ...BLENDS, ...buttons, ...refusals])).toEqual([]);
  });

  it("color: color.md, every palette", () => {
    expect(missing("color", [], PALETTES.map((p) => p.name))).toEqual([]);
  });

  it("motion: motion.md, Loop length and Mode with its options", () => {
    const names = MOTION_PARAMS.flatMap((p) => [p.label, ...(p.kind === "choice" ? p.options : [])]);
    expect(missing("motion", [], names)).toEqual([]);
  });
});

/** manual/contents.json, read the same way as the chapters. */
const CONTENTS = Object.values(import.meta.glob<string>("../manual/contents.json", { query: "?raw", import: "default", eager: true }))[0];

/** The manual's 35 chapters under its seven parts, in order (docs/manual.md, "Contents"). */
const PARTS: [string, string[]][] = [
  ["Getting started", ["welcome", "install", "tour", "first-look"]],
  ["The core ideas", ["looks-dials-forges", "ring", "locks-randomize", "undo", "color", "navigating", "format"]],
  ["The forges", ["gradient-lab", "spheroid-forge", "texture-forge", "fractal-forge", "signal-rain", "fluid-lab", "layer-forge", "animation-forge", "studio-forge", "alien-forge"]],
  ["Working across forges", ["pictures", "images", "motion"]],
  ["Saving and sharing", ["library", "review-stills", "export-images", "export-video"]],
  ["On a phone", ["phone"]],
  ["Reference", ["shortcuts", "settings", "messages", "troubleshooting", "storage", "glossary"]],
];

describe("the manual's contents", () => {
  it("lists the 35 chapters, in order, under the seven parts", () => {
    expect(CONTENTS, "manual/contents.json is missing").toBeDefined();
    const { parts } = JSON.parse(CONTENTS) as { parts: { title: string; chapters: string[] }[] };
    expect(parts.map((p) => [p.title, p.chapters])).toEqual(PARTS);
    expect(PARTS.flatMap(([, ids]) => ids)).toHaveLength(35);
  });

  it("has a chapter file for each id, and no chapter file it doesn't list", () => {
    const listed = PARTS.flatMap(([, ids]) => ids).sort();
    const files = Object.keys(FILES).map((f) => f.replace(/^.*\/(.+)\.md$/, "$1")).sort();
    expect(files).toEqual(listed);
  });
});

/** A chapter's section under `heading` (a line "## …" or "### …"), up to the next heading of that
 *  level or higher; empty when the chapter or the heading is missing. */
function section(chapter: string, heading: string): string {
  const text = FILES[`../manual/chapters/${chapter}.md`] ?? "";
  const level = heading.match(/^#+/)?.[0].length ?? 2;
  const lines = text.replace(/\r\n/g, "\n").split("\n");
  const start = lines.indexOf(heading);
  if (start < 0) return "";
  const end = lines.findIndex((l, i) => i > start && /^#+ /.test(l) && l.match(/^#+/)![0].length <= level);
  return lines.slice(start, end < 0 ? undefined : end).join("\n");
}

/** A key as the reference tables show it: in bold. */
const key = (k: string) => `**${k}**`;

describe("the manual's review and stills", () => {
  it("review-stills.md names every label a reader meets", () => {
    // The filter row (FilterRow.tsx), a look's menu (LookMenu.tsx), the viewer and the batch buttons,
    // copied from the app.
    const labels = ["To review", "✓ Kept", "✕ Rejected", "Kept", "Rejected", "Not exported", "Review", "Export stills…", "View full screen", "Keep", "Reject", "Clear verdict", "Mark as not exported", "Share stills", "Change…", "All reviewed", "Open it to see it full size"];
    expect(missing("review-stills", [], labels)).toEqual([]);
  });

  it("shortcuts.md lists K, X and U in the Library, and the viewer's keys", () => {
    const lib = section("shortcuts", "## Keys in the Library");
    expect(["K", "X", "U"].filter((k) => !lib.includes(key(k))), "Keys in the Library").toEqual([]);
    const viewer = section("shortcuts", "## Keys in the full-screen viewer");
    expect(viewer, "shortcuts.md has no section \"## Keys in the full-screen viewer\"").not.toBe("");
    expect(["←", "→", "Home", "End", "K", "X", "U", "Esc", "S"].filter((k) => !viewer.includes(key(k))), "Keys in the full-screen viewer").toEqual([]);
  });
});
