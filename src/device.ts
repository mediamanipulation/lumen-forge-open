import { isTauri } from "./platform";

export type DeviceKind = "windows-app" | "desktop-browser" | "tablet" | "phone";

export interface DeviceInfo {
  kind: DeviceKind;
  label: string;
  touch: boolean;
  /** Can this environment hand the user a file? False inside sandboxed previews. */
  canSaveFiles: boolean;
  /** Device-pixel caps for the main view and the ring, tuned to the GPU class. */
  centerPixels: number;
  ringPixels: number;
}

function embedded() {
  try {
    return window.self !== window.top;
  } catch {
    return true; // cross-origin parent: we're framed
  }
}

export function detectDevice(): DeviceInfo {
  const tauri = isTauri();
  const coarse = matchMedia("(pointer: coarse)").matches;
  const touch = coarse || navigator.maxTouchPoints > 0;
  const shortSide = Math.min(screen.width, screen.height);
  const kind: DeviceKind = tauri ? "windows-app" : coarse ? (shortSide < 600 ? "phone" : "tablet") : "desktop-browser";
  const label = { "windows-app": "Windows app", "desktop-browser": "Browser", tablet: "Tablet", phone: "Phone" }[kind];
  const mobile = kind === "phone" || kind === "tablet";
  return {
    kind,
    label,
    touch,
    canSaveFiles: tauri || !embedded(),
    centerPixels: kind === "phone" ? 720 : mobile ? 900 : 1024,
    ringPixels: kind === "phone" ? 200 : mobile ? 256 : 384,
  };
}

export const DEVICE = detectDevice();
