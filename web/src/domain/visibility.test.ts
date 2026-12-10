import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import type { Viewer } from "@/domain/team";
import {
  VIEWER_KINDS,
  canApproveMerge,
  canOpen,
  canSeeSkillMap,
  canSeeTeamResults,
  isKnownPath,
  participantOf,
  type ViewerKind,
} from "@/domain/visibility";

const ME = "p-me";
const TEAMMATE = "p-teammate";

const VIEWERS: Record<ViewerKind, Viewer> = {
  participant: { kind: "participant", participantId: ME },
  facilitator: { kind: "facilitator" },
  lnd: { kind: "lnd" },
};

const COLUMNS: Record<string, ViewerKind> = { Participant: "participant", Facilitator: "facilitator", "L&D manager": "lnd" };

/** "yes" when the viewer may open every one of the screens, "no" when none, and a mismatch otherwise. */
function opens(viewer: Viewer, paths: string[]): string {
  const open = paths.filter((path) => canOpen(viewer, path)).length;
  return open === paths.length ? "yes" : open === 0 ? "no" : `opens ${open} of ${paths.length}`;
}

/** "yes" when two rules for the same row agree on yes, "no" when both say no. */
function both(a: boolean, b: boolean): string {
  return a && b ? "yes" : !a && !b ? "no" : "the rules disagree";
}

/**
 * What the policy says for each row of the "Who sees what" table, written in
 * the table's own words, so the test can compare it with the documented cell.
 */
const ROWS: Record<string, (viewer: Viewer) => string> = {
  "Home page": (viewer) => opens(viewer, ["/"]),
  "Entry interview, skill map, learning path": (viewer) => {
    const screens = opens(viewer, ["/interview", "/skill-map", "/learning-path"]);
    if (screens !== "yes" || viewer.kind !== "participant") return screens;
    const own = canSeeSkillMap(viewer, ME, { shared: false });
    const teammatesPrivate = canSeeSkillMap(viewer, TEAMMATE, { shared: false });
    return own && !teammatesPrivate ? "own data only" : "yes";
  },
  "A teammate's skill map, once they shared it": (viewer) => {
    if (canSeeSkillMap(viewer, TEAMMATE, { shared: false }) || canSeeSkillMap(viewer, TEAMMATE, undefined)) return "sees a private map";
    return canSeeSkillMap(viewer, TEAMMATE, { shared: true }) ? "yes" : "no";
  },
  "Hackathon and its syncs, including how each role used Claude": (viewer) => opens(viewer, ["/hackathon", "/hackathon/sync"]),
  "Approving a merge into the shared build": (viewer) => {
    const actor = participantOf(viewer);
    if (actor === null) return canApproveMerge(actor, TEAMMATE) || canApproveMerge(actor, null) ? "yes" : "no";
    const asApprover = canApproveMerge(actor, actor);
    const asSomeoneElse = canApproveMerge(actor, TEAMMATE) || canApproveMerge(actor, null);
    return asApprover && !asSomeoneElse ? "only the approver" : asApprover ? "yes" : "no";
  },
  "Team results": (viewer) => both(canOpen(viewer, "/team"), canSeeTeamResults(viewer)),
  "Templates menu": (viewer) => opens(viewer, ["/templates"]),
  "Template shortlist on that menu": (viewer) => (canOpen(viewer, "/templates") && canSeeTeamResults(viewer) ? "yes" : "no"),
};

/** The "Who sees what" table of docs/architecture.md, as row label to column header to cell. */
function documentedTable(): Map<string, Record<string, string>> {
  const doc = readFileSync(fileURLToPath(new URL("../../../docs/architecture.md", import.meta.url)), "utf8");
  const section = doc.split("## Who sees what\n")[1]?.split("\n## ")[0] ?? "";
  const lines = section.split("\n").filter((line) => line.startsWith("|"));
  const cells = (line: string) => line.split("|").slice(1, -1).map((cell) => cell.trim());
  const [header, , ...rows] = lines.map(cells);
  const table = new Map<string, Record<string, string>>();
  for (const [label, ...values] of rows) {
    table.set(label, Object.fromEntries(header.slice(1).map((column, i) => [column, values[i]])));
  }
  return table;
}

const TABLE = documentedTable();

describe("the visibility policy matches the documented table", () => {
  it("finds the table with one column per viewer kind", () => {
    expect(TABLE.size).toBeGreaterThan(0);
    for (const cells of TABLE.values()) expect(Object.values(COLUMNS).sort()).toEqual(Object.keys(cells).map((c) => COLUMNS[c]).sort());
  });

  it("has a check for every documented row and a documented row for every check", () => {
    expect([...TABLE.keys()].sort()).toEqual(Object.keys(ROWS).sort());
  });

  for (const [label, cells] of TABLE) {
    for (const [column, expected] of Object.entries(cells)) {
      it(`${label} · ${column}: ${expected}`, () => {
        const verdict = ROWS[label];
        expect(verdict, `no check for the row "${label}"`).toBeDefined();
        expect(verdict(VIEWERS[COLUMNS[column]])).toBe(expected);
      });
    }
  }
});

describe("screens are closed by default", () => {
  it.each(VIEWER_KINDS)("opens the home page to the %s", (kind) => {
    expect(canOpen(VIEWERS[kind], "/")).toBe(true);
  });

  it.each(VIEWER_KINDS)("closes an unknown address to the %s", (kind) => {
    for (const path of ["/settings", "/hackathon/unknown", "/team-export", "/teams", "/api/claude/chat"]) {
      expect(canOpen(VIEWERS[kind], path), path).toBe(false);
    }
  });

  it("reads an address without its query, hash or trailing slash", () => {
    const lnd = VIEWERS.lnd;
    expect(canOpen(lnd, "/team/")).toBe(true);
    expect(canOpen(lnd, "/team?cycle=2")).toBe(true);
    expect(canOpen(lnd, "/hackathon#cycle-2")).toBe(false);
    expect(canOpen(VIEWERS.participant, "/skill-map#learning-path")).toBe(true);
  });

  it.each(VIEWER_KINDS)("lets /learning-path follow the skill map's rule for the %s", (kind) => {
    expect(canOpen(VIEWERS[kind], "/learning-path")).toBe(canOpen(VIEWERS[kind], "/skill-map"));
  });

  it("tells an address with no page apart from a screen hidden from this view", () => {
    for (const path of ["/", "/team", "/team/", "/learning-path", "/skill-map#learning-path"]) {
      expect(isKnownPath(path), path).toBe(true);
    }
    for (const path of ["/nope", "/settings", "/hackathon/unknown", "/constructor"]) {
      expect(isKnownPath(path), path).toBe(false);
    }
  });
});

describe("skill maps and merges", () => {
  it("never shows a teammate's private map, nor any map to a view that is not a participant's", () => {
    expect(canSeeSkillMap(VIEWERS.participant, TEAMMATE, { shared: false })).toBe(false);
    expect(canSeeSkillMap(VIEWERS.participant, TEAMMATE, undefined)).toBe(false);
    expect(canSeeSkillMap(VIEWERS.facilitator, ME, { shared: true })).toBe(false);
    expect(canSeeSkillMap(VIEWERS.lnd, ME, { shared: true })).toBe(false);
  });

  it("lets nobody approve a merge that has no approver yet", () => {
    expect(canApproveMerge(ME, null)).toBe(false);
    expect(canApproveMerge(null, null)).toBe(false);
  });
});
