import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { levelIndex, levelOf } from "@/domain/skill-map";
import type { ParticipantId } from "@/domain/team";
import { DAY_CYCLES } from "@/data/hackathon-day";
import { HACKATHON_PLAN } from "@/data/hackathon-plan";
import { SYNC_STEPS, newRecord } from "./sync/model";
import { SYNC_DAY } from "./sync/sync-day";
import { createSeedState, type AppState } from "@/state/app-state";
import {
  acceptLevelCorrection,
  approveMerge,
  changeSyncRecord,
  closeSyncAndContinue,
  decideOnResult,
  finishEntryInterview,
  handInRoleTask,
  startSync,
} from "@/domain/team-work";

const AT = "2026-12-10T12:00:00.000Z";

function evidenceCount(state: AppState, participantId?: ParticipantId): number {
  return Object.entries(state.skillMaps.byParticipant)
    .filter(([id]) => !participantId || id === participantId)
    .flatMap(([, maps]) => Object.values(maps.current ?? {}))
    .reduce((sum, field) => sum + field.evidence.length, 0);
}

/** A sync for the cycle, run to the confirmed tasks: Jonas's result is accepted and merged by Tomasz. */
function confirmedSync(state: AppState, cycleId: string): AppState {
  const cycle = HACKATHON_PLAN.cycle(cycleId);
  if (!cycle) throw new Error(`No cycle ${cycleId}`);
  let s = startSync(state, newRecord(state.hackathon, cycle, AT), SYNC_DAY);
  s = decideOnResult(s, cycleId, "p-jonas", { verdict: "accepted", approverId: "p-tomasz" }, AT, SYNC_DAY);
  s = approveMerge(s, cycleId, "p-jonas", "p-tomasz", AT, SYNC_DAY);
  s = changeSyncRecord(s, cycleId, (r) => ({ ...r, stepIndex: SYNC_STEPS.length - 1 }), SYNC_DAY);
  return changeSyncRecord(s, cycleId, (r) => ({ ...r, confirmedAt: AT }), SYNC_DAY);
}

describe("the seeded presets", () => {
  // Hashes of the presets as they were before the team-work module existed.
  // A change here means the seed data or the evidence rules changed what the demo shows.
  const PINNED = {
    start: "ac6ab5197a8461025b4f47d85c47a53ce89489fe8ea5599c00b8e4e499adb76b",
    after: "bdb75acfee3ee4694ec2f88935be9f3e393dbc891d85295fce996cd571b2571b",
  };

  it.each(["start", "after"] as const)("%s comes out as pinned", (preset) => {
    const json = JSON.stringify(createSeedState(preset));
    expect(createHash("sha256").update(json).digest("hex")).toBe(PINNED[preset]);
  });
});

describe("the sync", () => {
  it("cannot change once it is closed", () => {
    let s = confirmedSync(createSeedState("after"), "cycle-3");
    s = decideOnResult(s, "cycle-3", "p-sophie", { verdict: "accepted", approverId: "p-mara" }, AT, SYNC_DAY);
    s = changeSyncRecord(s, "cycle-3", (r) => ({ ...r, confirmedAt: AT }), SYNC_DAY);
    const closed = closeSyncAndContinue(s, "cycle-3", AT, SYNC_DAY);
    expect(closed.sync.records["cycle-3"].closedAt).toBe(AT);
    expect(changeSyncRecord(closed, "cycle-3", (r) => ({ ...r, spotlight: 2 }), SYNC_DAY)).toBe(closed);
    expect(decideOnResult(closed, "cycle-3", "p-jonas", { verdict: "dropped", approverId: null }, AT, SYNC_DAY)).toBe(closed);
    expect(approveMerge(closed, "cycle-3", "p-sophie", "p-mara", AT, SYNC_DAY)).toBe(closed);
  });

  it("adds its evidence once when it is closed twice", () => {
    const confirmed = confirmedSync(createSeedState("after"), "cycle-3");
    const once = closeSyncAndContinue(confirmed, "cycle-3", AT, SYNC_DAY);
    expect(evidenceCount(once)).toBeGreaterThan(evidenceCount(confirmed));
    expect(closeSyncAndContinue(once, "cycle-3", AT, SYNC_DAY)).toBe(once);
  });

  it("does not close before the facilitator confirmed the tasks", () => {
    const s = startSync(createSeedState("after"), newRecord(createSeedState("after").hackathon, DAY_CYCLES[2], AT), SYNC_DAY);
    expect(closeSyncAndContinue(s, "cycle-3", AT, SYNC_DAY)).toBe(s);
  });

  it("moves the team to the next cycle, one cycle at a time", () => {
    const after = createSeedState("after");
    expect(after.hackathon.currentCycleId).toBe("cycle-3");
    const current = closeSyncAndContinue(confirmedSync(after, "cycle-3"), "cycle-3", AT, SYNC_DAY);
    expect(current.hackathon.currentCycleId).toBe("cycle-4");
  });

  it("starts only the sync after the team's current cycle, so no sync moves the team back or skips ahead", () => {
    const after = createSeedState("after");
    for (const cycleId of ["cycle-1", "cycle-2", "cycle-5"]) {
      const cycle = HACKATHON_PLAN.cycle(cycleId);
      expect(startSync(after, newRecord(after.hackathon, cycle, AT), SYNC_DAY)).toBe(after);
      const closed = closeSyncAndContinue(confirmedSync(after, cycleId), cycleId, AT, SYNC_DAY);
      expect(closed.hackathon.currentCycleId).toBe("cycle-3");
      expect(evidenceCount(closed)).toBe(evidenceCount(after));
    }
  });

  it("merges only when the named approver approves", () => {
    const s0 = startSync(createSeedState("after"), newRecord(createSeedState("after").hackathon, DAY_CYCLES[2], AT), SYNC_DAY);
    const s = decideOnResult(s0, "cycle-3", "p-jonas", { verdict: "accepted", approverId: "p-tomasz" }, AT, SYNC_DAY);
    expect(approveMerge(s, "cycle-3", "p-jonas", "p-mara", AT, SYNC_DAY)).toBe(s);
    expect(approveMerge(s, "cycle-3", "p-jonas", "p-jonas", AT, SYNC_DAY)).toBe(s);
    const merged = approveMerge(s, "cycle-3", "p-jonas", "p-tomasz", AT, SYNC_DAY);
    expect(merged.sync.sharedBuild).toEqual([
      { cycleId: "cycle-3", participantId: "p-jonas", text: s.sync.records["cycle-3"].shown[1].output, approverId: "p-tomasz", mergedAt: AT },
    ]);
    expect(approveMerge(merged, "cycle-3", "p-jonas", "p-tomasz", AT, SYNC_DAY)).toBe(merged);
  });

  it("lets nobody approve their own result", () => {
    const s = startSync(createSeedState("after"), newRecord(createSeedState("after").hackathon, DAY_CYCLES[2], AT), SYNC_DAY);
    expect(decideOnResult(s, "cycle-3", "p-jonas", { verdict: "accepted", approverId: "p-jonas" }, AT, SYNC_DAY)).toBe(s);
  });

  it("takes back the confirmation when a later decision changes the next tasks", () => {
    const confirmed = confirmedSync(createSeedState("after"), "cycle-3");
    const changed = decideOnResult(confirmed, "cycle-3", "p-aylin", { verdict: "rework", approverId: null }, AT, SYNC_DAY);
    expect(changed.sync.records["cycle-3"].confirmedAt).toBeNull();
    expect(closeSyncAndContinue(changed, "cycle-3", AT, SYNC_DAY)).toBe(changed);
  });

  it("moves a field at most one level, however much evidence it adds there", () => {
    const confirmed = confirmedSync(createSeedState("after"), "cycle-3");
    const closed = closeSyncAndContinue(confirmed, "cycle-3", AT, SYNC_DAY);
    const before = confirmed.skillMaps.byParticipant["p-tomasz"].current;
    const after = closed.skillMaps.byParticipant["p-tomasz"].current;
    // Tomasz showed a correction and approved Jonas's merge: two pieces of verify evidence.
    expect(after?.verify.evidence.length).toBe((before?.verify.evidence.length ?? 0) + 2);
    expect(levelIndex(levelOf(after, "verify")) - levelIndex(levelOf(before, "verify"))).toBeLessThanOrEqual(1);
  });
});

describe("the participant's work", () => {
  const task = HACKATHON_PLAN.roleTask(DAY_CYCLES[0], "developer");

  it("adds the evidence of a handed-in task once when it is handed in twice", () => {
    const start = createSeedState("start");
    const once = handInRoleTask(start, "p-jonas", task, "My result", AT);
    expect(evidenceCount(once, "p-jonas")).toBe(evidenceCount(start, "p-jonas") + task.fieldIds.length);
    expect(handInRoleTask(once, "p-jonas", task, "My result again", AT)).toBe(once);
  });

  it("puts work from before the entry interview on the map, and the interview keeps it", () => {
    const start = createSeedState("start");
    const maraTask = HACKATHON_PLAN.roleTask(DAY_CYCLES[0], "product-owner");
    const handedIn = handInRoleTask(start, "p-mara", maraTask, "My result", AT);
    expect(handedIn.skillMaps.byParticipant["p-mara"].entry).toBeNull();
    expect(evidenceCount(handedIn, "p-mara")).toBe(maraTask.fieldIds.length);
    const answered: AppState = {
      ...handedIn,
      interview: { byParticipant: { ...handedIn.interview.byParticipant, "p-mara": { status: "in-progress", messages: [{ role: "user", content: "Hi", at: AT }] } } },
    };
    const finished = finishEntryInterview(answered, "p-mara");
    expect(finished.interview.byParticipant["p-mara"].status).toBe("done");
    expect(finished.skillMaps.byParticipant["p-mara"].entry).toEqual({});
    expect(evidenceCount(finished, "p-mara")).toBe(maraTask.fieldIds.length);
    expect(finishEntryInterview(finished, "p-mara")).toBe(finished);
  });

  it("does not finish an interview without an answer", () => {
    const start = createSeedState("start");
    expect(finishEntryInterview(start, "p-mara")).toBe(start);
  });

  it("answers a level correction once", () => {
    const after = createSeedState("after");
    expect(after.skillMaps.byParticipant["p-mara"].pendingCorrections.map((c) => c.fieldId)).toEqual(["iterate"]);
    const accepted = acceptLevelCorrection(after, "p-mara", "iterate");
    expect(accepted.skillMaps.byParticipant["p-mara"].current?.iterate).toMatchObject({ level: "tried", basis: "work" });
    expect(acceptLevelCorrection(accepted, "p-mara", "iterate")).toBe(accepted);
  });
});
