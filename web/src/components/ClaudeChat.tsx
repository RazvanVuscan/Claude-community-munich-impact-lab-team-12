"use client";

import { useEffect, useRef, useState } from "react";
import { useDictation } from "@/client/dictation";
import type { ChatMessage } from "@/domain/chat";
import { DictationButton } from "./DictationButton";
import { Button } from "./ui";
import type { ConversationHandle } from "./useConversation";

export interface ClaudeChatProps {
  /** The conversation from `useConversation()`, which the screen holds. */
  chat: ConversationHandle;
  placeholder?: string;
  disabled?: boolean;
}

/**
 * The one chat window of the product. The entry interview and the role tasks
 * use it, each with its own system prompt. The screen holds the conversation
 * with `useConversation()`, so it also knows while a reply streams; this
 * window shows the conversation and takes the participant's next message.
 */
export function ClaudeChat({ chat, placeholder, disabled }: ClaudeChatProps) {
  const { messages, pending, error } = chat;
  const [draft, setDraft] = useState("");
  const endRef = useRef<HTMLDivElement>(null);
  // Spoken phrases are added to the draft, so the participant can read and fix them before sending.
  const dictation = useDictation((text) =>
    setDraft((current) => (current.trim() ? `${current.trimEnd()} ${text}` : text)),
  );

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "nearest" });
  }, [messages.length, pending]);

  function send() {
    if (pending !== null || !(draft.trim() || dictation.interim.trim())) return;
    // Whatever was heard but not settled yet belongs to this message, not the next one.
    const text = [draft.trim(), dictation.finishNow()].filter(Boolean).join(" ");
    setDraft("");
    chat.send(text);
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex max-h-[28rem] min-h-40 flex-col gap-3 overflow-y-auto rounded-md border border-line bg-surface p-4">
        {messages.length === 0 && pending === null ? (
          <p className="text-sm text-ink-muted">No messages yet.</p>
        ) : null}
        {messages.map((message, i) => (
          <Bubble key={i} role={message.role} text={message.content} />
        ))}
        {pending !== null ? <Bubble role="assistant" text={pending || "…"} /> : null}
        <div ref={endRef} />
      </div>
      {error ? <p className="text-sm text-danger">{error}</p> : null}
      <form
        className="flex flex-col gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          void send();
        }}
      >
        <div className="flex gap-2">
          <textarea
            name="message"
            aria-label="Message to Claude"
            className="min-h-11 flex-1 resize-y rounded-md border-[1.5px] border-control bg-surface-raised px-3 py-2 text-[15px] leading-[22px] text-ink placeholder:text-ink-muted"
            rows={2}
            value={draft}
            placeholder={placeholder ?? "Write to Claude"}
            disabled={disabled}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                void send();
              }
            }}
          />
          <Button type="submit" disabled={disabled || pending !== null || !(draft.trim() || dictation.interim.trim())}>
            Send
          </Button>
        </div>
        <DictationButton dictation={dictation} disabled={disabled} />
      </form>
    </div>
  );
}

function Bubble({ role, text }: { role: ChatMessage["role"]; text: string }) {
  const mine = role === "user";
  // Claude has one colour, fjord, everywhere; the participant's own turns stay neutral.
  return (
    <div className={`flex items-start gap-2 ${mine ? "flex-row-reverse" : ""}`}>
      {mine ? null : (
        <span aria-hidden="true" className="grid size-7 flex-none place-items-center rounded-full bg-fjord text-[13px] font-bold text-on-fjord">
          C
        </span>
      )}
      <div
        className={`max-w-[85%] whitespace-pre-wrap rounded-md px-3 py-2 text-[15px] leading-[22px] ${
          mine ? "rounded-tr-[4px] border border-line-strong bg-surface-raised" : "rounded-tl-[4px] bg-fjord-soft"
        }`}
      >
        {mine ? null : <span className="mb-0.5 block text-[13px] font-semibold text-fjord">Claude</span>}
        {text}
      </div>
    </div>
  );
}
