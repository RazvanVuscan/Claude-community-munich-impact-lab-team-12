import type { ChatMessage, ChatTurn } from "@/domain/chat";
import type { ReplySource } from "@/domain/conversation";
import type { ChatEvent, ChatRequestBody } from "@/server/chat-protocol";

export interface ChatResult {
  text: string;
  /** False when the reply came from the demo script and not from Claude. */
  live: boolean;
}

/**
 * Sends a conversation to Claude and calls onText with the reply so far each
 * time a new chunk arrives. Resolves with the full reply, rejects on an error.
 */
export async function streamChat(
  body: ChatRequestBody,
  onText: (textSoFar: string) => void = () => {},
): Promise<ChatResult> {
  const response = await fetch("/api/claude/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!response.ok || !response.body) {
    throw new Error(`The chat request failed with status ${response.status}.`);
  }

  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = "";
  let text = "";
  let live = false;
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += value;
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";
    for (const raw of lines) {
      if (!raw.trim()) continue;
      const event = JSON.parse(raw) as ChatEvent;
      if (event.type === "delta") {
        text += event.text;
        onText(text);
      } else if (event.type === "done") {
        live = event.live;
      } else {
        throw new Error(event.message);
      }
    }
  }
  return { text, live };
}

/** The API expects the first turn to come from the user. */
function toApiMessages(messages: ChatMessage[]): ChatTurn[] {
  const turns: ChatTurn[] = messages.map(({ role, content }) => ({ role, content }));
  return turns[0]?.role === "assistant" ? [{ role: "user", content: "Please begin." }, ...turns] : turns;
}

/**
 * The reply source the app's chats use: Claude through the chat route. Only
 * the server knows whether an API key is set, so the scripted demo reply goes
 * along with every request, and in demo mode the route streams it instead of
 * asking Claude. mockReply receives the conversation including the new question.
 */
export function claudeReplies(system: string, mockReply?: (messages: ChatMessage[]) => string): ReplySource {
  return async (messages, onText) => {
    const reply = await streamChat({ system, messages: toApiMessages(messages), mockReply: mockReply?.(messages) }, onText);
    return reply.text;
  };
}

/** POSTs JSON to one of the app's own routes and returns the parsed answer. */
export async function postJson<Result>(url: string, body: unknown): Promise<Result> {
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) throw new Error(data?.error ?? `Request to ${url} failed with status ${response.status}.`);
  return data as Result;
}
