import { DAY_BLOCKS, PROJECT_STEP_LABELS, type DayCycle } from "./day-structure";

/**
 * The whole day as a route of waypoints. Cycles the team has passed are
 * checked in moss, the team's current cycle is the orange waypoint, and the
 * cycles still ahead are dashed. Kickoff, lunch and demo are stops on the way,
 * not buttons. The cycle the viewer is looking at carries the underline.
 */
export function DayRoute({
  viewing,
  teamCycleId,
  onSelect,
}: {
  viewing: DayCycle;
  teamCycleId: string;
  onSelect: (id: string) => void;
}) {
  const teamNumber = DAY_BLOCKS.find((block) => block.kind === "cycle" && block.id === teamCycleId);
  const current = teamNumber && teamNumber.kind === "cycle" ? teamNumber.number : 1;

  return (
    <nav aria-label="The hackathon day" className="rounded-lg border border-line-strong bg-surface-raised px-3 py-2 shadow-float">
      <ol className="flex flex-wrap items-center gap-y-1">
        {DAY_BLOCKS.map((block, i) => (
          <li key={block.kind === "cycle" ? block.id : block.kind} className="flex items-center">
            {i > 0 ? (
              <span
                aria-hidden="true"
                className={`mx-0.5 w-3 border-t-2 ${block.kind === "cycle" && block.number <= current ? "border-solid border-level-strong" : "border-dashed border-control"}`}
              />
            ) : null}
            {block.kind === "cycle" ? (
              <Waypoint
                cycle={block}
                state={block.number < current ? "done" : block.number === current ? "now" : "next"}
                viewing={block.id === viewing.id}
                onSelect={onSelect}
              />
            ) : (
              <span className="flex flex-col px-1.5 py-1 text-[13px] leading-[18px] text-ink-muted">
                <span className="font-mono text-[11px]">{block.start}</span>
                {block.title}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

const MARK = {
  done: "bg-level-strong text-on-level-strong",
  now: "bg-signal text-on-signal",
  next: "border-[1.5px] border-dashed border-control text-ink-muted",
} as const;

function Waypoint({
  cycle,
  state,
  viewing,
  onSelect,
}: {
  cycle: DayCycle;
  state: keyof typeof MARK;
  viewing: boolean;
  onSelect: (id: string) => void;
}) {
  const stateText = state === "done" ? "done" : state === "now" ? "the team is here" : "coming up";
  return (
    <button
      type="button"
      aria-pressed={viewing}
      onClick={() => onSelect(cycle.id)}
      className={`flex items-center gap-2 rounded-full py-1 pr-3 pl-1 text-left text-[13px] leading-[18px] ${
        state === "now" ? "bg-signal-soft text-ink" : "text-ink hover:bg-surface-sunken"
      } ${viewing ? "font-semibold shadow-[inset_0_-2px_0_var(--ink)]" : ""}`}
    >
      <span aria-hidden="true" className={`grid size-6 flex-none place-items-center rounded-full font-mono text-xs font-semibold ${MARK[state]}`}>
        {state === "done" ? (
          <svg viewBox="0 0 16 16" width={14} height={14} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
            <path d="M3.5 8.5l3 3 6-7" />
          </svg>
        ) : (
          cycle.number
        )}
      </span>
      <span className="flex flex-col">
        <span className="font-mono text-[11px] text-ink-muted">
          {cycle.start} · {cycle.mode === "together" ? "team" : "roles"}
        </span>
        {PROJECT_STEP_LABELS[cycle.step]}
      </span>
      <span className="sr-only">
        , cycle {cycle.number}, {stateText}
      </span>
    </button>
  );
}
