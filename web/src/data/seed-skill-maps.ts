import { SKILL_LEVELS, type Evidence, type ParticipantMaps, type SkillMap, type SkillMapsState } from "@/domain/skill-map";
import { CAPABILITIES } from "./capabilities";
import { DEMO_DATES } from "./demo-clock";
import { LEAD_PARTICIPANT_ID, TEAM } from "./team";
import type { DemoPreset } from "./presets";

/**
 * Levels per participant, in the order of CAPABILITIES, as indexes into
 * SKILL_LEVELS (0 open, 1 tried, 2 solid, 3 strong). The first row is the
 * baseline from the entry interview, the second the map after the hackathon.
 */
const LEVELS: Record<string, { entry: number[]; after: number[] }> = {
  "p-mara": { entry: [1, 0, 1, 1, 0, 0, 0, 0, 0, 0, 1, 0], after: [2, 1, 2, 2, 1, 2, 2, 1, 1, 0, 1, 0] },
  "p-jonas": { entry: [2, 1, 2, 2, 1, 1, 0, 0, 0, 1, 2, 1], after: [3, 2, 2, 3, 1, 2, 2, 1, 2, 1, 2, 1] },
  "p-aylin": { entry: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], after: [2, 2, 1, 1, 0, 1, 2, 0, 1, 0, 0, 0] },
  "p-tomasz": { entry: [1, 0, 0, 0, 1, 1, 0, 0, 0, 0, 0, 0], after: [2, 0, 1, 2, 2, 2, 2, 1, 0, 0, 0, 0] },
  "p-sophie": { entry: [1, 1, 0, 1, 2, 1, 0, 0, 0, 0, 1, 0], after: [2, 1, 2, 1, 3, 2, 2, 0, 0, 1, 1, 0] },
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

function buildMap(levels: number[], baseline: number[] | null): SkillMap {
  const map: SkillMap = {};
  CAPABILITIES.forEach((capability, i) => {
    const level = levels[i];
    if (level === 0) return;
    const items: Evidence[] = [];
    const before = baseline ? baseline[i] : level;
    if (before > 0) items.push(evidence("interview", INTERVIEW_EVIDENCE[before]));
    if (baseline && level > before) {
      items.push(evidence("hackathon", `Showed "${capability.label.toLowerCase()}" in a hackathon task and handed in the result.`));
    }
    map[capability.id] = { level: SKILL_LEVELS[level], evidence: items };
  });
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
    const levels = LEVELS[participant.id];
    const entry = buildMap(levels.entry, null);
    if (preset === "start") {
      const isLead = participant.id === LEAD_PARTICIPANT_ID;
      byParticipant[participant.id] = { shared: false, entry: isLead ? null : entry, current: isLead ? null : entry };
    } else {
      // Two teammates chose to share their map with the team.
      const shared = participant.id === "p-jonas" || participant.id === "p-sophie";
      byParticipant[participant.id] = { shared, entry, current: buildMap(levels.after, levels.entry) };
    }
  }
  return { byParticipant };
}
