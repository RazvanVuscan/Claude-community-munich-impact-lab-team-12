import type { ParticipantId } from "./team";

/**
 * The skill map: each field is one concrete capability, grouped into areas,
 * with one of four levels that is backed by evidence.
 */
export const SKILL_LEVELS = ["open", "tried", "solid", "strong"] as const;
export type SkillLevel = (typeof SKILL_LEVELS)[number];

/** Identifies one area of the skill map. */
export type AreaId = string;

export interface SkillArea {
  id: AreaId;
  label: string;
}

/** Identifies one field of the skill map. */
export type FieldId = string;

export interface Field {
  id: FieldId;
  areaId: AreaId;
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

/**
 * What a level rests on. A level from the entry interview is a starting point
 * that the first evidence from work replaces; a level from work only moves up.
 */
export type LevelBasis = "interview" | "work";

/** Where one field stands on a map: its level, what the level rests on, and the evidence. */
export interface FieldOnMap {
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

/** Field id to where the field stands. A missing field counts as level "open". */
export type SkillMap = Record<FieldId, FieldOnMap>;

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

/**
 * Changes one participant's maps in the slice. A participant without maps yet
 * starts from EMPTY_PARTICIPANT_MAPS, so work handed in before the entry
 * interview still lands on `current`.
 */
export function withParticipantMaps(
  state: SkillMapsState,
  participantId: ParticipantId,
  change: (maps: ParticipantMaps) => ParticipantMaps,
): SkillMapsState {
  const maps = state.byParticipant[participantId] ?? EMPTY_PARTICIPANT_MAPS;
  return { ...state, byParticipant: { ...state.byParticipant, [participantId]: change(maps) } };
}

export function levelIndex(level: SkillLevel): number {
  return SKILL_LEVELS.indexOf(level);
}

export function levelOf(map: SkillMap | null, fieldId: FieldId): SkillLevel {
  return map?.[fieldId]?.level ?? "open";
}
