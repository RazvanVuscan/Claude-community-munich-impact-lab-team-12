import type { DemoPreset } from "@/domain/app-state";

export type { DemoPreset };

export const DEMO_PRESETS: Array<{ id: DemoPreset; label: string }> = [
  { id: "start", label: "Start of the hackathon" },
  { id: "after", label: "After the hackathon" },
];
