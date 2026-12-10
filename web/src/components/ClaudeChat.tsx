"use client";

import { useEffect, useRef, useState } from "react";
import { streamChat } from "@/client/claude";
import { useDictation } from "@/client/dictation";
import { chatMessage, type ChatMessage, type ChatTurn } from "@/domain/chat";
import { DictationButton } from "./DictationButton";
import { Button } from "./ui";

export interface ClaudeChatProps {
  system: string;
  messages: ChatMessage[];
  onMessagesChange: (messages: ChatMessage[]) => void;
  placeholder?: string;
  /** What Claude says in demo mode, given the conversation so far. */
  mockReply?: (messages: ChatMessage[]) => string;
  disabled?: boolean;
}

/** The API expects the first turn to come from the user. */
function toApiMessages(messages: ChatMessage[]): ChatTurn[] {
  const turns: ChatTurn[] = messages.map(({ role, content }) => ({ role, content }));
  return turns[0]?.role === "assistant" ? [{ role: "user", content: "Please begin." }, ...turns] : turns;
}

/**
 * The one chat window of the product. The entry interview and the role tasks
 * use it, each with its own system prompt. The conversation itself lives in
 * app state, so the parent passes it in and receives every change.
 */
export function ClaudeChat(props: ClaudeChatProps) {
  const { system, messages, onMessagesChange, mockReply, disabled } = props;
  const [draft, setDraft] = useState("");
  const [pending, setPending] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  // Spoken phrases are added to the draft, so the participant can read and fix them before sending.
  const dictation = useDictation((text) =>
    setDraft((current) => (current.trim() ? `${current.trimEnd()} ${text}` : text)),
  );

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "nearest" });
  }, [messages.length, pending]);

  async function send() {
    if (pending !== null || !(draft.trim() || dictation.interim.trim())) return;
    // Whatever was heard but not settled yet belongs to this message, not the next one.
    const text = [draft.trim(), dictation.finishNow()].filter(Boolean).join(" ");
    const next = [...messages, chatMessage("user", text)];
    onMessagesChange(next);
    setDraft("");
    setError(null);
    setPending("");
    try {
      const reply = await streamChat(
        { system, messages: toApiMessages(next), mockReply: mockReply?.(next) },
        setPending,
      );
      const all = [...next, chatMessage("assistant", reply.text)];
      onMessagesChange(all);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "The request failed.");
    } finally {
      setPending(null);
    }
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
            placeholder={props.placeholder ?? "Write to Claude"}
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
