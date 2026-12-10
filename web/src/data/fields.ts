import type { AreaId, Field, FieldId, SkillArea } from "@/domain/skill-map";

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

export const FIELDS: Field[] = [
  { id: "context", areaId: "briefing", label: "Give context and a goal", short: "Context\nand goal", description: "Briefs Claude with the situation, the audience and what a good result looks like.", quickWin: "Before the next request, write three lines: the situation, who reads the result, what good looks like." },
  { id: "examples", areaId: "briefing", label: "Use examples and constraints", short: "Examples &\nconstraints", description: "Steers the result with examples, formats and limits instead of hoping for the best.", quickWin: "Paste one past result you liked and ask Claude to match its format and length." },
  { id: "iterate", areaId: "briefing", label: "Refine a draft through feedback", short: "Refine by\nfeedback", description: "Improves a first draft in several turns with specific feedback.", quickWin: "Give the next draft two rounds of specific feedback before you edit it yourself." },
  { id: "draft", areaId: "role-work", label: "Draft a work result of your role", short: "Draft role\nwork", description: "Produces a real work product of the own role together with Claude.", quickWin: "Draft one real work result of your role with Claude, from the first line to handed in." },
  { id: "analyse", areaId: "role-work", label: "Analyse documents or data", short: "Analyse\ndocs & data", description: "Uses Claude to read, compare and size material that would take hours by hand.", quickWin: "Give Claude one document or export you would otherwise read by hand and ask for the three main findings." },
  { id: "verify", areaId: "role-work", label: "Check Claude's output before using it", short: "Check the\noutput", description: "Reviews claims, numbers and code, and catches what is wrong.", quickWin: "Check three claims or numbers in Claude's next answer against the source." },
  { id: "handover", areaId: "team", label: "Hand work over through shared artifacts", short: "Hand over\nartifacts", description: "Passes results to teammates in a form they and Claude can build on.", quickWin: "Hand your next result to a teammate as a file Claude can read, not as a summary." },
  { id: "split", areaId: "team", label: "Split a task between people and Claude", short: "Split\nthe work", description: "Decides which part a person does, which part Claude does, and who reviews.", quickWin: "For one task, write down which part you do, which part Claude does and who reviews." },
  { id: "loops", areaId: "team", label: "Work in short loops", short: "Short\nloops", description: "Plans, drafts and reviews in loops of hours where the team used to plan in weeks.", quickWin: "Plan, draft and review one small piece of work within a single afternoon." },
  { id: "reuse", areaId: "scaling", label: "Turn a good prompt into a reusable one", short: "Reusable\nprompts", description: "Saves what worked so that the team can repeat it.", quickWin: "Save the prompt that worked best this week where the team can find it." },
  { id: "daily", areaId: "scaling", label: "Use Claude in everyday tools", short: "Everyday\ntools", description: "Reaches for Claude in the tools of the daily job, not only in a chat window.", quickWin: "Use Claude inside a tool you already open every day, for one week." },
  { id: "multistep", areaId: "scaling", label: "Let Claude carry a multi-step task", short: "Multi-step\ntasks", description: "Hands Claude a task with several steps and checks the result at the end.", quickWin: "Give Claude a task with three steps and check only the end result." },
];

export function fieldById(id: FieldId) {
  return FIELDS.find((c) => c.id === id);
}

export function fieldsInArea(areaId: AreaId) {
  return FIELDS.filter((c) => c.areaId === areaId);
}
