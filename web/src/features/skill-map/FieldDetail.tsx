import { SKILL_AREAS, fieldById } from "@/data/fields";
import { levelOf, type FieldId, type SkillMap } from "@/domain/skill-map";
import { DATE_FORMAT, SOURCE_LABEL, type Moment } from "./display";
import { LEVEL_TEXT, isToLearn } from "./levels";
import s from "./skill-map.module.css";

/**
 * The panel under the map for the selected field: its level, every piece of
 * evidence behind it, the hackathon task that trains it and, for a field
 * still to learn, a quick win.
 */
export function FieldDetail({
  fieldId,
  map,
  entry,
  moment,
  step,
  pending,
  keptInterview,
  onStep,
}: {
  fieldId: FieldId;
  map: SkillMap | null;
  entry: SkillMap;
  moment: Moment;
  /** The hackathon cycle whose role task trains this field, if any. */
  step?: { n: number; title: string };
  /** A level correction for this field waits for the participant's answer. */
  pending: boolean;
  /** The participant kept the interview level although work points lower. */
  keptInterview: boolean;
  onStep: (n: number) => void;
}) {
  const field = fieldById(fieldId);
  if (!field) return null;
  const area = SKILL_AREAS.find((a) => a.id === field.areaId);
  const level = levelOf(map, fieldId);
  const before = levelOf(entry, fieldId);
  const grew = moment === "today" && level !== before;
  const evidence = map?.[fieldId]?.evidence ?? [];
  const toLearn = isToLearn(level);

  return (
    <div className={s.detail} aria-live="polite">
      <div>
        <p className={s.eyebrow}>{area?.label}</p>
        <h3 className={s.detailTitle}>{field.label}</h3>
        <span className={`${s.chip} ${s[`chip-${level}`]}`}>{LEVEL_TEXT[level].label}</span>
        <span className={s.chipNote}>{LEVEL_TEXT[level].note}</span>
        {grew ? <span className={s.was}>was {LEVEL_TEXT[before].label} before</span> : null}
        <p className="mt-3 mb-0 text-sm" style={{ color: "var(--muted)" }}>
          {field.description}
        </p>
        {pending ? <p className={s.pendingNote}>A change to this level waits for your answer above the map.</p> : null}
        {keptInterview ? (
          <p className={s.keptNote}>
            You kept the level from your entry interview, although your latest work points lower. The next piece of work
            on this field will ask again.
          </p>
        ) : null}
      </div>
      <div>
        <p className={s.k}>{level === "open" ? "Where it stands" : "Evidence"}</p>
        <ul className={s.evList}>
          {evidence.map((e, i) => (
            <li key={i}>
              <span className={`${s.src} ${s[`src-${e.source}`] ?? ""}`}>{SOURCE_LABEL[e.source]}</span>
              <span>
                {e.text}
                <span className={s.evDate}>{DATE_FORMAT.format(new Date(e.at))}</span>
              </span>
            </li>
          ))}
          {evidence.length === 0 ? <li className="text-sm">No evidence yet.</li> : null}
        </ul>
        {step ? (
          <>
            <p className={s.k}>{moment === "before" && toLearn ? "Trained in the hackathon" : "Hackathon task"}</p>
            <button type="button" className={s.steplink} onClick={() => onStep(step.n)}>
              <span className={s.num}>{step.n}</span>
              {step.title}
            </button>
          </>
        ) : null}
        {toLearn ? (
          <>
            <p className={`${s.k} mt-4`}>Quick win</p>
            <p className={s.v}>{field.quickWin}</p>
          </>
        ) : null}
      </div>
    </div>
  );
}
