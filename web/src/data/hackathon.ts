import type { Cycle, Hackathon, RoleTask } from "@/domain/hackathon";
import type { FieldId } from "@/domain/skill-map";
import type { RoleId } from "@/domain/team";

type TaskSeed = [roleId: RoleId, title: string, brief: string, expectedResult: string, fieldIds: FieldId[]];

function tasks(cycleId: string, seeds: TaskSeed[]): RoleTask[] {
  return seeds.map(([roleId, title, brief, expectedResult, fieldIds]) => ({
    id: `${cycleId}-${roleId}`,
    cycleId,
    roleId,
    title,
    brief,
    expectedResult,
    fieldIds,
  }));
}

/**
 * The Mars Canteen as it runs today: the morning of the hackathon day
 * (features/hackathon/day-structure.ts), cycles 1 to 3, where the team works
 * together and each role takes a turn at the shared session. The titles,
 * minutes and learning units follow the day; each role task is that role's
 * part of the cycle's project slice (features/templates/slices.ts). Cycles 4
 * to 6 are built from the slices alone and have no seeded tasks yet.
 */
const CYCLES: Cycle[] = [
  {
    id: "cycle-1",
    title: "Talking to Claude",
    minutes: 60,
    learningUnit: {
      title: "Talking to Claude",
      summary: "Claude works like a capable new colleague who knows nothing about your situation. The result depends on the context, the goal and the format you give it.",
      keyPoints: [
        "Give context: the situation and who the result is for.",
        "State the goal: what a good result looks like.",
        "Ask for a format: length, structure, audience.",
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
      ["product-owner", "Draft the problem brief", "Brief Claude on the colony, then draft the one-page brief: who eats, what is scarce and what good service means, with three measurable goals for launch day.", "One-page brief with three goals", ["context", "draft"]],
      ["developer", "Describe what the system must track", "Brief Claude on the colony and draft the part of the brief that says what the canteen system must track: colonists, dishes, orders and pickup slots.", "Brief section on what the system tracks", ["context", "draft"]],
      ["designer", "Describe good service at lunch", "Brief Claude with two example colonists at lunch, one wearing gloves, and draft the part of the brief that says what good service feels like.", "Brief section on good service with two example colonists", ["context", "examples"]],
      ["qa", "Name what breaks at lunch rush", "Brief Claude on 120 colonists ordering within ten minutes and add the top risks to the brief.", "Ranked risk list for the brief", ["context", "analyse"]],
      ["analyst", "Size what is scarce", "Brief Claude with the colony roster and shift plan, and estimate daily demand per dish against the stock on board.", "Demand table with assumptions", ["context", "analyse"]],
    ]),
  },
  {
    id: "cycle-2",
    title: "Checking Claude's output",
    minutes: 60,
    learningUnit: {
      title: "Checking Claude's output",
      summary: "A first draft is now nearly free. Your value moves to judging it: what is wrong, what is missing, and what to ask for next.",
      keyPoints: [
        "Spot errors in claims, numbers and logic.",
        "Ask for sources and the assumptions behind an answer.",
        "Challenge the answer: ask Claude to argue against it.",
      ],
      quiz: {
        question: "Claude gives you a demand forecast with confident numbers. What comes first?",
        options: ["Paste it into the architecture map.", "Ask which assumptions the numbers rest on and check them.", "Ask for a longer version."],
        correctIndex: 1,
      },
    },
    tasks: tasks("cycle-2", [
      ["product-owner", "Challenge the architecture map", "Have Claude draft the architecture map from the brief: menu, ordering, stock and nutrition check. Challenge what it left out and ask for a second version.", "Second version of the architecture map with what changed", ["iterate", "verify"]],
      ["developer", "Review how the parts connect", "Have Claude propose how ordering, stock and the nutrition check exchange data, then review it for the lunch-rush risks.", "Reviewed connections with your review notes", ["iterate", "verify"]],
      ["designer", "Walk a colonist through the map", "Ask Claude to walk a colonist wearing gloves through the map from menu to pickup, then fix the steps that fail.", "Map with the colonist's path marked and fixed", ["iterate", "verify"]],
      ["qa", "Turn the risks into checks", "Have Claude draft one check per top-five risk against the map, then remove the checks that test nothing.", "Checks for the top five risks", ["draft", "verify"]],
      ["analyst", "Challenge the numbers in the map", "Ask Claude to attack the demand estimate behind the stock part of the map, then correct the weakest assumption.", "Revised estimate with what changed", ["verify", "iterate"]],
    ]),
  },
  {
    id: "cycle-3",
    title: "Splitting the work",
    minutes: 60,
    learningUnit: {
      title: "Splitting the work",
      summary: "The team gets faster when every part has an owner, a done definition and an approver, so each result can be picked up without a meeting in between.",
      keyPoints: [
        "Decide what to give Claude and what to keep.",
        "Agree who approves each part.",
        "Write a done definition for every part.",
      ],
      quiz: {
        question: "What makes a part of the work ready to hand to one person and their Claude?",
        options: ["A short call to explain it.", "A done definition and a named approver.", "A summary slide."],
        correctIndex: 1,
      },
    },
    tasks: tasks("cycle-3", [
      ["product-owner", "Define your part: the user stories", "Write the done definition for the user stories for ordering and pickup, name the approver, and hand the map's open questions to the teammates who own them.", "User stories part with a done definition and an approver", ["handover", "split"]],
      ["developer", "Define your part: the stock logic", "Take the architecture map and have Claude turn the stock part into a done definition you can check in a loop: inputs, outputs and one test.", "Stock logic part with a done definition and an approver", ["handover", "loops"]],
      ["designer", "Define your part: the ordering screen", "Use the product owner's top user story to write the done definition for the ordering screen, and plan how you will iterate on it with Claude.", "Ordering screen part with a done definition and an approver", ["handover", "loops"]],
      ["qa", "Own the integration", "Check every part against the architecture map, make sure each has a done definition and an approver, and list the dependencies between the parts.", "Integration part with the dependency list", ["handover", "split"]],
      ["analyst", "Define your part: costs and the supply budget", "Reuse the revised demand estimate to write the done definition for ration costs and the supply budget, and name the approver.", "Costs and budget part with a done definition and an approver", ["handover", "reuse"]],
    ]),
  },
];

/** The platform's challenge: deliberately fun, and not from the team's backlog. */
export const HACKATHON: Hackathon = {
  id: "mars-canteen",
  challenge: {
    title: "The Mars Canteen",
    pitch: "The first Mars colony opens in 90 days and 120 colonists need lunch. Your team designs the canteen service: the menu, the ordering app, the stock and the ration plan.",
    goal: "One clickable flow from an order to stock dropping and the ration plan adjusting, shown in the demo.",
  },
  cycles: CYCLES,
};
