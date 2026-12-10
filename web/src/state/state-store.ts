import { createSeedState, STATE_VERSION, type AppState } from "./app-state";
import type { StateStorage } from "./storage";

/**
 * The store without React: it loads the saved state on first read, saves
 * every change and follows changes from other tabs. `store.ts` binds one
 * instance to localStorage and wraps it in hooks.
 */
export interface StateStore {
  /** The current state. It is loaded from storage on the first call. */
  getSnapshot(): AppState;
  /** Calls the listener after every change, from this tab or another. */
  subscribe(listener: () => void): () => void;
  update(change: (current: AppState) => AppState): void;
}

/**
 * Reads saved state. Anything that cannot be used, because it is missing,
 * unreadable or saved by an older shape of AppState, gives way to the seed.
 */
export function parseSavedState(raw: string | null): AppState {
  if (raw) {
    try {
      const saved: unknown = JSON.parse(raw);
      if (typeof saved === "object" && saved !== null && (saved as AppState).version === STATE_VERSION) {
        return saved as AppState;
      }
    } catch {
      // Unreadable saved state is replaced by the seed.
    }
  }
  return createSeedState("start");
}

export function createStateStore(storage: StateStorage): StateStore {
  let state: AppState | null = null;
  const listeners = new Set<() => void>();
  let stopFollowing: (() => void) | null = null;

  const notify = () => listeners.forEach((listener) => listener());

  function getSnapshot(): AppState {
    state ??= parseSavedState(storage.read());
    return state;
  }

  function subscribe(listener: () => void) {
    listeners.add(listener);
    // One listener on storage for all subscribers, held while anyone listens.
    stopFollowing ??= storage.onExternalChange(() => {
      state = parseSavedState(storage.read());
      notify();
    });
    return () => {
      listeners.delete(listener);
      if (listeners.size === 0 && stopFollowing) {
        stopFollowing();
        stopFollowing = null;
      }
    };
  }

  function update(change: (current: AppState) => AppState) {
    state = change(getSnapshot());
    storage.write(JSON.stringify(state));
    notify();
  }

  return { getSnapshot, subscribe, update };
}
