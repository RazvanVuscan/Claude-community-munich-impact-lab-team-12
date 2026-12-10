"use client";

import { Card, PageHeader, StatusPill, StubNote } from "@/components/ui";
import { capabilityById } from "@/data/capabilities";
import { completionPercent } from "@/domain/learning-path";
import type { Participant } from "@/domain/team";
import { useSlice, useViewer } from "@/state/store";

export function LearningPathScreen() {
  const { participant } = useViewer();
  // AppShell opens this screen only in a participant's view.
  return participant ? <LearningPath participant={participant} /> : null;
}

function LearningPath({ participant }: { participant: Participant }) {
  const [path] = useSlice("learningPath");
  const tasks = path.byParticipant[participant.id] ?? [];
  const challengeText = (id: string | null) => path.sprintChallenges.find((c) => c.id === id)?.text;

  return (
    <>
      <PageHeader
        title="Your learning path"
        intro={`Practice tasks for the next ${path.lengthWeeks} weeks, built around what your team is working on. Claude's feedback is visible to you only.`}
        aside={<span className="text-sm text-stone-600">{completionPercent(tasks)}% done</span>}
      />
      {tasks.length === 0 ? (
        <Card>
          <p className="text-stone-600">Your learning path starts when the hackathon ends.</p>
        </Card>
      ) : (
        <div className="space-y-4">
          {tasks.map((task) => (
            <Card key={task.id}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-stone-500">Week {task.week}</p>
                  <h3 className="font-semibold">{task.title}</h3>
                </div>
                <StatusPill status={task.status} />
              </div>
              <p className="mt-2 text-sm text-stone-600">{task.description}</p>
              <p className="mt-2 text-sm text-stone-500">
                Targets: {capabilityById(task.capabilityId)?.label}
                {task.sprintChallengeId ? `. Sprint challenge: ${challengeText(task.sprintChallengeId)}` : ""}
              </p>
              {task.feedback ? (
                <p className="mt-3 rounded-lg bg-indigo-50 px-3 py-2 text-sm text-indigo-900">
                  <span className="font-medium">Claude&apos;s feedback: </span>
                  {task.feedback}
                </p>
              ) : null}
            </Card>
          ))}
        </div>
      )}
      <StubNote>
        The tasks come from seeded data. Still to build: collecting the sprint challenges, generating the path from
        the open fields of the map, submitting practice and getting feedback from Claude.
      </StubNote>
    </>
  );
}
