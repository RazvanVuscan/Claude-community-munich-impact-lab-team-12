import { describe, expect, it } from "vitest";
import { HACKATHON_PLAN } from "@/data/hackathon-plan";
import { emptyDemoState, replayAfter, replayStart } from "@/data/seed-replay";
import type { SkillMap } from "@/domain/skill-map";
import { buildLearningPath, finishEntryInterview, handInRoleTask, type PracticeTaskProposal } from "@/domain/team-work";

const AT = "2026-12-10T12:00:00.000Z";
const start = replayStart(emptyDemoState(0));

function proposal(fieldId: string): PracticeTaskProposal {
  return { title: `Practise ${fieldId}`, description: "", fieldId, sprintChallengeId: null };
}

describe("building a learning path", () => {
  it("keeps only the proposals whose field is open, one per week", () => {
    // Jonas said "solid" for context and nothing about analyse yet: it is open.
    const built = buildLearningPath(start, "p-jonas", [proposal("context"), proposal("analyse")]);
    expect(built.learningPath.byParticipant["p-jonas"]).toEqual([
      { id: "p-jonas-practice-1", week: 1, title: "Practise analyse", description: "", fieldId: "analyse", sprintChallengeId: null, status: "not-started", submission: null, feedback: null },
    ]);
  });

  it("keeps a path that already exists", () => {
    const after = replayAfter(start);
    expect(buildLearningPath(after, "p-jonas", [proposal("analyse")])).toBe(after);
  });
});

describe("the seeded inputs of a change", () => {
  it("lets a hand-in show a known level, which raises a correction on an interview level", () => {
    const task = HACKATHON_PLAN.roleTask(HACKATHON_PLAN.cycles[0], "developer");
    const handedIn = handInRoleTask(start, "p-jonas", task, "Result", AT, (fieldId) => (fieldId === "context" ? "tried" : undefined));
    expect(handedIn.skillMaps.byParticipant["p-jonas"].pendingCorrections.map((c) => `${c.fieldId} ${c.from}->${c.to}`)).toEqual(["context solid->tried"]);
  });

  it("finishes an interview with its baseline and keeps work handed in before it", () => {
    const task = HACKATHON_PLAN.roleTask(HACKATHON_PLAN.cycles[0], "product-owner");
    const handedIn = handInRoleTask(start, "p-mara", task, "Result", AT);
    const answered = {
      ...handedIn,
      interview: { byParticipant: { ...handedIn.interview.byParticipant, "p-mara": { status: "in-progress" as const, messages: [{ role: "user" as const, content: "Hi", at: AT }] } } },
    };
    const baseline: SkillMap = { reuse: { level: "tried", basis: "interview", evidence: [] }, context: { level: "strong", basis: "interview", evidence: [] } };
    const maps = finishEntryInterview(answered, "p-mara", baseline).skillMaps.byParticipant["p-mara"];
    expect(maps.entry).toBe(baseline);
    expect(maps.current?.reuse.level).toBe("tried");
    expect(maps.current?.context.basis).toBe("work");
  });
});
