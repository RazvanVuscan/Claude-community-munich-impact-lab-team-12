"use client";

import type { Dictation } from "@/client/dictation";
import { Button } from "./ui";

const PRIVACY_NOTE =
  "Your browser turns speech into text. In Chrome, the audio is processed by Google's speech service.";

/**
 * The button under a text box that lets a participant speak instead of
 * typing. What was heard so far shows next to it. Browsers without speech
 * recognition, such as Firefox, show nothing.
 */
export function DictationButton({ dictation, disabled }: { dictation: Dictation; disabled?: boolean }) {
  const { supported, listening, interim, error, start, stop } = dictation;
  if (!supported) return null;
  return (
    <div className="flex flex-wrap items-center gap-2 text-sm">
      <Button
        variant="secondary"
        aria-pressed={listening}
        title={PRIVACY_NOTE}
        disabled={disabled && !listening}
        onClick={listening ? stop : start}
      >
        <span aria-hidden="true">{listening ? "■" : "🎤"}</span> {listening ? "Stop speaking" : "Speak instead of typing"}
      </Button>
      {listening ? (
        <span className="italic text-stone-500" aria-live="polite">
          {interim || "Listening…"}
        </span>
      ) : null}
      {error ? <span className="text-red-700">{error}</span> : null}
    </div>
  );
}
