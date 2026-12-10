import { Card } from "@/components/ui";
import { FIELDS, SKILL_AREAS } from "@/data/fields";
import type { TemplateFocus } from "./learning-areas";
import type { HackathonTemplate } from "./types";

/** Every template against every skill map field, so gaps and overlaps show at a glance. */
export function CoverageTable({ rows }: { rows: Array<{ template: HackathonTemplate; focus: TemplateFocus }> }) {
  const rolesFor = (focus: TemplateFocus, fieldId: string) =>
    focus.areas.flatMap((area) => area.fields).find((touch) => touch.field.id === fieldId)?.roles ?? 0;

  return (
    <Card title="Learning areas at a glance">
      <p className="mb-3 text-sm text-stone-500">How many roles practise each skill map field in each template. Two or more makes it a main learning area.</p>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="text-stone-500">
            <tr>
              <th className="py-2 pr-4 font-medium">Field</th>
              {rows.map(({ template }) => (
                <th key={template.id} className="px-2 py-2 text-center font-medium">
                  {template.title}
                </th>
              ))}
            </tr>
          </thead>
          {SKILL_AREAS.map((area) => (
            <tbody key={area.id}>
              <tr>
                <th colSpan={rows.length + 1} className="pt-3 pb-1 text-xs font-semibold uppercase tracking-wide text-stone-500">
                  {area.label}
                </th>
              </tr>
              {FIELDS.filter((field) => field.areaId === area.id).map((field) => (
                <tr key={field.id} className="border-t border-stone-100">
                  <td className="py-1.5 pr-4">{field.label}</td>
                  {rows.map(({ template, focus }) => {
                    const roles = rolesFor(focus, field.id);
                    const look = roles >= 2 ? "bg-indigo-600 text-white" : roles === 1 ? "bg-indigo-100 text-indigo-800" : "text-stone-300";
                    return (
                      <td key={template.id} className="px-2 py-1.5 text-center">
                        <span className={`inline-block min-w-7 rounded-full px-1.5 py-0.5 text-xs font-medium tabular-nums ${look}`}>{roles || "·"}</span>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          ))}
        </table>
      </div>
    </Card>
  );
}
