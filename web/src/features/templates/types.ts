import type { FieldId } from "@/domain/skill-map";
import type { RoleId } from "@/domain/team";

/**
 * A hackathon template is a challenge the platform offers, ready to run.
 * Like the challenge a team plays today, it is deliberately fun and not taken
 * from the team's backlog, and it gives every real role its own piece of work.
 */
export interface RolePiece {
  roleId: RoleId;
  /** The role's work in one line, as the participant would read it. */
  work: string;
  /** Skill map fields this piece of work produces evidence for. */
  fieldIds: FieldId[];
}

export type TemplateLevel = "Starter" | "Intermediate" | "Advanced";

export interface HackathonTemplate {
  id: string;
  title: string;
  /** The scenario in two sentences. */
  pitch: string;
  /** What the team demos at the end. */
  deliverable: string;
  level: TemplateLevel;
  cycles: number;
  minutes: number;
  /** Which team gets the most out of it, for the facilitator choosing one. */
  bestFor: string;
  pieces: RolePiece[];
}
