import type { ParticipantId } from "@/domain/team";

/**
 * What the entry interview found about each demo participant beyond the field
 * levels: one sentence on where they start, and two figures for the header of
 * the skill map. It describes the entry map only, so the screen shows it for
 * "Before". Names, companies and figures are invented for the demo.
 */
export interface EntrySummary {
  summary: string;
  facts: Array<{ value: string; label: string }>;
}

export const ENTRY_SUMMARIES: Record<ParticipantId, EntrySummary> = {
  "p-mara": {
    summary:
      "Uses Claude now and then for emails and stories, but writes most of the backlog by hand. The fog lies over analysis, checking and everything the team does together.",
    facts: [
      { value: "2–3×", label: "Claude per month" },
      { value: "½ day", label: "per sprint reading feedback" },
    ],
  },
  "p-jonas": {
    summary:
      "The team's most experienced Claude user: daily in the IDE, and about a third of recent code started as a Claude draft. Works alone with it, so the team side is still fog.",
    facts: [
      { value: "daily", label: "Claude in the IDE" },
      { value: "≈ 1/3", label: "of recent PR code drafted with Claude" },
    ],
  },
  "p-aylin": {
    summary:
      "Has not used Claude for work yet. The whole map lies under fog, which makes Aylin the participant with the most to gain from the hackathon.",
    facts: [
      { value: "0", label: "work tasks with Claude so far" },
      { value: "2 days", label: "per study clustering notes" },
    ],
  },
  "p-tomasz": {
    summary:
      "Tried Claude on logs and APIs, caught it inventing a flag and has been wary since. A sound instinct for checking, without a method around it yet.",
    facts: [
      { value: "3×", label: "Claude in the last month" },
      { value: "2 days", label: "per release on regression" },
    ],
  },
  "p-sophie": {
    summary:
      "Uses Claude every month to read survey free text and draft SQL. Solid on analysis, open on everything that hands the work to others.",
    facts: [
      { value: "monthly", label: "survey summaries with Claude" },
      { value: "≈ 1 week", label: "from new question to answer" },
    ],
  },
};
