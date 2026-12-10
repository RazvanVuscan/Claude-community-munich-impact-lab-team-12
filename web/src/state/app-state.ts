import type { HackathonState } from "@/domain/hackathon";
import type { InterviewState } from "@/domain/interview";
import type { LearningPathState } from "@/domain/learning-path";
import type { SkillMapsState } from "@/domain/skill-map";
import type { SyncState } from "@/domain/sync";
import type { Viewer } from "@/domain/team";
import type { DemoPreset } from "@/data/presets";
import { seedHackathon } from "@/data/seed-hackathon";
import { seedInterviews } from "@/data/seed-interview";
import { seedLearningPath } from "@/data/seed-learning-path";
import { seedSkillMaps } from "@/data/seed-skill-maps";
import { seedSync } from "@/data/seed-sync";
import { LEAD_PARTICIPANT_ID } from "@/data/team";

/** Raise this when the shape of AppState changes, so stale saved state is dropped. */
export const STATE_VERSION = 6;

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

export function createSeedState(preset: DemoPreset): AppState {
  return {
    version: STATE_VERSION,
    preset,
    viewer: { kind: "participant", participantId: LEAD_PARTICIPANT_ID },
    interview: seedInterviews(preset),
    hackathon: seedHackathon(preset),
    skillMaps: seedSkillMaps(preset),
    learningPath: seedLearningPath(preset),
    sync: seedSync(),
  };
}
