import { describe, expect, it } from "vitest";
import { EFFECTS } from "../effects";
import { buildFragment } from "./glsl";

/** A shader source without its MOTION-only parts (docs/animation.md), and without those of Layer
 *  Forge's Material job (docs/alien.md): `#ifdef MOTION` and `#ifdef MATERIAL` blocks go, and `#ifndef MOTION` blocks keep their lines but lose the two directive lines around them. */
export function stripMotion(src: string): string {
  const out: string[] = [];
  // One entry per open #if: "drop" (inside #ifdef MOTION), "unwrap" (#ifndef MOTION) or "keep".
  const open: ("drop" | "unwrap" | "keep")[] = [];
  for (const line of src.split("\n")) {
    const t = line.trim();
    const dropping = open.includes("drop");
    if (/^#if/.test(t)) {
      const kind = t === "#ifdef MOTION" || t === "#ifdef MATERIAL" ? "drop" : t === "#ifndef MOTION" ? "unwrap" : "keep";
      open.push(kind);
      if (!dropping && kind === "keep") out.push(line);
      continue;
    }
    if (t === "#endif") {
      const kind = open.pop();
      if (!dropping && kind === "keep") out.push(line);
      continue;
    }
    if (!dropping) out.push(line);
  }
  return out.join("\n");
}

/** A 53-bit string hash (cyrb53), as hex: enough to tell shader sources apart. */
function sha(s: string): string {
  let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 2654435761);
    h2 = Math.imul(h2 ^ c, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16);
}

// The plain shaders as they were before Motion (taken from 0.2.0 plus Layer Forge, 2026-11-06).
// Every existing look draws with one of these, so they must not change.
const PLAIN: Record<string, string> = {
  "gradient|": "16640f280ff40a",
  "spheroids|": "ebca2d8a302a3",
  "textures|": "1043f2703942db",
  "fractals|": "908cdf0978153",
  "streaks|": "154a138d3ac728",
  "fluid|": "19bc5be8541880",
  "layers|": "7b9eeca172f0e",
  "image|": "1c6f7c01162846",
  "textures|PICTURE": "13f03d212166b",
  "layers|LAYERS 0": "cbd343b401433",
  "layers|LAYERS 1": "1cfd1aa6d3dd7",
  "layers|LAYERS 2": "1ed5fe88e57612",
  "layers|LAYERS 3": "10309d2e03f05",
  "layers|LAYERS 4": "1fc096032156ac",
  "layers|LAYERS 5": "60e51e2fce065",
  "layers|LAYERS 6": "363d6a6400ea1",
  "image|IMAGE": "e2a16aa611297",
};

describe("plain shaders", () => {
  it("are unchanged", () => {
    const variants: [string, string][] = Object.keys(PLAIN).map((k) => k.split("|") as [string, string]);
    const now = Object.fromEntries(variants.map(([id, v]) => [`${id}|${v}`, sha(stripMotion(buildFragment(EFFECTS[id], v)))]));
    expect(now).toEqual(PLAIN);
  });

  it("strips MOTION blocks and unwraps the rest", () => {
    const src = ["a", "#ifdef MOTION", "b", "#ifdef PICTURE", "c", "#endif", "#endif", "#ifndef MOTION", "d", "#endif", "#ifdef PICTURE", "e", "#endif"].join("\n");
    expect(stripMotion(src)).toBe(["a", "d", "#ifdef PICTURE", "e", "#endif"].join("\n"));
  });
});

/** Prints the table for PLAIN (run once on code from before Motion). */
export function plainTable(): Record<string, string> {
  const keys = [...Object.keys(EFFECTS).map((id) => `${id}|`), "textures|PICTURE", ...Array.from({ length: 7 }, (_, n) => `layers|LAYERS ${n}`), "image|IMAGE"];
  return Object.fromEntries(keys.map((k) => {
    const [id, v] = k.split("|");
    return [k, sha(stripMotion(buildFragment(EFFECTS[id], v)))];
  }));
}
