import { fieldById } from "@/data/fields";
import { HACKATHON } from "@/data/hackathon";
import { runOf, type HackathonState } from "@/domain/hackathon";
import type { FieldId } from "@/domain/skill-map";
import type { Participant } from "@/domain/team";
import s from "./skill-map.module.css";

/** The role task of each cycle for one role, numbered from 1. */
export function routeFor(participant: Participant) {
  return HACKATHON.cycles.map((cycle, i) => ({
    n: i + 1,
    cycle,
    task: cycle.tasks.find((t) => t.roleId === participant.roleId),
  }));
}

/** For each field, the number of the first cycle whose role task trains it. */
export function cycleOfField(route: ReturnType<typeof routeFor>): Record<FieldId, number> {
  const result: Record<FieldId, number> = {};
  for (const step of route) {
    for (const id of step.task?.fieldIds ?? []) result[id] ??= step.n;
  }
  return result;
}

type StepState = "done" | "now" | "in-progress" | "coming-up";

const STEP_TAG: Record<StepState, { label: string; tag: string; row: string }> = {
  done: { label: "handed in", tag: s.tagDone, row: s.isDone },
  now: { label: "now", tag: s.tagNow, row: s.isNow },
  "in-progress": { label: "in progress", tag: "", row: "" },
  "coming-up": { label: "coming up", tag: "", row: "" },
};

/**
 * The participant's route through the hackathon: one role task per cycle, the
 * fields each task trains, and the challenge the team demos at the end.
 */
export function HackathonRoute({
  participant,
  roleLabel,
  hackathon,
  flash,
  onSelectField,
}: {
  participant: Participant;
  roleLabel?: string;
  hackathon: HackathonState;
  /** The step to highlight briefly after a jump from the detail panel. */
  flash: number | null;
  onSelectField: (id: FieldId) => void;
}) {
  return (
    <section aria-labelledby="route-h">
      <div className={s.sectionHead}>
        <div>
          <h2 id="route-h" className={s.h2}>
            Route through the hackathon
          </h2>
          <p>
            Each cycle has a short learning unit and one task for the {roleLabel}. The chips are the fields that task
            trains; a handed-in task adds evidence to exactly those fields.
          </p>
        </div>
      </div>
      <ol className={s.road}>
        {routeFor(participant).map(({ n, cycle, task }) => {
          const status = task ? runOf(hackathon, task.id, participant.id).status : "not-started";
          const state: StepState =
            status === "done" ? "done" : hackathon.currentCycleId === cycle.id ? "now" : status === "in-progress" ? "in-progress" : "coming-up";
          const tag = STEP_TAG[state];
          return (
            <li key={cycle.id} id={`route-step-${n}`} className={`${tag.row} ${flash === n ? s.flash : ""}`}>
              <span className={s.n} aria-hidden="true">
                {n}
              </span>
              <div className={s.stepBody}>
                <div className={s.stepTitle}>
                  <h3 className={s.h3}>{task?.title ?? cycle.title}</h3>
                  <span className={`${s.tag} ${tag.tag}`}>{tag.label}</span>
                  <span className="text-sm" style={{ color: "var(--muted)" }}>
                    Cycle {n}: {cycle.title} · {cycle.minutes} min
                  </span>
                </div>
                {task ? <p>{task.brief}</p> : null}
                {task ? (
                  <ul className={s.closes} aria-label="Fields this task trains">
                    {task.fieldIds.map((id) => (
                      <li key={id}>
                        <button type="button" onClick={() => onSelectField(id)}>
                          {fieldById(id)?.label}
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>
            </li>
          );
        })}
      </ol>
      <div className={s.event}>
        <span className={s.eventN} aria-hidden="true">
          Demo
        </span>
        <div>
          <h3 className={s.h3}>{HACKATHON.challenge.title}</h3>
          <p className="m-0" style={{ color: "var(--muted)" }}>
            {HACKATHON.challenge.goal}
          </p>
        </div>
      </div>
    </section>
  );
}
