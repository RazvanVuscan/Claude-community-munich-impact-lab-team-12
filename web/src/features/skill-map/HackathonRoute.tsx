import { fieldById } from "@/data/fields";
import { HACKATHON } from "@/data/hackathon";
import { HACKATHON_PLAN } from "@/data/hackathon-plan";
import { runOf, type HackathonState } from "@/domain/hackathon";
import { cycleMinutes } from "@/domain/hackathon-day";
import type { FieldId } from "@/domain/skill-map";
import type { Participant } from "@/domain/team";
import s from "./skill-map.module.css";

/** The participant's role task in every cycle of the day, numbered from 1. */
export function routeFor(participant: Participant) {
  return HACKATHON_PLAN.route(participant.roleId).map(({ cycle, task }) => ({ n: cycle.number, cycle, task }));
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
  const teamCycle = HACKATHON_PLAN.cycle(hackathon.currentCycleId);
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
          const status = runOf(hackathon, task.id, participant.id).status;
          const isNow = teamCycle.id === cycle.id;
          const state: StepState =
            status === "done" ? "done" : isNow ? "now" : status === "in-progress" ? "in-progress" : "coming-up";
          // The team's current cycle always says "now", and keeps "handed in" next to it once the task is in.
          const tags = isNow && state !== "now" ? [STEP_TAG.now, STEP_TAG[state]] : [STEP_TAG[state]];
          const row = isNow ? STEP_TAG.now.row : STEP_TAG[state].row;
          return (
            <li key={cycle.id} id={`route-step-${n}`} className={`${row} ${flash === n ? s.flash : ""}`}>
              <span className={s.n} aria-hidden="true">
                {n}
              </span>
              <div className={s.stepBody}>
                <div className={s.stepTitle}>
                  <h3 className={s.h3}>{task.title}</h3>
                  {tags.map((tag) => (
                    <span key={tag.label} className={`${s.tag} ${tag.tag}`}>
                      {tag.label}
                    </span>
                  ))}
                  <span className="text-sm" style={{ color: "var(--muted)" }}>
                    Cycle {n}: {HACKATHON_PLAN.learningUnit(cycle, participant.roleId).title} · {cycleMinutes(cycle)} min
                  </span>
                </div>
                <p>{task.brief}</p>
                <ul className={s.closes} aria-label="Fields this task trains">
                  {task.fieldIds.map((id) => (
                    <li key={id}>
                      <button type="button" onClick={() => onSelectField(id)}>
                        {fieldById(id)?.label}
                      </button>
                    </li>
                  ))}
                </ul>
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
