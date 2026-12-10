import type { ChatMessage } from "@/domain/chat";
import type { RoleTask } from "@/domain/hackathon";
import { DEMO_DATES } from "./demo-clock";
import { HACKATHON } from "./hackathon";

function turn(role: ChatMessage["role"], content: string): ChatMessage {
  return { role, content, at: DEMO_DATES.hackathon };
}

/** What the seeded demo replays for one role task: the chat with Claude and the result handed in. */
export interface SeededTaskWork {
  conversation: ChatMessage[];
  output: string;
}

/**
 * The scripted work on a seeded role task: a brief, Claude's first draft, one
 * correction and the revised draft, then the result the participant hands in.
 * Every participant who hands in a seeded role task in the "after" preset
 * worked through this conversation.
 */
export function seededTaskWork(task: RoleTask): SeededTaskWork {
  return {
    conversation: [
      turn("user", `Context: we are designing the canteen for a Mars colony of 120 people. ${task.brief} The result is for my teammates, who will build on it in the next cycle.`),
      turn("assistant", `Here is a first version of the ${task.expectedResult.toLowerCase()}. I kept it short so that your teammates can pick it up directly, and I marked two assumptions you should check.`),
      turn("user", "The second assumption is wrong: the lunch break is 20 minutes, not 45. Please adjust."),
      turn("assistant", "Adjusted. With a 20-minute break the pickup slots become the bottleneck, so I moved them to the top."),
    ],
    output: `${task.expectedResult} for "${HACKATHON.challenge.title}", revised after one round of feedback.`,
  };
}
