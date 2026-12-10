import type { AppState } from "@/state/app-state";
import type { ParticipantId } from "@/domain/team";
import type { Evidence, FieldId, SkillMapsState } from "@/domain/skill-map";
import { levelShownByWork, withWorkEvidence } from "@/domain/skill-map-evidence";
import type { SyncRecord } from "@/domain/sync";
import { personName } from "./model";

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
interface SyncEvidence {
  participantId: ParticipantId;
  fieldId: FieldId;
  text: string;
}

export function syncEvidence(record: SyncRecord, cycleNumber: number): SyncEvidence[] {
  const evidence: SyncEvidence[] = [];
  for (const shown of record.shown) {
    if (shown.seeded || !shown.correctedClaude) continue;
    evidence.push({ participantId: shown.participantId, fieldId: "verify", text: `Sync after cycle ${cycleNumber}: showed what they corrected in Claude's draft: ${shown.selfDid}` });
  }
  for (const decision of Object.values(record.decisions)) {
    if (!decision.approverId || !decision.mergedAt) continue;
    evidence.push({ participantId: decision.approverId, fieldId: "verify", text: `Sync after cycle ${cycleNumber}: checked and approved the merge of ${personName(decision.participantId)}'s result into the shared build.` });
  }
  for (const dep of record.dependencies) {
    evidence.push({ participantId: dep.fromParticipantId, fieldId: "split", text: `Sync after cycle ${cycleNumber}: named a dependency on another role: ${dep.need}.` });
  }
  return evidence;
}

/**
 * Adds the sync's evidence the way handed-in work does. The level each piece
 * shows is read from the map as it was before the sync, so one sync moves a
 * field at most one level, however many pieces of evidence it adds there, and
 * never lowers it.
 */
export function withSyncEvidence(skillMaps: SkillMapsState, entries: SyncEvidence[], at: string): SkillMapsState {
  const byParticipant = { ...skillMaps.byParticipant };
  for (const entry of entries) {
    const before = skillMaps.byParticipant[entry.participantId];
    const maps = byParticipant[entry.participantId];
    if (!before?.entry || !maps) continue;
    const evidence: Evidence = { source: "hackathon", text: entry.text, at };
    byParticipant[entry.participantId] = withWorkEvidence(maps, entry.fieldId, evidence, levelShownByWork(before, entry.fieldId));
  }
  return { ...skillMaps, byParticipant };
}

/** Applies a sync's evidence to the whole app state. */
export function applySyncEvidence(state: AppState, record: SyncRecord, cycleNumber: number, at: string): AppState {
  return { ...state, skillMaps: withSyncEvidence(state.skillMaps, syncEvidence(record, cycleNumber), at) };
}
