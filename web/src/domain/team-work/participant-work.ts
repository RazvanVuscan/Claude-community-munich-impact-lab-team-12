import { runOf, withRun, type RoleTask } from "@/domain/hackathon";
import { EMPTY_INTERVIEW } from "@/domain/interview";
import type { PracticeTask } from "@/domain/learning-path";
import { levelOf, withParticipantMaps, type FieldId, type SkillLevel, type SkillMap } from "@/domain/skill-map";
import { acceptCorrection, declineCorrection, withFinishedPractice, withHandedInTask } from "@/domain/skill-map-evidence";
import { withParticipant, type ParticipantId } from "@/domain/team";
import type { AppState } from "@/domain/app-state";

/**
 * What one participant does with their own work: the entry interview, a role
 * task, the learning path built from their map, a practice task and the
 * answer to a level correction. Each change
 * updates every slice it touches at once, so the work and the skill map never
 * disagree, and each one changes nothing when called a second time.
 */

/**
 * Hands in a role task: the run is done with its result, and the task's fields
 * get evidence on the participant's skill map. Work handed in before the entry
 * interview still lands on the map, and the interview keeps it. `shownLevel`
 * is the level the work showed per field where it is known, as in the seeded
 * level correction; elsewhere the levelling rule of `withEvidenceFromWork()`
 * applies.
 */
export function handInRoleTask(
  state: AppState,
  participantId: ParticipantId,
  task: RoleTask,
  output: string,
  at: string,
  shownLevel?: (fieldId: FieldId) => SkillLevel | undefined,
): AppState {
  const run = runOf(state.hackathon, task.id, participantId);
  if (run.status === "done") return state;
  return {
    ...state,
    hackathon: withRun(state.hackathon, { ...run, status: "done", output }),
    skillMaps: withParticipantMaps(state.skillMaps, participantId, (maps) => withHandedInTask(maps, task, at, shownLevel)),
  };
}

/** A practice task as it is proposed for a path, before it has an id, a week and a status. */
export type PracticeTaskProposal = Pick<PracticeTask, "title" | "description" | "fieldId" | "sprintChallengeId">;

/**
 * Builds a participant's learning path from the proposed practice tasks. Only
 * the proposals whose field is still open on the participant's map are kept,
 * one per week in the order given, because the open fields are what the
 * learning path targets. A participant who already has a path keeps it.
 */
export function buildLearningPath(state: AppState, participantId: ParticipantId, proposals: PracticeTaskProposal[]): AppState {
  if ((state.learningPath.byParticipant[participantId] ?? []).length > 0) return state;
  const current = state.skillMaps.byParticipant[participantId]?.current ?? null;
  const tasks: PracticeTask[] = proposals
    .filter((proposal) => levelOf(current, proposal.fieldId) === "open")
    .map((proposal, i) => ({
      id: `${participantId}-practice-${i + 1}`,
      week: i + 1,
      title: proposal.title,
      description: proposal.description,
      fieldId: proposal.fieldId,
      sprintChallengeId: proposal.sprintChallengeId,
      status: "not-started",
      submission: null,
      feedback: null,
    }));
  if (tasks.length === 0) return state;
  return {
    ...state,
    learningPath: { ...state.learningPath, byParticipant: withParticipant(state.learningPath.byParticipant, participantId, tasks) },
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
 * participant gets `baseline` as their entry map, every level resting on the
 * interview. The live screen passes no baseline yet, so its map starts empty;
 * deriving it from the transcript is the interview workstream's job, and the
 * seeded demo passes what each participant said. Evidence from work handed in
 * before the interview stays on `current`, over the baseline's fields.
 */
export function finishEntryInterview(state: AppState, participantId: ParticipantId, baseline: SkillMap = {}): AppState {
  const interview = state.interview.byParticipant[participantId] ?? EMPTY_INTERVIEW;
  if (interview.status === "done" || !interview.messages.some((m) => m.role === "user")) return state;
  return {
    ...state,
    interview: {
      ...state.interview,
      byParticipant: withParticipant(state.interview.byParticipant, participantId, { ...interview, status: "done" }),
    },
    skillMaps: withParticipantMaps(state.skillMaps, participantId, (maps) => ({
      ...maps,
      entry: maps.entry ?? baseline,
      current: maps.current ? { ...baseline, ...maps.current } : baseline,
    })),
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
