import { runOf, withRun, type RoleTask } from "@/domain/hackathon";
import { withParticipantMaps } from "@/domain/skill-map";
import { withHandedInTask } from "@/domain/skill-map-evidence";
import type { ParticipantId } from "@/domain/team";
import type { AppState } from "@/state/app-state";

/**
 * Hands in a role task: the run is done with its result, and the task's fields
 * get evidence on the participant's skill map, in one change so the two never
 * disagree. Handing in a task that is already done changes nothing.
 */
export function handInRoleTask(state: AppState, participantId: ParticipantId, task: RoleTask, output: string, at: string): AppState {
  const run = runOf(state.hackathon, task.id, participantId);
  if (run.status === "done") return state;
  return {
    ...state,
    hackathon: withRun(state.hackathon, { ...run, status: "done", output }),
    skillMaps: withParticipantMaps(state.skillMaps, participantId, (maps) => withHandedInTask(maps, task, at)),
  };
}
