import { SKILL_AREAS, fieldsInArea } from "@/data/fields";
import { levelOf, type FieldId, type SkillMap } from "@/domain/skill-map";
import { levelSummary } from "./levels";
import s from "./skill-map.module.css";

/** The fields of the map as a list by area, each with its latest evidence. */
export function FieldList({
  map,
  selected,
  shown,
  onSelect,
}: {
  map: SkillMap | null;
  selected: FieldId;
  /** False for a field the current filter leaves out; it stays listed, dimmed. */
  shown: (id: FieldId) => boolean;
  onSelect: (id: FieldId) => void;
}) {
  return (
    <section aria-labelledby="inv-h">
      <div className={s.sectionHead}>
        <div>
          <h2 id="inv-h" className={s.h2}>
            All fields
          </h2>
          <p>The same fields as a list, by island. A click selects the field on the map.</p>
        </div>
      </div>
      <div className={s.isles}>
        {SKILL_AREAS.map((area) => {
          const fields = fieldsInArea(area.id);
          return (
            <section key={area.id} className={s.isle}>
              <h3 className={s.h3}>{area.label}</h3>
              <p className="mb-2.5 mt-0.5 text-sm" style={{ color: "var(--muted)" }}>
                {levelSummary(fields.map((f) => levelOf(map, f.id)))}
              </p>
              <ul>
                {fields.map((field) => {
                  const level = levelOf(map, field.id);
                  const latest = map?.[field.id]?.evidence.at(-1)?.text ?? field.description;
                  const cls = [s.row, field.id === selected ? s.rowSel : "", shown(field.id) ? "" : s.rowDim].join(" ");
                  return (
                    <li key={field.id}>
                      <button type="button" className={cls} onClick={() => onSelect(field.id)}>
                        <span className={`${s.dot} ${s[`bg-${level}`]}`} aria-hidden="true" />
                        <span>
                          <span className={s.rowName}>{field.label}</span>
                          <span className={s.rowText}>{latest}</span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
      </div>
    </section>
  );
}
