"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Button, Card, PageHeader } from "@/components/ui";
import { DAY_CYCLES, dayCycleById } from "../day-structure";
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
  generateNextTasks,
  newRecord,
  nextCycleOf,
  secondsLeft,
  syncKindOf,
  type SyncRecord,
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
  const [cycleId, setCycleId] = useState(hackathon.currentCycleId);
  const cycle = dayCycleById(cycleId) ?? DAY_CYCLES[0];
  const cycleNumber = cycleIndexOf(cycle.id) + 1;
  const kind = syncKindOf(cycle);
  const record = sync.records[cycle.id];
  const isFacilitator = viewer.kind === "facilitator";
  const now = useNow();

  const changeRecord = (change: (r: SyncRecord) => SyncRecord) =>
    updateSync((slice) => {
      const current = slice.records[cycle.id];
      return current ? { ...slice, records: { ...slice.records, [cycle.id]: change(current) } } : slice;
    });

  const start = () => {
    const at = new Date().toISOString();
    const fresh = { ...newRecord(hackathon, cycle), startedAt: at, stepStartedAt: at, spotlightStartedAt: at };
    updateSync((slice) => ({ ...slice, records: { ...slice.records, [cycle.id]: fresh } }));
  };

  return (
    <>
      <PageHeader
        title={`${SYNC_KIND_LABEL[kind]} after cycle ${cycleNumber}`}
        intro={`Cycle ${cycleNumber}, ${cycleTitle(cycle)}. ${KIND_INTRO[kind]}`}
        aside={record ? <Countdown record={record} now={now} /> : null}
      />
      <div className="mb-6 flex flex-wrap items-center gap-2">
        <Link href="/hackathon" className="mr-2 text-sm text-indigo-700 hover:underline">
          Back to the hackathon
        </Link>
        {DAY_CYCLES.map((c, i) => (
          <Button key={c.id} variant={c.id === cycle.id ? "primary" : "secondary"} onClick={() => setCycleId(c.id)}>
            After cycle {i + 1}
            {sync.records[c.id]?.confirmedAt ? " ✓" : ""}
          </Button>
        ))}
      </div>
      {record ? (
        <RunningSync record={record} change={changeRecord} isFacilitator={isFacilitator} now={now} cycleNumber={cycleNumber} />
      ) : (
        <Card title="Not started">
          <p className="text-sm text-stone-600">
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
  isFacilitator,
  now,
  cycleNumber,
}: {
  record: SyncRecord;
  change: (change: (r: SyncRecord) => SyncRecord) => void;
  isFacilitator: boolean;
  now: number | null;
  cycleNumber: number;
}) {
  const router = useRouter();
  const [viewed, setViewed] = useState<number | null>(null);
  const stepIndex = viewed ?? record.stepIndex;
  const step = SYNC_STEPS[stepIndex];
  const last = record.stepIndex === SYNC_STEPS.length - 1;
  const next = nextCycleOf(record.cycleId);

  const advance = () => {
    const at = new Date().toISOString();
    setViewed(null);
    change((r) => {
      const stepIndexNext = Math.min(r.stepIndex + 1, SYNC_STEPS.length - 1);
      const nextTasks = SYNC_STEPS[stepIndexNext].id === "next" ? generateNextTasks(r) : r.nextTasks;
      return { ...r, stepIndex: stepIndexNext, stepStartedAt: at, nextTasks };
    });
  };

  const startNextCycle = () => {
    const at = new Date().toISOString();
    updateState((state) => {
      const withEvidence = applySyncEvidence(state, record, cycleNumber, at);
      return next ? { ...withEvidence, hackathon: { ...withEvidence.hackathon, currentCycleId: next.id } } : withEvidence;
    });
    router.push("/hackathon");
  };

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <div className="space-y-6 lg:col-span-2">
        <Stepper record={record} viewing={stepIndex} onView={(i) => setViewed(i === record.stepIndex ? null : i)} />
        <Card title={`Step ${stepIndex + 1}: ${step.label}, ${step.minutes} min`}>
          <p className="mb-4 text-sm text-stone-600">{step.hint}</p>
          {step.id === "show" ? <ShowStep record={record} change={change} now={now} /> : null}
          {step.id === "connect" ? <ConnectStep record={record} change={change} /> : null}
          {step.id === "decide" ? <DecideStep record={record} change={change} /> : null}
          {step.id === "next" ? <NextStep record={record} change={change} isFacilitator={isFacilitator} /> : null}
        </Card>
        <div className="flex flex-wrap items-center gap-3">
          {!last ? (
            <FacilitatorButton isFacilitator={isFacilitator} onClick={advance}>
              Next step: {SYNC_STEPS[record.stepIndex + 1].label}
            </FacilitatorButton>
          ) : null}
          {last && record.confirmedAt ? (
            <FacilitatorButton isFacilitator={isFacilitator} onClick={startNextCycle}>
              {next ? `Start cycle ${next.number}: ${cycleTitle(next)}` : "Start the final demo"}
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
            ? "border-indigo-500 bg-indigo-50 text-indigo-800"
            : state === "done"
              ? "border-teal-300 bg-teal-50 text-teal-800"
              : "border-stone-200 bg-white text-stone-400";
        return (
          <li key={step.id}>
            <button
              type="button"
              disabled={i > record.stepIndex}
              onClick={() => onView(i)}
              className={`w-full rounded-lg border px-3 py-2 text-left text-sm ${look} ${i === viewing ? "ring-2 ring-indigo-300" : ""}`}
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
    <div className={`rounded-xl border px-4 py-2 text-right ${over ? "border-rose-300 bg-rose-50" : "border-stone-200 bg-white"}`}>
      <div className="text-3xl font-semibold tabular-nums">{clock(total)}</div>
      <div className="text-xs text-stone-500">
        {SYNC_STEPS[record.stepIndex].label}: {clock(step)} left
      </div>
    </div>
  );
}
