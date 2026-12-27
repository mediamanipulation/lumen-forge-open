import { describe, expect, it } from "vitest";
import { DEFAULT_SETTINGS, offersPhoneLayout, parseSettings, wantsPhoneLayout } from "./settings";

describe("settings", () => {
  it("defaults when nothing is stored", () => {
    expect(parseSettings(null)).toEqual({ swipePages: true, pullRefresh: true, mutateButton: true, shake: false, layout: "auto", libraryTab: "all", libraryVerdict: "", libraryNotExported: false, stills: null, stillsFolder: "" });
    expect(DEFAULT_SETTINGS).toEqual(parseSettings(null));
  });

  it("stored values override defaults", () => {
    expect(parseSettings(JSON.stringify({ swipePages: false, layout: "phone" }))).toEqual({ ...DEFAULT_SETTINGS, swipePages: false, layout: "phone" });
  });

  it("corrupt JSON gives defaults", () => {
    expect(parseSettings("{not json")).toEqual(DEFAULT_SETTINGS);
    expect(parseSettings("42")).toEqual(DEFAULT_SETTINGS);
  });

  it("Automatic picks the phone layout only on phones; the setting overrides", () => {
    expect(wantsPhoneLayout(DEFAULT_SETTINGS, "phone")).toBe(true);
    expect(wantsPhoneLayout(DEFAULT_SETTINGS, "tablet")).toBe(false);
    expect(wantsPhoneLayout(DEFAULT_SETTINGS, "desktop-browser")).toBe(false);
    expect(wantsPhoneLayout({ ...DEFAULT_SETTINGS, layout: "phone" }, "tablet")).toBe(true);
    expect(wantsPhoneLayout({ ...DEFAULT_SETTINGS, layout: "desktop" }, "phone")).toBe(false);
  });

  it("unknown or mistyped values fall back to defaults", () => {
    expect(parseSettings(JSON.stringify({ layout: "tablet", shake: "yes" }))).toEqual(DEFAULT_SETTINGS);
  });

  it("keeps the Library's last tab, and anything mistyped is All", () => {
    expect(parseSettings('{"libraryTab":"fractals"}').libraryTab).toBe("fractals");
    expect(parseSettings('{"libraryTab":5}').libraryTab).toBe("all");
    expect(parseSettings(null).libraryTab).toBe("all");
    expect(parseSettings(JSON.stringify({ libraryTab: "x".repeat(40) })).libraryTab).toBe("all");
  });
});

describe("offersPhoneLayout", () => {
  it("offers the phone layout on phones and tablets", () => {
    expect(offersPhoneLayout("phone")).toBe(true);
    expect(offersPhoneLayout("tablet")).toBe(true);
    expect(offersPhoneLayout("desktop-browser")).toBe(false);
    expect(offersPhoneLayout("windows-app")).toBe(false);
  });
});

describe("review settings", () => {
  it("the new keys parse", () => {
    const s = parseSettings(JSON.stringify({ libraryVerdict: "keep", libraryNotExported: true, stills: { a: 1 }, stillsFolder: "C:/x" }));
    expect(s).toMatchObject({ libraryVerdict: "keep", libraryNotExported: true, stills: { a: 1 }, stillsFolder: "C:/x" });
  });
  it("bad values take defaults", () => {
    const s = parseSettings(JSON.stringify({ libraryVerdict: "maybe", libraryNotExported: "yes", stills: 5, stillsFolder: "x".repeat(1001) }));
    expect(s).toMatchObject({ libraryVerdict: "", libraryNotExported: false, stills: null, stillsFolder: "" });
  });
});
