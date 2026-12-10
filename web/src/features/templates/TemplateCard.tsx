import { Card } from "@/components/ui";
import { roleById } from "@/data/team";
import { DayTimeline } from "./DayTimeline";
import { isFocus, type TemplateFocus } from "./learning-areas";
import type { Difficulty, HackathonTemplate } from "./types";

const DIFFICULTY_COLOURS: Record<Difficulty, string> = {
  Starter: "bg-teal-100 text-teal-800",
  Intermediate: "bg-amber-100 text-amber-800",
  Advanced: "bg-rose-100 text-rose-800",
};

/** One template on the menu: the scenario, what it trains and the work per role. */
export function TemplateCard({ template, focus, active }: { template: HackathonTemplate; focus: TemplateFocus; active: boolean }) {
  // The bars show how the template's practice splits across the four areas.
  const allTouches = focus.areas.reduce((sum, area) => sum + area.touches, 0) || 1;

  return (
    <Card className={`flex h-full flex-col ${active ? "border-indigo-300 ring-1 ring-indigo-200" : ""}`}>
      <div className="flex flex-wrap items-center gap-2 text-xs font-medium">
        <span className={`rounded-full px-2.5 py-0.5 ${DIFFICULTY_COLOURS[template.difficulty]}`}>{template.difficulty}</span>
        <span className="text-stone-500">
          Full day, {template.cycles} cycles, 09:00 to 17:00
        </span>
        {active ? <span className="ml-auto rounded-full bg-indigo-600 px-2.5 py-0.5 text-white">Playing today</span> : null}
      </div>
      <h2 className="mt-2 text-lg font-semibold">{template.title}</h2>
      <p className="mt-1 text-sm text-stone-600">{template.pitch}</p>

      <h3 className="mt-4 text-xs font-semibold uppercase tracking-wide text-stone-500">What it trains</h3>
      <p className="mt-1 text-xs text-stone-500">Highlighted: focus fields, practised by two or more roles.</p>
      <ul className="mt-2 space-y-2">
        {focus.areas.map(({ area, touches, fields }) => (
          <li key={area.id} className="text-sm">
            <div className="flex items-center gap-2">
              <span className={`w-52 shrink-0 ${touches ? "text-stone-800" : "text-stone-400"}`}>{area.label}</span>
              <span className="h-1.5 flex-1 rounded-full bg-stone-100" aria-hidden>
                <span className="block h-full rounded-full bg-indigo-500" style={{ width: `${(touches / allTouches) * 100}%` }} />
              </span>
            </div>
            {fields.length ? (
              <div className="mt-1 flex flex-wrap gap-1">
                {fields.map(({ field, roles }) => (
                  <span
                    key={field.id}
                    title={`${field.description} Practised by ${roles} ${roles === 1 ? "role" : "roles"}.`}
                    className={`rounded-md px-2 py-0.5 text-xs ${isFocus(roles) ? "bg-indigo-50 font-medium text-indigo-800" : "bg-stone-50 text-stone-500"}`}
                  >
                    {field.label}
                  </span>
                ))}
              </div>
            ) : null}
          </li>
        ))}
      </ul>

      <dl className="mt-4 space-y-1 text-sm">
        <div>
          <dt className="inline font-medium">Demo at the end: </dt>
          <dd className="inline text-stone-600">{template.demo}</dd>
        </div>
        <div>
          <dt className="inline font-medium">Best for: </dt>
          <dd className="inline text-stone-600">{template.bestFor}</dd>
        </div>
      </dl>

      <details className="mt-4 text-sm">
        <summary className="cursor-pointer font-medium text-indigo-700">Day plan: every cycle&apos;s learning unit and project slice</summary>
        <DayTimeline slices={template.slices} />
      </details>

      <details className="mt-3 text-sm">
        <summary className="cursor-pointer font-medium text-indigo-700">Work per role</summary>
        <ul className="mt-2 space-y-1.5">
          {template.pieces.map((piece) => (
            <li key={piece.roleId}>
              <span className="font-medium">{roleById(piece.roleId)?.label ?? piece.roleId}: </span>
              <span className="text-stone-600">{piece.work}</span>
            </li>
          ))}
        </ul>
      </details>
    </Card>
  );
}
