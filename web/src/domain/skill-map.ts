import type { ParticipantId } from "./team";

/**
 * The skill map: each field is one concrete capability, grouped into areas,
 * with one of four levels that is backed by evidence.
 */
export const SKILL_LEVELS = ["open", "tried", "solid", "strong"] as const;
export type SkillLevel = (typeof SKILL_LEVELS)[number];

export interface SkillArea {
  id: string;
  label: string;
}

/** Identifies one field of the skill map. */
export type FieldId = string;

export interface Field {
  id: FieldId;
  areaId: string;
  label: string;
  description: string;
}

export type EvidenceSource = "interview" | "hackathon" | "practice";

export interface Evidence {
  source: EvidenceSource;
  /** What the person actually did, in one or two sentences. */
  text: string;
  at: string;
}

/**
 * What a level rests on. A level from the entry interview is a starting point
 * that the first evidence from work replaces; a level from work only moves up.
 */
export type LevelBasis = "interview" | "work";

export interface SkillEntry {
  level: SkillLevel;
  basis: LevelBasis;
  evidence: Evidence[];
}

/**
 * A lower level that the first evidence from work points to, for a field
 * whose level so far rests on the entry interview. It waits for the
 * participant's consent before it changes the map.
 */
export interface LevelCorrection {
  fieldId: FieldId;
  from: SkillLevel;
  to: SkillLevel;
  /** The work evidence behind the proposed level. */
  evidence: Evidence;
}

/** Field id to entry. A missing field counts as level "open". */
export type SkillMap = Record<FieldId, SkillEntry>;

export interface ParticipantMaps {
  /** Private by default; the participant can choose to share with the team. */
  shared: boolean;
  /** Baseline from the entry interview. Null until the interview is done. */
  entry: SkillMap | null;
  /** Latest map, updated from hackathon and practice data. */
  current: SkillMap | null;
  /** Corrections the participant has not answered yet, at most one per field. */
  pendingCorrections: LevelCorrection[];
}

/** A participant before the entry interview: no map yet, and private. */
export const EMPTY_PARTICIPANT_MAPS: ParticipantMaps = { shared: false, entry: null, current: null, pendingCorrections: [] };

export interface SkillMapsState {
  byParticipant: Record<ParticipantId, ParticipantMaps>;
}

export function levelIndex(level: SkillLevel): number {
  return SKILL_LEVELS.indexOf(level);
}

export function levelOf(map: SkillMap | null, fieldId: FieldId): SkillLevel {
  return map?.[fieldId]?.level ?? "open";
}

/**
 * Team-level result: how many people sit at each level for a field.
 * It is built from every map, shared or not, and never names a person. A
 * participant without a map yet is left out rather than counted as "open".
 */
export function teamDistribution(
  maps: Array<SkillMap | null>,
  fieldId: FieldId,
): Record<SkillLevel, number> {
  const counts: Record<SkillLevel, number> = { open: 0, tried: 0, solid: 0, strong: 0 };
  for (const map of maps) {
    if (map) counts[levelOf(map, fieldId)] += 1;
  }
  return counts;
}
