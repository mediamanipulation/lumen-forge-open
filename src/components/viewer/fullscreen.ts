import { isTauri } from "../../platform";

/** In the Windows app the page's own request is refused (WebView2 under Tauri answers "not
 *  granted"), so the window itself goes full screen. The calls are chained, so StrictMode's enter,
 *  leave, enter reach the window in order, and only a full screen the viewer made is undone. */
let chain: Promise<boolean> = Promise.resolve(true);
let ours = false;

function windowFullscreen(on: boolean): Promise<boolean> {
  chain = chain.then(async () => {
    try {
      const { getCurrentWindow } = await import("@tauri-apps/api/window");
      const win = getCurrentWindow();
      if (on && !ours && !(await win.isFullscreen())) {
        await win.setFullscreen(true);
        ours = true;
      } else if (!on && ours) {
        ours = false;
        await win.setFullscreen(false);
      }
      return true;
    } catch {
      return false;
    }
  });
  return chain;
}

/** Full screen through the document API, or the window's in the Windows app. Never throws: a
 *  browser that refuses (no support, no user gesture, a sandboxed frame) just leaves the viewer
 *  as a window-filling overlay. */
export async function enterFullscreen(): Promise<boolean> {
  if (isTauri()) return windowFullscreen(true);
  try {
    const el = document.documentElement;
    if (typeof el.requestFullscreen !== "function") return false;
    await el.requestFullscreen();
    return true;
  } catch {
    return false;
  }
}

export async function leaveFullscreen(): Promise<void> {
  if (isTauri()) {
    await windowFullscreen(false);
    return;
  }
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
  } catch {
    // already out
  }
}
