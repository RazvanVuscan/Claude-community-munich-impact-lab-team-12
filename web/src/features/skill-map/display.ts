import type { Evidence } from "@/domain/skill-map";

/** What the map shows: the entry map from the interview or the latest one. */
export type Moment = "before" | "today";

export const SOURCE_LABEL: Record<Evidence["source"], string> = {
  interview: "Entry interview",
  hackathon: "Hackathon",
  practice: "Practice",
};

export const DATE = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Europe/Berlin" });
