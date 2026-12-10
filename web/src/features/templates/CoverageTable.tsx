import { Card } from "@/components/ui";
import { FIELDS, SKILL_AREAS } from "@/data/fields";
import { isFocus, rolesPractising, type TemplateRow } from "./learning-areas";

/** Every template against every skill map field, so untrained fields and overlaps show at a glance. */
export function CoverageTable({ rows }: { rows: TemplateRow[] }) {
  return (
    <Card title="Learning areas at a glance">
      <p className="mb-3 text-sm text-ink-muted">How many roles practise each skill map field in each template. Two or more makes it a focus field of the template.</p>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="text-ink-muted">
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
                <th colSpan={rows.length + 1} className="coord pt-4 pb-1">
                  {area.label}
                </th>
              </tr>
              {FIELDS.filter((field) => field.areaId === area.id).map((field) => (
                <tr key={field.id} className="border-t border-line">
                  <td className="py-1.5 pr-4">{field.label}</td>
                  {rows.map(({ template, focus }) => {
                    const roles = rolesPractising(focus, field.id);
                    const colours = isFocus(roles) ? "bg-ink text-on-ink" : roles === 1 ? "text-ink ring-[1.5px] ring-inset ring-control" : "text-ink-muted";
                    return (
                      <td key={template.id} className="px-2 py-1.5 text-center">
                        <span className={`inline-block min-w-7 rounded-full px-1.5 py-0.5 font-mono text-xs font-semibold tabular-nums ${colours}`}>{roles || "·"}</span>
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
