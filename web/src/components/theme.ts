/**
 * The saved theme, shared by the theme switch and the script in the root
 * layout. This file has no "use client", so the layout, a server component,
 * can read its values.
 */
export type Theme = "light" | "dark";

export const THEME_STORAGE_KEY = "thp-theme";

/**
 * Runs in <head> while the browser parses the page, before the first paint,
 * so a reload in Night camp is dark from the first frame. It sets the same
 * `data-theme` attribute on <html> that the switch sets.
 */
export const THEME_SCRIPT = `(function(){try{var t=localStorage.getItem(${JSON.stringify(THEME_STORAGE_KEY)});if(t==="dark"||t==="light")document.documentElement.dataset.theme=t}catch(e){}})()`;

export function readSavedTheme(): Theme | null {
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    return saved === "dark" || saved === "light" ? saved : null;
  } catch {
    // Storage can be unavailable, for example in a locked-down browser; the default theme stays.
    return null;
  }
}
