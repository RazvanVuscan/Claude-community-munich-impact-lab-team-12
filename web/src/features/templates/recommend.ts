import { FIELDS } from "@/data/fields";
import { levelIndex, levelOf, type SkillLevel, type SkillMap } from "@/domain/skill-map";
import type { Participant, ParticipantId } from "@/domain/team";
import { templateFocus, type FieldTouch } from "./learning-areas";
import type { Difficulty, HackathonTemplate } from "@/domain/template";

/**
 * Picks the challenges that fit a team best, from the entry skill maps the
 * interviews produced. A template scores where the people who would do each
 * role's piece are still open or tried in the fields that piece trains, and it
 * loses some of that score when its difficulty is far from where the team
 * stands.
 *
 * The result is a team-level result built from private maps: reasons count
 * people and never name them, and only the views that may see team results
 * are shown it.
 */
export interface Recommendation {
  template: HackathonTemplate;
  /** 0 to 100: how much of the template's practice lands on fields still open or tried. */
  match: number;
  /** Focus fields of the template where most of the team is still open or tried. */
  fieldsToLearn: Array<{ touch: FieldTouch; notYetSolid: number }>;
  reason: string;
}

export interface TeamStanding {
  /** Participants with an entry map. */
  mapped: number;
  total: number;
  /** Average entry level over every field and mapped person, 0 (open) to 3 (strong). */
  averageLevel: number;
}

export interface Shortlist {
  standing: TeamStanding;
  picks: Recommendation[];
}

const SHORTLIST_SIZE = 3;
/** How much a field is worth practising at each entry level: open and tried gain most. */
const PRACTICE_VALUE: Record<SkillLevel, number> = { open: 3, tried: 2, solid: 1, strong: 0 };
const MAX_PRACTICE_VALUE = Math.max(...Object.values(PRACTICE_VALUE));
/** The share of the match a template loses for each step its difficulty sits away from the team. */
const PENALTY_PER_STEP = 0.15;
const DIFFICULTY_STEP: Record<Difficulty, number> = { Starter: 0, Intermediate: 1, Advanced: 2 };

/** The difficulty step a team fits: below 0.8 Starter, below 1.6 Intermediate, otherwise Advanced. */
function stepForTeam(averageLevel: number): number {
  return averageLevel < 0.8 ? 0 : averageLevel < 1.6 ? 1 : 2;
}

/** A field absent from an entry map was not mentioned in the interview, so it counts as open. */
export function teamStanding(participants: Participant[], entryMaps: Record<ParticipantId, SkillMap | null>): TeamStanding {
  const maps = participants.map((p) => entryMaps[p.id]).filter((map): map is SkillMap => Boolean(map));
  const levels = maps.flatMap((map) => FIELDS.map((field) => levelIndex(levelOf(map, field.id))));
  const averageLevel = levels.length ? levels.reduce((a, b) => a + b, 0) / levels.length : 0;
  return { mapped: maps.length, total: participants.length, averageLevel };
}

export function shortlist(
  templates: HackathonTemplate[],
  participants: Participant[],
  entryMaps: Record<ParticipantId, SkillMap | null>,
): Shortlist {
  const standing = teamStanding(participants, entryMaps);
  const mapped = participants.filter((p) => entryMaps[p.id]);
  if (!mapped.length) return { standing, picks: [] };
  const teamStep = stepForTeam(standing.averageLevel);
  const notYetSolid = (fieldId: string) => mapped.filter((p) => levelIndex(levelOf(entryMaps[p.id], fieldId)) <= 1).length;

  const scored = templates.map((template) => {
    let practiceValue = 0;
    let personFieldPairs = 0;
    for (const piece of template.pieces) {
      for (const person of mapped.filter((p) => p.roleId === piece.roleId)) {
        for (const fieldId of piece.fieldIds) {
          practiceValue += PRACTICE_VALUE[levelOf(entryMaps[person.id], fieldId)];
          personFieldPairs += 1;
        }
      }
    }
    const stepsAbove = DIFFICULTY_STEP[template.difficulty] - teamStep;
    const share = personFieldPairs ? practiceValue / (personFieldPairs * MAX_PRACTICE_VALUE) : 0;
    const match = Math.round(share * 100 * (1 - PENALTY_PER_STEP * Math.abs(stepsAbove)));

    const fieldsToLearn = templateFocus(template)
      .focusFields.map((touch) => ({ touch, notYetSolid: notYetSolid(touch.field.id) }))
      .filter((entry) => entry.notYetSolid * 2 > mapped.length)
      .sort((a, b) => b.notYetSolid - a.notYetSolid || b.touch.roles - a.touch.roles)
      .slice(0, 3);

    return { template, match, fieldsToLearn, reason: reasonFor(template, fieldsToLearn, mapped.length, stepsAbove) };
  });

  return { standing, picks: scored.sort((a, b) => b.match - a.match).slice(0, SHORTLIST_SIZE) };
}

/** `stepsAbove` is how many difficulty steps the template sits above (positive) or below (negative) the team. */
function reasonFor(template: HackathonTemplate, fields: Recommendation["fieldsToLearn"], people: number, stepsAbove: number): string {
  const challenge = `${template.difficulty === "Starter" ? "a" : "an"} ${template.difficulty.toLowerCase()} challenge`;
  const fit =
    stepsAbove === 0
      ? `As ${challenge} it fits where the team starts.`
      : stepsAbove > 0
        ? `As ${challenge} it is a stretch for this team.`
        : `As ${challenge} it may be easy for this team.`;
  if (!fields.length) return `It mostly practises fields the team is already solid in. ${fit}`;
  const [first] = fields;
  return `${first.touch.roles} roles practise "${first.touch.field.label}", where ${first.notYetSolid} of ${people} people are still open or tried. ${fit}`;
}
