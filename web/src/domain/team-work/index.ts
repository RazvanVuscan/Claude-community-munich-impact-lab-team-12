/**
 * The team's work as changes to the whole app state. Everything a participant
 * or the team does that touches more than one slice, or that has a rule about
 * who may do it and when, is one pure `AppState -> AppState` function here
 * with its guards inside, so screens only call it through `updateState()`.
 * Every function returns the state it was given when the change is not
 * allowed or has already happened, so calling it twice is safe.
 */
export {
  acceptLevelCorrection,
  buildLearningPath,
  declineLevelCorrection,
  finishEntryInterview,
  finishPracticeTask,
  handInRoleTask,
  type PracticeTaskProposal,
} from "./participant-work";
export {
  approveMerge,
  changeSyncRecord,
  closeSyncAndContinue,
  decideOnResult,
  isTeamsCycle,
  startSync,
  type SyncDay,
} from "./sync-work";
