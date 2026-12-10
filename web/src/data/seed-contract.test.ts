import { describe, expect, it } from "vitest";
import type { AppState } from "@/domain/app-state";
import type { RoleTask } from "@/domain/hackathon";
import { levelOf, type FieldId, type SkillMap } from "@/domain/skill-map";
import type { ParticipantId } from "@/domain/team";
import { createSeedState } from "@/state/app-state";
import { FIELDS } from "./fields";
import { HACKATHON_PLAN } from "./hackathon-plan";
import { SEEDED_CORRECTIONS } from "./seed-map-evidence";
import { TEAM, participantById } from "./team";

/**
 * The seed contract of docs/architecture.md ("State"), checked on both
 * presets. The replay in `seed-replay.ts` keeps it by construction; these
 * checks make sure it stays that way when the seeded data or the replay
 * changes. Each check lists what breaks the contract, so a failure names it.
 */

/** Every role task of the hackathon plan by id: what a live hand-in can hand in. */
const PLAN_TASKS = new Map(
  HACKATHON_PLAN.cycles.flatMap((cycle) => TEAM.roles.map((role) => HACKATHON_PLAN.roleTask(cycle, role.id))).map((task) => [task.id, task]),
);
const FIELD_IDS = new Set(FIELDS.map((field) => field.id));

function handedInTasks(state: AppState, participantId: ParticipantId): RoleTask[] {
  return Object.entries(state.hackathon.taskRuns)
    .filter(([, runs]) => runs[participantId]?.status === "done")
    .flatMap(([taskId]) => PLAN_TASKS.get(taskId) ?? []);
}

/** Fields of a map with at least one piece of evidence from this source. */
function fieldsWithEvidence(map: SkillMap | null, source: "hackathon" | "practice"): FieldId[] {
  return Object.entries(map ?? {})
    .filter(([, field]) => field.evidence.some((e) => e.source === source))
    .map(([id]) => id)
    .sort();
}

describe.each(["start", "after"] as const)("the %s preset keeps the seed contract", (preset) => {
  const state = createSeedState(preset);

  it("opens on a cycle the hackathon plan knows, not on its fallback for unknown ids", () => {
    expect(HACKATHON_PLAN.cycles.map((cycle) => cycle.id)).toContain(state.hackathon.currentCycleId);
  });

  it("keeps runs only of real participants on role tasks of their own role in the plan", () => {
    const wrong = Object.entries(state.hackathon.taskRuns).flatMap(([taskId, runs]) =>
      Object.entries(runs).flatMap(([participantId, run]) => {
        const task = PLAN_TASKS.get(taskId);
        const ok = task && participantById(participantId)?.roleId === task.roleId && run.taskId === taskId && run.participantId === participantId;
        return ok ? [] : [`${participantId} on ${taskId}`];
      }),
    );
    const unknownTasks = Object.keys(state.hackathon.taskRuns).filter((taskId) => !PLAN_TASKS.has(taskId));
    expect([...wrong, ...unknownTasks]).toEqual([]);
  });

  it("puts hackathon evidence on exactly the fields each participant's handed-in role tasks target", () => {
    for (const participant of TEAM.participants) {
      const targeted = [...new Set(handedInTasks(state, participant.id).flatMap((task) => task.fieldIds))].sort();
      const current = state.skillMaps.byParticipant[participant.id]?.current ?? null;
      expect(fieldsWithEvidence(current, "hackathon"), participant.id).toEqual(targeted);
    }
  });

  it("builds every practice task on a field that was open after the hackathon", () => {
    for (const [participantId, tasks] of Object.entries(state.learningPath.byParticipant)) {
      const maps = state.skillMaps.byParticipant[participantId];
      const afterHackathon = fieldsWithEvidence(maps?.current ?? null, "hackathon");
      // Open after the hackathon: open in the entry interview, and no hackathon work on it since.
      const notOpen = tasks.filter((t) => levelOf(maps?.entry ?? null, t.fieldId) !== "open" || afterHackathon.includes(t.fieldId));
      expect(notOpen.map((t) => `${t.id} on ${t.fieldId}`), participantId).toEqual([]);
    }
  });

  it("puts practice evidence on exactly the fields of finished practice tasks", () => {
    for (const [participantId, tasks] of Object.entries(state.learningPath.byParticipant)) {
      const finished = [...new Set(tasks.filter((t) => t.status === "done").map((t) => t.fieldId))].sort();
      const current = state.skillMaps.byParticipant[participantId]?.current ?? null;
      expect(fieldsWithEvidence(current, "practice"), participantId).toEqual(finished);
    }
  });

  it("builds practice tasks on real fields and the team's sprint challenges", () => {
    const challenges = new Set(state.learningPath.sprintChallenges.map((c) => c.id));
    const wrong = Object.values(state.learningPath.byParticipant)
      .flat()
      .filter((t) => !FIELD_IDS.has(t.fieldId) || (t.sprintChallengeId !== null && !challenges.has(t.sprintChallengeId)));
    expect(wrong.map((t) => `${t.id}: ${t.fieldId}, ${t.sprintChallengeId}`)).toEqual([]);
  });

  it("keeps share flags, interviews, paths and quiz answers only for real participants", () => {
    const unknown = (ids: string[]) => ids.filter((id) => !participantById(id));
    const shared = Object.entries(state.skillMaps.byParticipant).filter(([, maps]) => maps.shared).map(([id]) => id);
    expect(unknown(shared)).toEqual([]);
    expect(unknown(Object.keys(state.skillMaps.byParticipant))).toEqual([]);
    expect(unknown(Object.keys(state.interview.byParticipant))).toEqual([]);
    expect(unknown(Object.keys(state.learningPath.byParticipant))).toEqual([]);
    expect(unknown(Object.values(state.hackathon.quizAnswers).flatMap((answers) => Object.keys(answers)))).toEqual([]);
  });
});

describe("the seeded level corrections", () => {
  it("each name a real participant, a role task of their role in the plan, and a field that task targets", () => {
    const wrong = SEEDED_CORRECTIONS.filter((c) => {
      const task = PLAN_TASKS.get(c.taskId);
      return !task || task.roleId !== participantById(c.participantId)?.roleId || !FIELD_IDS.has(c.fieldId) || !task.fieldIds.includes(c.fieldId);
    });
    expect(wrong).toEqual([]);
  });

  it("each arise in the after preset from the hand-in they name", () => {
    const after = createSeedState("after");
    for (const c of SEEDED_CORRECTIONS) {
      const pending = after.skillMaps.byParticipant[c.participantId]?.pendingCorrections ?? [];
      expect(after.hackathon.taskRuns[c.taskId]?.[c.participantId]?.status).toBe("done");
      expect(pending.find((p) => p.fieldId === c.fieldId)?.to).toBe(c.to);
    }
  });
});
