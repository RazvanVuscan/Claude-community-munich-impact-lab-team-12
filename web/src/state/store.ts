"use client";

import { useCallback, useSyncExternalStore } from "react";
import type { Participant, Viewer } from "@/domain/team";
import type { DemoPreset } from "@/data/presets";
import { participantById } from "@/data/team";
import { createSeedState, type AppState, type SliceKey } from "./app-state";
import { createStateStore } from "./state-store";
import { localStorageAdapter } from "./storage";

/**
 * The prototype has no backend database. State lives in the browser and is
 * saved to localStorage, so a reload keeps the demo where it was and a second
 * tab (for example the facilitator's view) follows along.
 */
const STORAGE_KEY = "team-hackathon-platform/state";

const store = createStateStore(localStorageAdapter(STORAGE_KEY));

/**
 * The server cannot see what this browser saved, so it has no state to give.
 * AppShell renders nothing that reads state until `useStateLoaded()` is true,
 * so only a component outside that gate gets here, and the build fails on it
 * instead of shipping a page that shows made-up data before the saved state.
 */
function getServerSnapshot(): AppState {
  throw new Error(
    "App state was read before it loaded. Render the component inside AppShell, which waits for the saved state.",
  );
}

const subscribeToNothing = () => () => {};

/**
 * False on the server and while the page hydrates, true from the first render
 * in which state is the saved one. AppShell asks it in one place and renders
 * the screens and the view controls only then, so no screen ever sees a
 * placeholder, and a screen may seed its own `useState` from state.
 */
export function useStateLoaded(): boolean {
  return useSyncExternalStore(subscribeToNothing, () => true, () => false);
}

/** Changes state outside of React, for example at the end of a streamed reply. */
export function updateState(change: (current: AppState) => AppState) {
  store.update(change);
}

export function useAppState(): AppState {
  return useSyncExternalStore(store.subscribe, store.getSnapshot, getServerSnapshot);
}

/**
 * Reads one feature's slice and returns a function to change it. The updater
 * receives the latest slice, so it is safe to call from async code.
 */
export function useSlice<Key extends SliceKey>(
  key: Key,
): [AppState[Key], (change: (slice: AppState[Key]) => AppState[Key]) => void] {
  const slice = useAppState()[key];
  const update = useCallback(
    (change: (slice: AppState[Key]) => AppState[Key]) => {
      updateState((current) => ({ ...current, [key]: change(current[key]) }));
    },
    [key],
  );
  return [slice, update];
}

/** Who is looking at the app, and the participant behind that view if there is one. */
export function useViewer(): { viewer: Viewer; participant: Participant | null; setViewer: (viewer: Viewer) => void } {
  const viewer = useAppState().viewer;
  const participant = viewer.kind === "participant" ? (participantById(viewer.participantId) ?? null) : null;
  const setViewer = useCallback((next: Viewer) => updateState((current) => ({ ...current, viewer: next })), []);
  return { viewer, participant, setViewer };
}

/** The active demo preset, and a reset that reloads its seed data. */
export function useDemoPreset(): { preset: DemoPreset; resetTo: (preset: DemoPreset) => void } {
  const preset = useAppState().preset;
  const resetTo = useCallback((next: DemoPreset) => {
    updateState((current) => ({ ...createSeedState(next), viewer: current.viewer }));
  }, []);
  return { preset, resetTo };
}
