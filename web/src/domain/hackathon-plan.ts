import { allTasks, type Hackathon, type RoleTask } from "./hackathon";
import type { DayCycle, DayLearningUnit, HackathonDay } from "./hackathon-day";
import type { FieldId } from "./skill-map";
import type { HackathonTemplate } from "./template";
import type { RoleId } from "./team";

/** One cycle of a role's route through the day, with the role task it works on. */
export interface RouteStep {
  cycle: DayCycle;
  task: RoleTask;
}

/**
 * What one team does on the hackathon day: the fixed day, filled with the
 * project slices of the template it plays. Every screen that asks which cycle
 * the team is on, or what a role does in a cycle, asks this plan, so the
 * seeded role tasks and the cycles built from the slices look the same to
 * every caller.
 */
export interface HackathonPlan {
  /** The template the team plays. */
  readonly template: HackathonTemplate;
  /** The cycles of the day, in order. */
  readonly cycles: readonly DayCycle[];
  /**
   * The cycle with this id. An id the day does not know, or none at all, is
   * the first cycle: this is the one rule for unknown cycle ids.
   */
  cycle(id: string | null | undefined): DayCycle;
  /** The cycle after this one, or null after the last. */
  next(cycle: DayCycle): DayCycle | null;
  /** The role task one role works on in one cycle. */
  roleTask(cycle: DayCycle, roleId: RoleId): RoleTask;
  /** The learning unit one role gets in one cycle: its own in the build cycle, the shared one otherwise. */
  learningUnit(cycle: DayCycle, roleId: RoleId): DayLearningUnit;
  /** One role's route through the whole day: its role task in every cycle. */
  route(roleId: RoleId): RouteStep[];
  /** For each field, the number of the first cycle whose role task for this role trains it. */
  firstCycleTraining(roleId: RoleId): Partial<Record<FieldId, number>>;
}

/**
 * Builds the plan for one template. When the template is the challenge the
 * seeded hackathon plays, its seeded role tasks (cycles 1 to 3) are returned
 * as they are, so the screens, the seeded chats, the seeded skill map evidence
 * and a live hand-in all name the same task and fields. Every other role task
 * is built from the template's slices, with the same id pattern
 * ("cycle-4-developer").
 */
export function createHackathonPlan(day: HackathonDay, template: HackathonTemplate, seeded: Hackathon | null): HackathonPlan {
  const cycles = day.cycles;
  if (cycles.length !== template.slices.cycles.length) {
    throw new Error(`Template ${template.id} has ${template.slices.cycles.length} slices for a day of ${cycles.length} cycles`);
  }
  const seededTasks = new Map((seeded?.id === template.id ? allTasks(seeded) : []).map((task) => [task.id, task]));

  const cycle = (id: string | null | undefined) => cycles.find((c) => c.id === id) ?? cycles[0];
  const roleTask = (of: DayCycle, roleId: RoleId) => {
    const known = cycle(of.id);
    return seededTasks.get(taskId(known, roleId)) ?? builtTask(day, template, known, cycles.indexOf(known), roleId);
  };
  const route = (roleId: RoleId) => cycles.map((c) => ({ cycle: c, task: roleTask(c, roleId) }));

  return {
    template,
    cycles,
    cycle,
    next: (of) => cycles[cycles.indexOf(cycle(of.id)) + 1] ?? null,
    roleTask,
    learningUnit(of, roleId) {
      const known = cycle(of.id);
      return known.step === "build" ? day.roleUnits[day.sliceRoleOf[roleId]] : known.unit;
    },
    route,
    firstCycleTraining(roleId) {
      const first: Partial<Record<FieldId, number>> = {};
      for (const step of route(roleId)) {
        for (const id of step.task.fieldIds) first[id] ??= step.cycle.number;
      }
      return first;
    },
  };
}

function taskId(cycle: DayCycle, roleId: RoleId): string {
  return `${cycle.id}-${roleId}`;
}

/** A role task built from the template's slice for this cycle. */
function builtTask(day: HackathonDay, template: HackathonTemplate, cycle: DayCycle, index: number, roleId: RoleId): RoleTask {
  const slices = template.slices;
  const slice = slices.cycles[index];
  const part = slices.roleSplit[day.sliceRoleOf[roleId]];
  const firstVersion = slices.firstVersions[day.sliceRoleOf[roleId]];
  const fieldIds =
    cycle.trains === "role-piece" ? (template.pieces.find((piece) => piece.roleId === roleId)?.fieldIds ?? ["draft"]) : cycle.trains;
  const base = { id: taskId(cycle, roleId), cycleId: cycle.id, roleId };
  switch (cycle.step) {
    case "slice":
      return {
        ...base,
        title: "Split the work",
        brief: `${slice.work} Your part: ${part}.`,
        expectedResult: `Your part "${part}" with a done definition and an approver`,
        fieldIds,
      };
    case "build":
      return {
        ...base,
        title: "Build your first version",
        brief: `Build the first version of your part, ${part.toLowerCase()}, with your own Claude.`,
        expectedResult: firstVersion,
        fieldIds,
      };
    case "stress-test":
      return {
        ...base,
        title: "Adapt to the disruption",
        brief: `${slices.disruption} Refine your first version (${firstVersion.toLowerCase()}) instead of starting over.`,
        expectedResult: `${firstVersion}, adapted to the disruption`,
        fieldIds,
      };
    default:
      return { ...base, title: slice.output, brief: slice.work, expectedResult: slice.output, fieldIds };
  }
}
