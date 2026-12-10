"use client";

import Link from "next/link";
import { useState } from "react";
import { ClaudeChat } from "@/components/ClaudeChat";
import { Button, Card, PageHeader, StatusPill, StubNote } from "@/components/ui";
import { fieldById } from "@/data/fields";
import { HACKATHON } from "@/data/hackathon";
import { TEAM, roleById } from "@/data/team";
import { promptCount, runOf, withRun, type Cycle, type RoleTask, type TaskRun } from "@/domain/hackathon";
import { statusAfterActivity } from "@/domain/work-status";
import type { Participant } from "@/domain/team";
import { updateState, useSlice, useViewer } from "@/state/store";
import { handInRoleTask } from "./hand-in";
import { taskMockReply, taskSystemPrompt } from "./prompts";

export function HackathonScreen() {
  const { participant } = useViewer();
  const [hackathon] = useSlice("hackathon");
  const [cycleId, setCycleId] = useState(hackathon.currentCycleId);
  const cycle = HACKATHON.cycles.find((c) => c.id === cycleId) ?? HACKATHON.cycles[0];

  return (
    <>
      <PageHeader title={HACKATHON.challenge.title} intro={HACKATHON.challenge.pitch} />
      <div className="mb-6 flex flex-wrap gap-2">
        {HACKATHON.cycles.map((c, i) => (
          <Button key={c.id} variant={c.id === cycle.id ? "primary" : "secondary"} onClick={() => setCycleId(c.id)}>
            Cycle {i + 1}: {c.title}
          </Button>
        ))}
        <Link href="/hackathon/sync" className="rounded-lg border border-indigo-300 px-3.5 py-2 text-sm font-medium text-indigo-700 hover:bg-indigo-50">
          Sync after this cycle
        </Link>
      </div>
      <div className="grid gap-6 lg:grid-cols-3">
        <LearningUnitCard cycle={cycle} />
        <div className="space-y-6 lg:col-span-2">
          {participant ? <MyTask participant={participant} cycle={cycle} /> : null}
          <TeamUsage cycle={cycle} />
        </div>
      </div>
      <StubNote>
        One task per role and cycle works end to end, and handing it in adds evidence to your skill map. Still to
        build: the quiz, moving the team from cycle to cycle, and seeing teammates&apos; handed-in work.
      </StubNote>
    </>
  );
}

function LearningUnitCard({ cycle }: { cycle: Cycle }) {
  const unit = cycle.learningUnit;
  return (
    <Card title={`Learning unit, ${cycle.minutes} min cycle`}>
      <h3 className="font-semibold">{unit.title}</h3>
      <p className="mt-2 text-sm text-stone-600">{unit.summary}</p>
      <ul className="mt-3 list-disc space-y-1 pl-5 text-sm">
        {unit.keyPoints.map((point) => (
          <li key={point}>{point}</li>
        ))}
      </ul>
    </Card>
  );
}

function MyTask({ participant, cycle }: { participant: Participant; cycle: Cycle }) {
  const [hackathon, update] = useSlice("hackathon");
  const task = cycle.tasks.find((t) => t.roleId === participant.roleId);
  if (!task) return <Card>No task for this role in this cycle.</Card>;
  const run = runOf(hackathon, task.id, participant.id);
  const role = roleById(participant.roleId);
  const saveRun = (change: Partial<TaskRun>) =>
    update((slice) => withRun(slice, { ...runOf(slice, task.id, participant.id), ...change }));
  const lastReply = [...run.messages].reverse().find((m) => m.role === "assistant");
  const handIn = (output: string) =>
    updateState((current) => handInRoleTask(current, participant.id, task, output, new Date().toISOString()));
  const fieldLabels = task.fieldIds.map((id) => fieldById(id)?.label).join(", ");

  return (
    <Card title={`Your task as ${role?.label}`}>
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
function TeamUsage({ cycle }: { cycle: Cycle }) {
  const [hackathon] = useSlice("hackathon");
  const taskOf = (roleId: string): RoleTask | undefined => cycle.tasks.find((t) => t.roleId === roleId);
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
            const task = taskOf(p.roleId);
            return (
              <tr key={p.id} className="border-t border-stone-100">
                <td className="py-2">{roleById(p.roleId)?.label}</td>
                <td className="py-2">{task?.title}</td>
                <td className="py-2">
                  <StatusPill status={task ? runOf(hackathon, task.id, p.id).status : "not-started"} />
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
