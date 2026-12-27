// The video's segments, in the order they play (scripts/video/getting-started.mjs records them,
// scripts/video/encode.mjs puts them together), with the chapter each one starts.
export const FPS = 30;
export const BITRATE = 8_000_000;
export const FILE = "lumen-forge-getting-started.mp4";

export const SEGMENTS = [
  { name: "hook-1", chapter: "What Lumen Forge is" },
  { name: "hook-2" },
  { name: "hook-3" },
  { name: "hook-4" },
  { name: "forges", chapter: "The nine forges" },
  { name: "url", chapter: "Opening Lumen Forge" },
  { name: "install-1" },
  { name: "install-2" },
  { name: "phone-open" },
  { name: "tour", chapter: "A tour of the screen" },
  { name: "walk", chapter: "Your first look, in eight steps" },
  { name: "phone", chapter: "On a phone" },
  { name: "play", chapter: "Where to go next" },
  { name: "end" },
];
