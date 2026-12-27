import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { renderChapter } from "./markdown.mjs";

const SHOTS = JSON.parse(readFileSync(fileURLToPath(new URL("./fixture/shots/shots.json", import.meta.url)), "utf8"));
const render = (src) => renderChapter("one", `# One\n\n${src}`, SHOTS);
const count = (s, part) => s.split(part).length - 1;

describe("renderChapter", () => {
  it("takes the title from the first # heading", () => {
    const r = renderChapter("one", "Intro\n\n# The title\n\n## Part\n", SHOTS);
    expect(r.title).toBe("The title");
    expect(r.errors).toEqual([]);
  });

  it("renders a shot as a figure with its caption and size", () => {
    const r = render("![The **ring** of tiles](shot:fx-phone)\n");
    expect(r.errors).toEqual([]);
    expect(r.html).toMatch(/<figure class="shot phone"[^>]*>/);
    expect(r.html).toMatch(/<img src="img\/fx-phone\.png" alt="The ring of tiles" width="390" height="844" loading="lazy">/);
    expect(r.html).toContain("<figcaption>The <strong>ring</strong> of tiles</figcaption>");
    expect(r.html).not.toMatch(/<p>\s*<figure/);
  });

  it("gives a figure its width-to-height ratio for the print stylesheet, but not a phone shot", () => {
    const r = render("![Regions](shot:fx-a)\n\n1. a\n2. b\n3. c\n\n![Phone](shot:fx-phone)\n");
    expect(r.errors).toEqual([]);
    expect(r.html).toContain('<figure class="shot" data-shot="fx-a" style="--ar:1.6000">');
    expect(r.html).toContain('<figure class="shot phone" data-shot="fx-phone">');
  });

  it("draws a phone shot that is wider than tall in a sideways phone", () => {
    const r = render("![A phone on its side](shot:fx-phone-wide)\n\n![Upright](shot:fx-phone)\n");
    expect(r.errors).toEqual([]);
    expect(r.html).toMatch(/<figure class="shot phone landscape" data-shot="fx-phone-wide"><span class="frame"><img src="img\/fx-phone-wide\.jpg"/);
    expect(r.html).toMatch(/<figure class="shot phone" data-shot="fx-phone">/);
  });

  it("renders a clip as a muted looping video with its poster and a link to the file", () => {
    const r = render("![Flowing colors](shot:fx-clip)\n");
    expect(r.errors).toEqual([]);
    expect(r.html).toMatch(/<video muted loop playsinline preload="none" poster="clips\/fx-clip\.jpg" width="320" height="200" src="clips\/fx-clip\.mp4">/);
    expect(r.html).toContain('<a href="clips/fx-clip.mp4">');
  });

  it("quotes a tooltip's key as typed, with curly quotes around it", () => {
    const r = render('Its tooltip is "Start over with a random look (R)", and (c) stays too.\n');
    expect(r.errors).toEqual([]);
    expect(r.html).toContain("“Start over with a random look (R)”, and (c) stays too.");
    expect(r.html).not.toMatch(/[®©]/);
  });

  it("reports a missing shot", () => {
    const r = render("![Nothing](shot:nope)\n");
    expect(r.errors).toEqual(["missing shot nope"]);
  });

  it("accepts a shot with 3 markers followed by a 3-item list", () => {
    const r = render("![Regions](shot:fx-a)\n\n1. Top bar\n2. Ring\n3. Panel\n");
    expect(r.errors).toEqual([]);
    expect(r.html).toContain('<ol class="markers">');
  });

  it("reports a shot with 3 markers followed by a 2-item list", () => {
    const r = render("![Regions](shot:fx-a)\n\n1. Top bar\n2. Ring\n");
    expect(r.errors).toEqual(["shot fx-a has 3 markers but the list after it has 2 items"]);
  });

  it("reports a shot with markers and no list after it", () => {
    const r = render("![Regions](shot:fx-a)\n\nJust words.\n");
    expect(r.errors).toEqual(["shot fx-a has 3 markers but the list after it has 0 items"]);
  });

  it("renders each container with its class", () => {
    for (const name of ["tip", "note", "careful"]) {
      const r = render(`:::${name}\nSome **words**.\n:::\n`);
      expect(r.errors).toEqual([]);
      expect(r.html).toContain(`<div class="box ${name}"`);
      expect(r.html).toContain("Some <strong>words</strong>.");
    }
    for (const name of ["desktop", "phone"]) {
      const r = render(`:::${name}\nSome words.\n:::\n`);
      expect(r.errors).toEqual([]);
      expect(r.html).toContain(`<div class="device ${name}"`);
    }
  });

  it("joins a desktop block followed by a phone block into one pair", () => {
    const r = render(":::desktop\n1. Click **Mutate again**.\n:::\n\n:::phone\n1. Tap **Mutate**.\n:::\n");
    expect(r.errors).toEqual([]);
    expect(count(r.html, '<div class="pair">')).toBe(1);
    expect(r.html).toMatch(/<div class="pair">\s*<div class="device desktop"[\s\S]*<div class="device phone"/);
  });

  it("stacks a pair when either block holds a figure, and only then", () => {
    const text = render(":::desktop\n1. Click **Mutate again**.\n:::\n\n:::phone\n1. Tap **Mutate**.\n:::\n");
    expect(count(text.html, '<div class="pair">')).toBe(1);
    expect(text.html).not.toContain("stacked");
    for (const [d, p] of [["![A](shot:fx-clip)", "Tap."], ["Click.", "![B](shot:fx-phone)"]]) {
      const r = render(`:::desktop\n${d}\n:::\n\n:::phone\n${p}\n:::\n`);
      expect(r.errors).toEqual([]);
      expect(r.html).toMatch(/<div class="pair stacked">\s*<div class="device desktop"[\s\S]*<div class="device phone"/);
    }
  });

  it("reports an unknown container", () => {
    const r = render(":::warning\nHmm.\n:::\n");
    expect(r.errors).toEqual(["unknown block :::warning"]);
  });

  it("links [[Look]] to the glossary and records the term", () => {
    const r = render("A [[Look]] is a picture.\n");
    expect(r.html).toContain('<a href="glossary.html#look" class="term">Look</a>');
    expect(r.terms).toEqual(["Look"]);
  });

  it("reports a [[term|shown]] split by a table row's cells, and takes [[term\\|shown]] there", () => {
    const table = (cell) => render(`| A | B |\n|---|---|\n| ${cell} | x |\n`);
    const bad = table("some [[Look|looks]] here");
    expect(bad.errors).toHaveLength(1);
    expect(bad.errors[0]).toMatch(/table row is split at its "\|"/);
    const good = table("some [[Look\\|looks]] here");
    expect(good.errors).toEqual([]);
    expect(good.terms).toEqual(["Look"]);
    expect(good.html).toContain('<td>some <a href="glossary.html#look" class="term">looks</a> here</td>');
    expect(render("A stray [[ here.\n").errors).toEqual(['"[[" that isn\'t a glossary link (in "A stray [[ here.")']);
  });

  it("renders {badge:windows} as the Windows app badge and reports an unknown kind", () => {
    const r = render("Saving {badge:windows} here.\n");
    expect(r.html).toContain('<span class="badge windows">Windows app</span>');
    expect(r.errors).toEqual([]);
    expect(render("{badge:mac}\n").errors).toEqual(["unknown badge {badge:mac}"]);
  });

  it("turns a link to a chapter's .md into its page and records it", () => {
    const r = render("See [x](ring.md#adopting).\n");
    expect(r.html).toContain('<a href="ring.html#adopting">x</a>');
    expect(r.links).toContainEqual({ page: "ring", anchor: "adopting", from: "one" });
  });

  it("opens external links in a new tab", () => {
    const r = render("[site](https://mediamanipulation.com/lumen/)\n");
    expect(r.html).toContain('<a href="https://mediamanipulation.com/lumen/" target="_blank" rel="noopener">site</a>');
    expect(r.links).toEqual([]);
  });

  it("gives repeated headings numbered slugs", () => {
    const r = render("## Tips\n\n## Tips\n");
    expect(r.headings.filter((h) => h.level === 2).map((h) => h.slug)).toEqual(["tips", "tips-2"]);
    expect(r.html).toContain('<h2 id="tips">Tips</h2>');
    expect(r.html).toContain('<h2 id="tips-2">Tips</h2>');
  });

  it("tolerates CRLF line endings", () => {
    const r = renderChapter("one", "# One\r\n\r\n:::tip\r\nHello.\r\n:::\r\n\r\n![Regions](shot:fx-a)\r\n\r\n1. a\r\n2. b\r\n3. c\r\n", SHOTS);
    expect(r.errors).toEqual([]);
    expect(r.html).toContain('<div class="box tip"');
  });
});
