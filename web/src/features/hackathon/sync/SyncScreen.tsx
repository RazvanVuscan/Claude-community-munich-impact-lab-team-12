"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Button, Card, PageHeader } from "@/components/ui";
import { HACKATHON_PLAN } from "@/data/hackathon-plan";
import type { ChangeRecord, SyncRecord } from "@/domain/sync";
import { changeSyncRecord, closeSyncAndContinue, startSync } from "@/domain/team-work";
import { updateState, useSlice, useViewer } from "@/state/store";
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
} from "./model";
import { SYNC_DAY } from "./sync-day";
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
  const [sync] = useSlice("sync");
  // Only a cycle the viewer picks is kept here; until then the sync follows
  // the team's current cycle, which arrives after hydration from saved state.
  const [pickedCycleId, setCycleId] = useState<string | null>(null);
  const cycle = HACKATHON_PLAN.cycle(pickedCycleId ?? hackathon.currentCycleId);
  const cycleNumber = cycle.number;
  const kind = syncKindOf(cycle);
  const record = sync.records[cycle.id];
  const isFacilitator = viewer.kind === "facilitator";
  const teamCycleNumber = HACKATHON_PLAN.cycle(hackathon.currentCycleId).number;
  const now = useNow();

  // The rules, such as "a closed sync never changes", live in domain/team-work.
  const changeRecord: ChangeRecord = (change) => updateState((state) => changeSyncRecord(state, cycle.id, change, SYNC_DAY));
  const start = () => {
    const at = new Date().toISOString();
    updateState((state) => startSync(state, newRecord(state.hackathon, cycle, at), SYNC_DAY));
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
        {HACKATHON_PLAN.cycles.map((c) => (
          <Button
            key={c.id}
            variant="secondary"
            aria-pressed={c.id === cycle.id}
            className="aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-on-ink"
            onClick={() => setCycleId(c.id)}
          >
            After cycle {c.number}
            {sync.records[c.id]?.confirmedAt ? " ✓" : ""}
          </Button>
        ))}
      </div>
      {record ? (
        <RunningSync
          key={cycle.id}
          record={record}
          change={changeRecord}
          isFacilitator={isFacilitator}
          viewerId={viewer.kind === "participant" ? viewer.participantId : null}
          teamCycleIndex={cycleIndexOf(hackathon.currentCycleId)}
          now={now}
        />
      ) : (
        <NotStarted cycleNumber={cycleNumber} teamCycleNumber={teamCycleNumber} isFacilitator={isFacilitator} onStart={start} />
      )}
    </>
  );
}

/**
 * A sync with no record yet. Only the sync after the team's current cycle can
 * start (the rule lives in `startSync()`); the others say why they can't.
 */
function NotStarted({ cycleNumber, teamCycleNumber, isFacilitator, onStart }: {
  cycleNumber: number;
  teamCycleNumber: number;
  isFacilitator: boolean;
  onStart: () => void;
}) {
  if (cycleNumber < teamCycleNumber) {
    return (
      <Card title="Not run">
        <p className="text-sm text-ink-muted">The team moved on from cycle {cycleNumber} without this sync.</p>
      </Card>
    );
  }
  if (cycleNumber > teamCycleNumber) {
    return (
      <Card title="Not yet">
        <p className="text-sm text-ink-muted">
          The team is on cycle {teamCycleNumber}. This sync opens once cycle {cycleNumber} is over.
        </p>
      </Card>
    );
  }
  return (
    <Card title="Not started">
      <p className="text-sm text-ink-muted">
        {SYNC_MINUTES} minutes in four steps: {SYNC_STEPS.map((s) => `${s.label} (${s.minutes} min)`).join(", ")}. The
        platform pulls each person&apos;s result and their Claude interactions from cycle {cycleNumber}.
      </p>
      <div className="mt-4">
        <FacilitatorButton isFacilitator={isFacilitator} onClick={onStart}>
          Start the {SYNC_MINUTES}-minute sync
        </FacilitatorButton>
      </div>
    </Card>
  );
}

function RunningSync({
  record,
  change,
  isFacilitator,
  viewerId,
  teamCycleIndex,
  now,
}: {
  record: SyncRecord;
  change: ChangeRecord;
  isFacilitator: boolean;
  viewerId: string | null;
  /** Where the team is today, for the button's label; a sync for an earlier cycle never moves it back. */
  teamCycleIndex: number;
  now: number | null;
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

  // The domain writes the sync's evidence once and never moves the team back.
  const closeAndContinue = () => {
    const at = new Date().toISOString();
    updateState((state) => closeSyncAndContinue(state, record.cycleId, at, SYNC_DAY));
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
            {step.id === "decide" ? <DecideStep record={record} viewerId={viewerId} /> : null}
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
