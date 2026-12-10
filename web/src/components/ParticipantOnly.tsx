"use client";

import type { ReactNode } from "react";
import type { Participant } from "@/domain/team";
import { useViewer } from "@/state/store";
import { Card } from "./ui";

/**
 * Renders a participant's own screen. Maps, the learning path and practice
 * feedback belong to the participant, so other views get a notice instead.
 */
export function ParticipantOnly({ children }: { children: (participant: Participant) => ReactNode }) {
  const { participant } = useViewer();
  if (!participant) {
    return (
      <Card>
        <p className="text-stone-600">
          This screen belongs to a participant. Choose a team member under &quot;View as&quot; to see it.
        </p>
      </Card>
    );
  }
  return <>{children(participant)}</>;
}
