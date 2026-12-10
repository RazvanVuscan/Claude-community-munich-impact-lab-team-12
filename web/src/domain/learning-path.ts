import type { Progress } from "./progress";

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
  capabilityId: string;
  /** The sprint challenge the task is built around, if any. */
  sprintChallengeId: string | null;
  status: Progress;
  /** What the participant did, in their own words. */
  submission: string | null;
  /** Claude's feedback on the practice. Only the participant sees it. */
  feedback: string | null;
}

export interface LearningPathState {
  /** The provider sets the length; three months is the default. */
  lengthWeeks: number;
  sprintChallenges: SprintChallenge[];
  byParticipant: Record<string, PracticeTask[]>;
}

/** Share of practice tasks that are done, as a whole percentage. */
export function completionPercent(tasks: PracticeTask[]): number {
  if (tasks.length === 0) return 0;
  return Math.round((tasks.filter((task) => task.status === "done").length / tasks.length) * 100);
}
