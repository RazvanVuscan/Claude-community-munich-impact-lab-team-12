/** One turn in a conversation with Claude, as the API receives it. */
export interface ChatTurn {
  role: "user" | "assistant";
  content: string;
}

/** One turn as stored in app state. */
export interface ChatMessage extends ChatTurn {
  /** ISO timestamp. */
  at: string;
}

export function chatMessage(role: ChatTurn["role"], content: string): ChatMessage {
  return { role, content, at: new Date().toISOString() };
}
