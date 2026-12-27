import { useState } from "react";
import type { VerdictFilter } from "./library/looks";

/** Per-device preferences. They describe how this device is used, not any image. */
export interface Settings {
  swipePages: boolean;
  pullRefresh: boolean;
  mutateButton: boolean;
  shake: boolean;
  layout: "auto" | "phone" | "desktop";
  /** The Library's last tab: "all", "fav" or an effect id (validTab narrows it at use). */
  libraryTab: string;
  /** The Library's filter row: which verdict chip is on, and whether Not exported is. */
  libraryVerdict: VerdictFilter;
  libraryNotExported: boolean;
  /** Batch still export choices; parsed where used (parseStills). */
  stills: unknown;
  /** Where batch stills were last written (Windows app). */
  stillsFolder: string;
}

export const DEFAULT_SETTINGS: Settings = { swipePages: true, pullRefresh: true, mutateButton: true, shake: false, layout: "auto", libraryTab: "all", libraryVerdict: "", libraryNotExported: false, stills: null, stillsFolder: "" };

const KEY = "lumen.settings";

/** Stored JSON to settings; anything missing, mistyped or unreadable takes its default. */
export function parseSettings(raw: string | null): Settings {
  let v: unknown;
  try {
    v = JSON.parse(raw ?? "null");
  } catch {
    v = null;
  }
  const o = (v && typeof v === "object" ? v : {}) as Record<string, unknown>;
  const bool = (k: "swipePages" | "pullRefresh" | "mutateButton" | "shake") => (typeof o[k] === "boolean" ? (o[k] as boolean) : DEFAULT_SETTINGS[k]);
  return {
    swipePages: bool("swipePages"),
    pullRefresh: bool("pullRefresh"),
    mutateButton: bool("mutateButton"),
    shake: bool("shake"),
    layout: o.layout === "phone" || o.layout === "desktop" || o.layout === "auto" ? o.layout : DEFAULT_SETTINGS.layout,
    libraryTab: typeof o.libraryTab === "string" && o.libraryTab.length < 40 ? o.libraryTab : DEFAULT_SETTINGS.libraryTab,
    libraryVerdict: o.libraryVerdict === "review" || o.libraryVerdict === "keep" || o.libraryVerdict === "reject" || o.libraryVerdict === "" ? o.libraryVerdict : DEFAULT_SETTINGS.libraryVerdict,
    libraryNotExported: typeof o.libraryNotExported === "boolean" ? o.libraryNotExported : DEFAULT_SETTINGS.libraryNotExported,
    stills: o.stills && typeof o.stills === "object" ? o.stills : null,
    stillsFolder: typeof o.stillsFolder === "string" && o.stillsFolder.length <= 1000 ? o.stillsFolder : DEFAULT_SETTINGS.stillsFolder,
  };
}

export function loadSettings(): Settings {
  try {
    return parseSettings(localStorage.getItem(KEY));
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(s: Settings) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* storage unavailable */
  }
}

export function useSettings(): [Settings, (patch: Partial<Settings>) => void] {
  const [settings, setSettings] = useState(loadSettings);
  const update = (patch: Partial<Settings>) =>
    setSettings((s) => {
      const next = { ...s, ...patch };
      saveSettings(next);
      return next;
    });
  return [settings, update];
}

/** Takes the device kind (DEVICE.kind) as a parameter so this file runs outside a browser. */
export function wantsPhoneLayout(settings: Settings, deviceKind: string): boolean {
  return settings.layout === "phone" || (settings.layout === "auto" && deviceKind === "phone");
}

/** Phones and tablets get a Phone layout button on the desktop layout, so a phone set to Desktop can come back. Not touchscreen laptops. */
export function offersPhoneLayout(deviceKind: string): boolean {
  return deviceKind === "phone" || deviceKind === "tablet";
}
