import type { AppState } from "@/domain/app-state";
import type { ChatMessage } from "@/domain/chat";
import { withConversationChange, withTurn, type Conversation } from "@/domain/conversation";
import { allTasks, runOf, withRun, type RoleTask } from "@/domain/hackathon";
import { EMPTY_INTERVIEW } from "@/domain/interview";
import type { PracticeTask } from "@/domain/learning-path";
import { EMPTY_PARTICIPANT_MAPS, withParticipantMaps } from "@/domain/skill-map";
import { EMPTY_SYNC } from "@/domain/sync";
import { withParticipant, type Participant, type ParticipantId } from "@/domain/team";
import { buildLearningPath, finishEntryInterview, finishPracticeTask, handInRoleTask } from "@/domain/team-work";
import { DEMO_DATES } from "./demo-clock";
import { HACKATHON } from "./hackathon";
import { HACKATHON_PLAN } from "./hackathon-plan";
import { seededTaskWork } from "./seed-hackathon";
import { entryInterviewTranscript } from "./seed-interview";
import { SPRINT_CHALLENGES, SEEDED_PRACTICE_SUBMISSION, practiceProposals } from "./seed-learning-path";
import { entryMap, seededShownLevel } from "./seed-map-evidence";
import { LEAD_PARTICIPANT_ID, TEAM } from "./team";

/**
 * The seeded demo as a replay of the team's work. Both presets start from a
 * team that has done nothing yet, and every step applies the same team-work
 * change from `domain/team-work/` that a live demo applies, so the work and the
 * skill maps agree by construction. What no live change can produce yet, the
 * scripted chats and results, what each participant said in the interview,
 * the seeded level correction and the dates of `demo-clock.ts`, is data the
 * replay feeds into those changes.
 */

/** The two teammates who chose to share their skill map with the team. */
const SHARED_MAPS: ParticipantId[] = ["p-jonas", "p-sophie"];

/** One value per participant, in the team's order. */
function perParticipant<Value>(value: () => Value): Record<ParticipantId, Value> {
  return Object.fromEntries(TEAM.participants.map((p) => [p.id, value()]));
}

/** The team before anything happened: no interview, no run, no map, no path and no sync, on the first cycle. */
export function emptyDemoState(version: number): AppState {
  return {
    version,
    preset: "start",
    viewer: { kind: "participant", participantId: LEAD_PARTICIPANT_ID },
    interview: { byParticipant: perParticipant(() => EMPTY_INTERVIEW) },
    hackathon: {
      currentCycleId: HACKATHON_PLAN.cycles[0].id,
      taskRuns: Object.fromEntries(allTasks(HACKATHON).map((task) => [task.id, {}])),
      quizAnswers: Object.fromEntries(HACKATHON.cycles.map((cycle) => [cycle.id, {}])),
    },
    skillMaps: { byParticipant: perParticipant(() => EMPTY_PARTICIPANT_MAPS) },
    learningPath: { lengthWeeks: TEAM.learningPathWeeks, sprintChallenges: [], byParticipant: perParticipant((): PracticeTask[] => []) },
    sync: EMPTY_SYNC,
  };
}

/** The morning of the hackathon: every teammate but the lead participant has done the entry interview. */
export function replayStart(empty: AppState): AppState {
  return TEAM.participants.filter((p) => p.id !== LEAD_PARTICIPANT_ID).reduce((state, p) => holdEntryInterview(state, p.id), empty);
}

/**
 * Week two of the learning path: the lead participant does the entry
 * interview, everyone hands in their role task in every seeded cycle (1 to 3)
 * after the seeded chat with Claude and answers its quiz, each path is built
 * from the fields still open, the first practice task is finished and the
 * second started, and two teammates share their map.
 */
export function replayAfter(start: AppState): AppState {
  let state = holdEntryInterview(start, LEAD_PARTICIPANT_ID);
  for (const seeded of HACKATHON.cycles) {
    const cycle = HACKATHON_PLAN.cycles.find((c) => c.id === seeded.id);
    if (!cycle) throw new Error(`The hackathon plan has no cycle ${seeded.id}`);
    for (const participant of TEAM.participants) {
      state = answerQuiz(state, seeded.id, participant.id, seeded.learningUnit.quiz.correctIndex);
      state = workOnRoleTask(state, participant, HACKATHON_PLAN.roleTask(cycle, participant.roleId));
    }
    // The team moves on cycle by cycle. Live, closing a sync does that; the seeded morning has no sync records.
    state = { ...state, hackathon: { ...state.hackathon, currentCycleId: cycle.id } };
  }
  state = { ...state, learningPath: { ...state.learningPath, sprintChallenges: SPRINT_CHALLENGES } };
  for (const participant of TEAM.participants) {
    state = buildLearningPath(state, participant.id, practiceProposals(participant.roleId));
    state = practiseFirstWeeks(state, participant.id);
  }
  for (const participantId of SHARED_MAPS) {
    state = { ...state, skillMaps: withParticipantMaps(state.skillMaps, participantId, (maps) => ({ ...maps, shared: true })) };
  }
  return { ...state, preset: "after" };
}

function withTurns<C extends Conversation>(conversation: C, turns: ChatMessage[]): C {
  return turns.reduce((result, turn) => withTurn(result, turn), conversation);
}

/** The participant talks the scripted interview through with Claude and finishes it with what they said per field. */
function holdEntryInterview(state: AppState, participantId: ParticipantId): AppState {
  const interview = withTurns(state.interview.byParticipant[participantId] ?? EMPTY_INTERVIEW, entryInterviewTranscript(participantId));
  const talked = { ...state, interview: { ...state.interview, byParticipant: withParticipant(state.interview.byParticipant, participantId, interview) } };
  return finishEntryInterview(talked, participantId, entryMap(participantId));
}

/** The participant works on the plan's role task with Claude, then hands in the result. */
function workOnRoleTask(state: AppState, participant: Participant, task: RoleTask): AppState {
  const work = seededTaskWork(task);
  const run = withConversationChange(runOf(state.hackathon, task.id, participant.id), (chat) => withTurns(chat, work.conversation));
  const worked = { ...state, hackathon: withRun(state.hackathon, run) };
  return handInRoleTask(worked, participant.id, task, work.output, DEMO_DATES.hackathon, seededShownLevel(participant.id, task.id));
}

function answerQuiz(state: AppState, cycleId: string, participantId: ParticipantId, optionIndex: number): AppState {
  const answers = { ...state.hackathon.quizAnswers[cycleId], [participantId]: optionIndex };
  return { ...state, hackathon: { ...state.hackathon, quizAnswers: { ...state.hackathon.quizAnswers, [cycleId]: answers } } };
}

/**
 * Week two of the path: the first practice task was submitted with Claude's
 * feedback and finished, and the second is under way. Submitting practice is
 * not built yet, so the replay writes the submission and the start itself.
 */
function practiseFirstWeeks(state: AppState, participantId: ParticipantId): AppState {
  const [first, second] = state.learningPath.byParticipant[participantId] ?? [];
  let result = state;
  if (first) {
    result = withPracticeTask(result, participantId, first.id, (task) => ({ ...task, status: "in-progress", ...SEEDED_PRACTICE_SUBMISSION }));
    result = finishPracticeTask(result, participantId, first.id, DEMO_DATES.practice);
  }
  if (second) result = withPracticeTask(result, participantId, second.id, (task) => ({ ...task, status: "in-progress" }));
  return result;
}

function withPracticeTask(state: AppState, participantId: ParticipantId, taskId: string, change: (task: PracticeTask) => PracticeTask): AppState {
  const tasks = (state.learningPath.byParticipant[participantId] ?? []).map((task) => (task.id === taskId ? change(task) : task));
  return { ...state, learningPath: { ...state.learningPath, byParticipant: withParticipant(state.learningPath.byParticipant, participantId, tasks) } };
}
