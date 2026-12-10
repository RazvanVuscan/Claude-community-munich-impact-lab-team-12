import type { SprintChallenge } from "@/domain/learning-path";
import type { FieldId } from "@/domain/skill-map";
import type { RoleId } from "@/domain/team";
import type { PracticeTaskProposal } from "@/domain/team-work";

/** What the team said it is working on in its current sprint. */
export const SPRINT_CHALLENGES: SprintChallenge[] = [
  { id: "sc-booking", text: "Move the carrier booking flow to the new pricing API" },
  { id: "sc-onboarding", text: "Cut the drop-off in onboarding for new shippers" },
  { id: "sc-release", text: "Prepare the Q1 release notes and the customer announcement" },
];

type TaskSeed = [title: string, description: string, fieldId: FieldId, sprintChallengeId: string];

/**
 * Practice tasks proposed per role, each built around one sprint challenge.
 * `buildLearningPath()` keeps only the tasks whose field is still "open" on the
 * participant's map after the hackathon, because the open fields are what the
 * learning path targets.
 */
const TASKS_BY_ROLE: Record<RoleId, TaskSeed[]> = {
  "product-owner": [
    ["Draft the booking stories with Claude", "Brief Claude with the pricing API notes and draft the user stories for the booking flow. Review the acceptance criteria yourself.", "examples", "sc-booking"],
    ["Sort the shipper feedback with Claude", "Have Claude cluster last month's shipper feedback on onboarding and pick the two themes worth a story.", "analyse", "sc-onboarding"],
    ["Plan the release in one-day loops", "Replace the two-week plan for the release notes with three one-day loops and run the first one.", "loops", "sc-release"],
    ["Save your story brief for the team", "Turn the brief that worked for the booking stories into a reusable prompt the team can use.", "reuse", "sc-booking"],
  ],
  developer: [
    ["Size the pricing API change", "Have Claude read the pricing API changelog and list every booking call it affects, then check three of them by hand.", "analyse", "sc-booking"],
    ["Split the endpoint migration", "Decide which endpoints you migrate, which ones Claude drafts, and who reviews each one.", "split", "sc-booking"],
    ["Share your review checklist", "Turn your review prompts into a reusable checklist for the team.", "reuse", "sc-release"],
  ],
  designer: [
    ["Analyse the onboarding recordings", "Use Claude to cluster the notes from ten onboarding sessions and name the three biggest drop-off causes.", "analyse", "sc-onboarding"],
    ["Draft the first-run copy with Claude", "Write the copy of the first-run screen together with Claude and try it on two colleagues.", "draft", "sc-onboarding"],
    ["Agree who reviews the flow", "Split the onboarding redesign between you, Claude and one reviewer before you start.", "split", "sc-onboarding"],
  ],
  qa: [
    ["Give Claude examples of good tests", "Brief Claude with two of your best test cases and have it write the booking tests in that style.", "examples", "sc-booking"],
    ["Run the release check in a short loop", "Check the release notes against the changes in half a day instead of at the end of the sprint.", "loops", "sc-release"],
    ["Refine the risk list through feedback", "Take Claude's risk list for the pricing API through three rounds of feedback.", "iterate", "sc-booking"],
  ],
  analyst: [
    ["Let Claude build the funnel report", "Hand Claude the funnel export and let it produce the whole drop-off report in one go, then check the result at the end.", "multistep", "sc-onboarding"],
    ["Split the pricing analysis", "Decide which part of the pricing comparison you do, which Claude does, and who checks it.", "split", "sc-booking"],
    ["Run the weekly report in short loops", "Draft the weekly report with Claude on Monday and review it with the team the same day.", "loops", "sc-release"],
  ],
};

/** The practice tasks proposed for a participant in this role, in the order their path takes them. */
export function practiceProposals(roleId: RoleId): PracticeTaskProposal[] {
  return TASKS_BY_ROLE[roleId].map(([title, description, fieldId, sprintChallengeId]) => ({ title, description, fieldId, sprintChallengeId }));
}

/**
 * What every participant submitted for the first task of their path, and
 * Claude's feedback on it. Submitting practice is not built yet, so the
 * replay writes both before it finishes the task.
 */
export const SEEDED_PRACTICE_SUBMISSION = {
  submission: "Done on Tuesday. I pasted the notes, asked for a draft and reworked it twice before sharing it.",
  feedback:
    "You gave Claude the material and a clear picture of the result, which is why the first draft was usable. Next time, state who reviews the result before you start, because the review was the slow part.",
};
