import { describe, expect, it } from "vitest";
import { folderError, folderLabel } from "./folder";

const name = (e: unknown) => (e instanceof DOMException ? e.name : null);

describe("folderError", () => {
  it("maps the fs plugin's refusals to NotAllowedError", () => {
    for (const m of ["forbidden path: C:/x", "path not allowed on the configured scope", "Permission denied (os error 5)", "Access is denied. (os error 5)"]) expect(name(folderError(m))).toBe("NotAllowedError");
  });
  it("maps missing folders to NotFoundError", () => {
    for (const m of ["The system cannot find the path specified. (os error 3)", "No such file or directory (os error 2)"]) expect(name(folderError(m))).toBe("NotFoundError");
  });
  it("passes anything else through", () => {
    const e = new Error("disk full");
    expect(folderError(e)).toBe(e);
    expect(folderError("disk full (os error 112)")).toBe("disk full (os error 112)");
    const d = new DOMException("x", "QuotaExceededError");
    expect(folderError(d)).toBe(d);
  });
});

describe("folderLabel", () => {
  it("takes a Windows path's last part, with or without a trailing backslash", () => {
    expect(folderLabel("C:\\Users\\X\\Pictures\\Lumen stills")).toBe("Lumen stills");
    expect(folderLabel("C:\\Users\\X\\Pictures\\Lumen stills\\")).toBe("Lumen stills");
  });
  it("takes other paths' last part too", () => {
    expect(folderLabel("/home/x/Lumen stills/")).toBe("Lumen stills");
    expect(folderLabel("C:/Users/X/Pictures")).toBe("Pictures");
  });
  it("keeps a bare drive as it is", () => {
    expect(folderLabel("C:\\")).toBe("C:");
  });
});
