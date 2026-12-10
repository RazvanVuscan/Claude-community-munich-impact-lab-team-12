import type { ChatMessage } from "@/domain/chat";
import type { ParticipantId } from "@/domain/team";
import { DEMO_DATES } from "./demo-clock";
import { roleOf } from "./team";

function turn(role: ChatMessage["role"], content: string): ChatMessage {
  return { role, content, at: DEMO_DATES.interview };
}

/**
 * The scripted entry interview the seeded demo replays for a participant, turn
 * by turn, before it finishes the interview with what they said per field
 * (`entryMap()` in `seed-map-evidence.ts`).
 */
export function entryInterviewTranscript(participantId: ParticipantId): ChatMessage[] {
  const role = roleOf(participantId)?.label ?? "team member";
  return [
    turn("assistant", `Before the hackathon I would like to understand how you work with AI today. As a ${role}, where has Claude helped you in the last two weeks?`),
    turn("user", "Mostly for first drafts. I paste my notes in and ask for a cleaner version."),
    turn("assistant", "That is a good start. When the draft comes back, what do you do with it before you use it?"),
    turn("user", "I read it once and fix what sounds off. I rarely go back and ask for changes."),
    turn("assistant", "Thank you. I have what I need for your first skill map, and you can see it now."),
  ];
}
