/**
 * How the seeded skill maps come about: the entry levels from the interview,
 * evidence from the role tasks handed in during the hackathon, and evidence
 * from finished practice tasks. In the demo data, each piece of evidence from
 * work moves its field up one level.
 */
import {
  SKILL_LEVELS,
  levelIndex,
  levelOf,
  withEvidence,
  type Evidence,
  type SkillLevel,
  type SkillMap,
} from "@/domain/skill-map";
import type { PracticeTask } from "@/domain/learning-path";
import type { Participant } from "@/domain/team";
import { FIELDS } from "./fields";
import { DEMO_DATES } from "./demo-clock";
import { HACKATHON } from "./hackathon";

/**
 * Entry levels per participant from the entry interview, in the order of
 * FIELDS, as indexes into SKILL_LEVELS (0 open, 1 tried, 2 solid, 3 strong).
 */
const ENTRY_LEVELS: Record<string, number[]> = {
  "p-mara": [1, 0, 1, 1, 0, 0, 0, 0, 0, 0, 1, 0],
  "p-jonas": [2, 1, 2, 2, 0, 1, 0, 0, 0, 0, 2, 1],
  "p-aylin": [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  "p-tomasz": [1, 0, 0, 0, 1, 1, 0, 0, 0, 0, 0, 0],
  "p-sophie": [1, 1, 0, 1, 2, 1, 0, 0, 0, 0, 1, 0],
};

const INTERVIEW_EVIDENCE = [
  "",
  "Said in the entry interview that they have tried this once or twice.",
  "Described a recent example from their own work in the entry interview.",
  "Described doing this routinely and teaching it to a colleague.",
];

function evidence(source: Evidence["source"], text: string): Evidence {
  return { source, text, at: DEMO_DATES[source] };
}

export function entryMap(participantId: string): SkillMap {
  const map: SkillMap = {};
  FIELDS.forEach((field, i) => {
    const level = ENTRY_LEVELS[participantId][i];
    if (level > 0) map[field.id] = { level: SKILL_LEVELS[level], evidence: [evidence("interview", INTERVIEW_EVIDENCE[level])] };
  });
  return map;
}

function oneLevelUp(level: SkillLevel): SkillLevel {
  return SKILL_LEVELS[Math.min(levelIndex(level) + 1, SKILL_LEVELS.length - 1)];
}

/**
 * The map at the end of the hackathon. Every role task the participant handed
 * in adds evidence to exactly the fields that task targets, so the map never
 * claims more than the tasks show.
 */
export function seededMapAfterHackathon(participant: Participant): SkillMap {
  const tasks = HACKATHON.cycles.flatMap((cycle) => cycle.tasks).filter((task) => task.roleId === participant.roleId);
  let map = entryMap(participant.id);
  for (const task of tasks) {
    for (const fieldId of task.fieldIds) {
      const proof = evidence("hackathon", `Handed in "${task.title}" in the hackathon: ${task.expectedResult.toLowerCase()}.`);
      map = withEvidence(map, fieldId, proof, oneLevelUp(levelOf(map, fieldId)));
    }
  }
  return map;
}


/** Adds evidence from every finished practice task to the field it targets. */
export function withPracticeEvidence(map: SkillMap, tasks: PracticeTask[]): SkillMap {
  let result = map;
  for (const task of tasks.filter((t) => t.status === "done")) {
    const proof = evidence("practice", `Finished the practice task "${task.title}".`);
    result = withEvidence(result, task.fieldId, proof, oneLevelUp(levelOf(result, task.fieldId)));
  }
  return result;
}
