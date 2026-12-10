import { withParticipantMaps } from "@/domain/skill-map";
import { withFinishedPractice } from "@/domain/skill-map-evidence";
import type { ParticipantId } from "@/domain/team";
import type { AppState } from "@/state/app-state";

/**
 * Finishes a practice task: the task is done, and its field gets evidence on
 * the participant's skill map, in one change so the two never disagree.
 * Finishing a task that is already done, or that is not on the participant's
 * path, changes nothing. Submitting practice with Claude's feedback should end
 * here too, once it is built.
 */
export function finishPracticeTask(state: AppState, participantId: ParticipantId, taskId: string, at: string): AppState {
  const tasks = state.learningPath.byParticipant[participantId] ?? [];
  const task = tasks.find((t) => t.id === taskId);
  if (!task || task.status === "done") return state;
  const finished = { ...task, status: "done" as const };
  return {
    ...state,
    learningPath: {
      ...state.learningPath,
      byParticipant: { ...state.learningPath.byParticipant, [participantId]: tasks.map((t) => (t.id === taskId ? finished : t)) },
    },
    skillMaps: withParticipantMaps(state.skillMaps, participantId, (maps) => withFinishedPractice(maps, finished, at)),
  };
}
