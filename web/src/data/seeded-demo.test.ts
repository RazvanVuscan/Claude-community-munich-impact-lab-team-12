import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { allTasks } from "@/domain/hackathon";
import { levelOf } from "@/domain/skill-map";
import { teamResults } from "@/domain/team-results";
import { createSeedState } from "@/state/app-state";
import { FIELDS } from "./fields";
import { HACKATHON } from "./hackathon";
import type { DemoPreset } from "./presets";
import { TEAM } from "./team";

/**
 * Pins the seeded demo, so a change to how the hackathon is modelled cannot
 * quietly change what the crowd sees: the seeded role tasks and their fields,
 * and for both presets every slice of the seed state and the team results.
 * The digests catch any change; the readable parts say where it happened.
 */
function digest(value: unknown): string {
  return createHash("sha256").update(JSON.stringify(value)).digest("hex").slice(0, 16);
}

function seededDemo(preset: DemoPreset) {
  const state = createSeedState(preset);
  const results = teamResults({
    participants: TEAM.participants,
    hackathon: HACKATHON,
    hackathonState: state.hackathon,
    skillMaps: state.skillMaps,
    learningPath: state.learningPath,
  });
  const levels = Object.fromEntries(
    TEAM.participants.map((p) => {
      const current = state.skillMaps.byParticipant[p.id]?.current ?? null;
      return [p.id, current ? FIELDS.map((f) => levelOf(current, f.id)[0]).join("") : null];
    }),
  );
  const corrections = TEAM.participants.flatMap((p) =>
    (state.skillMaps.byParticipant[p.id]?.pendingCorrections ?? []).map((c) => `${p.id} ${c.fieldId} ${c.from}->${c.to}`),
  );
  const practice = Object.fromEntries(
    Object.entries(state.learningPath.byParticipant).map(([id, tasks]) => [id, tasks.map((t) => `${t.fieldId}:${t.status}`)]),
  );
  return {
    currentCycleId: state.hackathon.currentCycleId,
    runs: Object.keys(state.hackathon.taskRuns),
    levels,
    corrections,
    practice,
    results: { ...results, entryMaps: digest(results.entryMaps), currentMaps: digest(results.currentMaps) },
    digests: {
      interview: digest(state.interview),
      hackathon: digest(state.hackathon),
      skillMaps: digest(state.skillMaps),
      learningPath: digest(state.learningPath),
      sync: digest(state.sync),
    },
  };
}

describe("the seeded demo", () => {
  it("keeps its seeded role tasks and the fields each one targets", () => {
    expect(Object.fromEntries(allTasks(HACKATHON).map((task) => [task.id, task.fieldIds]))).toMatchSnapshot();
  });

  it.each(["start", "after"] as const)("keeps the %s preset", (preset) => {
    expect(seededDemo(preset)).toMatchSnapshot();
  });
});
