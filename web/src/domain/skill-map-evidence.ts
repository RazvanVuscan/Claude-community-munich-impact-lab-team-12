import type { RoleTask } from "./hackathon";
import type { PracticeTask } from "./learning-path";
import {
  SKILL_LEVELS,
  levelIndex,
  levelOf,
  type Evidence,
  type FieldId,
  type FieldOnMap,
  type LevelCorrection,
  type ParticipantMaps,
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
 *
 * Both rules read the level from `current`, so the entry interview has to fill
 * `current` as well as `entry`.
 */
function withWorkEvidence(
  maps: ParticipantMaps,
  fieldId: FieldId,
  evidence: Evidence,
  shownLevel: SkillLevel,
): ParticipantMaps {
  const current = maps.current ?? {};
  const previous: FieldOnMap = current[fieldId] ?? { level: "open", basis: "interview", evidence: [] };
  const evidenceList = [...previous.evidence, evidence];
  const lower = levelIndex(shownLevel) < levelIndex(previous.level);
  const otherCorrections = withoutCorrection(maps, fieldId);

  if (previous.basis === "interview" && lower) {
    const correction: LevelCorrection = { fieldId, from: previous.level, to: shownLevel, evidence };
    return {
      ...maps,
      current: { ...current, [fieldId]: { ...previous, evidence: evidenceList } },
      pendingCorrections: [...otherCorrections, correction],
    };
  }

  const level = previous.basis === "work" && lower ? previous.level : shownLevel;
  return {
    ...maps,
    current: { ...current, [fieldId]: { level, basis: "work", evidence: evidenceList } },
    pendingCorrections: otherCorrections,
  };
}

/** The participant agrees: the field takes the lower level, which now rests on work. */
export function acceptCorrection(maps: ParticipantMaps, fieldId: FieldId): ParticipantMaps {
  const correction = maps.pendingCorrections.find((c) => c.fieldId === fieldId);
  const onMap = maps.current?.[fieldId];
  if (!correction || !onMap) return maps;
  return {
    ...maps,
    current: { ...maps.current, [fieldId]: { ...onMap, level: correction.to, basis: "work" } },
    pendingCorrections: withoutCorrection(maps, fieldId),
  };
}

/**
 * The participant does not agree: the interview level stays and still counts
 * as a starting point, so the next work evidence on the field asks again.
 */
export function declineCorrection(maps: ParticipantMaps, fieldId: FieldId): ParticipantMaps {
  return { ...maps, pendingCorrections: withoutCorrection(maps, fieldId) };
}

/**
 * True when the participant kept their interview level against evidence from
 * work: the level still rests on the interview, work evidence exists, and no
 * question about it is waiting.
 */
export function keptInterviewLevel(maps: ParticipantMaps, fieldId: FieldId): boolean {
  const onMap = maps.current?.[fieldId];
  if (!onMap || onMap.basis !== "interview") return false;
  const hasWorkEvidence = onMap.evidence.some((e) => e.source !== "interview");
  return hasWorkEvidence && !maps.pendingCorrections.some((c) => c.fieldId === fieldId);
}

/** One piece of evidence from work, on one field. */
export interface WorkPiece {
  fieldId: FieldId;
  evidence: Evidence;
  /**
   * The level the work showed, where it is known, as in the seeded level
   * corrections. Without it the levelling rule below applies.
   */
  shownLevel?: SkillLevel;
}

/**
 * Adds the evidence from one piece of work to a map: a handed-in role task, a
 * finished practice task or a closed sync. This is the one levelling rule for
 * work until Claude assesses the work itself: the work shows each field one
 * level above where it stood before this work, at most "strong". The level is
 * read from the map as it was handed in, so one piece of work moves a field at
 * most one level, however many pieces of evidence it adds there, and on its
 * own never lowers one. The seed data follows the same rule.
 */
export function withEvidenceFromWork(maps: ParticipantMaps, pieces: WorkPiece[]): ParticipantMaps {
  const before = maps.current;
  return pieces.reduce(
    (result, piece) => withWorkEvidence(result, piece.fieldId, piece.evidence, piece.shownLevel ?? oneLevelAbove(levelOf(before, piece.fieldId))),
    maps,
  );
}

function oneLevelAbove(level: SkillLevel): SkillLevel {
  return SKILL_LEVELS[Math.min(levelIndex(level) + 1, SKILL_LEVELS.length - 1)];
}

/**
 * Adds a handed-in role task to the map: one piece of evidence on exactly the
 * fields the task targets, so the map never claims more than the task shows.
 * `shownLevel` replaces the levelling rule where the level is known, as in the
 * seeded level corrections.
 */
export function withHandedInTask(
  maps: ParticipantMaps,
  task: RoleTask,
  at: string,
  shownLevel: (fieldId: FieldId) => SkillLevel | undefined = () => undefined,
): ParticipantMaps {
  const text = `Handed in "${task.title}" in the hackathon: ${task.expectedResult.toLowerCase()}.`;
  return withEvidenceFromWork(
    maps,
    task.fieldIds.map((fieldId) => ({ fieldId, evidence: { source: "hackathon", text, at }, shownLevel: shownLevel(fieldId) })),
  );
}

/** Adds a finished practice task to the map: one piece of evidence on the field it targets. */
export function withFinishedPractice(maps: ParticipantMaps, task: PracticeTask, at: string): ParticipantMaps {
  const evidence: Evidence = { source: "practice", text: `Finished the practice task "${task.title}".`, at };
  return withEvidenceFromWork(maps, [{ fieldId: task.fieldId, evidence }]);
}

function withoutCorrection(maps: ParticipantMaps, fieldId: FieldId): LevelCorrection[] {
  return maps.pendingCorrections.filter((c) => c.fieldId !== fieldId);
}
