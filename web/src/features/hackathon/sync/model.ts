import type { HackathonState } from "@/domain/hackathon";
import { runOf } from "@/domain/hackathon";
import type { ParticipantId, RoleId } from "@/domain/team";
import { ACTIVE_TEMPLATE_ID, TEMPLATES, templateById } from "@/features/templates/catalogue";
import { DAY_CYCLES, PROJECT_STEP_LABELS, type DayCycle } from "../day-structure";
import { dayTask } from "../day-tasks";
import { TEAM, roleById } from "@/data/team";
import { seededConnect, seededShow } from "./seed";

/**
 * The integration session that runs between two hackathon cycles. It has four
 * timed steps: everyone shows their result, names what they need from another
 * role, the team decides what enters the shared build, and the platform turns
 * everything still open into one task per role for the next cycle.
 */
export const SYNC_STEPS = [
  { id: "show", label: "Show", minutes: 4, hint: "45 seconds per person: the result, one thing Claude did, one thing you did yourself." },
  { id: "connect", label: "Connect", minutes: 2, hint: "Each person names one dependency: \"I need X from Y\". Conflicts are flagged." },
  { id: "decide", label: "Decide", minutes: 2, hint: "Mark each result and name one approver for every accepted one." },
  { id: "next", label: "Next", minutes: 2, hint: "Open dependencies, rework and the next slice become one task per role." },
] as const;

export type SyncStepId = (typeof SYNC_STEPS)[number]["id"];
export const SYNC_MINUTES = SYNC_STEPS.reduce((sum, step) => sum + step.minutes, 0);
export const SECONDS_PER_PERSON = 45;

/**
 * Phase 1 (cycles 1 to 3, whole team together) gets a short review, phase 2
 * (cycles 4 and 5, fan-out) the full sync, and after cycle 6 the sync becomes
 * the demo dry run.
 */
export type SyncKind = "review" | "full" | "dry-run";

export function syncKindOf(cycle: DayCycle): SyncKind {
  if (cycle.closeLabel === "Dry run") return "dry-run";
  return cycle.sync ? "full" : "review";
}

/** The template the team plays; its slices fill every cycle's role tasks. */
export const ACTIVE_TEMPLATE = templateById(ACTIVE_TEMPLATE_ID) ?? TEMPLATES[0];

export function cycleTitle(cycle: DayCycle): string {
  return `${PROJECT_STEP_LABELS[cycle.step]}: ${cycle.unit.title}`;
}

export const SYNC_KIND_LABEL: Record<SyncKind, string> = {
  review: "Short review",
  full: "Full sync",
  "dry-run": "Demo dry run",
};

/** One person's result as shown in step 1. */
export interface ShownResult {
  participantId: ParticipantId;
  taskId: string;
  output: string;
  claudeDid: string;
  selfDid: string;
  /** True when the platform filled it from seed data because no run was logged. */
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

export const VERDICT_LABEL: Record<Verdict, string> = {
  accepted: "In the shared build",
  rework: "Needs rework",
  dropped: "Dropped",
};

/** The team's decision on one shown result, logged with who made it. */
export interface Decision {
  participantId: ParticipantId;
  verdict: Verdict;
  /** Required for an accepted result: the person who approves the merge. */
  approverId: ParticipantId | null;
  /** Set once the approver has approved Claude's merge draft. */
  mergedAt: string | null;
  decidedAt: string;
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
  nextTasks: NextTask[];
  confirmedAt: string | null;
}

/** Saved syncs per cycle and the team's shared build across all cycles. */
export interface SyncState {
  records: Record<string, SyncRecord>;
  sharedBuild: BuildEntry[];
}

export function seedSync(): SyncState {
  return { records: {}, sharedBuild: [] };
}

export function cycleIndexOf(cycleId: string): number {
  return Math.max(0, DAY_CYCLES.findIndex((c) => c.id === cycleId));
}

export function nextCycleOf(cycleId: string): DayCycle | null {
  return DAY_CYCLES[cycleIndexOf(cycleId) + 1] ?? null;
}

function lastTurn(run: { messages: { role: string; content: string }[] }, role: "user" | "assistant", skip = 0) {
  return run.messages.filter((m) => m.role === role)[skip]?.content ?? null;
}

function firstSentence(text: string): string {
  const sentence = text.split(/(?<=[.!?])\s/)[0] ?? text;
  return sentence.length > 160 ? `${sentence.slice(0, 157)}...` : sentence;
}

/**
 * Step 1 content from the cycle's logged Claude interactions. Where a person
 * has no logged run, as in the demo's start preset, seeded lines stand in.
 */
export function shownResults(hackathon: HackathonState, cycle: DayCycle): ShownResult[] {
  return TEAM.participants.flatMap((participant): ShownResult[] => {
    const task = dayTask(ACTIVE_TEMPLATE, cycle, participant.roleId);
    const run = runOf(hackathon, task.id, participant.id);
    const claudeTurn = lastTurn(run, "assistant");
    const ownTurn = lastTurn(run, "user", 1);
    if (run.output && claudeTurn && ownTurn) {
      return [{ participantId: participant.id, taskId: task.id, output: run.output, claudeDid: firstSentence(claudeTurn), selfDid: firstSentence(ownTurn), seeded: false }];
    }
    const seed = seededShow(participant.roleId, task);
    return [{ participantId: participant.id, taskId: task.id, ...seed, seeded: true }];
  });
}

export function newRecord(hackathon: HackathonState, cycle: DayCycle): SyncRecord {
  const { dependencies, conflicts } = seededConnect(cycle.id);
  return {
    cycleId: cycle.id,
    kind: syncKindOf(cycle),
    stepIndex: 0,
    startedAt: null,
    stepStartedAt: null,
    spotlight: 0,
    spotlightStartedAt: null,
    shown: shownResults(hackathon, cycle),
    dependencies,
    conflicts,
    decisions: {},
    nextTasks: [],
    confirmedAt: null,
  };
}

export function personName(id: ParticipantId): string {
  return TEAM.participants.find((p) => p.id === id)?.name ?? "Unknown";
}

export function roleLabel(id: RoleId): string {
  return roleById(id)?.label ?? id;
}

/**
 * Step 4: everything still open becomes one task per role. Open
 * dependencies go to the role that has to deliver, rework and dropped
 * results stay with their author, conflicts go to both roles, and the next
 * cycle's slice comes last. Nothing that was not accepted disappears.
 */
export function generateNextTasks(record: SyncRecord): NextTask[] {
  const next = nextCycleOf(record.cycleId);
  return TEAM.roles.map((role) => {
    const items: string[] = [];
    for (const dep of record.dependencies.filter((d) => d.toRoleId === role.id)) {
      items.push(`Deliver to ${personName(dep.fromParticipantId)}: ${dep.need}`);
    }
    for (const shown of record.shown) {
      const owner = TEAM.participants.find((p) => p.id === shown.participantId);
      if (owner?.roleId !== role.id) continue;
      const verdict = record.decisions[shown.participantId]?.verdict;
      if (verdict === "rework") items.push(`Rework: ${shown.output}`);
      if (verdict === "dropped") items.push(`Dropped, keep out of the build and note why in your handover: ${shown.output}`);
      if (!verdict) items.push(`Undecided, bring it to the next sync: ${shown.output}`);
    }
    for (const conflict of record.conflicts.filter((c) => c.roleIds.includes(role.id))) {
      const other = conflict.roleIds.find((r) => r !== role.id) ?? role.id;
      items.push(`Resolve with ${roleLabel(other)}: ${conflict.text}`);
    }
    const slice = next ? dayTask(ACTIVE_TEMPLATE, next, role.id) : null;
    if (slice) items.push(`Next slice: ${slice.title}. ${slice.brief}`);
    if (!next && record.kind === "dry-run") items.push("Rehearse your 45 seconds of the final demo.");
    const done = slice
      ? `Handed in: ${slice.expectedResult}, with every item above closed or carried forward by name.`
      : "Every item above is closed or explicitly handed to a named person.";
    return { roleId: role.id, items, done };
  });
}

/** Seconds left of a span that started at `startedAt` and lasts `seconds`. */
export function secondsLeft(startedAt: string | null, seconds: number, now: number | null): number {
  if (!startedAt || now === null) return seconds;
  return Math.round(seconds - (now - Date.parse(startedAt)) / 1000);
}

export function clock(seconds: number): string {
  const sign = seconds < 0 ? "-" : "";
  const abs = Math.abs(seconds);
  return `${sign}${Math.floor(abs / 60)}:${String(abs % 60).padStart(2, "0")}`;
}
