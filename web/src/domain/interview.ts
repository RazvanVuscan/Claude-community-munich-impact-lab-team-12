import type { ChatMessage } from "./chat";

/** The entry interview is a short chat with Claude that produces the first skill map. */
export type InterviewStatus = "not-started" | "in-progress" | "done";

export interface Interview {
  status: InterviewStatus;
  messages: ChatMessage[];
}

export interface InterviewState {
  byParticipant: Record<string, Interview>;
}

export const EMPTY_INTERVIEW: Interview = { status: "not-started", messages: [] };
