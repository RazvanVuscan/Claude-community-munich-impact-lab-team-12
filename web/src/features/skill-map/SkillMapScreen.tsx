"use client";

import { useState } from "react";
import { participantScreen } from "@/components/participantScreen";
import { FIELDS, SKILL_AREAS, fieldById, fieldsInArea } from "@/data/fields";
import { HACKATHON } from "@/data/hackathon";
import { TEAM, roleById } from "@/data/team";
import { runOf } from "@/domain/hackathon";
import { growth, levelOf, type Evidence, type FieldId, type SkillLevel, type SkillMap } from "@/domain/skill-map";
import { withEntryFor, type Participant } from "@/domain/team";
import { useAppState, useSlice, useViewer } from "@/state/store";
import { HexMap, type TileMark } from "./HexMap";
import { LEVEL_TEXT, isGap, levelSummary } from "./levels";
import { ENTRY_PROFILES } from "./profiles";
import s from "./skill-map.module.css";

export const SkillMapScreen = participantScreen(SkillMap);

type Moment = "before" | "today";
type Filter = "all" | "strengths" | "gaps";

const SOURCE_LABEL: Record<Evidence["source"], string> = {
  interview: "Entry interview",
  hackathon: "Hackathon",
  practice: "Practice",
};

const DATE = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Europe/Berlin" });

function firstName(participant: Participant) {
  return participant.name.split(" ")[0];
}

/** The role task of each cycle for one role, numbered from 1. */
function routeFor(participant: Participant) {
  return HACKATHON.cycles.map((cycle, i) => ({
    n: i + 1,
    cycle,
    task: cycle.tasks.find((t) => t.roleId === participant.roleId),
  }));
}

function SkillMap({ participant }: { participant: Participant }) {
  const [skillMaps, update] = useSlice("skillMaps");
  const { hackathon } = useAppState();
  const maps = skillMaps.byParticipant[participant.id];
  const role = roleById(participant.roleId);
  const route = routeFor(participant);

  const hasGrown = !!maps?.entry && FIELDS.some((f) => growth(maps.entry, maps.current, f.id) > 0);
  const [momentChoice, setMoment] = useState<Moment | null>(null);
  const moment: Moment = hasGrown ? (momentChoice ?? "today") : "before";
  const [filter, setFilter] = useState<Filter>("all");
  const [selected, setSelected] = useState<FieldId>(FIELDS[0].id);
  const [flash, setFlash] = useState<number | null>(null);

  if (!maps?.entry) {
    return (
      <div className={s.root}>
        <header>
          <p className={s.eyebrow}>
            {TEAM.name} · {role?.label}
          </p>
          <h1 className={s.h1}>{firstName(participant)}&rsquo;s Claude map</h1>
          <p className={s.lead}>
            The map appears after the entry interview: it turns the conversation into levels, each backed by what you
            said. Until then, open a teammate&rsquo;s pre-hackathon map to see what it will look like.
          </p>
          <OtherPeople current={participant.id} />
        </header>
      </div>
    );
  }

  const map: SkillMap | null = moment === "before" ? maps.entry : maps.current;
  const level = (id: FieldId): SkillLevel => levelOf(map, id);
  const passes = (id: FieldId) =>
    filter === "all" ? true : filter === "gaps" ? isGap(level(id)) : !isGap(level(id));

  const cycleOfField: Record<FieldId, number> = {};
  for (const step of route) {
    for (const id of step.task?.fieldIds ?? []) cycleOfField[id] ??= step.n;
  }

  const marks: Record<FieldId, TileMark> = {};
  for (const field of FIELDS) {
    const grew = growth(maps.entry, maps.current, field.id);
    const badge =
      moment === "today" ? (grew > 0 ? `+${grew}` : undefined) : cycleOfField[field.id]?.toString();
    marks[field.id] = { badge, dim: !passes(field.id) };
  }

  const allLevels = FIELDS.map((f) => level(f.id));
  const evidenceCount = FIELDS.reduce((sum, f) => sum + (map?.[f.id]?.evidence.length ?? 0), 0);
  const fog = allLevels.filter((l) => l === "open").length;
  const profile = ENTRY_PROFILES[participant.id];
  const interviewAt = Object.values(maps.entry)
    .flatMap((e) => e.evidence)
    .find((e) => e.source === "interview")?.at;

  const toggleShared = () =>
    update((slice) => ({
      ...slice,
      byParticipant: withEntryFor(slice.byParticipant, participant.id, { ...maps, shared: !maps.shared }),
    }));

  const select = (id: FieldId, scroll: boolean) => {
    setSelected(id);
    if (scroll) document.getElementById("skill-map-chart")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  const goStep = (n: number) => {
    document.getElementById(`route-step-${n}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
    setFlash(n);
    setTimeout(() => setFlash((f) => (f === n ? null : f)), 1600);
  };

  return (
    <div className={s.root}>
      <header className="flex flex-wrap items-start justify-between gap-6">
        <div className="min-w-0 flex-1">
          <p className={s.eyebrow}>
            {moment === "before"
              ? `Before the hackathon${interviewAt ? ` · entry interview ${DATE.format(new Date(interviewAt))}` : ""}`
              : "Today · after the hackathon and the first practice weeks"}{" "}
            · {TEAM.name}
          </p>
          <h1 className={s.h1}>{firstName(participant)}&rsquo;s Claude map</h1>
          <p className={s.lead}>
            {profile?.summary ??
              "What you can already do with Claude, what you have tried and where fog still lies. Each tile is one skill."}
          </p>
          <ul className={s.facts} aria-label="Key figures">
            <li>
              <b>{role?.label}</b>role in the hackathon
            </li>
            {profile?.facts.map((f) => (
              <li key={f.label}>
                <b>{f.value}</b>
                {f.label}
              </li>
            ))}
            <li>
              <b>{fog}</b>of {FIELDS.length} fields under fog
            </li>
            <li>
              <b>{evidenceCount}</b>pieces of evidence
            </li>
          </ul>
          <OtherPeople current={participant.id} />
        </div>
        <div className={s.share}>
          <label>
            <input type="checkbox" name="share-map" checked={maps.shared} onChange={toggleShared} />
            Share my map with the team
          </label>
          <p className="mt-1">
            Shared or not, your map counts toward the team-level results for the L&amp;D manager and the provider. Those
            results show the team as a whole, never you alone.
          </p>
        </div>
      </header>

      <section id="skill-map-chart" style={{ scrollMarginTop: 16 }} aria-labelledby="map-h">
        <div className={s.sectionHead}>
          <div>
            <h2 id="map-h" className={s.h2}>
              The map
            </h2>
            <p>
              {FIELDS.length} fields on {SKILL_AREAS.length} islands: {levelSummary(allLevels)}
            </p>
          </div>
          <div className={s.controls}>
            <div className={s.seg} role="group" aria-label="When">
              <button type="button" aria-pressed={moment === "before"} onClick={() => setMoment("before")}>
                Before
              </button>
              <button
                type="button"
                aria-pressed={moment === "today"}
                disabled={!hasGrown}
                title={hasGrown ? undefined : "Nothing has changed since the entry interview yet"}
                onClick={() => setMoment("today")}
              >
                Today
              </button>
            </div>
            <div className={s.seg} role="group" aria-label="Filter fields">
              {(["all", "strengths", "gaps"] as const).map((f) => (
                <button key={f} type="button" aria-pressed={filter === f} onClick={() => setFilter(f)}>
                  {f === "all" ? "All" : f === "strengths" ? "Strengths" : "Gaps"}
                </button>
              ))}
            </div>
            <Legend />
          </div>
        </div>
        <HexMap map={map} selected={selected} marks={marks} onSelect={(id) => select(id, false)} />
        <p className={s.mapNote}>
          {moment === "before"
            ? "Click a tile for the evidence from the entry interview. The number in the circle is the hackathon cycle whose role task trains that field."
            : "Click a tile for all its evidence. The circle shows how many levels the field rose since the entry interview."}
        </p>
        <Detail
          fieldId={selected}
          map={map}
          entry={maps.entry}
          moment={moment}
          cycle={cycleOfField[selected]}
          cycleTitle={route.find((r) => r.n === cycleOfField[selected])?.task?.title}
          onStep={goStep}
        />
      </section>

      <section aria-labelledby="route-h">
        <div className={s.sectionHead}>
          <div>
            <h2 id="route-h" className={s.h2}>
              Route through the hackathon
            </h2>
            <p>
              Each cycle has a short learning unit and one task for the {role?.label}. The chips are the fields that task
              trains; a handed-in task adds evidence to exactly those fields.
            </p>
          </div>
        </div>
        <ol className={s.road}>
          {route.map(({ n, cycle, task }) => {
            const status = task ? runOf(hackathon, task.id, participant.id).status : "not-started";
            const now = status !== "done" && hackathon.currentCycleId === cycle.id;
            const cls = [status === "done" ? s.isDone : now ? s.isNow : "", flash === n ? s.flash : ""].join(" ");
            return (
              <li key={cycle.id} id={`route-step-${n}`} className={cls}>
                <span className={s.n} aria-hidden="true">
                  {n}
                </span>
                <div className={s.stepBody}>
                  <div className={s.stepTitle}>
                    <h3 className={s.h3}>{task?.title ?? cycle.title}</h3>
                    <span className={`${s.tag} ${status === "done" ? s.tagDone : now ? s.tagNow : ""}`}>
                      {status === "done" ? "handed in" : now ? "now" : status === "in-progress" ? "in progress" : "coming up"}
                    </span>
                    <span className="text-sm" style={{ color: "var(--muted)" }}>
                      Cycle {n}: {cycle.title} · {cycle.minutes} min
                    </span>
                  </div>
                  {task ? <p>{task.brief}</p> : null}
                  {task ? (
                    <ul className={s.closes} aria-label="Fields this task trains">
                      {task.fieldIds.map((id) => (
                        <li key={id}>
                          <button type="button" onClick={() => select(id, true)}>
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
                  {levelSummary(fields.map((f) => level(f.id)))}
                </p>
                <ul>
                  {fields.map((field) => {
                    const l = level(field.id);
                    const latest = map?.[field.id]?.evidence.at(-1)?.text ?? field.description;
                    const cls = [s.row, field.id === selected ? s.rowSel : "", passes(field.id) ? "" : s.rowDim].join(" ");
                    return (
                      <li key={field.id}>
                        <button type="button" className={cls} onClick={() => select(field.id, true)}>
                          <span className={`${s.dot} ${s[`bg-${l}`]}`} aria-hidden="true" />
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

      <footer className={s.foot}>
        <p className="m-0">
          The baseline comes from the entry interview; every later level comes from work handed in during the hackathon or
          on the learning path. A level only moves up, and each one carries the evidence behind it. The levels are
          Claude&rsquo;s assessment of what the sources show; what does not appear in them cannot be seen.
        </p>
      </footer>
    </div>
  );
}

function Legend() {
  return (
    <ul className={s.legend}>
      {(["strong", "solid", "tried", "open"] as const).map((l) => (
        <li key={l}>
          <span className={`${s.sw} ${s[`bg-${l}`]}`} />
          {LEVEL_TEXT[l].label}
        </li>
      ))}
    </ul>
  );
}

function Detail({
  fieldId,
  map,
  entry,
  moment,
  cycle,
  cycleTitle,
  onStep,
}: {
  fieldId: FieldId;
  map: SkillMap | null;
  entry: SkillMap;
  moment: Moment;
  cycle?: number;
  cycleTitle?: string;
  onStep: (n: number) => void;
}) {
  const field = fieldById(fieldId);
  if (!field) return null;
  const area = SKILL_AREAS.find((a) => a.id === field.areaId);
  const level = levelOf(map, fieldId);
  const before = levelOf(entry, fieldId);
  const grew = moment === "today" && level !== before;
  const evidence = map?.[fieldId]?.evidence ?? [];
  const gap = isGap(level);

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
      </div>
      <div>
        <p className={s.k}>{level === "open" ? "Where it stands" : "Evidence"}</p>
        <ul className={s.evList}>
          {evidence.map((e, i) => (
            <li key={i}>
              <span className={`${s.src} ${s[`src-${e.source}`] ?? ""}`}>{SOURCE_LABEL[e.source]}</span>
              <span>
                {e.text}
                <span className={s.evDate}>{DATE.format(new Date(e.at))}</span>
              </span>
            </li>
          ))}
          {evidence.length === 0 ? <li className="text-sm">No evidence yet.</li> : null}
        </ul>
        {cycle && cycleTitle ? (
          <>
            <p className={s.k}>{moment === "before" && gap ? "Trained in the hackathon" : "Hackathon task"}</p>
            <button type="button" className={s.steplink} onClick={() => onStep(cycle)}>
              <span className={s.num}>{cycle}</span>
              {cycleTitle}
            </button>
          </>
        ) : null}
        {gap ? (
          <>
            <p className={`${s.k} mt-4`}>Quick win</p>
            <p className={s.v}>{field.quickWin}</p>
          </>
        ) : null}
      </div>
    </div>
  );
}

/** Demo helper: the "View as" switch in the header, as one row of people on this screen. */
function OtherPeople({ current }: { current: string }) {
  const { setViewer } = useViewer();
  const { skillMaps } = useAppState();
  return (
    <div className={s.people}>
      <span>Demo maps:</span>
      {TEAM.participants.map((p) => {
        const hasMap = !!skillMaps.byParticipant[p.id]?.entry;
        const active = p.id === current;
        return (
          <button
            key={p.id}
            type="button"
            className={`${s.person} ${active ? s.personActive : ""}`}
            disabled={active}
            title={hasMap ? undefined : "No map yet: the entry interview is still open"}
            onClick={() => setViewer({ kind: "participant", participantId: p.id })}
          >
            {firstName(p)} <span className={s.personRole}>· {roleById(p.roleId)?.label}</span>
            {hasMap ? null : " (no map yet)"}
          </button>
        );
      })}
    </div>
  );
}
