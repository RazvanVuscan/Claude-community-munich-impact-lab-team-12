"use client";

import { useCallback, useSyncExternalStore } from "react";
import type { Participant, Viewer } from "@/domain/team";
import type { DemoPreset } from "@/data/presets";
import { participantById } from "@/data/team";
import { createSeedState, STATE_VERSION, type AppState, type SliceKey } from "./app-state";

/**
 * The prototype has no backend database. State lives in the browser and is
 * saved to localStorage, so a reload keeps the demo where it was and a second
 * tab (for example the facilitator's view) follows along.
 */
const STORAGE_KEY = "team-hackathon-platform/state";

const SERVER_STATE = createSeedState("start");
const listeners = new Set<() => void>();
let state: AppState | null = null;

function load(): AppState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const saved = JSON.parse(raw) as AppState;
      if (saved.version === STATE_VERSION) return saved;
    }
  } catch {
    // Unreadable saved state is replaced by the seed.
  }
  return createSeedState("start");
}

function getSnapshot(): AppState {
  state ??= load();
  return state;
}

function getServerSnapshot(): AppState {
  return SERVER_STATE;
}

function setState(next: AppState) {
  state = next;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Saving is best effort; the demo keeps working from memory.
  }
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key !== STORAGE_KEY) return;
    state = load();
    listener();
  };
  listeners.add(listener);
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

/** Changes state outside of React, for example at the end of a streamed reply. */
export function updateState(change: (current: AppState) => AppState) {
  setState(change(getSnapshot()));
}

export function useAppState(): AppState {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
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
