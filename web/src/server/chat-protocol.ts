/**
 * Wire format of POST /api/claude/chat. The response body is newline-delimited
 * JSON, one ChatEvent per line, so the client can show text as it arrives and
 * still receive a proper error or the demo-mode flag.
 */
export interface ChatRequestBody {
  system: string;
  messages: Array<{ role: "user" | "assistant"; content: string }>;
  effort?: "low" | "medium" | "high";
  /** What Claude "says" when the app runs without an API key. */
  mockReply?: string;
}

export type ChatEvent =
  | { type: "delta"; text: string }
  | { type: "done"; live: boolean }
  | { type: "error"; message: string };

export const DEFAULT_MOCK_REPLY =
  "This is a scripted reply, because the app is running in demo mode without a Claude API key. Set ANTHROPIC_API_KEY to talk to Claude for real.";
