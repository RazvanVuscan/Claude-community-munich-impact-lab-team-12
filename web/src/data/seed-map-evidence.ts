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

type EntrySeed = [level: number, note: string];

/**
 * What each participant said in the entry interview, per field in the order
 * of FIELDS. The number is an index into SKILL_LEVELS (0 open, 1 tried,
 * 2 solid, 3 strong); the note is the evidence behind that level, or for an
 * open field what the person does today instead.
 */
const ENTRY: Record<ParticipantId, EntrySeed[]> = {
  "p-mara": [
    [1, "Pasted a stakeholder email into Claude and asked for a reply. Added who the stakeholder is only after the first answer missed the tone."],
    [0, "Has not yet given Claude an example or a format to follow; rewrites the output by hand instead."],
    [2, "Described refining a release note with Claude over three rounds of feedback on tone and length last sprint."],
    [1, "Drafted one user story with Claude in November. The acceptance criteria needed a full rewrite."],
    [0, "Reads the customer feedback export by hand before each sprint review, about half a day each time."],
    [0, "Takes Claude's answers as they come. No habit yet of checking claims or numbers against the source."],
    [0, "Shares results as Slack summaries. Nobody has built on a Claude result from the product side yet."],
    [0, "Decides who does what in sprint planning; Claude has no place in that split yet."],
    [0, "Plans in two-week sprints; stories go from idea to review in about eight working days."],
    [0, "Starts every conversation with Claude from scratch."],
    [1, "Opened Claude in the browser next to Jira a few times. Not part of the daily routine."],
    [0, "Has never handed Claude a task with more than one step."],
  ],
  "p-jonas": [
    [2, "Briefs Claude with the ticket, the relevant files and the definition of done. Showed a refactoring brief from last week."],
    [1, "Gave Claude an existing test file once so the new tests would follow its style."],
    [2, "Works through code suggestions in several rounds and pushes back with failing test output."],
    [2, "About a third of the code in recent pull requests started as a Claude draft. Showed the PR for the invoice export."],
    [0, "Reads logs and incident reports by hand; has not tried Claude on them."],
    [1, "Runs the tests on Claude's code but merges without reading every line."],
    [0, "Hands over through pull requests; the reasoning behind a Claude draft stays in the chat."],
    [0, "Picks tasks alone; teammates do not know which parts Claude wrote."],
    [0, "Works in the team's sprint rhythm; code review waits a day on average."],
    [0, "Keeps no prompts. Retypes the same refactoring brief each time."],
    [3, "Uses Claude in the IDE every day and set it up for two colleagues in the backend team."],
    [1, "Let Claude run a dependency upgrade across one service and checked the diff at the end."],
  ],
  "p-aylin": [
    [0, "Has not used Claude for work yet. Tried a chatbot once for a birthday poem."],
    [0, "Collects references in Figma boards; has not shared them with an AI tool."],
    [0, "Iterates designs with the team in critique sessions, not with Claude."],
    [0, "Draws every flow and screen by hand in Figma."],
    [0, "Clusters interview notes on sticky notes, about two days per study."],
    [0, "Has no experience yet with what Claude gets wrong."],
    [0, "Hands designs over as Figma links with comments."],
    [0, "Has never split design work with an AI tool."],
    [0, "Works in two-week design sprints ahead of development."],
    [0, "Nothing to reuse yet."],
    [0, "Has the Claude app installed but never opened it at work."],
    [0, "Has never handed Claude a task."],
  ],
  "p-tomasz": [
    [1, "Asked Claude to explain an unfamiliar API once and gave it the endpoint list as context."],
    [0, "Writes test cases from scratch, without giving Claude examples of good ones."],
    [0, "Takes the first answer or drops it; has not refined one."],
    [0, "Writes test plans and bug reports by hand."],
    [1, "Pasted a failing CI log into Claude to find the first real error. It helped once."],
    [1, "Caught Claude inventing a configuration flag and now distrusts it. A good instinct without a method yet."],
    [0, "Reports bugs in Jira with screenshots; nothing goes through Claude."],
    [0, "Has never split a test task with Claude."],
    [0, "Runs the regression suite once per sprint, two days before release."],
    [0, "Nothing saved."],
    [0, "Does not use Claude in the test tools yet."],
    [0, "Has never handed Claude a task with several steps."],
  ],
  "p-sophie": [
    [1, "Describes the table and the question before asking Claude for SQL. Leaves out who reads the result."],
    [1, "Pasted a finished report once so Claude would match its layout."],
    [0, "Takes the query Claude writes and fixes it alone in the editor."],
    [1, "Let Claude draft the commentary for one monthly report."],
    [2, "Lets Claude summarise survey free text every month. Showed the 400-answer customer survey from October."],
    [1, "Re-runs Claude's SQL and compares the totals with the dashboard before using them."],
    [0, "Sends results as screenshots of charts; the query behind them stays on one laptop."],
    [0, "Does the whole analysis alone, from question to chart."],
    [0, "Delivers reports monthly; a new question takes about a week."],
    [0, "Keeps a text file of useful SQL, but no prompts."],
    [1, "Tried Claude inside the spreadsheet tool for one formula."],
    [0, "Has never let Claude run an analysis end to end."],
  ],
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
  FIELDS.forEach((field, i) => {
    const [level, note] = ENTRY[participantId][i];
    map[field.id] = { level: SKILL_LEVELS[level], basis: "interview", evidence: [evidence("interview", note)] };
  });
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
