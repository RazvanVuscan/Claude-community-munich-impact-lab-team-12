import type { TemplateSlices } from "@/features/hackathon/day-structure";

/**
 * The project slice of every cycle, per template. The day and its learning
 * units are fixed (features/hackathon/day-structure.ts); every template runs
 * the same pattern: define, map, slice, build, stress-test, integrate.
 */
export const TEMPLATE_SLICES: Record<string, TemplateSlices> = {
  "mars-canteen": {
    cycles: [
      { work: "Define the problem: who eats, what is scarce, what good service means.", output: "A one-page brief" },
      { work: "Map the architecture: menu, ordering, stock and nutrition check, and how they connect. Claude drafts, the team challenges it.", output: "An architecture map the team agrees on" },
      { work: "Slice the canteen into one part per role, with a done definition and an approver for each.", output: "Five role parts with done definitions and approvers" },
      { work: "Build the first version of your part.", output: "User stories, an ordering mockup, a working stock calculation and a cost model" },
      { work: "The supply ship is 3 weeks late. Adapt your part to the shortage.", output: "Every part updated for the late ship" },
      { work: "Merge the parts into one clickable flow and prepare the demo.", output: "One clickable flow from an order to stock dropping and the ration plan adjusting" },
    ],
    roleSplit: {
      product: "User stories for ordering and pickup",
      design: "The ordering screen",
      development: "The stock logic",
      business: "Ration costs and the supply budget",
      lead: "Integration of all parts into one flow",
    },
    firstVersions: {
      product: "User stories with acceptance criteria",
      design: "A mockup of the ordering screen",
      development: "A working stock calculation",
      business: "A cost model for rations and supply",
      lead: "An integration plan and the dependency list",
    },
    disruption: "The supply ship is 3 weeks late. Every role adapts: fewer dishes, rationed stock, a tighter budget.",
    demo: "One clickable flow from an order to stock dropping and the ration plan adjusting.",
  },
  "haunted-hotel": {
    cycles: [
      { work: "Define the problem: why bookings dropped, the target guest, and the ghost as a selling point.", output: "A positioning statement" },
      { work: "Map the guest journey: discovery, booking, stay and review, and where the ghosts appear.", output: "A guest journey map" },
      { work: "Slice the relaunch into one part per role, with a done definition and an approver for each.", output: "Five role parts with done definitions and approvers" },
      { work: "Build the first version of your part.", output: "Packages, a landing page, a booking prototype and a price sheet" },
      { work: "Claude role-plays three test guests: a skeptic, a ghost fan and a family. Fix what they disliked.", output: "Every part revised after the test guests" },
      { work: "Merge the parts into one launch pitch and prepare the demo.", output: "A launch pitch from landing page to booking to the first guest review" },
    ],
    roleSplit: {
      product: "The booking offer",
      design: "The landing page and the brand",
      development: "The room-booking prototype",
      business: "Pricing and the launch budget",
      lead: "The story that ties the relaunch together",
    },
    firstVersions: {
      product: "Three packages",
      design: "A landing page",
      development: "A booking prototype",
      business: "A price sheet",
      lead: "The launch story in five beats",
    },
    disruption: "Claude role-plays three test guests (a skeptic, a ghost fan and a family). Each role fixes what they disliked.",
    demo: "A launch pitch from the landing page to a booking to the first guest review.",
  },
  "dragon-insurance": {
    cycles: [
      { work: "Define the problem: who owns dragons, what they damage, what a fair policy covers and excludes.", output: "A one-page policy brief" },
      { work: "Map the claim flow: incident, claim form, assessment, payout, and where the risk data feeds the price. Claude drafts, the team challenges it.", output: "A claim and pricing flow map" },
      { work: "Slice the policy launch into one part per role, with a done definition and an approver for each.", output: "Five role parts with done definitions and approvers" },
      { work: "Build the first version of your part.", output: "Policy terms, a claim form mockup, a premium calculator and a risk table" },
      { work: "A fire-breathing season doubles the claims overnight. Adapt your part.", output: "Every part updated for the claim surge" },
      { work: "Merge the parts into one quote-to-claim flow and prepare the demo.", output: "A quote for a dragon owner, a filed claim and the payout, defended in front of the board" },
    ],
    roleSplit: {
      product: "Policy terms: what is covered and what never is",
      design: "The claim form for a panicking farmer",
      development: "The premium calculator",
      business: "Risk pricing per dragon size from the claim records",
      lead: "Integration and the board's toughest questions",
    },
    firstVersions: {
      product: "Policy terms with three exclusions",
      design: "A claim form mockup",
      development: "A premium calculator that runs on sample claims",
      business: "A risk table per dragon size",
      lead: "The list of board questions and who answers each",
    },
    disruption: "A fire-breathing season doubles the claims overnight. Every role adapts: exclusions, form load, premiums and reserves.",
    demo: "A quote for a dragon owner, a filed claim and the payout, defended against the board's toughest questions.",
  },
  "time-travel-agency": {
    cycles: [
      { work: "Define the problem: who travels to 1850, what can go wrong, what a safe trip means.", output: "A one-page trip brief" },
      { work: "Map the journey: booking, briefing, departure, stay and return, and where each leg hands over. Claude drafts, the team challenges it.", output: "A journey map with the handovers marked" },
      { work: "Slice the trip into one part per role, with a done definition and an approver for each.", output: "Five role parts with done definitions and approvers" },
      { work: "Build the first version of your part.", output: "Trip packages, a booking flow mockup, a booking prototype and a demand forecast" },
      { work: "A paradox regulator bans every trip that meets a living ancestor. Adapt your part.", output: "Every part updated for the new rule" },
      { work: "Merge the legs into one bookable trip and prepare the demo.", output: "A bookable trip from first click to safe return" },
    ],
    roleSplit: {
      product: "Trip packages and the traveller rules",
      design: "The booking flow",
      development: "The booking step and the return check",
      business: "Demand per century and pricing",
      lead: "The handovers between the legs",
    },
    firstVersions: {
      product: "Three trip packages with traveller rules",
      design: "A booking flow mockup",
      development: "A booking prototype with a return check",
      business: "A demand forecast and a price list",
      lead: "A handover checklist for every leg",
    },
    disruption: "A paradox regulator bans every trip that meets a living ancestor. Every role adapts its leg.",
    demo: "A bookable trip from the first click to a safe return, shown end to end.",
  },
  "robot-pet-rescue": {
    cycles: [
      { work: "Define the problem: which owners call, what the bad update broke, what a rescued pet means.", output: "A one-page support brief" },
      { work: "Map the support desk: ticket intake, triage, fix, follow-up, and where Claude helps. Claude drafts, the team challenges it.", output: "A support desk map" },
      { work: "Slice the desk into one part per role, with a done definition and an approver for each.", output: "Five role parts with done definitions and approvers" },
      { work: "Build the first version of your part.", output: "A prompt library, a help-centre page, a triage script and a ticket analysis" },
      { work: "A second bad update makes the dogs meow. Adapt your part.", output: "Every part updated for the new fault" },
      { work: "Merge the parts into one support playbook and prepare the demo.", output: "A support playbook tried on twenty real-looking tickets" },
    ],
    roleSplit: {
      product: "The shared prompt library for support answers",
      design: "The help-centre page",
      development: "Ticket triage in several steps",
      business: "Ticket clusters and the cost per rescue",
      lead: "The playbook and its test on tricky tickets",
    },
    firstVersions: {
      product: "Five reusable support prompts",
      design: "A help-centre page draft",
      development: "A triage script that sorts the queue",
      business: "The three causes behind most tickets, with costs",
      lead: "A test set of twenty tickets and the playbook outline",
    },
    disruption: "A second bad update makes the dogs meow instead of barking. Every role adapts its part.",
    demo: "A support playbook with reusable prompts, tried live on twenty real-looking tickets.",
  },
  "zero-gravity-festival": {
    cycles: [
      { work: "Define the problem: who comes to a festival in orbit, what is risky, what a great show means.", output: "A one-page festival brief" },
      { work: "Map the festival: tickets, arrival, stages, safety and departure, and how they connect. Claude drafts, the team challenges it.", output: "A festival map" },
      { work: "Slice the festival into one part per role, with a done definition and an approver for each.", output: "Five role parts with done definitions and approvers" },
      { work: "Build the first version of your part.", output: "A line-up plan, a floating stage map, a schedule builder and a ticket forecast" },
      { work: "A solar storm closes the docking bay for six hours. Adapt your part.", output: "Every part updated for the storm" },
      { work: "Merge the parts into one festival plan and prepare the demo.", output: "A festival plan, a running order and a safety briefing, each reviewed by another role" },
    ],
    roleSplit: {
      product: "The line-up and the fan experience",
      design: "The floating stage map",
      development: "The stage schedule and its clash check",
      business: "Ticket forecast and the festival budget",
      lead: "The safety briefing and the running order",
    },
    firstVersions: {
      product: "A line-up plan for three days",
      design: "A floating stage map",
      development: "A schedule builder that flags clashes",
      business: "A ticket forecast and a budget",
      lead: "A draft safety briefing and running order",
    },
    disruption: "A solar storm closes the docking bay for six hours. Every role re-plans its part.",
    demo: "A festival plan, a running order and a safety briefing, each reviewed by another role.",
  },
};
