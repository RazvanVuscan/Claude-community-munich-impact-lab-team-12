import type { ChatTurn } from "@/domain/chat";

/**
 * Types shared by the server and the browser: what a Claude request looks
 * like, and the wire format of POST /api/claude/chat. The response body is
 * newline-delimited JSON, one ChatEvent per line, so the client can show text
 * as it arrives and still receive a proper error or the demo-mode flag.
 */
export type Effort = "low" | "medium" | "high";

export interface ClaudeRequest {
  system: string;
  messages: ChatTurn[];
  /** Low keeps a chat snappy; raise it when the answer needs more thought. */
  effort?: Effort;
}

export interface ChatRequestBody extends ClaudeRequest {
  /** What Claude "says" when the app runs without an API key. */
  mockReply?: string;
}

export type ChatEvent =
  | { type: "delta"; text: string }
  | { type: "done"; live: boolean }
  | { type: "error"; message: string };

export const DEFAULT_MOCK_REPLY =
  "This is a scripted reply, because the app is running in demo mode without a Claude API key. Set ANTHROPIC_API_KEY to talk to Claude for real.";
