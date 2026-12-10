import {
  DAY_BLOCKS,
  PROJECT_STEP_LABELS,
  ROLE_UNITS,
  SLICE_ROLES,
  SYNC_CHECKLIST,
  type DayCycle,
  type TemplateSlices,
} from "@/features/hackathon/day-structure";

/**
 * The fixed hackathon day with this template's project slice in every cycle:
 * kickoff, three cycles together, lunch, two fan-out cycles, one cycle
 * together again, then demo and retro.
 */
export function DayTimeline({ slices }: { slices: TemplateSlices }) {
  return (
    <ol className="mt-3 space-y-3 border-l-2 border-indigo-100 pl-4">
      {DAY_BLOCKS.map((block) =>
        block.kind === "cycle" ? (
          <CycleEntry key={block.id} cycle={block} slices={slices} />
        ) : (
          <li key={block.kind} className="relative">
            <Dot className="bg-stone-300" />
            <p className="text-xs text-stone-500">
              <span className="font-mono">{block.start}</span> · {block.minutes} min
            </p>
            <p className="font-medium">{block.title}</p>
            {block.kind === "demo" ? <p className="text-stone-600">Demo: {slices.demo}</p> : null}
            {block.items.length ? <p className="text-xs text-stone-500">{block.items.join(" ")}</p> : null}
          </li>
        ),
      )}
    </ol>
  );
}

function CycleEntry({ cycle, slices }: { cycle: DayCycle; slices: TemplateSlices }) {
  const slice = slices.cycles[cycle.number - 1];
  return (
    <li className="relative">
      <Dot className={cycle.mode === "together" ? "bg-indigo-500" : "bg-amber-500"} />
      <p className="text-xs text-stone-500">
        <span className="font-mono">{cycle.start}</span> · {cycle.phaseLabel} · {cycle.learn} min learn, {cycle.build} min build, {cycle.close} min{" "}
        {cycle.closeLabel.toLowerCase()}
      </p>
      <p className="font-medium">
        Cycle {cycle.number}: {PROJECT_STEP_LABELS[cycle.step]}
      </p>
      <p className="text-stone-600">
        <span className="text-xs font-semibold uppercase tracking-wide text-indigo-700">Learn </span>
        {cycle.number === 4 ? "One unit per role: " + SLICE_ROLES.map((r) => ROLE_UNITS[r.id].title).join(", ") : cycle.unit.title}
      </p>
      <p className="text-stone-600">
        <span className="text-xs font-semibold uppercase tracking-wide text-amber-700">Build </span>
        {slice.work} <span className="text-stone-500">Output: {slice.output}.</span>
      </p>
      {cycle.number === 3 ? <RoleList title="Role split" items={slices.roleSplit} /> : null}
      {cycle.number === 4 ? <RoleList title="First version per role" items={slices.firstVersions} /> : null}
      {cycle.number === 5 ? (
        <p className="mt-1 rounded-md bg-rose-50 px-2 py-1 text-rose-800">
          <span className="font-medium">Disruption: </span>
          {slices.disruption}
        </p>
      ) : null}
      {cycle.sync ? (
        <p className="mt-1 text-xs text-stone-500">Then the 10 min sync: {SYNC_CHECKLIST.length} steps, from one-minute show-and-tell to logged decisions.</p>
      ) : null}
    </li>
  );
}

function RoleList({ title, items }: { title: string; items: TemplateSlices["roleSplit"] }) {
  return (
    <div className="mt-1 rounded-md bg-stone-50 px-2 py-1">
      <p className="text-xs font-medium text-stone-500">{title}</p>
      <ul className="text-stone-700">
        {SLICE_ROLES.map((role) => (
          <li key={role.id}>
            <span className="font-medium">{role.label}: </span>
            {items[role.id]}
          </li>
        ))}
      </ul>
    </div>
  );
}

function Dot({ className }: { className: string }) {
  return <span aria-hidden className={`absolute -left-[1.4rem] top-1 h-3 w-3 rounded-full border-2 border-white ${className}`} />;
}
