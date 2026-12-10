import type { HackathonState } from "@/domain/hackathon";
import type { InterviewState } from "@/domain/interview";
import type { LearningPathState } from "@/domain/learning-path";
import type { SkillMapsState } from "@/domain/skill-map";
import type { SyncState } from "@/domain/sync";
import type { Viewer } from "@/domain/team";

/**
 * Demo presets replace real accounts and real time. "start" is the morning of
 * the hackathon, "after" is the state once the event is over and the learning
 * path has been running for a few weeks.
 */
export type DemoPreset = "start" | "after";

/**
 * Everything the prototype remembers. Each feature owns one slice and its
 * type lives in that feature's file under src/domain.
 */
export interface AppState {
  version: number;
  preset: DemoPreset;
  viewer: Viewer;
  interview: InterviewState;
  hackathon: HackathonState;
  skillMaps: SkillMapsState;
  learningPath: LearningPathState;
  /** The syncs between hackathon cycles and the shared build they fill. */
  sync: SyncState;
}

export type SliceKey = "interview" | "hackathon" | "skillMaps" | "learningPath" | "sync";
