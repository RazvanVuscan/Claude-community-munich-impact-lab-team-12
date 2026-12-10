"use client";

import { useRef, useState } from "react";
import type { ChatMessage } from "@/domain/chat";
import { sendTurn, type ReplySource, type UpdateConversation } from "@/domain/conversation";

export interface ConversationOptions {
  /** The turns to show, read from app state on this render. */
  messages: ChatMessage[];
  update: UpdateConversation;
  source: ReplySource;
}

export interface ConversationHandle {
  messages: ChatMessage[];
  /** Claude's reply so far while it streams, otherwise null. */
  pending: string | null;
  error: string | null;
  send: (text: string) => void;
}

/**
 * One chat's conversation for a screen: what to show, the reply streaming in
 * and a way to send. The screen holds it, so it can also tell whether a reply
 * is still on its way, and hands it to `ClaudeChat`. Storing the turns is left
 * to `sendTurn()`, which appends them to the stored conversation.
 */
export function useConversation({ messages, update, source }: ConversationOptions): ConversationHandle {
  const [pending, setPending] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  // A second Enter can arrive before React re-renders with pending set, so the guard is a ref.
  const sending = useRef(false);

  const send = (text: string) => {
    if (sending.current || !text.trim()) return;
    sending.current = true;
    setError(null);
    setPending("");
    sendTurn({ shown: messages, text, update, source, onText: setPending })
      .catch((cause: unknown) => setError(cause instanceof Error ? cause.message : "The request failed."))
      .finally(() => {
        sending.current = false;
        setPending(null);
      });
  };

  return { messages, pending, error, send };
}
