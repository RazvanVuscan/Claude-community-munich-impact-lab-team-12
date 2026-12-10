import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { NAV_ITEMS } from "@/app/navigation";
import type { Viewer } from "@/domain/team";
import { KNOWN_PATHS, REDIRECTS, canOpen } from "@/domain/visibility";

const APP_DIR = fileURLToPath(new URL(".", import.meta.url));

/** Every page file under `app/` except the API routes, with the address it serves. */
function pages(): Array<{ file: string; path: string }> {
  return readdirSync(APP_DIR, { recursive: true, encoding: "utf8" })
    .map((file) => file.split("\\").join("/"))
    .filter((file) => /(^|\/)page\.(tsx?|jsx?|mdx)$/.test(file) && !file.startsWith("api/"))
    .map((file) => {
      // Route groups such as "(demo)" and parallel slots such as "@modal" do not appear in the address.
      const segments = file.split("/").slice(0, -1).filter((segment) => !/^\(.*\)$/.test(segment) && !segment.startsWith("@"));
      return { file, path: `/${segments.join("/")}` };
    });
}

const PAGES = pages();

const EVERY_VIEWER: Viewer[] = [{ kind: "participant", participantId: "p-me" }, { kind: "facilitator" }, { kind: "lnd" }];

describe("every page has a visibility rule", () => {
  it("finds the pages", () => {
    expect(PAGES.map((page) => page.path)).toContain("/");
  });

  it.each(PAGES)("$file is known to the visibility policy", ({ path }) => {
    expect(KNOWN_PATHS, `add a rule for ${path} to the visibility policy (visibility.ts) and a row to "Who sees what"`).toContain(path);
  });

  it("keeps no rule for a page that does not exist", () => {
    expect([...KNOWN_PATHS].sort()).toEqual(PAGES.map((page) => page.path).sort());
  });

  it.each(Object.entries(REDIRECTS))("%s redirects to %s, whose rule it follows", (from, to) => {
    const page = PAGES.find((p) => p.path === from);
    expect(page).toBeDefined();
    const source = readFileSync(join(APP_DIR, page!.file), "utf8");
    expect(source).toMatch(new RegExp(`redirect\\("${to}[#?"]`));
  });
});

describe("tabs", () => {
  it.each(NAV_ITEMS)("$label leads to a screen some view may open", ({ href }) => {
    expect(KNOWN_PATHS).toContain(href);
    expect(EVERY_VIEWER.some((viewer) => canOpen(viewer, href))).toBe(true);
  });
});
