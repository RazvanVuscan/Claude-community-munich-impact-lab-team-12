import type { ChatMessage } from "./chat";
import type { Progress } from "./progress";
import type { RoleId } from "./team";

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
  deliverable: string;
  /** Skill map fields this task produces evidence for. */
  capabilityIds: string[];
}

export interface Cycle {
  id: string;
  title: string;
  minutes: number;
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

/** One participant's work on one role task, including every turn with Claude. */
export interface TaskRun {
  taskId: string;
  participantId: string;
  status: Progress;
  messages: ChatMessage[];
  /** The deliverable the participant handed in. */
  output: string | null;
}

export interface HackathonState {
  currentCycleId: string;
  /** Keyed by task id. Each role task belongs to exactly one participant. */
  taskRuns: Record<string, TaskRun>;
  /** Cycle id to participant id to the chosen option index. */
  quizAnswers: Record<string, Record<string, number>>;
}

/** How many prompts a participant sent to Claude during the hackathon. */
export function promptCount(state: HackathonState, participantId: string): number {
  return Object.values(state.taskRuns)
    .filter((run) => run.participantId === participantId)
    .reduce((sum, run) => sum + run.messages.filter((m) => m.role === "user").length, 0);
}
