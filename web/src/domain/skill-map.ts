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
  /** Up to two short lines for the tile on the map, split by a newline. */
  short: string;
  description: string;
  /** A small first step for someone at open or tried. */
  quickWin: string;
}

export type EvidenceSource = "interview" | "hackathon" | "practice";

export interface Evidence {
  source: EvidenceSource;
  /** What the person actually did, in one or two sentences. */
  text: string;
  at: string;
}

export interface SkillEntry {
  level: SkillLevel;
  evidence: Evidence[];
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
}

/** A participant before the entry interview: no map yet, and private. */
export const EMPTY_PARTICIPANT_MAPS: ParticipantMaps = { shared: false, entry: null, current: null };

export interface SkillMapsState {
  byParticipant: Record<ParticipantId, ParticipantMaps>;
}

export function levelIndex(level: SkillLevel): number {
  return SKILL_LEVELS.indexOf(level);
}

export function levelOf(map: SkillMap | null, fieldId: FieldId): SkillLevel {
  return map?.[fieldId]?.level ?? "open";
}

/** Number of levels gained between two maps for one field (0 if none). */
export function growth(entry: SkillMap | null, current: SkillMap | null, fieldId: FieldId): number {
  return Math.max(0, levelIndex(levelOf(current, fieldId)) - levelIndex(levelOf(entry, fieldId)));
}

/**
 * Returns a copy of the map with one more piece of evidence on a field.
 * A level only ever moves up: evidence records what a person has done, and
 * that does not expire.
 */
export function withEvidence(
  map: SkillMap | null,
  fieldId: FieldId,
  evidence: Evidence,
  level?: SkillLevel,
): SkillMap {
  const previous = map?.[fieldId] ?? { level: "open" as SkillLevel, evidence: [] };
  const nextLevel = level && levelIndex(level) > levelIndex(previous.level) ? level : previous.level;
  return { ...(map ?? {}), [fieldId]: { level: nextLevel, evidence: [...previous.evidence, evidence] } };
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
