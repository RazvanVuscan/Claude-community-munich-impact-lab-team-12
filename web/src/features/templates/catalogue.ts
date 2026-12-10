import { HACKATHON } from "@/data/hackathon";
import type { Hackathon } from "@/domain/hackathon";
import type { FieldId } from "@/domain/skill-map";
import type { RoleId } from "@/domain/team";
import { DAY_BLOCKS } from "@/features/hackathon/day-structure";
import { TEMPLATE_SLICES } from "./slices";
import type { HackathonTemplate, RolePiece } from "./types";

/** Every template runs the same day: six cycles from kickoff to retro. */
const DAY_CYCLE_COUNT = DAY_BLOCKS.filter((block) => block.kind === "cycle").length;
const DAY_MINUTES = 8 * 60;

/**
 * The challenge the demo team plays today, read from the hackathon data so
 * the catalogue cannot drift from what runs. Each role's piece is its role
 * tasks across the cycles, and its fields are every field those tasks target.
 * Only the difficulty and "best for" are editorial, since the hackathon data
 * has no such notion.
 */
function fromHackathon(hackathon: Hackathon): Omit<HackathonTemplate, "slices"> {
  const byRole = new Map<RoleId, { titles: string[]; fieldIds: Set<FieldId> }>();
  for (const task of hackathon.cycles.flatMap((cycle) => cycle.tasks)) {
    const piece = byRole.get(task.roleId) ?? { titles: [], fieldIds: new Set<FieldId>() };
    piece.titles.push(task.title);
    task.fieldIds.forEach((id) => piece.fieldIds.add(id));
    byRole.set(task.roleId, piece);
  }
  const pieces: RolePiece[] = [...byRole].map(([roleId, piece]) => ({
    roleId,
    work: piece.titles.map((title, i) => (i ? title[0].toLowerCase() + title.slice(1) : title)).join(", then "),
    fieldIds: [...piece.fieldIds],
  }));
  return {
    id: hackathon.id,
    title: hackathon.challenge.title,
    pitch: hackathon.challenge.pitch,
    demo: hackathon.challenge.goal,
    difficulty: "Starter",
    cycles: hackathon.cycles.length,
    minutes: hackathon.cycles.reduce((sum, cycle) => sum + cycle.minutes, 0),
    bestFor: "A first hackathon: every cycle teaches one habit, from briefing to handing over.",
    pieces,
  };
}

type PieceSeed = [roleId: RoleId, work: string, fieldIds: FieldId[]];

function pieces(seeds: PieceSeed[]): RolePiece[] {
  return seeds.map(([roleId, work, fieldIds]) => ({ roleId, work, fieldIds }));
}

/** The other challenges on offer. Seeded for the prototype; nothing here is real customer work. */
const MORE_TEMPLATES: Omit<HackathonTemplate, "slices">[] = [
  {
    id: "dragon-insurance",
    title: "Dragon Insurance Co.",
    pitch: "Dragons are back, and so are the claims: scorched barns, missing sheep, one melted bridge. Your team launches the first insurance policy for dragon owners, priced from ten years of messy claim records.",
    demo: "A priced policy and a claim form, defended against the board's toughest questions.",
    difficulty: "Intermediate",
    cycles: 3,
    minutes: 95,
    bestFor: "Teams that already brief Claude well and now need to trust its numbers less.",
    pieces: pieces([
      ["product-owner", "Define the policy and what it will never cover", ["context", "draft"]],
      ["developer", "Build the premium calculator and test it against real claims", ["draft", "verify"]],
      ["designer", "Design a claim form a panicking farmer can fill in", ["examples", "iterate"]],
      ["qa", "Find the claims the calculator gets wrong", ["verify", "analyse"]],
      ["analyst", "Clean the claim records and price the risk per dragon size", ["analyse", "verify"]],
    ]),
  },
  {
    id: "time-travel-agency",
    title: "Time-Travel Travel Agency",
    pitch: "Tourist trips to 1850 open next season. Every role works on a different leg of the journey, and nothing works unless the legs connect.",
    demo: "A bookable trip from first click to safe return, shown end to end in the demo.",
    difficulty: "Advanced",
    cycles: 4,
    minutes: 120,
    bestFor: "Teams that work well alone and need to practise handing over and planning in hours.",
    pieces: pieces([
      ["product-owner", "Split the trip into pieces for people and Claude, and set the review order", ["split", "loops"]],
      ["developer", "Build the booking step on top of the designer's handed-over flow", ["handover", "multistep"]],
      ["designer", "Hand over a booking flow the developer and Claude can build on directly", ["handover", "draft"]],
      ["qa", "Run a release check every loop and stop the trip that strands a tourist", ["loops", "verify"]],
      ["analyst", "Forecast demand per century and hand the numbers to pricing", ["analyse", "handover"]],
    ]),
  },
  {
    id: "robot-pet-rescue",
    title: "Robot Pet Rescue Desk",
    pitch: "Ten thousand robot dogs got a bad update overnight and now bark in Morse code. Your team runs the support desk that gets them home safely.",
    demo: "A working support playbook with reusable prompts, tried on twenty real-looking tickets.",
    difficulty: "Intermediate",
    cycles: 3,
    minutes: 90,
    bestFor: "Teams ready to make Claude part of daily work, not a one-off chat.",
    pieces: pieces([
      ["product-owner", "Turn the best support answers into a shared prompt library", ["reuse", "daily"]],
      ["developer", "Let Claude triage the ticket queue in several steps and check the end result", ["multistep", "verify"]],
      ["designer", "Write the help-centre page with Claude inside the team's usual tools", ["daily", "iterate"]],
      ["qa", "Test the reusable prompts on tricky tickets and fix the ones that fail", ["reuse", "verify"]],
      ["analyst", "Cluster the tickets and find the three causes behind most of them", ["analyse", "multistep"]],
    ]),
  },
  {
    id: "haunted-hotel",
    title: "The Haunted Hotel Relaunch",
    pitch: "A grand hotel has 400 one-star reviews, most of them about a ghost in room 13. The owners want to relaunch it in six weeks, ghost included.",
    demo: "A relaunch plan and the first marketing page, based on what guests actually wrote.",
    difficulty: "Starter",
    cycles: 3,
    minutes: 85,
    bestFor: "A gentle start for teams new to Claude, with lots of material to analyse.",
    pieces: pieces([
      ["product-owner", "Brief Claude on the hotel and write the relaunch vision", ["context", "draft"]],
      ["developer", "Prototype a booking page with a 'ghost-free room' filter", ["examples", "draft"]],
      ["designer", "Draft the new guest journey from the review themes", ["context", "iterate"]],
      ["qa", "Check every claim on the marketing page against the reviews", ["verify", "examples"]],
      ["analyst", "Sort 400 reviews into themes and size each one", ["analyse", "context"]],
    ]),
  },
  {
    id: "zero-gravity-festival",
    title: "Zero-Gravity Music Festival",
    pitch: "A space station hosts a three-day music festival for 2,000 fans. Your team plans it in loops of an hour, with Claude carrying the long chores.",
    demo: "A festival plan, a running order and a safety briefing, each reviewed by another role.",
    difficulty: "Advanced",
    cycles: 4,
    minutes: 120,
    bestFor: "Teams that want to rethink how they plan: hour-long loops instead of two-week sprints.",
    pieces: pieces([
      ["product-owner", "Plan the festival in hour-long loops and re-plan after each review", ["loops", "split"]],
      ["developer", "Let Claude build the stage schedule end to end and check its clashes", ["multistep", "verify"]],
      ["designer", "Design the floating stage map and hand it to the safety check", ["draft", "handover"]],
      ["qa", "Review the safety briefing that another role drafted with Claude", ["verify", "handover"]],
      ["analyst", "Turn ticket sales into a reusable forecast the team reruns every loop", ["reuse", "analyse"]],
    ]),
  },
];

/** Every template on offer, the one the demo team plays first. */
export const TEMPLATES: HackathonTemplate[] = [fromHackathon(HACKATHON), ...MORE_TEMPLATES].map((template) => ({
  ...template,
  cycles: DAY_CYCLE_COUNT,
  minutes: DAY_MINUTES,
  demo: TEMPLATE_SLICES[template.id].demo,
  slices: TEMPLATE_SLICES[template.id],
}));

/** One template by id. */
export function templateById(id: string): HackathonTemplate | undefined {
  return TEMPLATES.find((template) => template.id === id);
}

/** The template the demo team is playing. */
export const ACTIVE_TEMPLATE_ID = HACKATHON.id;
