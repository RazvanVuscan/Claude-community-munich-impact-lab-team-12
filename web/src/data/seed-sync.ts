import type { SyncState } from "@/domain/sync";

/** Both presets start without a sync: the first one runs after cycle 1. */
export function seedSync(): SyncState {
  return { records: {}, sharedBuild: [] };
}
