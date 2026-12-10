import { EMPTY_PARTICIPANT_MAPS, type ParticipantMaps, type SkillMapsState } from "@/domain/skill-map";
import type { ParticipantId } from "@/domain/team";
import type { DemoPreset } from "./presets";
import { entryMap, seededMapsAfterHackathon, withPracticeEvidence } from "./seed-map-evidence";
import { seedLearningPath } from "./seed-learning-path";
import { LEAD_PARTICIPANT_ID, TEAM } from "./team";

/**
 * "start" is the morning of the hackathon: the teammates have a baseline and
 * the lead participant has not done the entry interview yet. "after" is week
 * two of the learning path: the map holds the hackathon evidence and the
 * evidence from each finished practice task.
 */
export function seedSkillMaps(preset: DemoPreset): SkillMapsState {
  const byParticipant: Record<ParticipantId, ParticipantMaps> = {};
  const practice = seedLearningPath(preset).byParticipant;
  for (const participant of TEAM.participants) {
    if (preset === "start") {
      const isLead = participant.id === LEAD_PARTICIPANT_ID;
      const entry = entryMap(participant.id);
      byParticipant[participant.id] = isLead ? EMPTY_PARTICIPANT_MAPS : { ...EMPTY_PARTICIPANT_MAPS, entry, current: entry };
    } else {
      // Two teammates chose to share their map with the team.
      const shared = participant.id === "p-jonas" || participant.id === "p-sophie";
      const maps = withPracticeEvidence(seededMapsAfterHackathon(participant), practice[participant.id] ?? []);
      byParticipant[participant.id] = { ...maps, shared };
    }
  }
  return { byParticipant };
}
