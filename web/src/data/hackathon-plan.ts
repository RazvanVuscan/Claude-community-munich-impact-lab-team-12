import { createHackathonPlan, type HackathonPlan } from "@/domain/hackathon-plan";
import { HACKATHON } from "./hackathon";
import { HACKATHON_DAY } from "./hackathon-day";
import { ACTIVE_TEMPLATE_ID, TEMPLATES, templateById } from "./templates";

/**
 * The demo team's hackathon plan: the fixed day filled with the template it
 * plays, with the seeded role tasks of cycles 1 to 3 in place. Every screen
 * that shows cycles or role tasks reads this one plan.
 */
export const HACKATHON_PLAN: HackathonPlan = createHackathonPlan(
  HACKATHON_DAY,
  templateById(ACTIVE_TEMPLATE_ID) ?? TEMPLATES[0],
  HACKATHON,
);
