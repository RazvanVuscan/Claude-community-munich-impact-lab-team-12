import { allRuns, allTasks, promptCount, type Hackathon, type HackathonState } from "./hackathon";
import { completionPercent, type LearningPathState } from "./learning-path";
import { levelOf, type FieldId, type SkillLevel, type SkillMap, type SkillMapsState } from "./skill-map";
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
  const tasks = allTasks(hackathon);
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

/** How many of the maps exist, out of one per team member. */
export function mapCount(maps: Array<SkillMap | null>): { existing: number; total: number } {
  return { existing: maps.filter(Boolean).length, total: maps.length };
}

/**
 * How many people sit at each level for a field. It is built from every map,
 * shared or not, and never names a person. A participant without a map yet is
 * left out rather than counted as "open".
 */
export function teamDistribution(maps: Array<SkillMap | null>, fieldId: FieldId): Record<SkillLevel, number> {
  const counts: Record<SkillLevel, number> = { open: 0, tried: 0, solid: 0, strong: 0 };
  for (const map of maps) {
    if (map) counts[levelOf(map, fieldId)] += 1;
  }
  return counts;
}
