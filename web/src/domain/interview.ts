import type { ChatMessage } from "./chat";
import type { ParticipantId } from "./team";
import type { WorkStatus } from "./work-status";

/** The entry interview is a short chat with Claude that produces the first skill map. */
export interface Interview {
  status: WorkStatus;
  messages: ChatMessage[];
}

export interface InterviewState {
  byParticipant: Record<ParticipantId, Interview>;
}

export const EMPTY_INTERVIEW: Interview = { status: "not-started", messages: [] };
