/**
 * How the seeded skill maps come about: the entry levels from the interview,
 * evidence from the role tasks handed in during the hackathon, and evidence
 * from finished practice tasks. In the demo data, each piece of evidence from
 * work shows its field one level above where it stood, except for the
 * shortfalls listed below.
 */
import { SKILL_LEVELS, levelIndex, levelOf, type Evidence, type FieldId, type ParticipantMaps, type SkillLevel, type SkillMap } from "@/domain/skill-map";
import { withWorkEvidence } from "@/domain/skill-map-evidence";
import type { PracticeTask } from "@/domain/learning-path";
import type { Participant, ParticipantId } from "@/domain/team";
import { FIELDS } from "./fields";
import { DEMO_DATES } from "./demo-clock";
import { HACKATHON } from "./hackathon";

/**
 * Entry levels per participant from the entry interview, in the order of
 * FIELDS, as indexes into SKILL_LEVELS (0 open, 1 tried, 2 solid, 3 strong).
 */
const ENTRY_LEVELS: Record<ParticipantId, number[]> = {
  "p-mara": [1, 0, 2, 1, 0, 0, 0, 0, 0, 0, 1, 0],
  "p-jonas": [2, 1, 2, 2, 0, 1, 0, 0, 0, 0, 2, 1],
  "p-aylin": [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  "p-tomasz": [1, 0, 0, 0, 1, 1, 0, 0, 0, 0, 0, 0],
  "p-sophie": [1, 1, 0, 1, 2, 1, 0, 0, 0, 0, 1, 0],
};

/**
 * Where a handed-in task showed less than the participant said in the entry
 * interview. Mara described refining drafts as routine, but her backlog in
 * cycle 2 took one round of feedback, so the work points to "tried". This is
 * the correction the demo shows her on the skill map.
 */
const SHORTFALLS: Array<{ participantId: ParticipantId; taskId: string; fieldId: FieldId; shown: SkillLevel }> = [
  { participantId: "p-mara", taskId: "cycle-2-product-owner", fieldId: "iterate", shown: "tried" },
];

const INTERVIEW_EVIDENCE = [
  "",
  "Said in the entry interview that they have tried this once or twice.",
  "Described a recent example from their own work in the entry interview.",
  "Described doing this routinely and teaching it to a colleague.",
];

function evidence(source: Evidence["source"], text: string): Evidence {
  return { source, text, at: DEMO_DATES[source] };
}

export function entryMap(participantId: ParticipantId): SkillMap {
  const map: SkillMap = {};
  FIELDS.forEach((field, i) => {
    const level = ENTRY_LEVELS[participantId][i];
    if (level === 0) return;
    map[field.id] = { level: SKILL_LEVELS[level], basis: "interview", evidence: [evidence("interview", INTERVIEW_EVIDENCE[level])] };
  });
  return map;
}

function oneLevelUp(level: SkillLevel): SkillLevel {
  return SKILL_LEVELS[Math.min(levelIndex(level) + 1, SKILL_LEVELS.length - 1)];
}

/**
 * The maps at the end of the hackathon. Every role task the participant handed
 * in adds evidence to exactly the fields that task targets, so the map never
 * claims more than the tasks show.
 */
export function seededMapsAfterHackathon(participant: Participant): ParticipantMaps {
  const entry = entryMap(participant.id);
  let maps: ParticipantMaps = { shared: false, entry, current: entry, pendingCorrections: [] };
  const tasks = HACKATHON.cycles.flatMap((cycle) => cycle.tasks).filter((task) => task.roleId === participant.roleId);
  for (const task of tasks) {
    for (const fieldId of task.fieldIds) {
      const proof = evidence("hackathon", `Handed in "${task.title}" in the hackathon: ${task.expectedResult.toLowerCase()}.`);
      const shortfall = SHORTFALLS.find((s) => s.participantId === participant.id && s.taskId === task.id && s.fieldId === fieldId);
      maps = withWorkEvidence(maps, fieldId, proof, shortfall?.shown ?? oneLevelUp(levelOf(maps.current, fieldId)));
    }
  }
  return maps;
}

/** Adds evidence from every finished practice task to the field it targets. */
export function withPracticeEvidence(maps: ParticipantMaps, tasks: PracticeTask[]): ParticipantMaps {
  let result = maps;
  for (const task of tasks.filter((t) => t.status === "done")) {
    const proof = evidence("practice", `Finished the practice task "${task.title}".`);
    result = withWorkEvidence(result, task.fieldId, proof, oneLevelUp(levelOf(result.current, task.fieldId)));
  }
  return result;
}
