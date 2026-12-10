import type { ChatMessage } from "@/domain/chat";
import type { HackathonState, RoleTask, TaskRun } from "@/domain/hackathon";
import type { Participant, ParticipantId } from "@/domain/team";
import { DEMO_DATES } from "./demo-clock";
import { HACKATHON } from "./hackathon";
import { TEAM } from "./team";
import type { DemoPreset } from "./presets";

function turn(role: ChatMessage["role"], content: string): ChatMessage {
  return { role, content, at: DEMO_DATES.hackathon };
}

function finishedRun(task: RoleTask, participant: Participant): TaskRun {
  return {
    taskId: task.id,
    participantId: participant.id,
    status: "done",
    messages: [
      turn("user", `Context: we are designing the canteen for a Mars colony of 120 people. ${task.brief} The result is for my teammates, who will build on it in the next cycle.`),
      turn("assistant", `Here is a first version of the ${task.expectedResult.toLowerCase()}. I kept it short so that your teammates can pick it up directly, and I marked two assumptions you should check.`),
      turn("user", "The second assumption is wrong: the lunch break is 20 minutes, not 45. Please adjust."),
      turn("assistant", "Adjusted. With a 20-minute break the pickup slots become the bottleneck, so I moved them to the top."),
    ],
    output: `${task.expectedResult} for "${HACKATHON.challenge.title}", revised after one round of feedback.`,
  };
}

/**
 * "start": nothing done, cycle 1 is open, and nobody has a run yet. "after":
 * every participant has handed in the task of their role in every seeded
 * cycle (1 to 3, the morning of the day), and the screen opens on the last of
 * them. Cycles 4 to 6 have no seeded work yet.
 */
export function seedHackathon(preset: DemoPreset): HackathonState {
  const taskRuns: Record<string, Record<ParticipantId, TaskRun>> = {};
  const quizAnswers: Record<string, Record<ParticipantId, number>> = {};
  for (const cycle of HACKATHON.cycles) {
    quizAnswers[cycle.id] = {};
    for (const task of cycle.tasks) {
      taskRuns[task.id] = {};
      if (preset !== "after") continue;
      for (const participant of TEAM.participants.filter((p) => p.roleId === task.roleId)) {
        taskRuns[task.id][participant.id] = finishedRun(task, participant);
      }
    }
    if (preset === "after") {
      for (const participant of TEAM.participants) {
        quizAnswers[cycle.id][participant.id] = cycle.learningUnit.quiz.correctIndex;
      }
    }
  }
  const lastSeeded = HACKATHON.cycles[HACKATHON.cycles.length - 1];
  return { currentCycleId: preset === "after" ? lastSeeded.id : HACKATHON.cycles[0].id, taskRuns, quizAnswers };
}
