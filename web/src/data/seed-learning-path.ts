import type { LearningPathState, PracticeTask, SprintChallenge } from "@/domain/learning-path";
import { TEAM } from "./team";
import type { DemoPreset } from "./presets";

/** What the team said it is working on in its current sprint. */
const SPRINT_CHALLENGES: SprintChallenge[] = [
  { id: "sc-booking", text: "Move the carrier booking flow to the new pricing API" },
  { id: "sc-onboarding", text: "Cut the drop-off in onboarding for new shippers" },
  { id: "sc-release", text: "Prepare the Q1 release notes and the customer announcement" },
];

type TaskSeed = [title: string, description: string, capabilityId: string, sprintChallengeId: string];

/** Practice tasks per role, each built around one sprint challenge. */
const TASKS_BY_ROLE: Record<string, TaskSeed[]> = {
  "product-owner": [
    ["Draft the booking stories with Claude", "Brief Claude with the pricing API notes and draft the user stories for the booking flow. Review the acceptance criteria yourself.", "cap-examples", "sc-booking"],
    ["Split the onboarding work", "Decide with the team which onboarding tasks a person does, which Claude drafts, and who reviews each one.", "cap-split", "sc-onboarding"],
    ["Plan the release in one-day loops", "Replace the two-week plan for the release notes with three one-day loops and run the first one.", "cap-loops", "sc-release"],
    ["Save your story brief for the team", "Turn the brief that worked for the booking stories into a reusable prompt the team can use.", "cap-reuse", "sc-booking"],
  ],
  developer: [
    ["Migrate one endpoint with Claude", "Let Claude carry the migration of one booking endpoint to the pricing API, then review the diff.", "cap-multistep", "sc-booking"],
    ["Hand the API change to QA", "Hand over the changed endpoint together with the brief that produced it, so QA can derive tests.", "cap-handover", "sc-booking"],
    ["Share your review checklist", "Turn your review prompts into a reusable checklist for the team.", "cap-reuse", "sc-release"],
  ],
  designer: [
    ["Analyse the onboarding recordings", "Use Claude to cluster the notes from ten onboarding sessions and name the three biggest drop-off causes.", "cap-analyse", "sc-onboarding"],
    ["Iterate the first-run screen", "Refine the first-run screen with Claude in at least three rounds of specific feedback.", "cap-iterate", "sc-onboarding"],
    ["Agree who reviews the flow", "Split the onboarding redesign between you, Claude and one reviewer before you start.", "cap-split", "sc-onboarding"],
  ],
  qa: [
    ["Give Claude examples of good tests", "Brief Claude with two of your best test cases and have it write the booking tests in that style.", "cap-examples", "sc-booking"],
    ["Run the release check in a short loop", "Check the release notes against the changes in half a day instead of at the end of the sprint.", "cap-loops", "sc-release"],
    ["Refine the risk list through feedback", "Take Claude's risk list for the pricing API through three rounds of feedback.", "cap-iterate", "sc-booking"],
  ],
  analyst: [
    ["Size the onboarding drop-off", "Have Claude analyse the funnel export and check the two numbers the team will quote.", "cap-verify", "sc-onboarding"],
    ["Split the pricing analysis", "Decide which part of the pricing comparison you do, which Claude does, and who checks it.", "cap-split", "sc-booking"],
    ["Run the weekly report in short loops", "Draft the weekly report with Claude on Monday and review it with the team the same day.", "cap-loops", "sc-release"],
  ],
};

const FEEDBACK = "You gave Claude the material and a clear picture of the result, which is why the first draft was usable. Next time, state who reviews the result before you start, because the review was the slow part.";

function tasksFor(participantId: string, roleId: string): PracticeTask[] {
  return (TASKS_BY_ROLE[roleId] ?? []).map(([title, description, capabilityId, sprintChallengeId], i) => {
    const done = i === 0;
    return {
      id: `${participantId}-practice-${i + 1}`,
      week: i + 1,
      title,
      description,
      capabilityId,
      sprintChallengeId,
      status: done ? "done" : i === 1 ? "in-progress" : "todo",
      submission: done ? "Done on Tuesday. I pasted the notes, asked for a draft and reworked it twice before sharing it." : null,
      feedback: done ? FEEDBACK : null,
    };
  });
}

/** "start": the path does not exist yet. "after": week two of the path. */
export function seedLearningPath(preset: DemoPreset): LearningPathState {
  const byParticipant: Record<string, PracticeTask[]> = {};
  for (const participant of TEAM.participants) {
    byParticipant[participant.id] = preset === "after" ? tasksFor(participant.id, participant.roleId) : [];
  }
  return { lengthWeeks: 12, sprintChallenges: preset === "after" ? SPRINT_CHALLENGES : [], byParticipant };
}
