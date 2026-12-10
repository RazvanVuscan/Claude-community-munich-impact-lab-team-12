/**
 * The learning path carries the hackathon into real work. Practice tasks follow
 * the same way of working but are tied to what the team has in its sprint.
 */
export interface SprintChallenge {
  id: string;
  text: string;
}

export type PracticeStatus = "todo" | "in-progress" | "done";

export interface PracticeTask {
  id: string;
  /** Week of the learning path, starting at 1. */
  week: number;
  title: string;
  description: string;
  /** The open skill map field this task targets. */
  capabilityId: string;
  /** The sprint challenge the task is built around, if any. */
  sprintChallengeId: string | null;
  status: PracticeStatus;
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

export function completion(tasks: PracticeTask[]): number {
  if (tasks.length === 0) return 0;
  return tasks.filter((task) => task.status === "done").length / tasks.length;
}
