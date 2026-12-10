import type { AppState } from "@/state/app-state";
import type { ParticipantId } from "@/domain/team";
import type { Evidence, FieldId, SkillLevel, SkillMapsState } from "@/domain/skill-map";
import { withWorkEvidence } from "@/domain/skill-map-evidence";
import { personName, type SyncRecord } from "./model";

/**
 * What a finished sync tells the skill map. Approving a merge and showing
 * what you corrected in Claude's draft are evidence for "Check Claude's
 * output before using it" (verify); naming a dependency on another role is
 * evidence for "Split a task between people and Claude" (split). The skill
 * map has no field for approving yet, so approvals count as verify evidence.
 *
 * Only participants who already have a map receive evidence, so a person who
 * has not done the entry interview yet is not given a map by the sync.
 */
interface Entry {
  participantId: ParticipantId;
  fieldId: FieldId;
  text: string;
  level: SkillLevel;
}

export function syncEvidence(record: SyncRecord, cycleNumber: number): Entry[] {
  const entries: Entry[] = [];
  for (const shown of record.shown) {
    if (shown.seeded) continue;
    entries.push({ participantId: shown.participantId, fieldId: "verify", level: "tried", text: `Sync after cycle ${cycleNumber}: showed what they corrected in Claude's draft: ${shown.selfDid}` });
  }
  for (const decision of Object.values(record.decisions)) {
    if (!decision.approverId || !decision.mergedAt) continue;
    entries.push({ participantId: decision.approverId, fieldId: "verify", level: "solid", text: `Sync after cycle ${cycleNumber}: checked and approved the merge of ${personName(decision.participantId)}'s result into the shared build.` });
  }
  for (const dep of record.dependencies) {
    entries.push({ participantId: dep.fromParticipantId, fieldId: "split", level: "tried", text: `Sync after cycle ${cycleNumber}: named a dependency on another role: ${dep.need}.` });
  }
  return entries;
}

export function withSyncEvidence(skillMaps: SkillMapsState, entries: Entry[], at: string): SkillMapsState {
  const byParticipant = { ...skillMaps.byParticipant };
  for (const entry of entries) {
    const maps = byParticipant[entry.participantId];
    if (!maps?.entry) continue;
    const evidence: Evidence = { source: "hackathon", text: entry.text, at };
    byParticipant[entry.participantId] = withWorkEvidence(maps, entry.fieldId, evidence, entry.level);
  }
  return { ...skillMaps, byParticipant };
}

/** Applies a sync's evidence to the whole app state. */
export function applySyncEvidence(state: AppState, record: SyncRecord, cycleNumber: number, at: string): AppState {
  return { ...state, skillMaps: withSyncEvidence(state.skillMaps, syncEvidence(record, cycleNumber), at) };
}
