import { HACKATHON } from "@/data/hackathon";
import type { RoleTask } from "@/domain/hackathon";
import type { Participant, Role } from "@/domain/team";

/** System prompt for work on one role task. */
export function taskSystemPrompt(participant: Participant, role: Role | undefined, task: RoleTask): string {
  return [
    `You are Claude, built into a team hackathon platform. You are working with ${participant.name}, a ${role?.label ?? "team member"}.`,
    `The team's challenge: ${HACKATHON.challenge.title}. ${HACKATHON.challenge.pitch}`,
    `Their task in this cycle: ${task.title}. ${task.brief}`,
    `They hand in: ${task.expectedResult}.`,
    "Do the work they ask for, and keep results short enough that a teammate can build on them. If the brief lacks context, ask for it instead of guessing.",
  ].join("\n");
}

export function taskMockReply(task: RoleTask): string {
  return `Here is a first version of the ${task.expectedResult.toLowerCase()}. I made two assumptions that you should check before you hand it in: the lunch break lasts 20 minutes, and all 120 colonists eat in one shift.`;
}
