/**
 * How far a participant is with one piece of work: the entry interview, a role
 * task in the hackathon or a practice task on the learning path.
 */
export const PROGRESS_STATES = ["not-started", "in-progress", "done"] as const;
export type Progress = (typeof PROGRESS_STATES)[number];

/** Work that receives a new turn is in progress, unless it was already done. */
export function progressAfterActivity(current: Progress): Progress {
  return current === "done" ? "done" : "in-progress";
}
