import type { AppState, DemoPreset } from "@/domain/app-state";
import { emptyDemoState, replayAfter, replayStart } from "@/data/seed-replay";

export type { AppState, SliceKey } from "@/domain/app-state";

/** Raise this when the shape of AppState changes, so stale saved state is dropped. */
export const STATE_VERSION = 6;

/**
 * The seeded state of a preset, replayed from a team that has done nothing:
 * "start" replays the teammates' entry interviews, and "after" replays the
 * rest of the team's work on top of "start" (see `data/seed-replay.ts`).
 */
export function createSeedState(preset: DemoPreset): AppState {
  const start = replayStart(emptyDemoState(STATE_VERSION));
  return preset === "after" ? replayAfter(start) : start;
}
