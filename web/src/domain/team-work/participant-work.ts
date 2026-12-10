import { runOf, withRun, type RoleTask } from "@/domain/hackathon";
import { EMPTY_INTERVIEW } from "@/domain/interview";
import { withParticipantMaps, type FieldId } from "@/domain/skill-map";
import { acceptCorrection, declineCorrection, withFinishedPractice, withHandedInTask } from "@/domain/skill-map-evidence";
import { withParticipant, type ParticipantId } from "@/domain/team";
import type { AppState } from "@/domain/app-state";

/**
 * What one participant does with their own work: the entry interview, a role
 * task, a practice task and the answer to a level correction. Each change
 * updates every slice it touches at once, so the work and the skill map never
 * disagree, and each one changes nothing when called a second time.
 */

/**
 * Hands in a role task: the run is done with its result, and the task's fields
 * get evidence on the participant's skill map. Work handed in before the entry
 * interview still lands on the map, and the interview keeps it.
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

/**
 * Finishes a practice task: the task is done, and its field gets evidence on
 * the participant's skill map. A task that is not on the participant's path
 * changes nothing. Submitting practice with Claude's feedback should end here
 * too, once it is built.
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
      byParticipant: withParticipant(state.learningPath.byParticipant, participantId, tasks.map((t) => (t.id === taskId ? finished : t))),
    },
    skillMaps: withParticipantMaps(state.skillMaps, participantId, (maps) => withFinishedPractice(maps, finished, at)),
  };
}

/**
 * Finishes the entry interview once the participant has answered at least
 * once: the interview is done with the conversation as it stands, and the
 * participant gets an entry map. The baseline starts empty here; deriving it
 * from the transcript is the interview workstream's job. Evidence from work
 * handed in before the interview stays on `current`.
 */
export function finishEntryInterview(state: AppState, participantId: ParticipantId): AppState {
  const interview = state.interview.byParticipant[participantId] ?? EMPTY_INTERVIEW;
  if (interview.status === "done" || !interview.messages.some((m) => m.role === "user")) return state;
  return {
    ...state,
    interview: {
      ...state.interview,
      byParticipant: withParticipant(state.interview.byParticipant, participantId, { ...interview, status: "done" }),
    },
    skillMaps: withParticipantMaps(state.skillMaps, participantId, (maps) => ({ ...maps, entry: maps.entry ?? {}, current: maps.current ?? {} })),
  };
}

/** The participant agrees to a level correction: the field takes the lower level, which now rests on work. */
export function acceptLevelCorrection(state: AppState, participantId: ParticipantId, fieldId: FieldId): AppState {
  return answerLevelCorrection(state, participantId, fieldId, acceptCorrection);
}

/** The participant keeps their interview level; the next work evidence on the field asks again. */
export function declineLevelCorrection(state: AppState, participantId: ParticipantId, fieldId: FieldId): AppState {
  return answerLevelCorrection(state, participantId, fieldId, declineCorrection);
}

function answerLevelCorrection(
  state: AppState,
  participantId: ParticipantId,
  fieldId: FieldId,
  answer: typeof acceptCorrection,
): AppState {
  const maps = state.skillMaps.byParticipant[participantId];
  if (!maps?.pendingCorrections.some((c) => c.fieldId === fieldId)) return state;
  return { ...state, skillMaps: withParticipantMaps(state.skillMaps, participantId, (latest) => answer(latest, fieldId)) };
}
