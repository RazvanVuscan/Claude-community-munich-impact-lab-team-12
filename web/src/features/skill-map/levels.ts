import { SKILL_LEVELS, type SkillLevel } from "@/domain/skill-map";

/** How each level reads on the map, the same wording everywhere on the screen. */
export const LEVEL_TEXT: Record<SkillLevel, { label: string; note: string }> = {
  strong: { label: "strong", note: "does it routinely and reliably" },
  solid: { label: "solid", note: "in use, not yet exhausted" },
  tried: { label: "tried", note: "tried once or twice" },
  open: { label: "open (fog)", note: "never done in practice" },
};

/** "1 strong · 2 solid · 3 open" from highest to lowest, leaving out empty levels. */
export function levelSummary(levels: SkillLevel[]): string {
  const counts: Partial<Record<SkillLevel, number>> = {};
  for (const level of levels) counts[level] = (counts[level] ?? 0) + 1;
  return [...SKILL_LEVELS]
    .reverse()
    .filter((level) => counts[level])
    .map((level) => `${counts[level]} ${level}`)
    .join(" · ");
}

/**
 * True for a level still to learn: open or tried. The map's "To learn" filter
 * and the quick wins use it; solid and strong count as strengths.
 */
export function isToLearn(level: SkillLevel): boolean {
  return level === "open" || level === "tried";
}
