import {
  levelIndex,
  type Evidence,
  type FieldId,
  type LevelCorrection,
  type ParticipantMaps,
  type SkillEntry,
  type SkillLevel,
} from "./skill-map";

/**
 * How evidence from work changes a participant's map. The map says what a
 * person has actually done, so evidence from work supersedes what they said in
 * the entry interview:
 *
 * - On a field whose level still rests on the interview, the first work
 *   evidence sets the level the work showed. If that is lower, the change waits
 *   for the participant's consent as a LevelCorrection.
 * - On a field whose level already rests on work, the level only moves up.
 */
export function withWorkEvidence(
  maps: ParticipantMaps,
  fieldId: FieldId,
  evidence: Evidence,
  shownLevel: SkillLevel,
): ParticipantMaps {
  const current = maps.current ?? {};
  const previous: SkillEntry = current[fieldId] ?? { level: "open", basis: "interview", evidence: [] };
  const evidenceList = [...previous.evidence, evidence];
  const lower = levelIndex(shownLevel) < levelIndex(previous.level);

  if (previous.basis === "interview" && lower) {
    const correction: LevelCorrection = { fieldId, from: previous.level, to: shownLevel, evidence };
    return {
      ...maps,
      current: { ...current, [fieldId]: { ...previous, evidence: evidenceList } },
      pendingCorrections: [...maps.pendingCorrections.filter((c) => c.fieldId !== fieldId), correction],
    };
  }

  const level = previous.basis === "work" && lower ? previous.level : shownLevel;
  return {
    ...maps,
    current: { ...current, [fieldId]: { level, basis: "work", evidence: evidenceList } },
    pendingCorrections: maps.pendingCorrections.filter((c) => c.fieldId !== fieldId),
  };
}

/** The participant agrees: the field takes the lower level, which now rests on work. */
export function acceptCorrection(maps: ParticipantMaps, fieldId: FieldId): ParticipantMaps {
  const correction = maps.pendingCorrections.find((c) => c.fieldId === fieldId);
  const entry = maps.current?.[fieldId];
  if (!correction || !entry) return maps;
  return {
    ...maps,
    current: { ...maps.current, [fieldId]: { ...entry, level: correction.to, basis: "work" } },
    pendingCorrections: maps.pendingCorrections.filter((c) => c.fieldId !== fieldId),
  };
}

/**
 * The participant does not agree: the interview level stays and still counts
 * as a starting point, so the next work evidence on the field asks again.
 */
export function declineCorrection(maps: ParticipantMaps, fieldId: FieldId): ParticipantMaps {
  return { ...maps, pendingCorrections: maps.pendingCorrections.filter((c) => c.fieldId !== fieldId) };
}
