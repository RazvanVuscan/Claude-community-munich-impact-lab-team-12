import type { HackathonState, TaskRun } from "@/domain/hackathon";
import { runOf } from "@/domain/hackathon";
import type { NextTask, ShownResult, SyncKind, SyncRecord, Verdict } from "@/domain/sync";
import type { ParticipantId, RoleId } from "@/domain/team";
import { TEAM, participantById, roleById } from "@/data/team";
import { PROJECT_STEP_LABELS } from "@/data/hackathon-day";
import { HACKATHON_PLAN } from "@/data/hackathon-plan";
import type { DayCycle } from "@/domain/hackathon-day";
import { seededConnect, seededShow } from "./seed";

/**
 * What the sync between two cycles shows and generates for this team and day:
 * everyone shows their result, names what they need from another role, the
 * team decides what enters the shared build, and the platform turns
 * everything still open into one task per role for the next cycle.
 */
export const SYNC_STEPS = [
  { id: "show", label: "Show", minutes: 4, hint: "45 seconds per person: the result, one thing Claude did, one thing you did yourself." },
  { id: "connect", label: "Connect", minutes: 2, hint: "Each person names one dependency: \"I need X from Y\". Conflicts are flagged." },
  { id: "decide", label: "Decide", minutes: 2, hint: "Mark each result and name one approver for every accepted one." },
  { id: "next", label: "Next", minutes: 2, hint: "Open dependencies, rework and the next slice become one task per role." },
] as const;

export const SYNC_MINUTES = SYNC_STEPS.reduce((sum, step) => sum + step.minutes, 0);
export const SECONDS_PER_PERSON = 45;
const NEXT_STEP_INDEX = SYNC_STEPS.findIndex((step) => step.id === "next");

const KIND_OF_CLOSE: Record<DayCycle["closeLabel"], SyncKind> = {
  Review: "review",
  Sync: "full",
  "Dry run": "dry-run",
};

/** The sync's kind follows the cycle's closing block in the day structure. */
export function syncKindOf(cycle: DayCycle): SyncKind {
  return KIND_OF_CLOSE[cycle.closeLabel];
}

export const SYNC_KIND_LABEL: Record<SyncKind, string> = {
  review: "Short review",
  full: "Full sync",
  "dry-run": "Demo dry run",
};

export const VERDICT_LABEL: Record<Verdict, string> = {
  accepted: "In the shared build",
  rework: "Needs rework",
  dropped: "Dropped",
};

export function cycleTitle(cycle: DayCycle): string {
  return `${PROJECT_STEP_LABELS[cycle.step]}: ${cycle.unit.title}`;
}

/** Where a cycle sits in the day, counting from 0; the plan settles unknown ids. */
export function cycleIndexOf(cycleId: string): number {
  return HACKATHON_PLAN.cycle(cycleId).number - 1;
}

export function nextCycleOf(cycleId: string): DayCycle | null {
  return HACKATHON_PLAN.next(HACKATHON_PLAN.cycle(cycleId));
}

export function personName(id: ParticipantId): string {
  return participantById(id)?.name ?? "Unknown";
}

export function roleLabel(id: RoleId): string {
  return roleById(id)?.label ?? id;
}

/** The `index`-th turn of one side of a run's chat, counting from the start. */
function nthTurn(run: TaskRun, role: "user" | "assistant", index: number): string | null {
  return run.messages.filter((m) => m.role === role)[index]?.content ?? null;
}

function firstSentence(text: string): string {
  const sentence = text.split(/(?<=[.!?])\s/)[0] ?? text;
  return sentence.length > 160 ? `${sentence.slice(0, 157)}...` : sentence;
}

/**
 * Step 1 content from the cycle's logged runs. A handed-in result is always
 * shown as logged; the participant's second message, when there is one, is
 * their correction of Claude's draft, otherwise their prompt is what they did
 * themselves. Without a handed-in result, as in the start preset, seeded lines
 * stand in.
 */
export function shownResults(hackathon: HackathonState, cycle: DayCycle): ShownResult[] {
  return TEAM.participants.map((participant): ShownResult => {
    const task = HACKATHON_PLAN.roleTask(cycle, participant.roleId);
    const run = runOf(hackathon, task.id, participant.id);
    if (!run.output) {
      return { participantId: participant.id, taskId: task.id, ...seededShow(participant.roleId, task), correctedClaude: false, seeded: true };
    }
    const claudeTurn = nthTurn(run, "assistant", 0);
    const correction = nthTurn(run, "user", 1);
    const prompt = nthTurn(run, "user", 0);
    return {
      participantId: participant.id,
      taskId: task.id,
      output: run.output,
      claudeDid: claudeTurn ? firstSentence(claudeTurn) : "No reply from Claude was logged for this task.",
      selfDid: firstSentence(correction ?? prompt ?? "Handed in the result."),
      correctedClaude: correction !== null,
      seeded: false,
    };
  });
}

export function newRecord(hackathon: HackathonState, cycle: DayCycle, at: string): SyncRecord {
  const { dependencies, conflicts } = seededConnect(cycle.id);
  return {
    cycleId: cycle.id,
    kind: syncKindOf(cycle),
    stepIndex: 0,
    startedAt: at,
    stepStartedAt: at,
    spotlight: 0,
    spotlightStartedAt: at,
    shown: shownResults(hackathon, cycle),
    dependencies,
    conflicts,
    decisions: {},
    log: [],
    nextTasks: [],
    confirmedAt: null,
    closedAt: null,
  };
}

function openResultItem(record: SyncRecord, participantId: ParticipantId, output: string): string | null {
  const decision = record.decisions[participantId];
  if (!decision) return `Undecided, bring it to the next sync: ${output}`;
  if (decision.verdict === "rework") return `Rework: ${output}`;
  if (decision.verdict === "dropped") return `Dropped, keep out of the build and note why in your handover: ${output}`;
  if (!decision.approverId) return `Accepted without an approver, name one and get the merge approved: ${output}`;
  if (!decision.mergedAt) return `Accepted, merge still waits for ${personName(decision.approverId)}'s approval: ${output}`;
  return null;
}

/**
 * Step 4: everything still open becomes one task per role. Open
 * dependencies go to the role that has to deliver, results not yet in the
 * shared build stay with their author, conflicts go to both roles, and the
 * next cycle's slice comes last. Nothing that is not in the build disappears.
 */
export function generateNextTasks(record: SyncRecord): NextTask[] {
  const next = nextCycleOf(record.cycleId);
  return TEAM.roles.map((role) => {
    const items: string[] = [];
    for (const dep of record.dependencies.filter((d) => d.toRoleId === role.id)) {
      items.push(`Deliver to ${personName(dep.fromParticipantId)}: ${dep.need}`);
    }
    for (const shown of record.shown) {
      if (participantById(shown.participantId)?.roleId !== role.id) continue;
      const item = openResultItem(record, shown.participantId, shown.output);
      if (item) items.push(item);
    }
    for (const conflict of record.conflicts.filter((c) => c.roleIds.includes(role.id))) {
      const other = conflict.roleIds.find((r) => r !== role.id) ?? role.id;
      items.push(`Resolve with ${roleLabel(other)}: ${conflict.text}`);
    }
    const slice = next ? HACKATHON_PLAN.roleTask(next, role.id) : null;
    if (slice) items.push(`Next slice: ${slice.title}. ${slice.brief}`);
    if (!next && record.kind === "dry-run") items.push("Rehearse your 45 seconds of the final demo.");
    const done = slice
      ? `Handed in: ${slice.expectedResult}, with every item above closed or carried forward by name.`
      : "Every item above is closed or explicitly handed to a named person.";
    return { roleId: role.id, items, done };
  });
}

/**
 * Keeps step 4's tasks in line with the record. Once the sync has reached
 * Next, every change regenerates them; if they change, the facilitator's
 * confirmation no longer covers them and is cleared.
 */
export function withCurrentNextTasks(record: SyncRecord): SyncRecord {
  if (record.stepIndex < NEXT_STEP_INDEX) return record;
  const nextTasks = generateNextTasks(record);
  if (JSON.stringify(nextTasks) === JSON.stringify(record.nextTasks)) return record;
  return { ...record, nextTasks, confirmedAt: null };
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
