// Shots for the welcome chapter (manual/chapters/welcome.md). See scripts/manual-shots.mjs for the shape.
import { activeTab, clickTab } from "../ui.mjs";

/** Makes the page see no WebGL 2, as a machine without it would. Runs before the app's scripts. */
function noWebGL2() {
  const get = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function getContext(type, ...rest) {
    return type === "webgl2" ? null : get.call(this, type, ...rest);
  };
}

export default [
  {
    device: "desktop",
    shots: [
      {
        id: "welcome-screen",
        setup: (page) => clickTab(page, "Fractal Forge"),
        check: async (page) => {
          const tab = await activeTab(page);
          return tab === "Fractal Forge" || `the active tab is ${tab}, not Fractal Forge`;
        },
      },
    ],
  },
  {
    // The screen a machine without WebGL 2 gets instead of the app. The page is reloaded without
    // WebGL 2, so this run takes no other shots.
    device: "desktop",
    shots: [
      {
        id: "welcome-webgl",
        setup: async (page) => {
          await page.addInitScript(noWebGL2);
          await page.reload();
          await page.locator(".fatal h1").waitFor();
        },
        clip: ".fatal",
        check: async (page) => {
          const lines = await page.$$eval(".fatal > *", (els) => els.map((e) => e.textContent.trim()));
          const want = ["Lumen Forge needs WebGL 2", "WebGL2 is not available on this machine.", "Update your graphics driver, or check that hardware acceleration is enabled."];
          return lines.join(" | ") === want.join(" | ") || `the screen reads ${lines.join(" | ")}`;
        },
      },
    ],
  },
];
