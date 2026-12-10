"use client";

import type { ComponentType } from "react";
import type { Participant } from "@/domain/team";
import { useViewer } from "@/state/store";

/**
 * Turns a screen that needs the current participant into a route screen.
 * AppShell opens participant screens only in a participant's view, so the
 * empty branch is never shown; it only narrows the type.
 */
export function participantScreen(Screen: ComponentType<{ participant: Participant }>) {
  return function ParticipantScreen() {
    const { participant } = useViewer();
    return participant ? <Screen participant={participant} /> : null;
  };
}
