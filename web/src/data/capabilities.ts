import type { Capability, SkillArea } from "@/domain/skill-map";

/**
 * The fields of the skill map. The detailed, role-based definition of the
 * AI-native way of working is an open point in the problem statement, so this
 * list is a working set for the prototype and not a settled model.
 */
export const SKILL_AREAS: SkillArea[] = [
  { id: "briefing", label: "Briefing Claude" },
  { id: "role-work", label: "Doing role work with Claude" },
  { id: "team", label: "Working as a team" },
  { id: "scaling", label: "Making it stick" },
];

export const CAPABILITIES: Capability[] = [
  { id: "cap-context", areaId: "briefing", label: "Give context and a goal", description: "Briefs Claude with the situation, the audience and what a good result looks like." },
  { id: "cap-examples", areaId: "briefing", label: "Use examples and constraints", description: "Steers the result with examples, formats and limits instead of hoping for the best." },
  { id: "cap-iterate", areaId: "briefing", label: "Refine a draft through feedback", description: "Improves a first draft in several turns with specific feedback." },
  { id: "cap-draft", areaId: "role-work", label: "Draft a role deliverable", description: "Produces a real work product of the own role together with Claude." },
  { id: "cap-analyse", areaId: "role-work", label: "Analyse documents or data", description: "Uses Claude to read, compare and size material that would take hours by hand." },
  { id: "cap-verify", areaId: "role-work", label: "Check Claude's output before using it", description: "Reviews claims, numbers and code, and catches what is wrong." },
  { id: "cap-handover", areaId: "team", label: "Hand work over through shared artifacts", description: "Passes results to teammates in a form they and Claude can build on." },
  { id: "cap-split", areaId: "team", label: "Split a task between people and Claude", description: "Decides which part a person does, which part Claude does, and who reviews." },
  { id: "cap-loops", areaId: "team", label: "Work in short loops", description: "Plans, drafts and reviews in loops of hours where the team used to plan in weeks." },
  { id: "cap-reuse", areaId: "scaling", label: "Turn a good prompt into a reusable one", description: "Saves what worked so that the team can repeat it." },
  { id: "cap-daily", areaId: "scaling", label: "Use Claude in everyday tools", description: "Reaches for Claude in the tools of the daily job, not only in a chat window." },
  { id: "cap-multistep", areaId: "scaling", label: "Let Claude carry a multi-step task", description: "Hands Claude a task with several steps and checks the result at the end." },
];

export function capabilityById(id: string) {
  return CAPABILITIES.find((c) => c.id === id);
}

export function capabilitiesInArea(areaId: string) {
  return CAPABILITIES.filter((c) => c.areaId === areaId);
}
