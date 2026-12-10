import { HACKATHON } from "@/data/hackathon";
import { allTasks, type RoleTask } from "@/domain/hackathon";
import type { FieldId } from "@/domain/skill-map";
import type { RoleId } from "@/domain/team";
import { ACTIVE_TEMPLATE_ID, TEMPLATES, templateById } from "@/features/templates/catalogue";
import type { HackathonTemplate } from "@/features/templates/types";
import { SLICE_ROLE_OF, type DayCycle } from "./day-structure";

/** The template the team plays today; its slices fill every cycle's role tasks. */
export const ACTIVE_TEMPLATE: HackathonTemplate = templateById(ACTIVE_TEMPLATE_ID) ?? TEMPLATES[0];

/** Fields each cycle trains, apart from cycle 4, which trains the role's own fields. */
const CYCLE_FIELDS: Record<number, FieldId[]> = {
  1: ["context", "draft"],
  2: ["verify", "iterate"],
  3: ["split", "handover"],
  5: ["iterate", "loops"],
  6: ["handover", "multistep"],
};

/**
 * The task one role works on in one cycle of the day. For the challenge the
 * seeded hackathon plays, a cycle with a seeded role task (cycles 1 to 3)
 * returns that task itself, so the screen, the seeded chats, the skill map
 * evidence and the skill map's route all name the same task and fields.
 * Every other cycle and template builds the task from the template's slices,
 * with the same id pattern ("cycle-4-developer").
 */
export function dayTask(template: HackathonTemplate, cycle: DayCycle, roleId: RoleId): RoleTask {
  const id = `${cycle.id}-${roleId}`;
  const seeded = template.id === HACKATHON.id ? allTasks(HACKATHON).find((task) => task.id === id) : undefined;
  if (seeded) return seeded;
  const slices = template.slices;
  const sliceRole = SLICE_ROLE_OF[roleId];
  const slice = slices.cycles[cycle.number - 1];
  const base = { id, cycleId: cycle.id, roleId };
  switch (cycle.number) {
    case 3:
      return {
        ...base,
        title: "Split the work",
        brief: `${slice.work} Your part: ${slices.roleSplit[sliceRole]}.`,
        expectedResult: `Your part "${slices.roleSplit[sliceRole]}" with a done definition and an approver`,
        fieldIds: CYCLE_FIELDS[3],
      };
    case 4:
      return {
        ...base,
        title: "Build your first version",
        brief: `Build the first version of your part, ${slices.roleSplit[sliceRole].toLowerCase()}, with your own Claude.`,
        expectedResult: slices.firstVersions[sliceRole],
        fieldIds: template.pieces.find((piece) => piece.roleId === roleId)?.fieldIds ?? ["draft"],
      };
    case 5:
      return {
        ...base,
        title: "Adapt to the disruption",
        brief: `${slices.disruption} Refine your first version (${slices.firstVersions[sliceRole].toLowerCase()}) instead of starting over.`,
        expectedResult: `${slices.firstVersions[sliceRole]}, adapted to the disruption`,
        fieldIds: CYCLE_FIELDS[5],
      };
    default:
      return { ...base, title: slice.output, brief: slice.work, expectedResult: slice.output, fieldIds: CYCLE_FIELDS[cycle.number] };
  }
}
