"use client";

import Link from "next/link";
import { useState } from "react";
import { ClaudeChat } from "@/components/ClaudeChat";
import { Button, Card, PageHeader, StatusPill, StubNote } from "@/components/ui";
import { fieldById } from "@/data/fields";
import { HACKATHON } from "@/data/hackathon";
import { TEAM, roleById } from "@/data/team";
import { promptCount, runOf, withRun, type RoleTask, type TaskRun } from "@/domain/hackathon";
import { statusAfterActivity } from "@/domain/work-status";
import type { Participant } from "@/domain/team";
import { ACTIVE_TEMPLATE_ID, templateById, TEMPLATES } from "@/features/templates/catalogue";
import type { HackathonTemplate } from "@/features/templates/types";
import { updateState, useSlice, useViewer } from "@/state/store";
import {
  DAY_BLOCKS,
  DAY_CYCLES,
  PROJECT_STEP_LABELS,
  ROLE_UNITS,
  SLICE_ROLE_OF,
  SLICE_ROLES,
  SYNC_CHECKLIST,
  dayCycleById,
  type DayCycle,
} from "./day-structure";
import { dayTask } from "./day-tasks";
import { handInRoleTask } from "./hand-in";
import { taskMockReply, taskSystemPrompt } from "./prompts";

const TEMPLATE: HackathonTemplate = templateById(ACTIVE_TEMPLATE_ID) ?? TEMPLATES[0];

export function HackathonScreen() {
  const { participant } = useViewer();
  const [hackathon] = useSlice("hackathon");
  // Only a cycle the viewer picks is kept here; until then the screen follows
  // the team's current cycle, which arrives after hydration from saved state.
  const [pickedCycleId, setCycleId] = useState<string | null>(null);
  const cycle = dayCycleById(pickedCycleId ?? hackathon.currentCycleId) ?? DAY_CYCLES[0];

  return (
    <>
      <PageHeader title={HACKATHON.challenge.title} intro={HACKATHON.challenge.pitch} />
      <DayStrip current={cycle} onSelect={setCycleId} />
      <p className="-mt-3 mb-6 text-sm">
        <Link href="/hackathon/sync" className="font-medium text-indigo-700 hover:underline">
          Run the {cycle.close}-minute {cycle.closeLabel.toLowerCase()} after the current cycle
        </Link>
      </p>
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6">
          <LearningUnitCard cycle={cycle} participant={participant} />
          {cycle.sync ? <SyncChecklist key={cycle.id} cycle={cycle} /> : null}
        </div>
        <div className="space-y-6 lg:col-span-2">
          <SliceCard cycle={cycle} participant={participant} />
          {participant ? <MyTask participant={participant} task={dayTask(TEMPLATE, cycle, participant.roleId)} cycle={cycle} /> : null}
          <TeamUsage cycle={cycle} />
        </div>
      </div>
      <StubNote>
        The day runs the same for every template; only the project slice changes. Handing in a task adds evidence to
        your skill map. Still to build: the quiz, moving the team from cycle to cycle on the clock, logging sync
        decisions, and seeing teammates&apos; handed-in work.
      </StubNote>
    </>
  );
}

/** The whole day in one row: the cycles are buttons, kickoff, lunch and demo are markers. */
function DayStrip({ current, onSelect }: { current: DayCycle; onSelect: (id: string) => void }) {
  return (
    <div className="mb-6 flex flex-wrap items-stretch gap-2">
      {DAY_BLOCKS.map((block) =>
        block.kind === "cycle" ? (
          <button
            key={block.id}
            type="button"
            aria-pressed={block.id === current.id}
            onClick={() => onSelect(block.id)}
            className={`rounded-lg border px-3 py-1.5 text-left text-sm ${
              block.id === current.id
                ? "border-indigo-600 bg-indigo-600 text-white"
                : block.mode === "together"
                  ? "border-indigo-200 bg-white text-stone-800 hover:bg-indigo-50"
                  : "border-amber-200 bg-white text-stone-800 hover:bg-amber-50"
            }`}
          >
            <span className="block font-mono text-xs opacity-75">{block.start}</span>
            Cycle {block.number}: {PROJECT_STEP_LABELS[block.step]}
          </button>
        ) : (
          <span key={block.kind} className="rounded-lg border border-dashed border-stone-300 px-3 py-1.5 text-sm text-stone-500">
            <span className="block font-mono text-xs">{block.start}</span>
            {block.title}
          </span>
        ),
      )}
    </div>
  );
}

function LearningUnitCard({ cycle, participant }: { cycle: DayCycle; participant: Participant | null }) {
  // Cycle 4 teaches each role its own unit; the facilitator sees all of them.
  const units =
    cycle.number === 4
      ? participant
        ? [ROLE_UNITS[SLICE_ROLE_OF[participant.roleId]]]
        : SLICE_ROLES.map((role) => ({ ...ROLE_UNITS[role.id], title: `${role.label}: ${ROLE_UNITS[role.id].title}` }))
      : [cycle.unit];
  return (
    <Card title={`Learning unit, ${cycle.learn} min`}>
      <p className="mb-2 text-xs text-stone-500">
        {cycle.phaseLabel}. {cycle.modeNote}
      </p>
      {units.map((unit) => (
        <div key={unit.title} className="mb-3 last:mb-0">
          <h3 className="font-semibold">{unit.title}</h3>
          <ul className="mt-1 list-disc space-y-1 pl-5 text-sm">
            {unit.points.map((point) => (
              <li key={point}>{point}</li>
            ))}
          </ul>
        </div>
      ))}
      <p className="mt-3 text-xs text-stone-500">
        Then {cycle.build} min build and {cycle.close} min {cycle.closeLabel.toLowerCase()}.
      </p>
    </Card>
  );
}

/** What the team builds in this cycle, and for fan-out cycles what each role builds. */
function SliceCard({ cycle, participant }: { cycle: DayCycle; participant: Participant | null }) {
  const slices = TEMPLATE.slices;
  const slice = slices.cycles[cycle.number - 1];
  const mine = participant ? SLICE_ROLE_OF[participant.roleId] : null;
  const roleRows = cycle.number === 3 ? slices.roleSplit : cycle.number >= 4 && cycle.number <= 5 ? slices.firstVersions : null;
  return (
    <Card title={`${cycle.mode === "together" ? "Team task" : "Role tasks"}, cycle ${cycle.number}: ${PROJECT_STEP_LABELS[cycle.step]}`}>
      {cycle.number === 5 ? (
        <p className="mb-3 rounded-md bg-rose-50 px-3 py-2 text-sm text-rose-800">
          <span className="font-semibold">Disruption: </span>
          {slices.disruption}
        </p>
      ) : null}
      <p className="text-sm">{slice.work}</p>
      <p className="mt-1 text-sm text-stone-600">Output: {slice.output}.</p>
      {cycle.note ? <p className="mt-2 text-xs text-stone-500">{cycle.note}</p> : null}
      {roleRows ? (
        <table className="mt-3 w-full text-left text-sm">
          <thead className="text-stone-500">
            <tr>
              <th className="py-1 font-medium">Role</th>
              <th className="py-1 font-medium">{cycle.number === 3 ? "Part, with a done definition and an approver" : "First version"}</th>
            </tr>
          </thead>
          <tbody>
            {SLICE_ROLES.map((role) => (
              <tr key={role.id} className={`border-t border-stone-100 ${role.id === mine ? "bg-indigo-50 font-medium" : ""}`}>
                <td className="py-1 pr-3">{role.label}</td>
                <td className="py-1">{roleRows[role.id]}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : null}
      {cycle.number === 6 ? <p className="mt-2 text-sm font-medium">Demo at 16:15: {slices.demo}</p> : null}
    </Card>
  );
}

/** The 10-minute sync after cycles 4 and 5. Ticks are not saved: it is a facilitation aid. */
function SyncChecklist({ cycle }: { cycle: DayCycle }) {
  const [done, setDone] = useState<boolean[]>(SYNC_CHECKLIST.map(() => false));
  return (
    <Card title={`Sync after cycle ${cycle.number}, ${cycle.close} min`}>
      <ol className="space-y-2 text-sm">
        {SYNC_CHECKLIST.map((item, i) => (
          <li key={item}>
            <label className="flex gap-2">
              <input
                type="checkbox"
                className="mt-1"
                checked={done[i]}
                onChange={() => setDone((prev) => prev.map((value, j) => (j === i ? !value : value)))}
              />
              <span className={done[i] ? "text-stone-400 line-through" : ""}>
                {i + 1}. {item}
              </span>
            </label>
          </li>
        ))}
      </ol>
    </Card>
  );
}

function MyTask({ participant, task, cycle }: { participant: Participant; task: RoleTask; cycle: DayCycle }) {
  const [hackathon, update] = useSlice("hackathon");
  const run = runOf(hackathon, task.id, participant.id);
  const role = roleById(participant.roleId);
  const saveRun = (change: Partial<TaskRun>) =>
    update((slice) => withRun(slice, { ...runOf(slice, task.id, participant.id), ...change }));
  const lastReply = [...run.messages].reverse().find((m) => m.role === "assistant");
  const handIn = (output: string) =>
    updateState((current) => handInRoleTask(current, participant.id, task, output, new Date().toISOString()));
  const fieldLabels = task.fieldIds.map((id) => fieldById(id)?.label).join(", ");

  return (
    <Card title={cycle.mode === "together" ? `Your turn at the shared session as ${role?.label}` : `Your task as ${role?.label}`}>
      <div className="mb-3 flex items-start justify-between gap-3">
        <div>
          <h3 className="font-semibold">{task.title}</h3>
          <p className="mt-1 text-sm text-stone-600">{task.brief}</p>
          <p className="mt-1 text-sm text-stone-600">You hand in: {task.expectedResult}.</p>
        </div>
        <StatusPill status={run.status} />
      </div>
      <ClaudeChat
        system={taskSystemPrompt(participant, role, task)}
        messages={run.messages}
        onMessagesChange={(messages) => saveRun({ messages, status: statusAfterActivity(run.status) })}
        mockReply={() => taskMockReply(task)}
        placeholder="Brief Claude on your task"
      />
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <Button variant="secondary" disabled={!lastReply || run.status === "done"} onClick={() => lastReply && handIn(lastReply.content)}>
          Hand in the last reply as your result
        </Button>
        <span className="text-sm text-stone-600">
          {run.status === "done"
            ? `Handed in. Your skill map has new evidence on: ${fieldLabels}.`
            : `Handing in adds evidence to your skill map on: ${fieldLabels}.`}
        </span>
      </div>
    </Card>
  );
}

/**
 * How each role is using Claude in this cycle. Hackathon work is shared team
 * work, so the team and the facilitator see this view; the L&D manager does not.
 */
function TeamUsage({ cycle }: { cycle: DayCycle }) {
  const [hackathon] = useSlice("hackathon");
  return (
    <Card title="How each role is using Claude">
      <table className="w-full text-left text-sm">
        <thead className="text-stone-500">
          <tr>
            <th className="py-2 font-medium">Role</th>
            <th className="py-2 font-medium">Task in this cycle</th>
            <th className="py-2 font-medium">Status</th>
            <th className="py-2 text-right font-medium">Prompts so far</th>
          </tr>
        </thead>
        <tbody>
          {TEAM.participants.map((p) => {
            const task = dayTask(TEMPLATE, cycle, p.roleId);
            return (
              <tr key={p.id} className="border-t border-stone-100">
                <td className="py-2">{roleById(p.roleId)?.label}</td>
                <td className="py-2">{task.title}</td>
                <td className="py-2">
                  <StatusPill status={runOf(hackathon, task.id, p.id).status} />
                </td>
                <td className="py-2 text-right tabular-nums">{promptCount(hackathon, p.id)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </Card>
  );
}
