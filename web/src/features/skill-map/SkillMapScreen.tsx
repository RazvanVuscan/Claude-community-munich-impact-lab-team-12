"use client";

import { useEffect, useState } from "react";
import { participantScreen } from "@/components/participantScreen";
import { FIELDS, SKILL_AREAS } from "@/data/fields";
import { HACKATHON_PLAN } from "@/data/hackathon-plan";
import { ENTRY_SUMMARIES } from "@/data/seed-entry-summaries";
import { TEAM, roleById } from "@/data/team";
import { SKILL_LEVELS, levelIndex, levelOf, type FieldId, type ParticipantMaps, type SkillLevel, type SkillMap } from "@/domain/skill-map";
import { keptInterviewLevel } from "@/domain/skill-map-evidence";
import { withParticipant, type Participant } from "@/domain/team";
import { acceptLevelCorrection, declineLevelCorrection } from "@/domain/team-work";
import { updateState, useAppState, useSlice } from "@/state/store";
import { DATE_FORMAT, firstName, type Moment } from "./display";
import { FieldDetail } from "./FieldDetail";
import { FieldList } from "./FieldList";
import { HackathonRoute, routeFor } from "./HackathonRoute";
import { HexMap, type TileMark } from "./HexMap";
import { LevelCorrectionCard } from "./LevelCorrectionCard";
import { LEVEL_TEXT, isToLearn, levelSummary } from "./levels";
import { OtherPeople } from "./OtherPeople";
import s from "./skill-map.module.css";

export const SkillMapScreen = participantScreen(SkillMap);

type Filter = "all" | "strengths" | "to-learn";

const FILTER_LABEL: Record<Filter, string> = { all: "All", strengths: "Strengths", "to-learn": "To learn" };

/**
 * Levels a field moved between the entry map and the latest one. Negative when
 * the participant accepted a level correction from their work.
 */
function levelChange(entry: SkillMap | null, current: SkillMap | null, fieldId: FieldId): number {
  return levelIndex(levelOf(current, fieldId)) - levelIndex(levelOf(entry, fieldId));
}

/** True once work has added evidence to any field since the entry interview, whether or not a level moved. */
function hasWorkSinceEntry(maps: ParticipantMaps): boolean {
  return FIELDS.some((f) => (maps.current?.[f.id]?.evidence.length ?? 0) > (maps.entry?.[f.id]?.evidence.length ?? 0));
}

function SkillMap({ participant }: { participant: Participant }) {
  const [skillMaps, update] = useSlice("skillMaps");
  const { hackathon } = useAppState();
  const maps = skillMaps.byParticipant[participant.id];
  const role = roleById(participant.roleId);

  const hasToday = !!maps?.entry && hasWorkSinceEntry(maps);
  const [momentChoice, setMoment] = useState<Moment | null>(null);
  const moment: Moment = hasToday ? (momentChoice ?? "today") : "before";
  const [filter, setFilter] = useState<Filter>("all");
  const [selected, setSelected] = useState<FieldId>(FIELDS[0].id);
  const [flash, setFlash] = useState<number | null>(null);

  useEffect(() => {
    if (flash === null) return;
    const timer = setTimeout(() => setFlash(null), 1600);
    return () => clearTimeout(timer);
  }, [flash]);

  if (!maps?.entry) {
    return (
      <div className={s.root}>
        <header>
          <p className={s.eyebrow}>
            {TEAM.name} · {role?.label}
          </p>
          <h1 className={s.h1}>{firstName(participant)}&rsquo;s skill map</h1>
          <p className={s.lead}>
            The map appears after the entry interview: it turns the conversation into levels, each backed by what you
            said. In this demo, the row below opens a teammate&rsquo;s map as that teammate, so you can see what yours
            will look like; teammates only ever see the maps their owners chose to share.
          </p>
          <OtherPeople current={participant.id} />
        </header>
      </div>
    );
  }

  const map: SkillMap | null = moment === "before" ? maps.entry : maps.current;
  const level = (id: FieldId): SkillLevel => levelOf(map, id);
  const shown = (id: FieldId) => filter === "all" || (filter === "to-learn") === isToLearn(level(id));

  const route = routeFor(participant);
  const firstCycle = HACKATHON_PLAN.firstCyclePerField(participant.roleId);
  const marks: Record<FieldId, TileMark> = {};
  for (const field of FIELDS) {
    const change = levelChange(maps.entry, maps.current, field.id);
    const changeBadge = change > 0 ? `+${change}` : change < 0 ? `−${-change}` : undefined;
    const badge = moment === "today" ? changeBadge : firstCycle[field.id]?.toString();
    marks[field.id] = { badge, dim: !shown(field.id) };
  }
  const selectedCycle = firstCycle[selected];
  const selectedTask = route.find((r) => r.n === selectedCycle)?.task;

  const allLevels = FIELDS.map((f) => level(f.id));
  // An open field carries a note on what the person does today, which is not evidence for a level.
  const evidenceCount = FIELDS.filter((f) => level(f.id) !== "open").reduce((sum, f) => sum + (map?.[f.id]?.evidence.length ?? 0), 0);
  const fog = allLevels.filter((l) => l === "open").length;
  const entrySummary = moment === "before" ? ENTRY_SUMMARIES[participant.id] : undefined;
  const interviewAt = Object.values(maps.entry)
    .flatMap((e) => e.evidence)
    .find((e) => e.source === "interview")?.at;

  /** Changes this participant's maps, starting from the latest saved state. */
  const changeMaps = (change: (latest: ParticipantMaps) => ParticipantMaps) =>
    update((slice) => ({
      ...slice,
      byParticipant: withParticipant(slice.byParticipant, participant.id, change(slice.byParticipant[participant.id] ?? maps)),
    }));
  const toggleShared = () => changeMaps((latest) => ({ ...latest, shared: !latest.shared }));

  const select = (id: FieldId, scroll: boolean) => {
    setSelected(id);
    if (scroll) document.getElementById("skill-map-chart")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  const goStep = (n: number) => {
    document.getElementById(`route-step-${n}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
    setFlash(n);
  };

  return (
    <div className={s.root}>
      <header className="flex flex-wrap items-start justify-between gap-6">
        <div className="min-w-0 flex-1">
          <p className={s.eyebrow}>
            {moment === "before"
              ? `Before the hackathon${interviewAt ? ` · entry interview ${DATE_FORMAT.format(new Date(interviewAt))}` : ""}`
              : "Today · with the evidence from work so far"}{" "}
            · {TEAM.name}
          </p>
          <h1 className={s.h1}>{firstName(participant)}&rsquo;s skill map</h1>
          <p className={s.lead}>
            {entrySummary?.summary ??
              "What you can already do with Claude, what you have tried and where fog still lies. Each tile is one field."}
          </p>
          <ul className={s.facts} aria-label="Key figures">
            <li>
              <b>{role?.label}</b>role in the hackathon
            </li>
            {entrySummary?.facts.map((f) => (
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

      {maps.pendingCorrections.length > 0 ? (
        <div className="space-y-4">
          {maps.pendingCorrections.map((correction) => (
            <LevelCorrectionCard
              key={correction.fieldId}
              correction={correction}
              onAccept={() => updateState((state) => acceptLevelCorrection(state, participant.id, correction.fieldId))}
              onDecline={() => updateState((state) => declineLevelCorrection(state, participant.id, correction.fieldId))}
            />
          ))}
        </div>
      ) : null}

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
                disabled={!hasToday}
                title={hasToday ? undefined : "No work has added evidence since the entry interview yet"}
                onClick={() => setMoment("today")}
              >
                Today
              </button>
            </div>
            <div className={s.seg} role="group" aria-label="Filter fields">
              {(Object.keys(FILTER_LABEL) as Filter[]).map((f) => (
                <button key={f} type="button" aria-pressed={filter === f} onClick={() => setFilter(f)}>
                  {FILTER_LABEL[f]}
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
            : "Click a tile for all its evidence. The circle shows how many levels the field moved since the entry interview."}
        </p>
        <FieldDetail
          fieldId={selected}
          map={map}
          entry={maps.entry}
          moment={moment}
          step={selectedCycle && selectedTask ? { n: selectedCycle, title: selectedTask.title } : undefined}
          pending={maps.pendingCorrections.some((c) => c.fieldId === selected)}
          keptInterview={keptInterviewLevel(maps, selected)}
          onStep={goStep}
        />
      </section>

      <HackathonRoute
        participant={participant}
        roleLabel={role?.label}
        hackathon={hackathon}
        flash={flash}
        onSelectField={(id) => select(id, true)}
      />

      <FieldList map={map} selected={selected} shown={shown} onSelect={(id) => select(id, true)} />

      <footer className={s.foot}>
        <p className="m-0">
          The baseline comes from the entry interview; every later level comes from work handed in during the hackathon or
          on the learning path. The first work on a field replaces the interview level, and if the work shows less, the
          map asks you before it lowers the level. After that, a level only moves up, and each one carries the evidence
          behind it. The levels are Claude&rsquo;s reading of what the sources show; what does not appear in them
          cannot be seen.
        </p>
      </footer>
    </div>
  );
}

function Legend() {
  return (
    <ul className={s.legend}>
      {[...SKILL_LEVELS].reverse().map((l) => (
        <li key={l}>
          <span className={`${s.sw} ${s[`bg-${l}`]}`} />
          {LEVEL_TEXT[l].label}
        </li>
      ))}
    </ul>
  );
}
