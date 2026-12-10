"use client";

import { useId } from "react";
import type { Dictation } from "@/client/dictation";
import { Button } from "./ui";

/**
 * Where the audio goes, shown as text rather than a tooltip so that touch and
 * keyboard users read it too.
 */
const PRIVACY_NOTE = "Your browser's speech service turns it into text: Google's in Chrome, Microsoft's in Edge.";

/**
 * The button under a text box that lets a participant speak instead of
 * typing. While it listens, what was heard so far shows next to it. Browsers
 * without speech recognition, such as Firefox, show nothing.
 */
export function DictationButton({ dictation, disabled }: { dictation: Dictation; disabled?: boolean }) {
  const noteId = useId();
  const { supported, listening, interim, error, start, stop } = dictation;
  if (!supported) return null;
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
      <Button
        variant="secondary"
        aria-pressed={listening}
        aria-describedby={noteId}
        disabled={disabled && !listening}
        onClick={listening ? stop : start}
      >
        <MicIcon listening={listening} />
        {listening ? "Stop speaking" : "Speak instead of typing"}
      </Button>
      {listening ? (
        <span className="italic text-ink-muted" aria-live="polite">
          {interim || "Listening…"}
        </span>
      ) : null}
      <span id={noteId} className="text-xs text-ink-muted">
        {PRIVACY_NOTE}
      </span>
      {error ? <span className="text-danger">{error}</span> : null}
    </div>
  );
}

/** A 16px stroke microphone, or a stop square while listening. */
function MicIcon({ listening }: { listening: boolean }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" width={16} height={16} fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round">
      {listening ? (
        <rect x={4} y={4} width={8} height={8} rx={1.5} />
      ) : (
        <path d="M8 1.75a2.25 2.25 0 0 1 2.25 2.25v3.5a2.25 2.25 0 0 1-4.5 0V4A2.25 2.25 0 0 1 8 1.75zM3.75 7.5a4.25 4.25 0 0 0 8.5 0M8 11.75v2.5" />
      )}
    </svg>
  );
}
