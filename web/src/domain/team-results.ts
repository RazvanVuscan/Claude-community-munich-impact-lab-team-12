import { allRuns, promptCount, type Hackathon, type HackathonState } from "./hackathon";
import { completionPercent, type LearningPathState } from "./learning-path";
import type { SkillMap, SkillMapsState } from "./skill-map";
import type { Participant } from "./team";

/**
 * Team-level results for the L&D manager and the provider. Every figure sums
 * over the whole team and none of them names a person. The maps are passed
 * on for the distributions per field; a participant without a map is null.
 */
export interface TeamResults {
  memberCount: number;
  /** Role tasks handed in, against one per participant and cycle. */
  tasksHandedIn: number;
  tasksExpected: number;
  promptsInHackathon: number;
  practiceDonePercent: number;
  entryMaps: Array<SkillMap | null>;
  currentMaps: Array<SkillMap | null>;
}

export interface TeamResultsInput {
  participants: Participant[];
  hackathon: Hackathon;
  hackathonState: HackathonState;
  skillMaps: SkillMapsState;
  learningPath: LearningPathState;
}

export function teamResults(input: TeamResultsInput): TeamResults {
  const { participants, hackathon, hackathonState, skillMaps, learningPath } = input;
  const ids = participants.map((p) => p.id);
  const tasks = hackathon.cycles.flatMap((cycle) => cycle.tasks);
  return {
    memberCount: ids.length,
    tasksHandedIn: allRuns(hackathonState).filter((run) => run.status === "done").length,
    tasksExpected: tasks.reduce((sum, task) => sum + participants.filter((p) => p.roleId === task.roleId).length, 0),
    promptsInHackathon: ids.reduce((sum, id) => sum + promptCount(hackathonState, id), 0),
    practiceDonePercent: completionPercent(ids.flatMap((id) => learningPath.byParticipant[id] ?? [])),
    entryMaps: ids.map((id) => skillMaps.byParticipant[id]?.entry ?? null),
    currentMaps: ids.map((id) => skillMaps.byParticipant[id]?.current ?? null),
  };
}

/** How many of the maps exist, for example "4 of 5 maps". */
export function mapCoverage(maps: Array<SkillMap | null>): string {
  return `${maps.filter(Boolean).length} of ${maps.length} maps`;
}
