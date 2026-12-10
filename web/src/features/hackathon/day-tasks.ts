import type { RoleTask } from "@/domain/hackathon";
import type { FieldId } from "@/domain/skill-map";
import type { RoleId } from "@/domain/team";
import type { HackathonTemplate } from "@/features/templates/types";
import { SLICE_ROLE_OF, type DayCycle } from "./day-structure";

/** Fields each cycle trains, apart from cycle 4, which trains the role's own fields. */
const CYCLE_FIELDS: Record<number, FieldId[]> = {
  1: ["context", "draft"],
  2: ["verify", "iterate"],
  3: ["split", "handover"],
  5: ["iterate", "loops"],
  6: ["handover", "multistep"],
};

/**
 * The task one role works on in one cycle of the day, made from the
 * template's slices. Cycles 1 to 3 keep the task ids of the seeded hackathon
 * ("cycle-1-developer"), so the seeded work shows up there.
 */
export function dayTask(template: HackathonTemplate, cycle: DayCycle, roleId: RoleId): RoleTask {
  const slices = template.slices;
  const sliceRole = SLICE_ROLE_OF[roleId];
  const slice = slices.cycles[cycle.number - 1];
  const base = { id: `${cycle.id}-${roleId}`, cycleId: cycle.id, roleId };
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
