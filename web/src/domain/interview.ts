import type { ChatMessage } from "./chat";
import type { Progress } from "./progress";

/** The entry interview is a short chat with Claude that produces the first skill map. */
export interface Interview {
  status: Progress;
  messages: ChatMessage[];
}

export interface InterviewState {
  byParticipant: Record<string, Interview>;
}

export const EMPTY_INTERVIEW: Interview = { status: "not-started", messages: [] };
