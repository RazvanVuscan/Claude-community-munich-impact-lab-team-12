"use client";

import { Button } from "@/components/ui";
import { roleOf } from "@/data/team";
import type { ChangeRecord, SyncRecord } from "@/domain/sync";
import { SECONDS_PER_PERSON, clock, personName, secondsLeft } from "./model";

/** Step 1: each person shows their result for 45 seconds. */
export function ShowStep({
  record,
  change,
  now,
}: {
  record: SyncRecord;
  change: ChangeRecord;
  now: number | null;
}) {
  const spotlight = (index: number) =>
    change((r) => ({ ...r, spotlight: index, spotlightStartedAt: new Date().toISOString() }));
  const left = secondsLeft(record.spotlightStartedAt, SECONDS_PER_PERSON, now);
  const hasNext = record.spotlight < record.shown.length - 1;

  return (
    <div className="space-y-3">
      {record.shown.map((shown, i) => {
        const active = i === record.spotlight;
        return (
          <button
            key={shown.participantId}
            type="button"
            onClick={() => spotlight(i)}
            className={`block w-full rounded-lg border p-3 text-left ${active ? "border-signal bg-signal-soft" : "border-line-strong bg-surface-raised hover:bg-surface"}`}
          >
            <div className="flex items-baseline justify-between gap-3">
              <span className="font-semibold">
                {personName(shown.participantId)} <span className="font-normal text-ink-muted">· {roleOf(shown.participantId)?.label}</span>
              </span>
              {active ? (
                <span className={`font-mono text-sm tabular-nums ${left < 0 ? "text-danger" : "text-ink"}`}>{clock(left)}</span>
              ) : null}
            </div>
            <p className="mt-1 text-sm">{shown.output}</p>
            {active ? (
              <dl className="mt-2 grid gap-2 text-sm sm:grid-cols-2">
                <div className="rounded-md bg-surface-raised p-2">
                  <dt className="coord">Claude did</dt>
                  <dd>{shown.claudeDid}</dd>
                </div>
                <div className="rounded-md bg-surface-raised p-2">
                  <dt className="coord">They did themselves</dt>
                  <dd>{shown.selfDid}</dd>
                </div>
              </dl>
            ) : null}
            {active && shown.seeded ? <p className="mt-2 text-xs text-ink-muted">Demo data: no result was handed in for this task yet.</p> : null}
          </button>
        );
      })}
      {hasNext ? (
        <Button variant="secondary" onClick={() => spotlight(record.spotlight + 1)}>
          Next person: {personName(record.shown[record.spotlight + 1].participantId)}
        </Button>
      ) : null}
    </div>
  );
}
