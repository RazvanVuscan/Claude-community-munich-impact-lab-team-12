"use client";

import type { ChangeRecord, SyncRecord } from "@/domain/sync";
import { nextCycleOf, roleLabel } from "./model";
import { FacilitatorButton } from "./FacilitatorButton";

/**
 * Step 4: open dependencies, rework, dropped results, conflicts and the next
 * cycle's slice become one task per role, each with a done definition. The
 * tasks follow every later change to the sync, and a change that alters them
 * takes back the facilitator's confirmation.
 */
export function NextStep({
  record,
  change,
  isFacilitator,
}: {
  record: SyncRecord;
  change: ChangeRecord;
  isFacilitator: boolean;
}) {
  const next = nextCycleOf(record.cycleId);
  return (
    <div className="space-y-4">
      <p className="text-sm text-ink-muted">
        {next ? `Tasks for cycle ${next.number}. It starts with its learning unit, "${next.unit.title}".` : "This was the last cycle: the tasks prepare the final demo."}
      </p>
      <ul className="grid gap-3 md:grid-cols-2">
        {record.nextTasks.map((task) => (
          <li key={task.roleId} className="rounded-lg border border-line p-3 text-sm">
            <p className="font-semibold">{roleLabel(task.roleId)}</p>
            <ul className="mt-1 list-disc space-y-1 pl-5">
              {task.items.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
            <p className="mt-2 text-xs text-ink-muted">
              <span className="font-semibold">Done when: </span>
              {task.done}
            </p>
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap items-center gap-3">
        {record.confirmedAt ? (
          <span className="text-sm font-medium text-ink">Confirmed by the facilitator.</span>
        ) : (
          <FacilitatorButton isFacilitator={isFacilitator} onClick={() => change((r) => ({ ...r, confirmedAt: new Date().toISOString() }))}>
            Confirm the tasks
          </FacilitatorButton>
        )}
      </div>
    </div>
  );
}
