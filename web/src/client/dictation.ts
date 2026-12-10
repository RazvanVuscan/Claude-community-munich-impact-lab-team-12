"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";

/**
 * Speech to text with the browser's own speech recognition (the Web Speech
 * API), so a participant can speak an answer instead of typing it. It needs no
 * key and no server route. Chrome, Edge and Safari support it; Firefox does
 * not, and there `supported` is false. In Chrome the audio is processed by
 * Google's speech service, so spoken answers leave the machine.
 *
 * The browser types for this API are not part of TypeScript's DOM library, so
 * the few members used here are declared below.
 */
interface RecognitionResult {
  isFinal: boolean;
  0: { transcript: string };
}

interface RecognitionEvent {
  resultIndex: number;
  results: ArrayLike<RecognitionResult>;
}

interface Recognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: RecognitionEvent) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}

type RecognitionConstructor = new () => Recognition;

function recognitionConstructor(): RecognitionConstructor | null {
  if (typeof window === "undefined") return null;
  const speechWindow = window as unknown as {
    SpeechRecognition?: RecognitionConstructor;
    webkitSpeechRecognition?: RecognitionConstructor;
  };
  return speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition ?? null;
}

/** One sentence a participant can act on, or null when nothing went wrong. */
function describeError(code: string): string | null {
  switch (code) {
    case "aborted":
      return null;
    case "not-allowed":
    case "service-not-allowed":
      return "Microphone access is blocked. Allow it for this site to speak instead of typing.";
    case "audio-capture":
      return "No microphone was found.";
    case "no-speech":
      return "No speech was heard. Try again a little closer to the microphone.";
    case "network":
      return "Speech recognition needs a network connection in this browser.";
    default:
      return `Speech recognition stopped (${code}).`;
  }
}

const noSubscription = () => () => {};

export interface Dictation {
  supported: boolean;
  listening: boolean;
  /** What has been heard but not settled yet, shown as a preview. */
  interim: string;
  error: string | null;
  start: () => void;
  stop: () => void;
}

/**
 * Listens until stopped and hands every settled phrase to onFinalText. The
 * recognition language follows the browser's language setting.
 */
export function useDictation(onFinalText: (text: string) => void): Dictation {
  const supported = useSyncExternalStore(noSubscription, () => recognitionConstructor() !== null, () => false);
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState("");
  const [error, setError] = useState<string | null>(null);
  const recognitionRef = useRef<Recognition | null>(null);
  const onFinalRef = useRef(onFinalText);

  useEffect(() => {
    onFinalRef.current = onFinalText;
  });

  useEffect(() => () => recognitionRef.current?.abort(), []);

  const stop = useCallback(() => recognitionRef.current?.stop(), []);

  const start = useCallback(() => {
    const Recognition = recognitionConstructor();
    if (!Recognition || recognitionRef.current) return;
    const recognition = new Recognition();
    recognition.lang = navigator.language;
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.onresult = (event) => {
      let heard = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        const text = result[0].transcript;
        if (result.isFinal) {
          if (text.trim()) onFinalRef.current(text.trim());
        } else {
          heard += text;
        }
      }
      setInterim(heard);
    };
    recognition.onerror = (event) => setError(describeError(event.error));
    recognition.onend = () => {
      recognitionRef.current = null;
      setListening(false);
      setInterim("");
    };
    recognitionRef.current = recognition;
    setError(null);
    setListening(true);
    recognition.start();
  }, []);

  return { supported, listening, interim, error, start, stop };
}
