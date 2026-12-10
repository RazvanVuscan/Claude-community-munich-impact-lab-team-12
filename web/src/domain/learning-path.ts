import type { FieldId } from "./skill-map";
import type { ParticipantId } from "./team";
import type { WorkStatus } from "./work-status";

/**
 * The learning path carries the hackathon into real work. Practice tasks follow
 * the same way of working but are tied to what the team has in its sprint.
 */
export interface SprintChallenge {
  id: string;
  text: string;
}

export interface PracticeTask {
  id: string;
  /** Week of the learning path, starting at 1. */
  week: number;
  title: string;
  description: string;
  /** The skill map field this task targets. It was at level "open" when the path was built. */
  fieldId: FieldId;
  /** The sprint challenge the task is built around, if any. */
  sprintChallengeId: string | null;
  status: WorkStatus;
  /** What the participant did, in their own words. */
  submission: string | null;
  /** Claude's feedback on the practice. Only the participant sees it. */
  feedback: string | null;
}

/** Three months, the length a learning path has unless the provider sets another. */
export const DEFAULT_LEARNING_PATH_WEEKS = 12;

export interface LearningPathState {
  /** Copied from the team when the path is built. */
  lengthWeeks: number;
  sprintChallenges: SprintChallenge[];
  byParticipant: Record<ParticipantId, PracticeTask[]>;
}

/** Share of practice tasks that are done, as a whole percentage. */
export function completionPercent(tasks: PracticeTask[]): number {
  if (tasks.length === 0) return 0;
  return Math.round((tasks.filter((task) => task.status === "done").length / tasks.length) * 100);
}
