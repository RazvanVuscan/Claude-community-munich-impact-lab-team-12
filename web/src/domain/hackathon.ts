import type { ChatMessage } from "./chat";
import type { WorkStatus } from "./work-status";
import type { FieldId } from "./skill-map";
import type { ParticipantId, RoleId } from "./team";

/**
 * The hackathon runs in short cycles. Each cycle opens with a learning unit,
 * then every role applies that concept to its own task on the shared project.
 */
export interface Quiz {
  question: string;
  options: string[];
  correctIndex: number;
}

export interface LearningUnit {
  title: string;
  summary: string;
  keyPoints: string[];
  quiz: Quiz;
}

export interface RoleTask {
  id: string;
  cycleId: string;
  roleId: RoleId;
  title: string;
  brief: string;
  /** What the participant hands to the team at the end of the cycle. */
  expectedResult: string;
  /** Skill map fields this task produces evidence for. */
  fieldIds: FieldId[];
}

/**
 * A seeded cycle: its role tasks and the quiz of its learning unit. The
 * cycle's times, title and place in the day come from the hackathon day
 * (domain/hackathon-day.ts); screens read both through the hackathon plan.
 */
export interface Cycle {
  id: string;
  learningUnit: LearningUnit;
  tasks: RoleTask[];
}

export interface Challenge {
  title: string;
  pitch: string;
  /** What the team demos at the end. */
  goal: string;
}

export interface Hackathon {
  id: string;
  challenge: Challenge;
  cycles: Cycle[];
}

/** Every role task of the hackathon, cycle by cycle. */
export function allTasks(hackathon: Hackathon): RoleTask[] {
  return hackathon.cycles.flatMap((cycle) => cycle.tasks);
}

/** One participant's work on one role task, including every turn with Claude. */
export interface TaskRun {
  taskId: string;
  participantId: ParticipantId;
  status: WorkStatus;
  messages: ChatMessage[];
  /** The result the participant handed in. */
  output: string | null;
}

export interface HackathonState {
  /** The cycle the team is on. Read it through the hackathon plan's `cycle()`, which settles unknown ids. */
  currentCycleId: string;
  /**
   * Task id to participant id to that participant's run. A team can have
   * several people in one role, and each of them works on the role task.
   */
  taskRuns: Record<string, Record<ParticipantId, TaskRun>>;
  /** Cycle id to participant id to the chosen option index. */
  quizAnswers: Record<string, Record<string, number>>;
}

/** A participant's run of a role task, or a fresh one if they have not started. */
export function runOf(state: HackathonState, taskId: string, participantId: ParticipantId): TaskRun {
  return state.taskRuns[taskId]?.[participantId] ?? { taskId, participantId, status: "not-started", messages: [], output: null };
}

/** Returns a copy of the state with one run replaced. */
export function withRun(state: HackathonState, run: TaskRun): HackathonState {
  const runs = { ...state.taskRuns[run.taskId], [run.participantId]: run };
  return { ...state, taskRuns: { ...state.taskRuns, [run.taskId]: runs } };
}

export function allRuns(state: HackathonState): TaskRun[] {
  return Object.values(state.taskRuns).flatMap((runs) => Object.values(runs));
}

/** How many prompts a participant sent to Claude during the hackathon. */
export function promptCount(state: HackathonState, participantId: ParticipantId): number {
  return allRuns(state)
    .filter((run) => run.participantId === participantId)
    .reduce((sum, run) => sum + run.messages.filter((m) => m.role === "user").length, 0);
}
