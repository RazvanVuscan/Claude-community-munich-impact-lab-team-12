import {
  SKILL_LEVELS,
  levelIndex,
  levelOf,
  withEvidence,
  type Evidence,
  type ParticipantMaps,
  type SkillLevel,
  type SkillMap,
  type SkillMapsState,
} from "@/domain/skill-map";
import type { Participant } from "@/domain/team";
import { CAPABILITIES } from "./capabilities";
import { DEMO_DATES } from "./demo-clock";
import { HACKATHON } from "./hackathon";
import { LEAD_PARTICIPANT_ID, TEAM } from "./team";
import type { DemoPreset } from "./presets";

/**
 * Entry levels per participant from the entry interview, in the order of
 * CAPABILITIES, as indexes into SKILL_LEVELS (0 open, 1 tried, 2 solid, 3 strong).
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
  const at = source === "interview" ? DEMO_DATES.interview : DEMO_DATES.hackathon;
  return { source, text, at };
}

function entryMap(participantId: string): SkillMap {
  const map: SkillMap = {};
  CAPABILITIES.forEach((capability, i) => {
    const level = ENTRY_LEVELS[participantId][i];
    if (level > 0) map[capability.id] = { level: SKILL_LEVELS[level], evidence: [evidence("interview", INTERVIEW_EVIDENCE[level])] };
  });
  return map;
}

function oneLevelUp(level: SkillLevel): SkillLevel {
  return SKILL_LEVELS[Math.min(levelIndex(level) + 1, SKILL_LEVELS.length - 1)];
}

/**
 * The map once the hackathon is over. Every role task the participant handed
 * in adds evidence to exactly the fields that task targets, so the map never
 * claims more than the tasks show. In the demo data each such piece of
 * evidence moves the field up one level.
 */
export function seededMapAfterHackathon(participant: Participant): SkillMap {
  const tasks = HACKATHON.cycles.flatMap((cycle) => cycle.tasks).filter((task) => task.roleId === participant.roleId);
  let map = entryMap(participant.id);
  for (const task of tasks) {
    for (const capabilityId of task.capabilityIds) {
      const proof = evidence("hackathon", `Handed in "${task.title}" in the hackathon: ${task.deliverable.toLowerCase()}.`);
      map = withEvidence(map, capabilityId, proof, oneLevelUp(levelOf(map, capabilityId)));
    }
  }
  return map;
}

/**
 * "start" is the morning of the hackathon: the teammates have a baseline and
 * the lead participant has not done the entry interview yet. "after" is the
 * state once the hackathon is over.
 */
export function seedSkillMaps(preset: DemoPreset): SkillMapsState {
  const byParticipant: Record<string, ParticipantMaps> = {};
  for (const participant of TEAM.participants) {
    const entry = entryMap(participant.id);
    if (preset === "start") {
      const isLead = participant.id === LEAD_PARTICIPANT_ID;
      byParticipant[participant.id] = { shared: false, entry: isLead ? null : entry, current: isLead ? null : entry };
    } else {
      // Two teammates chose to share their map with the team.
      const shared = participant.id === "p-jonas" || participant.id === "p-sophie";
      byParticipant[participant.id] = { shared, entry, current: seededMapAfterHackathon(participant) };
    }
  }
  return { byParticipant };
}
