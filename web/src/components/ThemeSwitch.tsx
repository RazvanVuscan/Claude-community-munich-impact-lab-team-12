"use client";

import { useLayoutEffect, useSyncExternalStore } from "react";
import { readSavedTheme, THEME_STORAGE_KEY, type Theme } from "./theme";

const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** The theme on the page. The script in the root layout sets it before the first paint. */
function themeOnPage(): Theme {
  return document.documentElement.dataset.theme === "dark" ? "dark" : "light";
}

function show(theme: Theme) {
  document.documentElement.dataset.theme = theme;
  listeners.forEach((listener) => listener());
}

/**
 * Switches between the design system's two themes: Paper for the desk and
 * Night camp for the beamer at the hackathon. The choice stays in this browser.
 */
export function ThemeSwitch() {
  const theme = useSyncExternalStore(subscribe, themeOnPage, () => "light");

  // In development, React's Strict Mode remount resets the attributes of
  // <html> and drops the one the layout's script set. Showing the saved theme
  // again before paint undoes that; in production it changes nothing.
  useLayoutEffect(() => {
    const saved = readSavedTheme();
    if (saved) show(saved);
  }, []);

  function choose(next: Theme) {
    show(next);
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // Not saving the choice is fine; it still applies to this visit.
    }
  }

  const dark = theme === "dark";
  // The pressed look follows `data-theme` on <html> rather than aria-pressed,
  // so the button looks right from the first paint, before React hydrates.
  return (
    <button
      type="button"
      aria-pressed={dark}
      onClick={() => choose(dark ? "light" : "dark")}
      className="rounded-sm border-[1.5px] border-control bg-surface-raised px-2 py-1 text-sm text-ink hover:bg-surface [[data-theme=dark]_&]:border-ink [[data-theme=dark]_&]:bg-surface-sunken"
      title="Night camp is the dark theme, made for the beamer."
    >
      Night camp
    </button>
  );
}
