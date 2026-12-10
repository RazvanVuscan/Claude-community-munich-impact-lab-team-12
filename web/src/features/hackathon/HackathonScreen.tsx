"use client";

import { useState } from "react";
import { ClaudeChat } from "@/components/ClaudeChat";
import { Button, Card, PageHeader, StatusPill, StubNote } from "@/components/ui";
import { HACKATHON } from "@/data/hackathon";
import { TEAM, roleById } from "@/data/team";
import { promptCount, type Cycle, type RoleTask, type TaskRun } from "@/domain/hackathon";
import { progressAfterActivity } from "@/domain/progress";
import type { Participant } from "@/domain/team";
import { useSlice, useViewer } from "@/state/store";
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
      </div>
      <div className="grid gap-6 lg:grid-cols-3">
        <LearningUnitCard cycle={cycle} />
        <div className="space-y-6 lg:col-span-2">
          {participant ? <MyTask participant={participant} cycle={cycle} /> : null}
          <TeamUsage cycle={cycle} />
        </div>
      </div>
      <StubNote>
        One task per role and cycle works end to end. Still to build: the quiz, moving the team from cycle to cycle,
        seeing teammates&apos; handed-in work, and writing hackathon evidence to the skill map.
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
  const run: TaskRun = hackathon.taskRuns[task.id] ?? { taskId: task.id, participantId: participant.id, status: "not-started", messages: [], output: null };
  const role = roleById(participant.roleId);
  const saveRun = (change: Partial<TaskRun>) =>
    update((slice) => ({ ...slice, taskRuns: { ...slice.taskRuns, [task.id]: { ...run, ...change } } }));
  const lastReply = [...run.messages].reverse().find((m) => m.role === "assistant");

  return (
    <Card title={`Your task as ${role?.label}`}>
      <div className="mb-3 flex items-start justify-between gap-3">
        <div>
          <h3 className="font-semibold">{task.title}</h3>
          <p className="mt-1 text-sm text-stone-600">{task.brief}</p>
          <p className="mt-1 text-sm text-stone-600">You hand in: {task.deliverable}.</p>
        </div>
        <StatusPill status={run.status} />
      </div>
      <ClaudeChat
        system={taskSystemPrompt(participant, role, task)}
        messages={run.messages}
        onMessagesChange={(messages) => saveRun({ messages, status: progressAfterActivity(run.status) })}
        mockReply={() => taskMockReply(task)}
        placeholder="Brief Claude on your task"
      />
      <div className="mt-4">
        <Button
          variant="secondary"
          disabled={!lastReply || run.status === "done"}
          onClick={() => saveRun({ status: "done", output: lastReply?.content ?? null })}
        >
          Hand in the last reply as your result
        </Button>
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
                  <StatusPill status={(task && hackathon.taskRuns[task.id]?.status) ?? "not-started"} />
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
