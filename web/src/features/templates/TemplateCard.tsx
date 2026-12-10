import { Card } from "@/components/ui";
import { DAY_CYCLES } from "@/data/hackathon-day";
import { roleById } from "@/data/team";
import { DayTimeline } from "./DayTimeline";
import { isFocus, type TemplateFocus } from "./learning-areas";
import type { Difficulty, HackathonTemplate } from "@/domain/template";

/** Difficulty reads as a trail grade, one to three marks plus the word, never as a traffic-light colour. */
const GRADE: Record<Difficulty, number> = { Starter: 1, Intermediate: 2, Advanced: 3 };

function Grade({ difficulty }: { difficulty: Difficulty }) {
  return (
    <span className="inline-flex items-center gap-1.5 font-semibold text-ink">
      <span aria-hidden="true" className="inline-flex gap-0.5">
        {[1, 2, 3].map((mark) => (
          <span
            key={mark}
            className={`size-0 border-x-[5px] border-b-[9px] border-x-transparent ${mark <= GRADE[difficulty] ? "border-b-ink" : "border-b-line-strong"}`}
          />
        ))}
      </span>
      {difficulty}
    </span>
  );
}

/** One template on the menu: the scenario, what it trains and the work per role. */
export function TemplateCard({ template, focus, active }: { template: HackathonTemplate; focus: TemplateFocus; active: boolean }) {
  // The bars show how the template's practice splits across the four areas.
  const allTouches = focus.areas.reduce((sum, area) => sum + area.touches, 0) || 1;

  return (
    <Card className={`h-full ${active ? "border-2 !border-signal" : ""}`}>
      <div className="flex flex-wrap items-center gap-2 text-xs font-medium">
        <Grade difficulty={template.difficulty} />
        <span className="font-mono text-ink-muted">
          Full day, {DAY_CYCLES.length} cycles, 09:00 to 17:00
        </span>
        {active ? <span className="ml-auto rounded-full bg-signal px-2 py-0.5 font-semibold text-on-signal">Playing today</span> : null}
      </div>
      <h2 className="mt-2 text-xl font-semibold tracking-[-0.01em]">{template.title}</h2>
      <p className="mt-1 text-sm text-ink-muted">{template.pitch}</p>

      <h3 className="coord mt-4">What it trains</h3>
      <p className="mt-1 text-xs text-ink-muted">Highlighted: focus fields, practised by two or more roles.</p>
      <ul className="mt-2 space-y-2">
        {focus.areas.map(({ area, touches, fields }) => (
          <li key={area.id} className="text-sm">
            <div className="flex items-center gap-2">
              <span className={`w-52 shrink-0 ${touches ? "text-ink" : "text-ink-muted"}`}>{area.label}</span>
              <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-sunken" aria-hidden>
                <span className="block h-full rounded-full bg-ink" style={{ width: `${(touches / allTouches) * 100}%` }} />
              </span>
            </div>
            {fields.length ? (
              <div className="mt-1 flex flex-wrap gap-1">
                {fields.map(({ field, roles }) => (
                  <span
                    key={field.id}
                    title={`${field.description} Practised by ${roles} ${roles === 1 ? "role" : "roles"}.`}
                    className={`rounded-md px-2 py-0.5 text-xs ${isFocus(roles) ? "font-semibold text-ink ring-[1.5px] ring-inset ring-ink" : "text-ink-muted ring-1 ring-inset ring-line-strong"}`}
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
          <dd className="inline text-ink-muted">{template.demo}</dd>
        </div>
        <div>
          <dt className="inline font-medium">Best for: </dt>
          <dd className="inline text-ink-muted">{template.bestFor}</dd>
        </div>
      </dl>

      <details className="mt-4 text-sm">
        <summary className="cursor-pointer font-semibold text-fjord">Day plan: every cycle&apos;s learning unit and project slice</summary>
        <DayTimeline slices={template.slices} />
      </details>

      <details className="mt-3 text-sm">
        <summary className="cursor-pointer font-semibold text-fjord">Work per role</summary>
        <ul className="mt-2 space-y-1.5">
          {template.pieces.map((piece) => (
            <li key={piece.roleId}>
              <span className="font-medium">{roleById(piece.roleId)?.label ?? piece.roleId}: </span>
              <span className="text-ink-muted">{piece.work}</span>
            </li>
          ))}
        </ul>
      </details>
    </Card>
  );
}
