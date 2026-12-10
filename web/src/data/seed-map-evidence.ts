/**
 * How the seeded skill maps come about: the entry levels from the interview,
 * evidence from the role tasks handed in during the hackathon, and evidence
 * from finished practice tasks. In the demo data, each piece of evidence from
 * work shows its field one level above where it stood, except for the
 * level corrections listed below.
 */
import { EMPTY_PARTICIPANT_MAPS, SKILL_LEVELS, levelIndex, levelOf, type Evidence, type FieldId, type ParticipantMaps, type SkillLevel, type SkillMap } from "@/domain/skill-map";
import { withWorkEvidence } from "@/domain/skill-map-evidence";
import { allTasks } from "@/domain/hackathon";
import type { PracticeTask } from "@/domain/learning-path";
import type { Participant, ParticipantId } from "@/domain/team";
import { FIELDS } from "./fields";
import { DEMO_DATES } from "./demo-clock";
import { HACKATHON } from "./hackathon";

type EntrySeed = [level: SkillLevel, note: string];

/**
 * What each participant said in the entry interview, per field: the level and
 * the evidence behind it, or for an open field what the person does today
 * instead. Every field of FIELDS needs an entry.
 */
const ENTRY: Record<ParticipantId, Record<FieldId, EntrySeed>> = {
  "p-mara": {
    context: ["tried", "Pasted a stakeholder email into Claude and asked for a reply. Added who the stakeholder is only after the first answer missed the tone."],
    examples: ["open", "Has not yet given Claude an example or a format to follow; rewrites the output by hand instead."],
    iterate: ["solid", "Described refining a release note with Claude over three rounds of feedback on tone and length last sprint."],
    draft: ["tried", "Drafted one user story with Claude in November. The acceptance criteria needed a full rewrite."],
    analyse: ["open", "Reads the customer feedback export by hand before each sprint review, about half a day each time."],
    verify: ["open", "Takes Claude's answers as they come. No habit yet of checking claims or numbers against the source."],
    handover: ["open", "Shares results as Slack summaries. Nobody has built on a Claude result from the product side yet."],
    split: ["open", "Decides who does what in sprint planning; Claude has no place in that split yet."],
    loops: ["open", "Plans in two-week sprints; stories go from idea to review in about eight working days."],
    reuse: ["open", "Starts every conversation with Claude from scratch."],
    daily: ["tried", "Opened Claude in the browser next to Jira a few times. Not part of the daily routine."],
    multistep: ["open", "Has never handed Claude a task with more than one step."],
  },
  "p-jonas": {
    context: ["solid", "Briefs Claude with the ticket, the relevant files and the definition of done. Showed a refactoring brief from last week."],
    examples: ["tried", "Gave Claude an existing test file once so the new tests would follow its style."],
    iterate: ["solid", "Works through code suggestions in several rounds and pushes back with failing test output."],
    draft: ["solid", "About a third of the code in recent pull requests started as a Claude draft. Showed the PR for the invoice export."],
    analyse: ["open", "Reads logs and incident reports by hand; has not tried Claude on them."],
    verify: ["tried", "Runs the tests on Claude's code but merges without reading every line."],
    handover: ["open", "Hands over through pull requests; the reasoning behind a Claude draft stays in the chat."],
    split: ["open", "Picks tasks alone; teammates do not know which parts Claude wrote."],
    loops: ["open", "Works in the team's sprint rhythm; code review waits a day on average."],
    reuse: ["open", "Keeps no prompts. Retypes the same refactoring brief each time."],
    daily: ["strong", "Uses Claude in the IDE every day and set it up for two colleagues in the backend team."],
    multistep: ["tried", "Let Claude run a dependency upgrade across one service and checked the diff at the end."],
  },
  "p-aylin": {
    context: ["open", "Has not used Claude for work yet. Tried a chatbot once for a birthday poem."],
    examples: ["open", "Collects references in Figma boards; has not shared them with an AI tool."],
    iterate: ["open", "Iterates designs with the team in critique sessions, not with Claude."],
    draft: ["open", "Draws every flow and screen by hand in Figma."],
    analyse: ["open", "Clusters interview notes on sticky notes, about two days per study."],
    verify: ["open", "Has no experience yet with what Claude gets wrong."],
    handover: ["open", "Hands designs over as Figma links with comments."],
    split: ["open", "Has never split design work with an AI tool."],
    loops: ["open", "Works in two-week design sprints ahead of development."],
    reuse: ["open", "Nothing to reuse yet."],
    daily: ["open", "Has the Claude app installed but never opened it at work."],
    multistep: ["open", "Has never handed Claude a task."],
  },
  "p-tomasz": {
    context: ["tried", "Asked Claude to explain an unfamiliar API once and gave it the endpoint list as context."],
    examples: ["open", "Writes test cases from scratch, without giving Claude examples of good ones."],
    iterate: ["open", "Takes the first answer or drops it; has not refined one."],
    draft: ["open", "Writes test plans and bug reports by hand."],
    analyse: ["tried", "Pasted a failing CI log into Claude to find the first real error. It helped once."],
    verify: ["tried", "Caught Claude inventing a configuration flag and now distrusts it. A good instinct without a method yet."],
    handover: ["open", "Reports bugs in Jira with screenshots; nothing goes through Claude."],
    split: ["open", "Has never split a test task with Claude."],
    loops: ["open", "Runs the regression suite once per sprint, two days before release."],
    reuse: ["open", "Nothing saved."],
    daily: ["open", "Does not use Claude in the test tools yet."],
    multistep: ["open", "Has never handed Claude a task with several steps."],
  },
  "p-sophie": {
    context: ["tried", "Describes the table and the question before asking Claude for SQL. Leaves out who reads the result."],
    examples: ["tried", "Pasted a finished report once so Claude would match its layout."],
    iterate: ["open", "Takes the query Claude writes and fixes it alone in the editor."],
    draft: ["tried", "Let Claude draft the commentary for one monthly report."],
    analyse: ["solid", "Lets Claude summarise survey free text every month. Showed the 400-answer customer survey from October."],
    verify: ["tried", "Re-runs Claude's SQL and compares the totals with the dashboard before using them."],
    handover: ["open", "Sends results as screenshots of charts; the query behind them stays on one laptop."],
    split: ["open", "Does the whole analysis alone, from question to chart."],
    loops: ["open", "Delivers reports monthly; a new question takes about a week."],
    reuse: ["open", "Keeps a text file of useful SQL, but no prompts."],
    daily: ["tried", "Tried Claude inside the spreadsheet tool for one formula."],
    multistep: ["open", "Has never let Claude run an analysis end to end."],
  },
};

/**
 * Level corrections in the demo data: where a handed-in task showed less than
 * the participant described in the entry interview. Mara described a recent
 * example of refining a draft through feedback, which put the field at
 * "solid", but she handed in her cycle 2 backlog after a single round of
 * feedback, so the work points to "tried". This is the question the demo asks
 * her on the skill map.
 */
const SEEDED_CORRECTIONS: Array<{ participantId: ParticipantId; taskId: string; fieldId: FieldId; to: SkillLevel }> = [
  { participantId: "p-mara", taskId: "cycle-2-product-owner", fieldId: "iterate", to: "tried" },
];

function evidence(source: Evidence["source"], text: string): Evidence {
  return { source, text, at: DEMO_DATES[source] };
}

/**
 * The baseline from the entry interview. Every field rests on the interview,
 * so the first evidence from work can correct it; open fields keep the note on
 * what the person does today.
 */
export function entryMap(participantId: ParticipantId): SkillMap {
  const map: SkillMap = {};
  for (const field of FIELDS) {
    const seed = ENTRY[participantId][field.id];
    if (!seed) throw new Error(`No entry interview seed for ${participantId}, field ${field.id}`);
    const [level, note] = seed;
    map[field.id] = { level, basis: "interview", evidence: [evidence("interview", note)] };
  }
  return map;
}

function oneLevelUp(level: SkillLevel): SkillLevel {
  return SKILL_LEVELS[Math.min(levelIndex(level) + 1, SKILL_LEVELS.length - 1)];
}

/**
 * The maps at the end of the hackathon. Every role task the participant handed
 * in adds evidence to exactly the fields that task targets, so the map never
 * claims more than the tasks show.
 */
export function seededMapsAfterHackathon(participant: Participant): ParticipantMaps {
  const entry = entryMap(participant.id);
  let maps: ParticipantMaps = { ...EMPTY_PARTICIPANT_MAPS, entry, current: entry };
  const tasks = allTasks(HACKATHON).filter((task) => task.roleId === participant.roleId);
  for (const task of tasks) {
    for (const fieldId of task.fieldIds) {
      const handedIn = evidence("hackathon", `Handed in "${task.title}" in the hackathon: ${task.expectedResult.toLowerCase()}.`);
      const correction = SEEDED_CORRECTIONS.find((c) => c.participantId === participant.id && c.taskId === task.id && c.fieldId === fieldId);
      maps = withWorkEvidence(maps, fieldId, handedIn, correction?.to ?? oneLevelUp(levelOf(maps.current, fieldId)));
    }
  }
  return maps;
}

/** Adds evidence from every finished practice task to the field it targets. */
export function withPracticeEvidence(maps: ParticipantMaps, tasks: PracticeTask[]): ParticipantMaps {
  let result = maps;
  for (const task of tasks.filter((t) => t.status === "done")) {
    const finished = evidence("practice", `Finished the practice task "${task.title}".`);
    result = withWorkEvidence(result, task.fieldId, finished, oneLevelUp(levelOf(result.current, task.fieldId)));
  }
  return result;
}
