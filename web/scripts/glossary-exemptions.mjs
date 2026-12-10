/*
 * Exemptions for scripts/check-glossary.mjs. Keep each one narrow and say why.
 * A hit is a word from a GLOSSARY.md _Avoid_ line found in JSX "text", a
 * "string" literal or a declared "name" under web/src.
 */

/** Phrases blanked out before matching, like the glossary terms themselves. */
export const ALLOWED_PHRASES = [
  "in progress", // a work status (domain/work-status.ts), not skill growth
];

/*
 * ORDINARY: words the glossary avoids as names for one of its concepts, but that
 * the seeded challenge stories, role tasks and evidence use in their everyday
 * sense. They are still checked in declared names and in JSX text, where the
 * screens speak in product terms; string literals are skipped for them. Several
 * appear in GLOSSARY.md's own definitions ("a short review", "one short round",
 * "its current sprint").
 */
export const ORDINARY = {
  user: "user stories, the product's users, the chat role \"user\"",
  sprint: "the team's real sprints outside the hackathon",
  round: "rounds of feedback",
  review: "code review, guest reviews, the sync's short review",
  claim: "insurance claims in the dragon template, claims Claude makes",
  ticket: "support desk and festival tickets",
  story: "user stories, a launch story",
  integration: "integrating the role parts, an integration plan",
  assessment: "an insurance claim assessment",
  survey: "customer surveys in seeded evidence",
  onboarding: "the product's onboarding flow in a sprint challenge",
  dashboard: "a reporting dashboard in seeded evidence",
  meeting: "an ordinary meeting the work avoids",
  gap: "gaps between role parts",
};

/*
 * TECHNICAL: an avoided word that is also the established name of something
 * technical. `kinds` limits it to "text", "string" or "name"; `files` to path
 * prefixes under web/; `when` to pieces (identifiers split into words) it matches.
 */
export const TECHNICAL = [
  {
    word: "client",
    kinds: ["name"],
    files: ["src/server/"],
    why: "the Anthropic SDK client",
  },
  {
    word: "skill",
    kinds: ["name"],
    files: ["src/domain/skill-map.ts", "src/data/fields.ts"],
    when: /^skill (area|level)s?$/i,
    why: "SkillArea and SkillLevel are skill map types, not a synonym for field",
  },
  {
    word: "position",
    kinds: ["name"],
    files: ["src/features/hackathon/sync/RoleArrows.tsx"],
    why: "x/y coordinates of the arrows, not a role",
  },
  {
    word: "grade",
    kinds: ["name"],
    files: ["src/features/templates/TemplateCard.tsx"],
    why: "the trail-grade marks that draw a template's difficulty, not a level",
  },
];

/*
 * KNOWN: real violations found when the check was added. Exempted by file and
 * word so the check passes; other work owns these files. Remove each entry when
 * its TODO is done.
 */
export const KNOWN = [
  { file: "src/data/seed-entry-profiles.ts", word: "profile", todo: "rename EntryProfile/ENTRY_PROFILES (the entry map summary)" },
  { file: "src/features/skill-map/SkillMapScreen.tsx", word: "profile", todo: "rename the entry map summary variable" },
  { file: "src/features/skill-map/SkillMapScreen.tsx", word: "assessment", todo: "reword \"Claude's assessment\" in the footer" },
  { file: "src/features/templates/Shortlist.tsx", word: "score", todo: "say templates \"rank higher\", not \"score higher\"" },
  { file: "src/features/hackathon/day-structure.ts", word: "retro", todo: "rename \"Demo and retro\" or add the closing retrospective to GLOSSARY.md" },
];

/** JSX attributes whose values are never shown to a person. */
export const HIDDEN_ATTRIBUTES = new Set([
  "id", "key", "role", "type", "href", "src", "rel", "target", "name", "htmlFor", "style",
  "tone", "variant", "size", "kind", "as", "mode", "status", "level", "icon", "width", "height",
  "d", "viewBox", "fill", "stroke", "points", "transform", "strokeLinecap", "strokeLinejoin",
  "aria-hidden", "aria-controls", "aria-describedby", "aria-labelledby", "autoComplete",
  "inputMode", "method", "action",
]);
