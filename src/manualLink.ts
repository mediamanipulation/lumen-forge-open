/** Where the ? button sends you. Pure, so Vitest covers it; `openManual` in platform.ts opens it. */

/** The manual on the web, beside the app. */
export const ONLINE_MANUAL = "https://mediamanipulation.com/lumen/manual/";

/** The manual for this page: in the Windows app, or a page not served over http(s) (opened from a
 *  file), the online manual; otherwise the `manual/` folder beside the app's page. */
export function manualUrl(tauri: boolean, pageUrl: string): string {
  if (tauri) return ONLINE_MANUAL;
  try {
    const page = new URL(pageUrl);
    if (page.protocol !== "http:" && page.protocol !== "https:") return ONLINE_MANUAL;
    return new URL("manual/", page).href;
  } catch {
    return ONLINE_MANUAL;
  }
}
