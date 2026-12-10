/**
 * Demo presets replace real accounts and real time. "start" is the morning of
 * the hackathon, "after" is the state once the event is over and the learning
 * path has been running for a few weeks.
 */
export type DemoPreset = "start" | "after";

export const DEMO_PRESETS: Array<{ id: DemoPreset; label: string }> = [
  { id: "start", label: "Start of the hackathon" },
  { id: "after", label: "After the hackathon" },
];
