import { describe, expect, it } from "vitest";
import { allTasks } from "@/domain/hackathon";
import { createHackathonPlan } from "@/domain/hackathon-plan";
import { FIELDS } from "./fields";
import { HACKATHON } from "./hackathon";
import { HACKATHON_DAY, ROLE_UNITS } from "./hackathon-day";
import { HACKATHON_PLAN } from "./hackathon-plan";
import { TEAM } from "./team";
import { TEMPLATES } from "./templates";

const plan = HACKATHON_PLAN;
const roleIds = TEAM.roles.map((role) => role.id);

describe("the hackathon plan", () => {
  it("plays the seeded challenge with its seeded role tasks in place", () => {
    expect(plan.template.id).toBe(HACKATHON.id);
    for (const seeded of allTasks(HACKATHON)) {
      expect(plan.roleTask(plan.cycle(seeded.cycleId), seeded.roleId)).toBe(seeded);
    }
  });

  it("names every role task of the day by cycle and role, and pins the fields each one trains", () => {
    const tasks = plan.cycles.flatMap((cycle) => roleIds.map((roleId) => plan.roleTask(cycle, roleId)));
    for (const task of tasks) expect(task.id).toBe(`${task.cycleId}-${task.roleId}`);
    expect(Object.fromEntries(tasks.map((task) => [task.id, task.fieldIds.join(", ")]))).toMatchSnapshot();
  });

  it("gives every role a route across all six cycles, in order", () => {
    for (const roleId of roleIds) {
      const route = plan.route(roleId);
      expect(route.map((step) => step.cycle.id)).toEqual(["cycle-1", "cycle-2", "cycle-3", "cycle-4", "cycle-5", "cycle-6"]);
      for (const step of route) expect(step.task).toEqual(plan.roleTask(step.cycle, roleId));
    }
  });

  it("marks every field a cycle 4 to 6 role task trains with a cycle on the route", () => {
    for (const roleId of roleIds) {
      const first = plan.firstCyclePerField(roleId);
      for (const step of plan.route(roleId).filter((s) => s.cycle.number >= 4)) {
        for (const fieldId of step.task.fieldIds) {
          expect(first[fieldId], `${roleId} ${fieldId}`).toBeLessThanOrEqual(step.cycle.number);
        }
      }
      // Multistep is only trained in the last cycle, so it is badged there.
      expect(first.multistep).toBe(6);
    }
  });

  it("reads the team's current and next cycle, with unknown ids as the first cycle", () => {
    const [first, second] = plan.cycles;
    const last = plan.cycles[plan.cycles.length - 1];
    expect(plan.cycle("cycle-1")).toBe(first);
    expect(plan.cycle("cycle-6")).toBe(last);
    expect(plan.next(first)).toBe(second);
    expect(plan.next(last)).toBeNull();
    for (const unknown of ["cycle-7", "", null, undefined]) {
      expect(plan.cycle(unknown)).toBe(first);
      expect(plan.next(plan.cycle(unknown))).toBe(second);
    }
  });

  it("teaches each role its own unit in the build cycle and the shared unit otherwise", () => {
    const build = plan.cycle("cycle-4");
    expect(plan.learningUnit(build, "developer")).toBe(ROLE_UNITS.development);
    expect(plan.learningUnit(plan.cycle("cycle-5"), "developer")).toBe(plan.cycle("cycle-5").unit);
  });
});

describe("every template's plan", () => {
  const knownFields = new Set(FIELDS.map((field) => field.id));

  it.each(TEMPLATES.map((template) => [template.id, template] as const))("%s gives every role a task on known fields in every cycle", (_, template) => {
    const other = createHackathonPlan(HACKATHON_DAY, template, HACKATHON);
    for (const roleId of roleIds) {
      for (const { task } of other.route(roleId)) {
        expect(task.fieldIds.length).toBeGreaterThan(0);
        for (const id of task.fieldIds) expect(knownFields.has(id), id).toBe(true);
      }
    }
  });

  it("lays the seeded role tasks only over the challenge they belong to", () => {
    const other = createHackathonPlan(HACKATHON_DAY, TEMPLATES.find((t) => t.id !== HACKATHON.id)!, HACKATHON);
    const seeded = allTasks(HACKATHON)[0];
    expect(other.roleTask(other.cycle(seeded.cycleId), seeded.roleId)).not.toEqual(seeded);
  });
});
