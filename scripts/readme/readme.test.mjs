import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const ROOT = join(import.meta.dirname, "..", "..");
const readme = readFileSync(join(ROOT, "README.md"), "utf8");
/** Every local file the README points at, from Markdown links and images and HTML src/href. */
const local = [...readme.matchAll(/(?:\]\(|src="|href=")(?!https?:|#|mailto:)([^)"\s]+)/g)].map((m) => decodeURI(m[1]));

describe("the README", () => {
  it("points only at files that are there", () => {
    expect(local.filter((p) => !existsSync(join(ROOT, p)))).toEqual([]);
  });

  it("uses every picture in docs/readme/, and only WebP ones", () => {
    const files = readdirSync(join(ROOT, "docs", "readme"));
    expect(files.filter((f) => !local.includes(`docs/readme/${f}`))).toEqual([]);
    expect(files.filter((f) => !f.endsWith(".webp"))).toEqual([]);
  });

  it("gives every picture a description", () => {
    const imgs = [...readme.matchAll(/<img\b[^>]*>/g)].map((m) => m[0]);
    expect(imgs.length).toBeGreaterThan(10);
    expect(imgs.filter((tag) => !/\balt="[^"]{8,}"/.test(tag))).toEqual([]);
  });
});
