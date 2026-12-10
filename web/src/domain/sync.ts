import type { ParticipantId, RoleId } from "./team";

/**
 * The sync: the ten-minute integration session between two hackathon cycles,
 * and the shared build it fills. Types and the pure changes to the sync slice,
 * with their guards. Changes that reach into other slices, such as closing a
 * sync, are in `domain/team-work/`; what the sync shows and generates lives in
 * `features/hackathon/sync/`.
 */

/**
 * Phase 1 (cycles 1 to 3, whole team together) gets a short review, phase 2
 * (cycles 4 and 5, fan-out) the full sync, and after cycle 6 the sync becomes
 * the demo dry run.
 */
export type SyncKind = "review" | "full" | "dry-run";

/** One person's result as shown in step 1. */
export interface ShownResult {
  participantId: ParticipantId;
  taskId: string;
  output: string;
  claudeDid: string;
  selfDid: string;
  /** True when the logged run shows the participant correcting Claude's draft. */
  correctedClaude: boolean;
  /** True when the platform filled it from seed data because no result was handed in. */
  seeded: boolean;
}

/** "I need X from Y", named in step 2. */
export interface Dependency {
  id: string;
  fromParticipantId: ParticipantId;
  toRoleId: RoleId;
  need: string;
}

/** Two parts of the build that contradict each other. */
export interface Conflict {
  id: string;
  roleIds: [RoleId, RoleId];
  text: string;
}

export type Verdict = "accepted" | "rework" | "dropped";

/** The team's current decision on one shown result. */
export interface Decision {
  participantId: ParticipantId;
  verdict: Verdict;
  /** Required for an accepted result: the person who approves the merge. */
  approverId: ParticipantId | null;
  /** Set once the approver has approved Claude's merge draft. */
  mergedAt: string | null;
  decidedAt: string;
}

/** One line of the decision log; the log only grows, so changed decisions stay visible. */
export interface DecisionLogEntry {
  at: string;
  participantId: ParticipantId;
  verdict: Verdict;
  approverId: ParticipantId | null;
  /** True for the approver's merge, false for a verdict or approver change. */
  merged: boolean;
}

/** One entry of the shared build: an accepted, approved result. */
export interface BuildEntry {
  cycleId: string;
  participantId: ParticipantId;
  text: string;
  approverId: ParticipantId;
  mergedAt: string;
}

export interface NextTask {
  roleId: RoleId;
  items: string[];
  done: string;
}

export interface SyncRecord {
  cycleId: string;
  kind: SyncKind;
  stepIndex: number;
  startedAt: string | null;
  stepStartedAt: string | null;
  /** Who presents in step 1, as an index into `shown`. */
  spotlight: number;
  spotlightStartedAt: string | null;
  shown: ShownResult[];
  dependencies: Dependency[];
  conflicts: Conflict[];
  decisions: Record<ParticipantId, Decision>;
  log: DecisionLogEntry[];
  nextTasks: NextTask[];
  confirmedAt: string | null;
  /** Set when the facilitator starts the next cycle; the sync is read-only from then on. */
  closedAt: string | null;
}

/** Saved syncs per cycle and the team's shared build across all cycles. */
export interface SyncState {
  records: Record<string, SyncRecord>;
  sharedBuild: BuildEntry[];
}

/** A team before its first sync: no records and an empty shared build. */
export const EMPTY_SYNC: SyncState = { records: {}, sharedBuild: [] };

/** Changes one sync record; screens get it bound to the record they show. */
export type ChangeRecord = (change: (record: SyncRecord) => SyncRecord) => void;

function withoutBuildEntry(build: BuildEntry[], cycleId: string, participantId: ParticipantId): BuildEntry[] {
  return build.filter((e) => !(e.cycleId === cycleId && e.participantId === participantId));
}

/** The sync for a cycle while it can still change; a closed sync is the record of what was decided. */
export function openRecord(sync: SyncState, cycleId: string): SyncRecord | null {
  const record = sync.records[cycleId];
  return record && !record.closedAt ? record : null;
}

/**
 * Records a verdict or approver change on a result shown in the sync. Any
 * change takes the result back out of the shared build, because the build
 * holds approved results only and the approval was for the old decision. Only
 * an accepted result has an approver, and nobody approves their own result.
 */
export function withDecision(
  sync: SyncState,
  cycleId: string,
  participantId: ParticipantId,
  change: { verdict: Verdict; approverId: ParticipantId | null },
  at: string,
): SyncState {
  const record = openRecord(sync, cycleId);
  if (!record || !record.shown.some((s) => s.participantId === participantId)) return sync;
  if (change.approverId === participantId || (change.verdict !== "accepted" && change.approverId)) return sync;
  const decision: Decision = { participantId, ...change, mergedAt: null, decidedAt: at };
  const entry: DecisionLogEntry = { at, participantId, ...change, merged: false };
  return {
    records: {
      ...sync.records,
      [cycleId]: { ...record, decisions: { ...record.decisions, [participantId]: decision }, log: [...record.log, entry] },
    },
    sharedBuild: withoutBuildEntry(sync.sharedBuild, cycleId, participantId),
  };
}

/**
 * The approver approves Claude's merge draft: only this adds a result to the
 * shared build, and only the approver the team named can do it, once. The
 * build takes the result as it was shown in the sync.
 */
export function withMerge(sync: SyncState, cycleId: string, participantId: ParticipantId, approverId: ParticipantId, at: string): SyncState {
  const record = openRecord(sync, cycleId);
  const decision = record?.decisions[participantId];
  const shown = record?.shown.find((s) => s.participantId === participantId);
  if (!record || !shown || decision?.verdict !== "accepted" || decision.approverId !== approverId || decision.mergedAt) return sync;
  const merged: Decision = { ...decision, mergedAt: at };
  const entry: DecisionLogEntry = { at, participantId, verdict: "accepted", approverId, merged: true };
  const buildEntry: BuildEntry = { cycleId, participantId, text: shown.output, approverId, mergedAt: at };
  return {
    records: {
      ...sync.records,
      [cycleId]: { ...record, decisions: { ...record.decisions, [participantId]: merged }, log: [...record.log, entry] },
    },
    sharedBuild: [...withoutBuildEntry(sync.sharedBuild, cycleId, participantId), buildEntry],
  };
}
