import type { Gradient, GradientStop, RGB } from "./types";

export const GRAD_SAMPLES = 256;

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

export function sortedStops(g: Gradient): GradientStop[] {
  return [...g.stops].sort((a, b) => a.pos - b.pos);
}

export function sampleGradient(g: Gradient, t: number): RGB {
  const s = sortedStops(g);
  if (s.length === 0) return [0, 0, 0];
  if (t <= s[0].pos) return [...s[0].color] as RGB;
  const last = s[s.length - 1];
  if (t >= last.pos) return [...last.color] as RGB;
  for (let i = 0; i < s.length - 1; i++) {
    const a = s[i], b = s[i + 1];
    if (t >= a.pos && t <= b.pos) {
      const k = b.pos - a.pos < 1e-6 ? 0 : (t - a.pos) / (b.pos - a.pos);
      return [0, 1, 2].map((c) => a.color[c] + (b.color[c] - a.color[c]) * k) as RGB;
    }
  }
  return [...last.color] as RGB;
}

export function gradientPixels(g: Gradient): Uint8Array {
  const out = new Uint8Array(GRAD_SAMPLES * 4);
  for (let i = 0; i < GRAD_SAMPLES; i++) {
    const c = sampleGradient(g, i / (GRAD_SAMPLES - 1));
    out[i * 4] = Math.round(clamp01(c[0]) * 255);
    out[i * 4 + 1] = Math.round(clamp01(c[1]) * 255);
    out[i * 4 + 2] = Math.round(clamp01(c[2]) * 255);
    out[i * 4 + 3] = 255;
  }
  return out;
}

export function gradientKey(g: Gradient): string {
  return sortedStops(g)
    .map((s) => `${s.pos.toFixed(4)}:${s.color.map((c) => c.toFixed(3)).join(",")}`)
    .join("|");
}

export function toCss(g: Gradient): string {
  const s = sortedStops(g);
  return `linear-gradient(90deg, ${s.map((x) => `${rgbToHex(x.color)} ${(x.pos * 100).toFixed(1)}%`).join(", ")})`;
}

export function rgbToHex(c: RGB): string {
  return "#" + c.map((v) => Math.round(clamp01(v) * 255).toString(16).padStart(2, "0")).join("");
}
export function hexToRgb(h: string): RGB {
  const m = h.replace("#", "");
  return [0, 2, 4].map((i) => parseInt(m.slice(i, i + 2), 16) / 255) as RGB;
}

// --- HSV helpers -------------------------------------------------------------
export function rgbToHsv([r, g, b]: RGB): [number, number, number] {
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
  let h = 0;
  if (d > 1e-6) {
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h /= 6;
    if (h < 0) h += 1;
  }
  return [h, max === 0 ? 0 : d / max, max];
}
export function hsvToRgb(h: number, s: number, v: number): RGB {
  h = ((h % 1) + 1) % 1;
  s = clamp01(s);
  v = clamp01(v);
  const i = Math.floor(h * 6), f = h * 6 - i;
  const p = v * (1 - s), q = v * (1 - f * s), t = v * (1 - (1 - f) * s);
  const table: RGB[] = [[v, t, p], [q, v, p], [p, v, t], [p, q, v], [t, p, v], [v, p, q]];
  return table[i % 6];
}

// --- Palette generation ------------------------------------------------------
const rnd = (a: number, b: number) => a + Math.random() * (b - a);

/** Cosine palette (a + b·cos(2π(c·t + d))) sampled into stops. */
function cosinePalette(): Gradient {
  const a = [rnd(0.35, 0.6), rnd(0.35, 0.6), rnd(0.35, 0.6)];
  const b = [rnd(0.3, 0.55), rnd(0.3, 0.55), rnd(0.3, 0.55)];
  const c = [rnd(0.5, 1.5), rnd(0.5, 1.5), rnd(0.5, 1.5)];
  const d = [Math.random(), Math.random(), Math.random()];
  const n = 6 + Math.floor(Math.random() * 3);
  const stops: GradientStop[] = [];
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    stops.push({ pos: t, color: [0, 1, 2].map((k) => clamp01(a[k] + b[k] * Math.cos(Math.PI * 2 * (c[k] * t + d[k])))) as RGB });
  }
  return { stops };
}

/** Hue-harmony palette: dark → saturated hues → bright highlight. */
function harmonyPalette(): Gradient {
  const h0 = Math.random();
  const spread = [0.08, 0.17, 0.33, 0.5][Math.floor(Math.random() * 4)] * (Math.random() < 0.5 ? -1 : 1);
  const n = 4 + Math.floor(Math.random() * 3);
  const stops: GradientStop[] = [{ pos: 0, color: hsvToRgb(h0 - spread, rnd(0.6, 1), rnd(0.02, 0.15)) }];
  for (let i = 1; i < n - 1; i++) {
    const t = i / (n - 1);
    stops.push({ pos: t + rnd(-0.06, 0.06), color: hsvToRgb(h0 + spread * t * 2, rnd(0.55, 1), rnd(0.45, 1)) });
  }
  stops.push({ pos: 1, color: hsvToRgb(h0 + spread * 2, rnd(0, 0.35), rnd(0.9, 1)) });
  return { stops };
}

/** Metallic/chrome style: alternating dark/light bands. */
function metalPalette(): Gradient {
  const h = Math.random(), s = rnd(0, 0.45);
  const n = 5 + Math.floor(Math.random() * 3);
  const stops: GradientStop[] = [];
  for (let i = 0; i < n; i++) {
    const v = i % 2 === 0 ? rnd(0.05, 0.3) : rnd(0.75, 1);
    stops.push({ pos: i / (n - 1), color: hsvToRgb(h + rnd(-0.04, 0.04), s, v) });
  }
  return { stops };
}

export function randomGradient(): Gradient {
  const r = Math.random();
  if (r < 0.45) return cosinePalette();
  if (r < 0.85) return harmonyPalette();
  return metalPalette();
}

export function reverseGradient(g: Gradient): Gradient {
  return { stops: g.stops.map((s) => ({ pos: 1 - s.pos, color: [...s.color] as RGB })) };
}

export function spreadGradient(g: Gradient): Gradient {
  const s = sortedStops(g);
  return { stops: s.map((x, i) => ({ pos: s.length === 1 ? 0 : i / (s.length - 1), color: [...x.color] as RGB })) };
}

const hex = (h: string) => hexToRgb(h);
const even = (...cols: string[]): Gradient => ({
  stops: cols.map((c, i) => ({ pos: i / (cols.length - 1), color: hex(c) })),
});

export const PALETTES: { name: string; gradient: Gradient }[] = [
  { name: "Ember", gradient: even("#0b0302", "#4a0c06", "#c2330c", "#ff8a1f", "#ffe7a3") },
  { name: "Lagoon", gradient: even("#020b16", "#05396b", "#0f8b8d", "#7be0c3", "#f2fff9") },
  { name: "Aurora", gradient: even("#07031a", "#3b0f70", "#1ec1a4", "#f5f066", "#ff5f9e") },
  { name: "Chrome", gradient: even("#0d0d10", "#d7dbe2", "#2b2e35", "#f6f7fa", "#3a3d45", "#bfc4cc") },
  { name: "Gold leaf", gradient: even("#1a0f02", "#6b4410", "#e0b34a", "#fff2c2", "#8a5a12", "#f2cd6a") },
  { name: "Neon", gradient: even("#05000d", "#ff2bd6", "#3a00ff", "#00e5ff", "#eaffff") },
  { name: "Moss", gradient: even("#070a03", "#2c3b12", "#6f8f2a", "#c9d77e", "#f4f1d0") },
  { name: "Spectrum", gradient: even("#ff2040", "#ff9a20", "#f3f020", "#30e060", "#20a0ff", "#8040ff", "#ff2040") },
];
