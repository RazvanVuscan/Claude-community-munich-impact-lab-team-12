"use client";

import { Card } from "@/components/ui";
import { roleOf } from "@/data/team";
import { useSlice } from "@/state/store";
import { cycleIndexOf, personName } from "./model";

/** The team's one shared artifact. It holds only accepted, approved results. */
export function SharedBuild() {
  const [sync] = useSlice("sync");
  return (
    <Card title="Shared build">
      {sync.sharedBuild.length === 0 ? (
        <p className="text-sm text-ink-muted">Empty. Accepted results enter it in step 3, once their approver approves the merge.</p>
      ) : (
        <ol className="space-y-2 text-sm">
          {sync.sharedBuild.map((entry) => (
            <li key={`${entry.cycleId}-${entry.participantId}`} className="rounded-md border border-line-strong bg-surface-raised p-2">
              <p>{entry.text}</p>
              <p className="mt-1 text-xs text-ink-muted">
                Cycle {cycleIndexOf(entry.cycleId) + 1} · {personName(entry.participantId)}, {roleOf(entry.participantId)?.label} · approved by{" "}
                {personName(entry.approverId)}
              </p>
            </li>
          ))}
        </ol>
      )}
    </Card>
  );
}
