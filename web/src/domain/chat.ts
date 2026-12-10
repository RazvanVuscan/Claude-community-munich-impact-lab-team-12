/** One turn in a conversation with Claude, as stored in app state. */
export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
  /** ISO timestamp. */
  at: string;
}

export function chatMessage(role: ChatMessage["role"], content: string): ChatMessage {
  return { role, content, at: new Date().toISOString() };
}
