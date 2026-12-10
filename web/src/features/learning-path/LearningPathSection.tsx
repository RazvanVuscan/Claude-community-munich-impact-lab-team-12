"use client";

import { useEffect, useRef } from "react";
import { Button, Card, PageHeader, StatusPill, StubNote } from "@/components/ui";
import { participantScreen } from "@/components/participantScreen";
import { fieldById } from "@/data/fields";
import { completionPercent } from "@/domain/learning-path";
import type { Participant } from "@/domain/team";
import { updateState, useSlice } from "@/state/store";
import { finishPracticeTask } from "./finish-practice";

/**
 * The learning path, shown on the skill map tab below the map it grows. It is
 * a section of that page, so its heading is an h2 under the map's h1.
 */
export const LearningPathSection = participantScreen(LearningPath);

const ANCHOR = "learning-path";

function LearningPath({ participant }: { participant: Participant }) {
  const [path] = useSlice("learningPath");
  const tasks = path.byParticipant[participant.id] ?? [];
  const challengeText = (id: string | null) => path.sprintChallenges.find((c) => c.id === id)?.text;
  const finish = (taskId: string) =>
    updateState((current) => finishPracticeTask(current, participant.id, taskId, new Date().toISOString()));

  // The page renders in the browser after the store loads, so the browser's own
  // jump to #learning-path finds nothing. Scroll here instead, one frame late,
  // because the router resets the scroll after a redirect lands on this page.
  const sectionRef = useRef<HTMLElement>(null);
  useEffect(() => {
    if (window.location.hash !== `#${ANCHOR}`) return;
    const frame = requestAnimationFrame(() => sectionRef.current?.scrollIntoView());
    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <section ref={sectionRef} id={ANCHOR} className="mt-12 scroll-mt-6 border-t border-stone-200 pt-8">
      <PageHeader
        level="h2"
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
                Targets: {fieldById(task.fieldId)?.label}
                {task.sprintChallengeId ? `. Sprint challenge: ${challengeText(task.sprintChallengeId)}` : ""}
              </p>
              {task.feedback ? (
                <p className="mt-3 rounded-lg bg-indigo-50 px-3 py-2 text-sm text-indigo-900">
                  <span className="font-medium">Claude&apos;s feedback: </span>
                  {task.feedback}
                </p>
              ) : null}
              {task.status !== "done" ? (
                <div className="mt-3 flex flex-wrap items-center gap-3">
                  <Button variant="secondary" onClick={() => finish(task.id)}>
                    Mark as done
                  </Button>
                  <span className="text-sm text-stone-600">
                    Adds evidence to {fieldById(task.fieldId)?.label} on your skill map.
                  </span>
                </div>
              ) : null}
            </Card>
          ))}
        </div>
      )}
      <StubNote>
        The tasks come from seeded data, and finishing one adds evidence to your skill map. Still to build: collecting
        the sprint challenges, generating the path from the open fields of the map, submitting practice and getting
        feedback from Claude.
      </StubNote>
    </section>
  );
}
