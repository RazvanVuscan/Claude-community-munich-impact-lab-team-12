/**
 * How the seeded skill maps come about: the entry levels from the interview,
 * evidence from the role tasks handed in during the hackathon, and evidence
 * from finished practice tasks. In the demo data, each piece of evidence from
 * work shows its field one level above where it stood, except for the
 * level corrections listed below.
 */
import { EMPTY_PARTICIPANT_MAPS, SKILL_LEVELS, levelIndex, levelOf, type Evidence, type FieldId, type ParticipantMaps, type SkillLevel, type SkillMap } from "@/domain/skill-map";
import { withWorkEvidence } from "@/domain/skill-map-evidence";
import { allTasks } from "@/domain/hackathon";
import type { PracticeTask } from "@/domain/learning-path";
import type { Participant, ParticipantId } from "@/domain/team";
import { FIELDS } from "./fields";
import { DEMO_DATES } from "./demo-clock";
import { HACKATHON } from "./hackathon";

type InterviewLevel = Exclude<SkillLevel, "open">;

/** Entry levels per participant from the entry interview. A field left out is at "open". */
const ENTRY_LEVELS: Record<ParticipantId, Partial<Record<FieldId, InterviewLevel>>> = {
  "p-mara": { context: "tried", iterate: "solid", draft: "tried", daily: "tried" },
  "p-jonas": { context: "solid", examples: "tried", iterate: "solid", draft: "solid", verify: "tried", daily: "solid", multistep: "tried" },
  "p-aylin": {},
  "p-tomasz": { context: "tried", analyse: "tried", verify: "tried" },
  "p-sophie": { context: "tried", examples: "tried", draft: "tried", analyse: "solid", verify: "tried", daily: "tried" },
};

/**
 * Level corrections in the demo data: where a handed-in task showed less than
 * the participant described in the entry interview. Mara described a recent
 * example of refining a draft through feedback, which put the field at
 * "solid", but she handed in her cycle 2 backlog after a single round of
 * feedback, so the work points to "tried". This is the question the demo asks
 * her on the skill map.
 */
const SEEDED_CORRECTIONS: Array<{ participantId: ParticipantId; taskId: string; fieldId: FieldId; to: SkillLevel }> = [
  { participantId: "p-mara", taskId: "cycle-2-product-owner", fieldId: "iterate", to: "tried" },
];

const INTERVIEW_EVIDENCE: Record<InterviewLevel, string> = {
  tried: "Said in the entry interview that they have tried this once or twice.",
  solid: "Described a recent example from their own work in the entry interview.",
  strong: "Described doing this routinely and teaching it to a colleague.",
};

function evidence(source: Evidence["source"], text: string): Evidence {
  return { source, text, at: DEMO_DATES[source] };
}

export function entryMap(participantId: ParticipantId): SkillMap {
  const map: SkillMap = {};
  for (const field of FIELDS) {
    const level = ENTRY_LEVELS[participantId][field.id];
    if (level) map[field.id] = { level, basis: "interview", evidence: [evidence("interview", INTERVIEW_EVIDENCE[level])] };
  }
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
  let maps: ParticipantMaps = { ...EMPTY_PARTICIPANT_MAPS, entry, current: entry };
  const tasks = allTasks(HACKATHON).filter((task) => task.roleId === participant.roleId);
  for (const task of tasks) {
    for (const fieldId of task.fieldIds) {
      const handedIn = evidence("hackathon", `Handed in "${task.title}" in the hackathon: ${task.expectedResult.toLowerCase()}.`);
      const correction = SEEDED_CORRECTIONS.find((c) => c.participantId === participant.id && c.taskId === task.id && c.fieldId === fieldId);
      maps = withWorkEvidence(maps, fieldId, handedIn, correction?.to ?? oneLevelUp(levelOf(maps.current, fieldId)));
    }
  }
  return maps;
}

/** Adds evidence from every finished practice task to the field it targets. */
export function withPracticeEvidence(maps: ParticipantMaps, tasks: PracticeTask[]): ParticipantMaps {
  let result = maps;
  for (const task of tasks.filter((t) => t.status === "done")) {
    const finished = evidence("practice", `Finished the practice task "${task.title}".`);
    result = withWorkEvidence(result, task.fieldId, finished, oneLevelUp(levelOf(result.current, task.fieldId)));
  }
  return result;
}
