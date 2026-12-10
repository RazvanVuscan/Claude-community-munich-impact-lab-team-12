"use client";

import { useAppState, useViewer } from "@/state/store";

/** The screen where a participant answers level corrections. */
export const CORRECTIONS_HREF = "/skill-map";

/**
 * How many level corrections wait for the current participant's answer. The
 * question itself is asked on the skill map; the menu and the home page use
 * this count to point there, so the participant does not miss it.
 */
export function useWaitingCorrections(): number {
  const { participant } = useViewer();
  const skillMaps = useAppState().skillMaps;
  return participant ? (skillMaps.byParticipant[participant.id]?.pendingCorrections.length ?? 0) : 0;
}

/** For example "1 change to your map waits for your answer". */
export function waitingText(count: number): string {
  return `${count} ${count === 1 ? "change to your map waits" : "changes to your map wait"} for your answer`;
}
