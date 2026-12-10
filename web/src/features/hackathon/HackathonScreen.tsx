"use client";

import Link from "next/link";
import { useState } from "react";
import { claudeReplies } from "@/client/claude";
import { ClaudeChat } from "@/components/ClaudeChat";
import { Button, Card, StatusPill, StubNote } from "@/components/ui";
import { useConversation } from "@/components/useConversation";
import { fieldById } from "@/data/fields";
import { HACKATHON } from "@/data/hackathon";
import { PROJECT_STEP_LABELS, ROLE_UNITS, SLICE_ROLE_OF, SLICE_ROLES, SYNC_CHECKLIST } from "@/data/hackathon-day";
import { HACKATHON_PLAN } from "@/data/hackathon-plan";
import { roleById } from "@/data/team";
import { withConversationChange } from "@/domain/conversation";
import { runOf, withRun, type RoleTask } from "@/domain/hackathon";
import type { DayCycle } from "@/domain/hackathon-day";
import type { Participant } from "@/domain/team";
import { updateState, useSlice, useViewer } from "@/state/store";
import { DayRoute } from "./DayRoute";
import { handInRoleTask } from "@/domain/team-work";
import { taskMockReply, taskSystemPrompt } from "./prompts";
import { TeamRoute } from "./TeamRoute";

export function HackathonScreen() {
  const { participant } = useViewer();
  const [hackathon] = useSlice("hackathon");
  // Only a cycle the viewer picks is kept here; until then the screen follows
  // the team's current cycle, which arrives after hydration from saved state.
  const [pickedCycleId, setCycleId] = useState<string | null>(null);
  const cycle = HACKATHON_PLAN.cycle(pickedCycleId ?? hackathon.currentCycleId);
  // The sync always runs after the team's current cycle, whichever cycle the viewer is looking at.
  const teamCycle = HACKATHON_PLAN.cycle(hackathon.currentCycleId);

  // The screen is one canvas, after Miro: the work sits on open ground and the
  // panels float over it. Every panel stays in view; none hides behind a tab.
  return (
    <>
      <div className="canvas-ground -mx-2 flex flex-col gap-6 rounded-lg p-4 sm:p-6">
        <header className="max-w-3xl">
          <p className="coord">Challenge</p>
          <h1 className="mt-1 text-[30px] leading-9 font-[650] tracking-[-0.015em]">{HACKATHON.challenge.title}</h1>
          <p className="mt-2 text-ink-muted">{HACKATHON.challenge.pitch}</p>
        </header>
        <DayRoute viewing={cycle} team={teamCycle} onSelect={setCycleId} />
        <p className="-mt-3 text-sm">
          <Link href="/hackathon/sync" className="font-semibold text-fjord hover:underline">
            {teamCycle.closeLabel} after cycle {teamCycle.number}: run the {teamCycle.close}-minute session
          </Link>
        </p>
        <div className="grid items-start gap-6 lg:grid-cols-3">
          <div className="space-y-6">
            <LearningUnitCard cycle={cycle} participant={participant} />
            {cycle.sync ? <SyncChecklist key={cycle.id} cycle={cycle} /> : null}
          </div>
          <div className="space-y-6 lg:col-span-2">
            <SliceCard cycle={cycle} participant={participant} />
            {participant ? <MyTask key={`${cycle.id}-${participant.id}`} participant={participant} task={HACKATHON_PLAN.roleTask(cycle, participant.roleId)} cycle={cycle} /> : null}
          </div>
        </div>
        <TeamRoute cycle={cycle} viewer={participant} />
      </div>
      <StubNote>
        The day runs the same for every template; only the project slice changes. Handing in a task adds evidence to
        your skill map. Still to build: the quiz, moving the team from cycle to cycle on the clock, logging sync
        decisions, and seeing teammates&apos; handed-in work.
      </StubNote>
    </>
  );
}

function LearningUnitCard({ cycle, participant }: { cycle: DayCycle; participant: Participant | null }) {
  // The plan knows which unit a role gets; in the build cycle the facilitator sees every role's unit.
  const units = participant
    ? [HACKATHON_PLAN.learningUnit(cycle, participant.roleId)]
    : cycle.step === "build"
      ? SLICE_ROLES.map((role) => ({ ...ROLE_UNITS[role.id], title: `${role.label}: ${ROLE_UNITS[role.id].title}` }))
      : [cycle.unit];
  return (
    <Card floating title={`Cycle ${cycle.number} · Learning unit · ${cycle.learn} min`}>
      <p className="mb-3 text-[13px] leading-[18px] text-ink-muted">
        {cycle.phaseLabel}. {cycle.modeNote}
      </p>
      {units.map((unit) => (
        <div key={unit.title} className="mb-3 last:mb-0">
          <h3 className="text-[17px] leading-6 font-semibold">{unit.title}</h3>
          <ul className="mt-2 list-disc space-y-1.5 pl-5 text-[15px] leading-[22px] marker:text-ink-muted">
            {unit.points.map((point) => (
              <li key={point}>{point}</li>
            ))}
          </ul>
        </div>
      ))}
      <p className="mt-4 font-mono text-xs text-ink-muted">
        Then {cycle.build} min build and {cycle.close} min {cycle.closeLabel.toLowerCase()}.
      </p>
    </Card>
  );
}

/** What the team builds in this cycle, and for fan-out cycles what each role builds. */
function SliceCard({ cycle, participant }: { cycle: DayCycle; participant: Participant | null }) {
  const slices = HACKATHON_PLAN.template.slices;
  const slice = slices.cycles[cycle.number - 1];
  const mine = participant ? SLICE_ROLE_OF[participant.roleId] : null;
  const roleRows = cycle.number === 3 ? slices.roleSplit : cycle.number >= 4 && cycle.number <= 5 ? slices.firstVersions : null;
  return (
    <Card floating title={`${cycle.mode === "together" ? "Team task" : "Role tasks"} · Cycle ${cycle.number} · ${PROJECT_STEP_LABELS[cycle.step]}`}>
      {cycle.number === 5 ? (
        <p className="mb-3 rounded-md border-[1.5px] border-ink bg-surface-raised px-3 py-2 text-sm text-ink">
          <span className="font-semibold text-signal-text">Disruption: </span>
          {slices.disruption}
        </p>
      ) : null}
      <p>{slice.work}</p>
      <p className="mt-1 text-ink-muted">Output: {slice.output}.</p>
      {cycle.note ? <p className="mt-2 text-[13px] leading-[18px] text-ink-muted">{cycle.note}</p> : null}
      {roleRows ? (
        <table className="mt-3 w-full text-left text-sm">
          <thead className="text-ink-muted">
            <tr>
              <th className="py-1 font-medium">Role</th>
              <th className="py-1 font-medium">{cycle.number === 3 ? "Part, with a done definition and an approver" : "First version"}</th>
            </tr>
          </thead>
          <tbody>
            {SLICE_ROLES.map((role) => (
              <tr key={role.id} className={`border-t border-line ${role.id === mine ? "bg-signal-soft font-medium" : ""}`}>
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
    <Card floating title={`Sync after cycle ${cycle.number} · ${cycle.close} min`}>
      <ol className="space-y-2 text-sm">
        {SYNC_CHECKLIST.map((item, i) => (
          <li key={item}>
            <label className="flex gap-2">
              <input
                type="checkbox"
                className="mt-1 accent-[var(--ink)]"
                checked={done[i]}
                onChange={() => setDone((prev) => prev.map((value, j) => (j === i ? !value : value)))}
              />
              <span className={done[i] ? "text-ink-muted line-through" : ""}>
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
  const chat = useConversation({
    messages: run.messages,
    update: (change) => update((slice) => withRun(slice, withConversationChange(runOf(slice, task.id, participant.id), change))),
    source: claudeReplies(taskSystemPrompt(participant, role, task), () => taskMockReply(task)),
  });
  const lastReply = [...run.messages].reverse().find((m) => m.role === "assistant");
  // While a reply streams, the last reply is about to be replaced by a newer one, so it cannot be handed in.
  const replying = chat.pending !== null;
  const handIn = (output: string) =>
    updateState((current) => handInRoleTask(current, participant.id, task, output, new Date().toISOString()));
  const fieldLabels = task.fieldIds.map((id) => fieldById(id)?.label).join(", ");

  return (
    <Card floating tone="claude" title={cycle.mode === "together" ? `Claude · Your turn at the shared session as ${role?.label}` : `Claude · Your task as ${role?.label}`}>
      <div className="mb-3 flex items-start justify-between gap-3">
        <div>
          <h3 className="text-[17px] leading-6 font-semibold">{task.title}</h3>
          <p className="mt-1 text-ink-muted">{task.brief}</p>
          <p className="mt-1 text-ink-muted">You hand in: {task.expectedResult}.</p>
        </div>
        <StatusPill status={run.status} />
      </div>
      <ClaudeChat chat={chat} placeholder="Brief Claude on your task" />
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <Button
          variant="secondary"
          disabled={!lastReply || replying || run.status === "done"}
          onClick={() => lastReply && handIn(lastReply.content)}
        >
          Hand in the last reply as your result
        </Button>
        <span className="text-[13px] leading-[18px] text-ink-muted">
          {run.status === "done"
            ? `Handed in. Your skill map has new evidence on: ${fieldLabels}.`
            : replying
              ? "Claude is still replying. Hand in once the reply is complete."
              : `Handing in adds evidence to your skill map on: ${fieldLabels}.`}
        </span>
      </div>
    </Card>
  );
}
