import type { FieldId } from "@/domain/skill-map";
import type { RoleId } from "@/domain/team";
import type { TemplateSlices } from "@/features/hackathon/day-structure";

/**
 * A template is a challenge the platform offers, ready to run. Like the
 * challenge a team plays today, it is deliberately fun and not taken from the
 * team's backlog, and it gives every real role its own role piece.
 */
export interface RolePiece {
  roleId: RoleId;
  /** The role's work across all cycles in one line, as the participant would read it. */
  work: string;
  /** Skill map fields this piece of work produces evidence for. */
  fieldIds: FieldId[];
}

/**
 * How demanding a template is. Deliberately not called a level: a level is
 * where a participant stands in one field (open, tried, solid or strong).
 */
export type Difficulty = "Starter" | "Intermediate" | "Advanced";

export interface HackathonTemplate {
  id: string;
  title: string;
  /** The scenario in two sentences. */
  pitch: string;
  /** What the team shows in its demo at the end. */
  demo: string;
  difficulty: Difficulty;
  cycles: number;
  minutes: number;
  /** Which team gets the most out of it, for the facilitator choosing one. */
  bestFor: string;
  pieces: RolePiece[];
  /** The project slice of every cycle of the fixed hackathon day. */
  slices: TemplateSlices;
}
