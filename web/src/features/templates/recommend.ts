import { levelIndex, levelOf, type SkillMap } from "@/domain/skill-map";
import type { Participant, ParticipantId } from "@/domain/team";
import { templateFocus } from "./learning-areas";
import type { HackathonTemplate, TemplateLevel } from "./types";

/**
 * Picks the challenges that fit a team best, from the entry skill maps the
 * interviews produced. A template scores where the people who would do each
 * role's piece are still weak in the fields that piece trains, and it loses
 * some of that score when its level is far from where the team stands.
 *
 * The result is team level: reasons count people and never name them, because
 * individual maps belong to their owners.
 */
export interface Recommendation {
  template: HackathonTemplate;
  /** 0 to 100: how much of the template's practice lands on a gap. */
  match: number;
  /** The template's main learning areas where most of the team is still open or tried. */
  gapFields: Array<{ label: string; roles: number; weak: number }>;
  reason: string;
}

export interface TeamBaseline {
  /** Participants with an entry map. */
  mapped: number;
  total: number;
  /** Average entry level across fields and people, 0 (open) to 3 (strong). */
  averageLevel: number;
}

/** How much a field is worth practising at each entry level: open and tried gain most. */
const GAP_WEIGHT = [3, 2, 1, 0];
const LEVEL_STEP: Record<TemplateLevel, number> = { Starter: 0, Intermediate: 1, Advanced: 2 };

function suitedStep(averageLevel: number): number {
  return averageLevel < 0.8 ? 0 : averageLevel < 1.6 ? 1 : 2;
}

export function teamBaseline(participants: Participant[], entryMaps: Record<ParticipantId, SkillMap | null>): TeamBaseline {
  const maps = participants.map((p) => entryMaps[p.id]).filter((map): map is SkillMap => Boolean(map));
  const levels = maps.flatMap((map) => Object.values(map).map((entry) => levelIndex(entry.level)));
  const averageLevel = levels.length ? levels.reduce((a, b) => a + b, 0) / levels.length : 0;
  return { mapped: maps.length, total: participants.length, averageLevel };
}

export function recommend(
  templates: HackathonTemplate[],
  participants: Participant[],
  entryMaps: Record<ParticipantId, SkillMap | null>,
  count = 3,
): Recommendation[] {
  const baseline = teamBaseline(participants, entryMaps);
  const mapped = participants.filter((p) => entryMaps[p.id]);
  if (!mapped.length) return [];
  const suited = suitedStep(baseline.averageLevel);

  const scored = templates.map((template) => {
    let gain = 0;
    let pairs = 0;
    for (const piece of template.pieces) {
      for (const person of mapped.filter((p) => p.roleId === piece.roleId)) {
        for (const fieldId of piece.fieldIds) {
          gain += GAP_WEIGHT[levelIndex(levelOf(entryMaps[person.id], fieldId))];
          pairs += 1;
        }
      }
    }
    const stretch = LEVEL_STEP[template.level] - suited;
    const distance = Math.abs(stretch);
    const match = pairs ? Math.round((gain / (pairs * 3)) * 100 * (1 - 0.15 * distance)) : 0;

    const gapFields = templateFocus(template)
      .main.map(({ field, roles }) => ({
        label: field.label,
        roles,
        weak: mapped.filter((p) => levelIndex(levelOf(entryMaps[p.id], field.id)) <= 1).length,
      }))
      .filter((gap) => gap.weak * 2 > mapped.length)
      .sort((a, b) => b.weak - a.weak || b.roles - a.roles)
      .slice(0, 3);

    return { template, match, gapFields, reason: reasonFor(template, gapFields, mapped.length, stretch) };
  });

  return scored.sort((a, b) => b.match - a.match).slice(0, count);
}

/** `stretch` is how many levels the template sits above (positive) or below (negative) the team. */
function reasonFor(template: HackathonTemplate, gaps: Recommendation["gapFields"], people: number, stretch: number): string {
  const level = template.level.toLowerCase();
  const fit =
    stretch === 0
      ? `Its ${level} level fits where the team starts.`
      : stretch > 0
        ? `Its ${level} level is a stretch for this team.`
        : `Its ${level} level may be easy for this team.`;
  if (!gaps.length) return `Builds on strengths more than gaps. ${fit}`;
  const [first] = gaps;
  return `${first.roles} roles practise "${first.label}", where ${first.weak} of ${people} people are still open or tried. ${fit}`;
}
