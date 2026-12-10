import type { AppState, DemoPreset } from "@/domain/app-state";
import { seedHackathon } from "@/data/seed-hackathon";
import { seedInterviews } from "@/data/seed-interview";
import { seedLearningPath } from "@/data/seed-learning-path";
import { seedSkillMaps } from "@/data/seed-skill-maps";
import { seedSync } from "@/data/seed-sync";
import { LEAD_PARTICIPANT_ID } from "@/data/team";

export type { AppState, SliceKey } from "@/domain/app-state";

/** Raise this when the shape of AppState changes, so stale saved state is dropped. */
export const STATE_VERSION = 6;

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
