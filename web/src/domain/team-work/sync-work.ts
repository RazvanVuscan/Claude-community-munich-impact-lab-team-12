import { withParticipantMaps, type FieldId, type SkillMapsState } from "@/domain/skill-map";
import { withEvidenceFromWork, type WorkPiece } from "@/domain/skill-map-evidence";
import { openRecord, withDecision, withMerge, type SyncRecord, type SyncState, type Verdict } from "@/domain/sync";
import type { ParticipantId } from "@/domain/team";
import type { AppState } from "@/domain/app-state";

/**
 * What the team does in the sync between two cycles, as changes to the whole
 * app state. Every change reads the sync from the state it is given, and none
 * of them changes a closed sync.
 */

/**
 * What the sync's rules need from the hackathon day and the team. The feature
 * supplies it from its day structure, so the rules here hold for any template;
 * once the day's order lives in `domain/`, it can come from there.
 */
export interface SyncDay {
  /** Where a cycle sits in the day, counting from 0. */
  cycleIndex: (cycleId: string) => number;
  /** The cycle after this one, or null after the last. */
  nextCycleId: (cycleId: string) => string | null;
  /** Keeps step 4's tasks in line with the record after a change. */
  withCurrentNextTasks: (record: SyncRecord) => SyncRecord;
  /** A participant's name, for the evidence a sync writes. */
  personName: (id: ParticipantId) => string;
}

/**
 * Whether a cycle is the one the team is on. Only the sync after that cycle
 * can start or close: an earlier one was passed without a sync, and a later
 * one waits until the team gets there, so a sync never skips a cycle.
 */
export function isTeamsCycle(state: AppState, cycleId: string, day: SyncDay): boolean {
  return day.cycleIndex(cycleId) === day.cycleIndex(state.hackathon.currentCycleId);
}

/** Starts the sync for the team's current cycle, unless it has already started. */
export function startSync(state: AppState, record: SyncRecord, day: SyncDay): AppState {
  if (state.sync.records[record.cycleId] || !isTeamsCycle(state, record.cycleId, day)) return state;
  return { ...state, sync: { ...state.sync, records: { ...state.sync.records, [record.cycleId]: record } } };
}

/**
 * Changes an open sync and keeps its next tasks current. A change that leaves
 * the sync as it was returns the state unchanged.
 */
function withOpenSync(state: AppState, cycleId: string, day: SyncDay, change: (sync: SyncState) => SyncState): AppState {
  if (!openRecord(state.sync, cycleId)) return state;
  const changed = change(state.sync);
  const record = changed.records[cycleId];
  if (changed === state.sync || !record) return state;
  return { ...state, sync: { ...changed, records: { ...changed.records, [cycleId]: day.withCurrentNextTasks(record) } } };
}

/** Any change to one open sync record from the steps: the spotlight, dependencies, the step, the confirmation. */
export function changeSyncRecord(state: AppState, cycleId: string, change: (record: SyncRecord) => SyncRecord, day: SyncDay): AppState {
  return withOpenSync(state, cycleId, day, (sync) => ({ ...sync, records: { ...sync.records, [cycleId]: change(sync.records[cycleId]) } }));
}

/** The team decides on a shown result, see `withDecision()`. */
export function decideOnResult(
  state: AppState,
  cycleId: string,
  participantId: ParticipantId,
  decision: { verdict: Verdict; approverId: ParticipantId | null },
  at: string,
  day: SyncDay,
): AppState {
  return withOpenSync(state, cycleId, day, (sync) => withDecision(sync, cycleId, participantId, decision, at));
}

/** `approverId` approves the merge of a result into the shared build; anyone else changes nothing. */
export function approveMerge(state: AppState, cycleId: string, participantId: ParticipantId, approverId: ParticipantId, at: string, day: SyncDay): AppState {
  return withOpenSync(state, cycleId, day, (sync) => withMerge(sync, cycleId, participantId, approverId, at));
}

/**
 * Closes a confirmed sync and continues the day, in one change: the sync's
 * evidence goes to the skill maps, the sync becomes read-only, and the team
 * moves to the next cycle unless it is already there or further. Because a
 * closed sync cannot close again, its evidence is written once. Only the sync
 * after the team's current cycle closes, so the team moves one cycle at a time.
 */
export function closeSyncAndContinue(state: AppState, cycleId: string, at: string, day: SyncDay): AppState {
  const record = openRecord(state.sync, cycleId);
  if (!record?.confirmedAt || !isTeamsCycle(state, cycleId, day)) return state;
  const next = day.nextCycleId(cycleId);
  const movesTeam = next !== null && day.cycleIndex(next) > day.cycleIndex(state.hackathon.currentCycleId);
  return {
    ...state,
    sync: { ...state.sync, records: { ...state.sync.records, [cycleId]: { ...record, closedAt: at } } },
    hackathon: movesTeam ? { ...state.hackathon, currentCycleId: next } : state.hackathon,
    skillMaps: withSyncEvidence(state.skillMaps, record, day, at),
  };
}

/**
 * What a closed sync tells the skill map. Approving a merge and showing what
 * you corrected in Claude's draft are evidence for "Check Claude's output
 * before using it" (verify); naming a dependency on another role is evidence
 * for "Split a task between people and Claude" (split). The skill map has no
 * field for approving yet, so approvals count as verify evidence. The whole
 * sync is one piece of work per participant, so it moves a field at most one
 * level however much evidence it adds there.
 */
function withSyncEvidence(skillMaps: SkillMapsState, record: SyncRecord, day: SyncDay, at: string): SkillMapsState {
  const sync = `Sync after cycle ${day.cycleIndex(record.cycleId) + 1}`;
  const byParticipant = new Map<ParticipantId, WorkPiece[]>();
  const add = (participantId: ParticipantId, fieldId: FieldId, text: string) => {
    const pieces = byParticipant.get(participantId) ?? [];
    byParticipant.set(participantId, [...pieces, { fieldId, evidence: { source: "hackathon", text: `${sync}: ${text}`, at } }]);
  };
  for (const shown of record.shown) {
    if (!shown.seeded && shown.correctedClaude) add(shown.participantId, "verify", `showed what they corrected in Claude's draft: ${shown.selfDid}`);
  }
  for (const decision of Object.values(record.decisions)) {
    if (!decision.approverId || !decision.mergedAt) continue;
    add(decision.approverId, "verify", `checked and approved the merge of ${day.personName(decision.participantId)}'s result into the shared build.`);
  }
  for (const dep of record.dependencies) {
    add(dep.fromParticipantId, "split", `named a dependency on another role: ${dep.need}.`);
  }
  let result = skillMaps;
  for (const [participantId, pieces] of byParticipant) {
    result = withParticipantMaps(result, participantId, (maps) => withEvidenceFromWork(maps, pieces));
  }
  return result;
}
