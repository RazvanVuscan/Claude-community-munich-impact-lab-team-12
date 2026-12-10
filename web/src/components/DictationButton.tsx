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
        <span aria-hidden="true" className="mr-1.5">
          {listening ? "■" : "🎤"}
        </span>
        {listening ? "Stop speaking" : "Speak instead of typing"}
      </Button>
      {listening ? (
        <span className="italic text-stone-500" aria-live="polite">
          {interim || "Listening…"}
        </span>
      ) : null}
      <span id={noteId} className="text-xs text-stone-500">
        {PRIVACY_NOTE}
      </span>
      {error ? <span className="text-red-700">{error}</span> : null}
    </div>
  );
}
