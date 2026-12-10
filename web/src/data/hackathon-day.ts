import type { DayBlock, DayCycle, DayLearningUnit, HackathonDay, ProjectStep, SliceRole } from "@/domain/hackathon-day";
import type { RoleId } from "@/domain/team";

/**
 * The hackathon day, the same for every template: kickoff, three cycles
 * together, lunch, two fan-out cycles, one cycle together again, then demo
 * and look back. The learning units are fixed; each template only brings its
 * project slices (data/template-slices.ts). What a role does in a cycle is
 * answered by the hackathon plan (data/hackathon-plan.ts).
 */

export const SLICE_ROLES: { id: SliceRole; label: string }[] = [
  { id: "product", label: "Product" },
  { id: "design", label: "Design" },
  { id: "development", label: "Development" },
  { id: "business", label: "Business" },
  { id: "lead", label: "Lead" },
];

/**
 * Which real job role takes which slice. The QA engineer is the lead: they
 * own the integration and the done definitions the slices are checked against.
 */
export const SLICE_ROLE_OF: Record<RoleId, SliceRole> = {
  "product-owner": "product",
  designer: "design",
  developer: "development",
  analyst: "business",
  qa: "lead",
};

export const PROJECT_STEP_LABELS: Record<ProjectStep, string> = {
  define: "Define",
  map: "Map",
  slice: "Slice",
  build: "Build",
  "stress-test": "Stress-test",
  integrate: "Integrate",
};

const TOGETHER = "One shared Claude session on the big screen, with a rotating driver.";
const FAN_OUT = "Each person works alone with their own Claude.";

export const DAY_CYCLES: DayCycle[] = [
  {
    number: 1, id: "cycle-1", start: "09:30", phase: 1, phaseLabel: "Phase 1, Together", mode: "together", modeNote: TOGETHER,
    step: "define",
    unit: { title: "Talking to Claude", points: ["Give context: the situation and who the result is for.", "State the goal: what a good result looks like.", "Ask for a format: length, structure, audience."] },
    trains: ["context", "draft"],
    learn: 15, build: 35, close: 10, closeLabel: "Review", sync: false,
  },
  {
    number: 2, id: "cycle-2", start: "10:30", phase: 1, phaseLabel: "Phase 1, Together", mode: "together", modeNote: TOGETHER,
    step: "map",
    unit: { title: "Checking Claude's output", points: ["Spot errors in claims, numbers and logic.", "Ask for sources and the assumptions behind an answer.", "Challenge the answer: ask Claude to argue against it."] },
    trains: ["verify", "iterate"],
    learn: 15, build: 35, close: 10, closeLabel: "Review", sync: false,
  },
  {
    number: 3, id: "cycle-3", start: "11:30", phase: 1, phaseLabel: "Phase 1, Together", mode: "together", modeNote: TOGETHER,
    step: "slice",
    unit: { title: "Splitting the work", points: ["Decide what to give Claude and what to keep.", "Agree who approves each part.", "Write a done definition for every part."] },
    trains: ["split", "handover"],
    learn: 15, build: 35, close: 10, closeLabel: "Review",
    note: "Ends with one part per role, a done definition and an approver for each. The platform turns this into role tasks.",
    sync: false,
  },
  {
    number: 4, id: "cycle-4", start: "13:15", phase: 2, phaseLabel: "Phase 2, Fan-out", mode: "fan-out", modeNote: FAN_OUT,
    step: "build",
    unit: { title: "Your role's work with Claude", points: ["A short unit for your own role: user stories, mockups, code, numbers or integration."] },
    trains: "role-piece",
    learn: 10, build: 40, close: 10, closeLabel: "Sync", sync: true,
  },
  {
    number: 5, id: "cycle-5", start: "14:15", phase: 2, phaseLabel: "Phase 2, Fan-out", mode: "fan-out", modeNote: FAN_OUT,
    step: "stress-test",
    unit: { title: "Refine with feedback", points: ["Iterate on what you have instead of restarting.", "Give Claude specific feedback, one change at a time.", "Keep what works, name what must change."] },
    trains: ["iterate", "loops"],
    learn: 10, build: 40, close: 10, closeLabel: "Sync",
    note: "An outside disruption hits the project. Every role adapts its first version.",
    sync: true,
  },
  {
    number: 6, id: "cycle-6", start: "15:15", phase: 3, phaseLabel: "Phase 3, Together again", mode: "together", modeNote: TOGETHER,
    step: "integrate",
    unit: { title: "Using Claude to merge parts into one consistent result", points: ["Give Claude every part and the done definitions.", "Ask it to find contradictions and gaps between the parts.", "Decide together; Claude proposes, the approver signs off."] },
    trains: ["handover", "multistep"],
    learn: 10, build: 40, close: 10, closeLabel: "Dry run", sync: false,
  },
];

/** The cycle 4 learning unit for each role. */
export const ROLE_UNITS: Record<SliceRole, DayLearningUnit> = {
  product: { title: "User stories with Claude", points: ["Turn the brief into user stories with acceptance criteria.", "Ask Claude for the stories you forgot, then cut."] },
  design: { title: "Mockups with Claude", points: ["Describe the screen, the user and the constraint, then ask for a mockup.", "Iterate on layout and copy instead of starting over."] },
  development: { title: "Code with Claude", points: ["Ask for a small working piece first, then extend it.", "Read and run what Claude writes before you build on it."] },
  business: { title: "Numbers with Claude", points: ["Ask Claude to show every assumption behind a number.", "Check the maths on one row yourself."] },
  lead: { title: "Holding the parts together with Claude", points: ["Keep a running list of dependencies and decisions with Claude.", "Check each part against its done definition."] },
};

/** The sync after cycles 4 and 5. */
export const SYNC_CHECKLIST: string[] = [
  "Each person shows their result in one minute, naming one thing Claude did and one thing they did.",
  "Each person names one dependency on another role.",
  "The team decides what goes into the shared build and who approves it.",
  "The platform logs the decisions and turns open points into next-cycle role tasks.",
];

export const DAY_BLOCKS: DayBlock[] = [
  {
    kind: "kickoff", start: "09:00", minutes: 30, title: "Kickoff",
    items: ["The facilitator introduces the challenge.", "Shows each person's entry skill map.", "The team agrees one demo goal."],
  },
  ...DAY_CYCLES.slice(0, 3).map((cycle) => ({ kind: "cycle" as const, ...cycle })),
  { kind: "lunch", start: "12:30", minutes: 45, title: "Lunch", items: [] },
  ...DAY_CYCLES.slice(3).map((cycle) => ({ kind: "cycle" as const, ...cycle })),
  {
    kind: "demo", start: "16:15", minutes: 45, title: "Demo and look back",
    items: ["Five-minute demo.", "Quiz.", "After skill map.", "Looking back: what would change in our next sprint?", "The facilitator closes with the learning path."],
  },
];

/** The fixed day as the hackathon plan reads it. */
export const HACKATHON_DAY: HackathonDay = { cycles: DAY_CYCLES, sliceRoleOf: SLICE_ROLE_OF, roleUnits: ROLE_UNITS };
