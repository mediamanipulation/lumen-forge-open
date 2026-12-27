import { describe, expect, it } from "vitest";
import { shortcutBlocked } from "./shortcutTarget";

const input = (type?: string) => ({ tagName: "INPUT", type });

describe("shortcutBlocked", () => {
  it("lets a range slider keep every shortcut", () => {
    expect(shortcutBlocked(input("range"), " ", false)).toBe(false);
    expect(shortcutBlocked(input("range"), "r", false)).toBe(false);
    expect(shortcutBlocked(input("range"), "z", true)).toBe(false);
  });
  it("blocks every key in a text input", () => {
    expect(shortcutBlocked(input("text"), "r", false)).toBe(true);
    expect(shortcutBlocked(input("text"), "z", true)).toBe(true);
    expect(shortcutBlocked(input(), "r", false)).toBe(true);
    expect(shortcutBlocked(input("search"), "r", false)).toBe(true);
  });
  it("blocks a number input", () => {
    expect(shortcutBlocked(input("number"), "r", false)).toBe(true);
    expect(shortcutBlocked(input("number"), "z", true)).toBe(true);
  });
  it("blocks a select's letters and Space but not undo", () => {
    const s = { tagName: "SELECT" };
    expect(shortcutBlocked(s, "r", false)).toBe(true);
    expect(shortcutBlocked(s, " ", false)).toBe(true);
    expect(shortcutBlocked(s, "z", true)).toBe(false);
    expect(shortcutBlocked(s, "y", true)).toBe(false);
  });
  it("blocks Space on a checkbox or radio only", () => {
    expect(shortcutBlocked(input("checkbox"), " ", false)).toBe(true);
    expect(shortcutBlocked(input("checkbox"), "r", false)).toBe(false);
    expect(shortcutBlocked(input("radio"), " ", false)).toBe(true);
    expect(shortcutBlocked(input("radio"), "r", false)).toBe(false);
  });
  it("blocks nothing on a color input", () => {
    expect(shortcutBlocked(input("color"), " ", false)).toBe(false);
    expect(shortcutBlocked(input("color"), "r", false)).toBe(false);
    expect(shortcutBlocked(input("color"), "z", true)).toBe(false);
  });
  it("blocks everything in a textarea or contenteditable", () => {
    expect(shortcutBlocked({ tagName: "TEXTAREA" }, "r", false)).toBe(true);
    expect(shortcutBlocked({ tagName: "TEXTAREA" }, "z", true)).toBe(true);
    expect(shortcutBlocked({ tagName: "DIV", isContentEditable: true }, "r", false)).toBe(true);
  });
  it("blocks nothing elsewhere", () => {
    expect(shortcutBlocked({ tagName: "BUTTON" }, "r", false)).toBe(false);
    expect(shortcutBlocked({ tagName: "DIV" }, " ", false)).toBe(false);
  });
});
