import type { ChatMessage } from "@/domain/chat";
import type { HackathonState, RoleTask, TaskRun } from "@/domain/hackathon";
import { DEMO_DATES } from "./demo-clock";
import { HACKATHON } from "./hackathon";
import { TEAM } from "./team";
import type { DemoPreset } from "./presets";

function turn(role: ChatMessage["role"], content: string): ChatMessage {
  return { role, content, at: DEMO_DATES.hackathon };
}

function participantForRole(roleId: string): string {
  return TEAM.participants.find((p) => p.roleId === roleId)?.id ?? TEAM.participants[0].id;
}

function finishedRun(task: RoleTask): TaskRun {
  return {
    taskId: task.id,
    participantId: participantForRole(task.roleId),
    status: "done",
    messages: [
      turn("user", `Context: we are designing the canteen for a Mars colony of 120 people. ${task.brief} The result is for my teammates, who will build on it in the next cycle.`),
      turn("assistant", `Here is a first version of the ${task.deliverable.toLowerCase()}. I kept it short so that your teammates can pick it up directly, and I marked two assumptions you should check.`),
      turn("user", "The second assumption is wrong: the lunch break is 20 minutes, not 45. Please adjust."),
      turn("assistant", "Adjusted. With a 20-minute break the pickup slots become the bottleneck, so I moved them to the top."),
    ],
    output: `${task.deliverable} for "${HACKATHON.challenge.title}", revised after one round of feedback.`,
  };
}

function openRun(task: RoleTask): TaskRun {
  return { taskId: task.id, participantId: participantForRole(task.roleId), status: "not-started", messages: [], output: null };
}

/** "start": nothing done, cycle 1 is open. "after": every task is handed in. */
export function seedHackathon(preset: DemoPreset): HackathonState {
  const taskRuns: Record<string, TaskRun> = {};
  const quizAnswers: Record<string, Record<string, number>> = {};
  for (const cycle of HACKATHON.cycles) {
    quizAnswers[cycle.id] = {};
    for (const task of cycle.tasks) {
      taskRuns[task.id] = preset === "after" ? finishedRun(task) : openRun(task);
    }
    if (preset === "after") {
      for (const participant of TEAM.participants) {
        quizAnswers[cycle.id][participant.id] = cycle.learningUnit.quiz.correctIndex;
      }
    }
  }
  const last = HACKATHON.cycles[HACKATHON.cycles.length - 1];
  return { currentCycleId: preset === "after" ? last.id : HACKATHON.cycles[0].id, taskRuns, quizAnswers };
}
