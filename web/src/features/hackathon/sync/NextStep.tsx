"use client";

import { Button } from "@/components/ui";
import { generateNextTasks, nextCycleOf, roleLabel, type SyncRecord } from "./model";
import { FacilitatorButton } from "./FacilitatorButton";

/**
 * Step 4: open dependencies, rework, dropped results, conflicts and the next
 * cycle's slice become one task per role, each with a done definition.
 */
export function NextStep({
  record,
  change,
  isFacilitator,
}: {
  record: SyncRecord;
  change: (change: (r: SyncRecord) => SyncRecord) => void;
  isFacilitator: boolean;
}) {
  const next = nextCycleOf(record.cycleId);
  const regenerate = () => change((r) => ({ ...r, nextTasks: generateNextTasks(r), confirmedAt: null }));
  return (
    <div className="space-y-4">
      <p className="text-sm text-stone-600">
        {next ? `Tasks for cycle "${next.title}". It starts with its learning unit, "${next.learningUnit.title}".` : "This was the last cycle: the tasks prepare the final demo."}
      </p>
      <ul className="grid gap-3 md:grid-cols-2">
        {record.nextTasks.map((task) => (
          <li key={task.roleId} className="rounded-lg border border-stone-200 p-3 text-sm">
            <p className="font-semibold">{roleLabel(task.roleId)}</p>
            <ul className="mt-1 list-disc space-y-1 pl-5">
              {task.items.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
            <p className="mt-2 text-xs text-stone-600">
              <span className="font-semibold">Done when: </span>
              {task.done}
            </p>
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="secondary" onClick={regenerate}>
          Regenerate from the latest decisions
        </Button>
        {record.confirmedAt ? (
          <span className="text-sm text-teal-700">Confirmed by the facilitator.</span>
        ) : (
          <FacilitatorButton isFacilitator={isFacilitator} onClick={() => change((r) => ({ ...r, confirmedAt: new Date().toISOString() }))}>
            Confirm the tasks
          </FacilitatorButton>
        )}
      </div>
    </div>
  );
}
