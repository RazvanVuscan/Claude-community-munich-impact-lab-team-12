import type { SyncDay } from "@/domain/team-work";
import { cycleIndexOf, nextCycleOf, personName, withCurrentNextTasks } from "./model";

/**
 * The day as the sync's rules see it: the order of the cycles, the next tasks
 * step 4 generates, and the team's names. This is the one place the rules in
 * `domain/team-work/` learn which cycle comes next.
 */
export const SYNC_DAY: SyncDay = {
  cycleIndex: cycleIndexOf,
  nextCycleId: (cycleId) => nextCycleOf(cycleId)?.id ?? null,
  withCurrentNextTasks,
  personName,
};
