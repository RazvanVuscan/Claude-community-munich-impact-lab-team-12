"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Button, Card, PageHeader } from "@/components/ui";
import { DAY_CYCLES, dayCycleById } from "../day-structure";
import type { ChangeRecord, SyncRecord, SyncState } from "@/domain/sync";
import { updateState, useSlice, useViewer } from "@/state/store";
import { applySyncEvidence } from "./evidence";
import { FacilitatorButton } from "./FacilitatorButton";
import {
  SYNC_KIND_LABEL,
  SYNC_MINUTES,
  SYNC_STEPS,
  clock,
  cycleIndexOf,
  cycleTitle,
  newRecord,
  nextCycleOf,
  secondsLeft,
  syncKindOf,
  withCurrentNextTasks,
} from "./model";
import { ConnectStep } from "./ConnectStep";
import { DecideStep, DecisionLog } from "./DecideStep";
import { NextStep } from "./NextStep";
import { SharedBuild } from "./SharedBuild";
import { ShowStep } from "./ShowStep";

const KIND_INTRO = {
  review: "Phase 1: the whole team worked together, so this is a short review of what the cycle produced.",
  full: "Phase 2: the roles fanned out, so the team integrates their parts in the full ten-minute sync.",
  "dry-run": "After the last cycle the sync becomes the dry run of the final demo.",
} as const;

/** Ticks once a second on the client; null during server render. */
function useNow(): number | null {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    const first = setTimeout(tick, 0);
    const id = setInterval(tick, 1000);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, []);
  return now;
}

export function SyncScreen() {
  const { viewer } = useViewer();
  const [hackathon] = useSlice("hackathon");
  const [sync, updateSync] = useSlice("sync");
  // Only a cycle the viewer picks is kept here; until then the sync follows
  // the team's current cycle, which arrives after hydration from saved state.
  const [pickedCycleId, setCycleId] = useState<string | null>(null);
  const cycle = dayCycleById(pickedCycleId ?? hackathon.currentCycleId) ?? DAY_CYCLES[0];
  const cycleNumber = cycleIndexOf(cycle.id) + 1;
  const kind = syncKindOf(cycle);
  const record = sync.records[cycle.id];
  const isFacilitator = viewer.kind === "facilitator";
  const now = useNow();

  // A closed sync is the record of what was decided, so nothing changes it any more.
  const changeSync = (change: (slice: SyncState) => SyncState) =>
    updateSync((slice) => {
      const current = slice.records[cycle.id];
      if (!current || current.closedAt) return slice;
      const changed = change(slice);
      const record = changed.records[cycle.id];
      return record ? { ...changed, records: { ...changed.records, [cycle.id]: withCurrentNextTasks(record) } } : changed;
    });
  const changeRecord: ChangeRecord = (change) =>
    changeSync((slice) => ({ ...slice, records: { ...slice.records, [cycle.id]: change(slice.records[cycle.id]) } }));

  const start = () => {
    const fresh = newRecord(hackathon, cycle, new Date().toISOString());
    updateSync((slice) => (slice.records[cycle.id] ? slice : { ...slice, records: { ...slice.records, [cycle.id]: fresh } }));
  };

  return (
    <>
      <PageHeader
        title={`${SYNC_KIND_LABEL[kind]} after cycle ${cycleNumber}`}
        intro={`Cycle ${cycleNumber}, ${cycleTitle(cycle)}. ${KIND_INTRO[kind]}`}
        aside={record && !record.closedAt ? <Countdown record={record} now={now} /> : null}
      />
      <div className="mb-6 flex flex-wrap items-center gap-2">
        <Link href="/hackathon" className="mr-2 text-sm font-semibold text-fjord hover:underline">
          Back to the hackathon
        </Link>
        {DAY_CYCLES.map((c, i) => (
          <Button
            key={c.id}
            variant="secondary"
            aria-pressed={c.id === cycle.id}
            className="aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-on-ink"
            onClick={() => setCycleId(c.id)}
          >
            After cycle {i + 1}
            {sync.records[c.id]?.confirmedAt ? " ✓" : ""}
          </Button>
        ))}
      </div>
      {record ? (
        <RunningSync
          key={cycle.id}
          record={record}
          change={changeRecord}
          changeSync={changeSync}
          isFacilitator={isFacilitator}
          viewerId={viewer.kind === "participant" ? viewer.participantId : null}
          teamCycleIndex={cycleIndexOf(hackathon.currentCycleId)}
          now={now}
          cycleNumber={cycleNumber}
        />
      ) : (
        <Card title="Not started">
          <p className="text-sm text-ink-muted">
            {SYNC_MINUTES} minutes in four steps: {SYNC_STEPS.map((s) => `${s.label} (${s.minutes} min)`).join(", ")}. The
            platform pulls each person&apos;s result and their Claude interactions from cycle {cycleNumber}.
          </p>
          <div className="mt-4">
            <FacilitatorButton isFacilitator={isFacilitator} onClick={start}>
              Start the {SYNC_MINUTES}-minute sync
            </FacilitatorButton>
          </div>
        </Card>
      )}
    </>
  );
}

function RunningSync({
  record,
  change,
  changeSync,
  isFacilitator,
  viewerId,
  teamCycleIndex,
  now,
  cycleNumber,
}: {
  record: SyncRecord;
  change: ChangeRecord;
  changeSync: (change: (slice: SyncState) => SyncState) => void;
  isFacilitator: boolean;
  viewerId: string | null;
  /** Where the team is today; a sync run for an earlier cycle never moves it back. */
  teamCycleIndex: number;
  now: number | null;
  cycleNumber: number;
}) {
  const router = useRouter();
  const [viewed, setViewed] = useState<number | null>(null);
  const stepIndex = viewed ?? record.stepIndex;
  const step = SYNC_STEPS[stepIndex];
  const last = record.stepIndex === SYNC_STEPS.length - 1;
  const next = nextCycleOf(record.cycleId);
  const movesTeam = next !== null && cycleIndexOf(next.id) > teamCycleIndex;
  const closed = record.closedAt !== null;

  const advance = () => {
    setViewed(null);
    change((r) => ({ ...r, stepIndex: Math.min(r.stepIndex + 1, SYNC_STEPS.length - 1), stepStartedAt: new Date().toISOString() }));
  };

  // Closes the sync once: its evidence goes to the skill map a single time,
  // and the team only ever moves forward to the next cycle.
  const closeAndContinue = () => {
    const at = new Date().toISOString();
    updateState((state) => {
      const current = state.sync.records[record.cycleId];
      if (!current || current.closedAt || !current.confirmedAt) return state;
      const withEvidence = applySyncEvidence(state, current, cycleNumber, at);
      const sync = { ...state.sync, records: { ...state.sync.records, [record.cycleId]: { ...current, closedAt: at } } };
      const hackathon = movesTeam && next ? { ...state.hackathon, currentCycleId: next.id } : state.hackathon;
      return { ...withEvidence, sync, hackathon };
    });
    router.push("/hackathon");
  };

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <div className="space-y-6 lg:col-span-2">
        <Stepper record={record} viewing={stepIndex} onView={(i) => setViewed(i === record.stepIndex ? null : i)} />
        <Card title={`Step ${stepIndex + 1}: ${step.label}, ${step.minutes} min`}>
          <p className="mb-4 text-sm text-ink-muted">{step.hint}</p>
          {closed ? <p className="mb-4 text-sm font-medium text-ink">This sync is closed and kept as the record of what the team decided.</p> : null}
          <fieldset disabled={closed} className="min-w-0">
            {step.id === "show" ? <ShowStep record={record} change={change} now={now} /> : null}
            {step.id === "connect" ? <ConnectStep record={record} change={change} /> : null}
            {step.id === "decide" ? <DecideStep record={record} changeSync={changeSync} viewerId={viewerId} /> : null}
            {step.id === "next" ? <NextStep record={record} change={change} isFacilitator={isFacilitator} /> : null}
          </fieldset>
        </Card>
        <div className="flex flex-wrap items-center gap-3">
          {!last && !closed ? (
            <FacilitatorButton isFacilitator={isFacilitator} onClick={advance}>
              Next step: {SYNC_STEPS[record.stepIndex + 1].label}
            </FacilitatorButton>
          ) : null}
          {last && record.confirmedAt && !closed ? (
            <FacilitatorButton isFacilitator={isFacilitator} onClick={closeAndContinue}>
              {!next ? "Start the final demo" : movesTeam ? `Start cycle ${next.number}: ${cycleTitle(next)}` : "Close this sync"}
            </FacilitatorButton>
          ) : null}
        </div>
      </div>
      <div className="space-y-6">
        <SharedBuild />
        <DecisionLog record={record} />
      </div>
    </div>
  );
}

function Stepper({ record, viewing, onView }: { record: SyncRecord; viewing: number; onView: (i: number) => void }) {
  return (
    <ol className="grid grid-cols-4 gap-2">
      {SYNC_STEPS.map((step, i) => {
        const state = i < record.stepIndex ? "done" : i === record.stepIndex ? "current" : "upcoming";
        const look =
          state === "current"
            ? "border-signal bg-signal-soft text-ink"
            : state === "done"
              ? "border-line-strong bg-surface-raised text-ink"
              : "border-dashed border-control text-ink-muted";
        return (
          <li key={step.id}>
            <button
              type="button"
              disabled={i > record.stepIndex}
              onClick={() => onView(i)}
              className={`w-full rounded-lg border px-3 py-2 text-left text-sm ${look} ${i === viewing ? "ring-2 ring-ink" : ""}`}
            >
              <span className="block text-xs">
                {i + 1} · {step.minutes} min{state === "done" ? " · done" : ""}
              </span>
              <span className="font-semibold">{step.label}</span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}

function Countdown({ record, now }: { record: SyncRecord; now: number | null }) {
  const total = secondsLeft(record.startedAt, SYNC_MINUTES * 60, now);
  const step = secondsLeft(record.stepStartedAt, SYNC_STEPS[record.stepIndex].minutes * 60, now);
  const over = total < 0 || step < 0;
  return (
    <div className={`rounded-xl border px-4 py-2 text-right ${over ? "border-[1.5px] border-danger bg-surface-raised" : "border-line-strong bg-surface-raised"}`}>
      <div className="font-mono text-3xl font-semibold tabular-nums">{clock(total)}</div>
      <div className="text-xs text-ink-muted">
        {SYNC_STEPS[record.stepIndex].label}: {clock(step)} left
      </div>
    </div>
  );
}
