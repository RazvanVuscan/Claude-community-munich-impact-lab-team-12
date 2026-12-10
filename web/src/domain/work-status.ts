/**
 * How far a participant is with one piece of work: the entry interview, a role
 * task in the hackathon or a practice task on the learning path.
 */
export const WORK_STATUSES = ["not-started", "in-progress", "done"] as const;
export type WorkStatus = (typeof WORK_STATUSES)[number];

/** Work that receives a new turn is in progress, unless it was already done. */
export function statusAfterActivity(current: WorkStatus): WorkStatus {
  return current === "done" ? "done" : "in-progress";
}
