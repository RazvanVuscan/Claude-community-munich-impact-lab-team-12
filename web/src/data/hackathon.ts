import type { Cycle, Hackathon, RoleTask } from "@/domain/hackathon";
import type { RoleId } from "@/domain/team";

type TaskSeed = [roleId: RoleId, title: string, brief: string, deliverable: string, capabilityIds: string[]];

function tasks(cycleId: string, seeds: TaskSeed[]): RoleTask[] {
  return seeds.map(([roleId, title, brief, deliverable, capabilityIds]) => ({
    id: `${cycleId}-${roleId}`,
    cycleId,
    roleId,
    title,
    brief,
    deliverable,
    capabilityIds,
  }));
}

const CYCLES: Cycle[] = [
  {
    id: "cycle-1",
    title: "Brief Claude like a colleague",
    minutes: 25,
    learningUnit: {
      title: "A good brief beats a clever prompt",
      summary: "Claude works like a capable new colleague who knows nothing about your situation. The result depends on the context, the goal and the audience you give it.",
      keyPoints: [
        "Say who the result is for and what it will be used for.",
        "Describe what a good result looks like before asking for it.",
        "Share the material you have instead of describing it from memory.",
      ],
      quiz: {
        question: "Which brief will give the most useful first draft?",
        options: [
          "Write a menu.",
          "Write a lunch menu for 120 colonists with a 20-minute break, three dishes a day, and only freeze-dried ingredients.",
          "You are the best chef in the world. Write a perfect menu.",
        ],
        correctIndex: 1,
      },
    },
    tasks: tasks("cycle-1", [
      ["product-owner", "Write the canteen vision", "Brief Claude to draft a one-page vision for the Mars canteen with three measurable goals for launch day.", "One-page vision with three goals", ["cap-context", "cap-draft"]],
      ["developer", "Sketch the ordering data model", "Brief Claude to propose the data model for the ordering app: colonists, dishes, orders and pickup slots.", "Data model with entities and relations", ["cap-context", "cap-draft"]],
      ["designer", "Draft the ordering flow", "Brief Claude to outline the ordering flow in five screens for a colonist wearing gloves.", "Five-screen flow with one line per screen", ["cap-context", "cap-examples"]],
      ["qa", "List what breaks at lunch rush", "Brief Claude to find the risks when 120 people order within ten minutes.", "Ranked risk list", ["cap-context", "cap-analyse"]],
      ["analyst", "Estimate demand per dish", "Brief Claude to estimate daily demand per dish from the colony roster and shift plan.", "Demand table with assumptions", ["cap-context", "cap-analyse"]],
    ]),
  },
  {
    id: "cycle-2",
    title: "Draft fast, review hard",
    minutes: 30,
    learningUnit: {
      title: "The draft takes minutes, so the review is your job",
      summary: "A first draft is now nearly free. Your value moves to judging it: what is wrong, what is missing, and what to ask for next.",
      keyPoints: [
        "Give specific feedback, the way you would to a colleague.",
        "Check numbers, claims and code yourself before you pass them on.",
        "Ask Claude to argue against its own draft.",
      ],
      quiz: {
        question: "Claude gives you a demand forecast with confident numbers. What comes first?",
        options: ["Paste it into the launch plan.", "Ask which assumptions the numbers rest on and check them.", "Ask for a longer version."],
        correctIndex: 1,
      },
    },
    tasks: tasks("cycle-2", [
      ["product-owner", "Turn the vision into a backlog", "Have Claude derive a prioritised backlog from your vision, then challenge the order.", "Backlog of ten items in priority order", ["cap-iterate", "cap-verify"]],
      ["developer", "Generate and review the order API", "Have Claude write the order endpoint, then review it for the lunch-rush risks.", "Reviewed endpoint with your review notes", ["cap-iterate", "cap-verify"]],
      ["designer", "Critique and improve the flow", "Ask Claude to critique the five screens against the glove constraint and improve them.", "Second version of the flow with changes marked", ["cap-iterate", "cap-verify"]],
      ["qa", "Write test cases from the risks", "Turn the top five risks into test cases and remove the ones that test nothing.", "Test cases for the top five risks", ["cap-draft", "cap-verify"]],
      ["analyst", "Challenge the demand estimate", "Ask Claude to attack its own estimate, then correct the weakest assumption.", "Revised estimate with what changed", ["cap-verify", "cap-iterate"]],
    ]),
  },
  {
    id: "cycle-3",
    title: "Build on each other's work",
    minutes: 30,
    learningUnit: {
      title: "Hand over artifacts, not summaries",
      summary: "The team gets faster when each result can be picked up directly by a teammate and by Claude, without a meeting in between.",
      keyPoints: [
        "Hand over the artifact itself, with the context it needs.",
        "Agree who reviews what before the work starts.",
        "Plan the next loop in hours, not in sprints.",
      ],
      quiz: {
        question: "What makes a handover easy to build on?",
        options: ["A short call to explain it.", "The artifact plus the brief that produced it.", "A summary slide."],
        correctIndex: 1,
      },
    },
    tasks: tasks("cycle-3", [
      ["product-owner", "Assemble the launch plan", "Combine the backlog, the flow, the test cases and the estimate into a launch plan for day one.", "Launch plan for the demo", ["cap-handover", "cap-split"]],
      ["developer", "Adapt the API to the flow", "Take the designer's second flow and adjust the endpoint to match it.", "Updated endpoint and a change note", ["cap-handover", "cap-loops"]],
      ["designer", "Design the demo screen", "Use the backlog's top item to design the one screen the team will demo.", "Demo screen description", ["cap-handover", "cap-loops"]],
      ["qa", "Run a release check", "Check the launch plan against your test cases and name what blocks the launch.", "Go or no-go with reasons", ["cap-handover", "cap-split"]],
      ["analyst", "Specify the launch dashboard", "Turn the revised estimate into the three numbers the colony watches on day one.", "Dashboard specification", ["cap-handover", "cap-reuse"]],
    ]),
  },
];

/** The platform's challenge: deliberately fun, and not from the team's backlog. */
export const HACKATHON: Hackathon = {
  id: "mars-canteen",
  challenge: {
    title: "The Mars Canteen",
    pitch: "The first Mars colony opens in 90 days and 120 colonists need lunch. Your team designs the canteen service: the menu, the ordering app and the launch plan.",
    goal: "A launch plan for day one that the team presents in a five-minute demo.",
  },
  cycles: CYCLES,
};
