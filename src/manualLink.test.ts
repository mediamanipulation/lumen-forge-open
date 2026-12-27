import { describe, expect, it } from "vitest";
import { manualUrl, ONLINE_MANUAL } from "./manualLink";

describe("manualUrl", () => {
  it("the Windows app opens the online manual", () => {
    expect(manualUrl(true, "http://tauri.localhost/")).toBe(ONLINE_MANUAL);
    expect(ONLINE_MANUAL).toBe("https://mediamanipulation.com/lumen/manual/");
  });

  it("on the web, the manual beside the app", () => {
    expect(manualUrl(false, "https://mediamanipulation.com/lumen/")).toBe("https://mediamanipulation.com/lumen/manual/");
    expect(manualUrl(false, "https://mediamanipulation.com/lumen/index.html")).toBe("https://mediamanipulation.com/lumen/manual/");
  });

  it("a page opened from a file opens the online manual", () => {
    expect(manualUrl(false, "file:///E:/x/dist-web/index.html")).toBe(ONLINE_MANUAL);
  });
});
