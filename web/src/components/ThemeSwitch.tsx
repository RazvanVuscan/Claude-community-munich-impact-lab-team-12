"use client";

import { useEffect, useState } from "react";

type Theme = "light" | "dark";
const STORAGE_KEY = "thp-theme";

/**
 * Switches between the design system's two themes: Paper for the desk and
 * Night camp for the beamer at the hackathon. The choice stays in this browser.
 */
export function ThemeSwitch() {
  const [theme, setTheme] = useState<Theme>("light");

  useEffect(() => {
    let saved: string | null = null;
    try {
      saved = window.localStorage.getItem(STORAGE_KEY);
    } catch {
      // Storage can be unavailable, for example in a locked-down browser; the default theme stays.
    }
    if (saved === "dark" || saved === "light") apply(saved);
  }, []);

  function apply(next: Theme) {
    document.documentElement.dataset.theme = next;
    setTheme(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Not saving the choice is fine; it still applies to this visit.
    }
  }

  const dark = theme === "dark";
  return (
    <button
      type="button"
      aria-pressed={dark}
      onClick={() => apply(dark ? "light" : "dark")}
      className="rounded-sm border-[1.5px] border-control bg-surface-raised px-2 py-1 text-sm text-ink hover:bg-surface aria-pressed:border-ink aria-pressed:bg-surface-sunken"
      title="Night camp is the dark theme, made for the beamer."
    >
      Night camp
    </button>
  );
}
