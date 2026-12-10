"use client";

import { useMemo, useState } from "react";
import { PageHeader, StubNote } from "@/components/ui";
import { SKILL_AREAS } from "@/data/fields";
import { TEAM } from "@/data/team";
import { ACTIVE_TEMPLATE_ID, TEMPLATES } from "./catalogue";
import { CoverageTable } from "./CoverageTable";
import { templateFocus } from "./learning-areas";
import { recommend, teamBaseline } from "./recommend";
import { Shortlist } from "./Shortlist";
import { TemplateCard } from "./TemplateCard";
import { useAppState } from "@/state/store";

const ROWS = TEMPLATES.map((template) => ({ template, focus: templateFocus(template) }));

/**
 * The menu of hackathon templates the facilitator picks from. Every template
 * shows which skill map areas it trains, worked out from the role pieces.
 */
export function TemplatesScreen() {
  const [areaId, setAreaId] = useState<string | null>(null);
  const { skillMaps } = useAppState();
  const entryMaps = useMemo(
    () => Object.fromEntries(TEAM.participants.map((p) => [p.id, skillMaps.byParticipant[p.id]?.entry ?? null])),
    [skillMaps],
  );
  const picks = recommend(TEMPLATES, TEAM.participants, entryMaps);
  const baseline = teamBaseline(TEAM.participants, entryMaps);
  const shown = areaId ? ROWS.filter(({ focus }) => focus.main.some((touch) => touch.field.areaId === areaId)) : ROWS;

  return (
    <>
      <PageHeader
        title="Hackathon templates"
        intro="Fun challenges the platform provides, each with its own piece of work for every role. Pick one by what the team should learn."
      />
      <Shortlist teamName={TEAM.name} picks={picks} baseline={baseline} />
      <div className="mb-5 flex flex-wrap items-center gap-2 text-sm">
        <span className="text-stone-500">Main learning area:</span>
        {[{ id: null, label: "All" }, ...SKILL_AREAS].map((area) => (
          <button
            key={area.id ?? "all"}
            type="button"
            aria-pressed={areaId === area.id}
            onClick={() => setAreaId(area.id)}
            className={`rounded-full border px-3 py-1 ${areaId === area.id ? "border-indigo-600 bg-indigo-600 text-white" : "border-stone-300 bg-white text-stone-700 hover:bg-stone-50"}`}
          >
            {area.label}
          </button>
        ))}
      </div>
      <ul className="mb-8 grid gap-4 md:grid-cols-2">
        {shown.map(({ template, focus }) => (
          <li key={template.id} id={template.id} className="scroll-mt-6">
            <TemplateCard template={template} focus={focus} active={template.id === ACTIVE_TEMPLATE_ID} />
          </li>
        ))}
      </ul>
      <CoverageTable rows={ROWS} />
      <StubNote>
        Choosing a template for a team is not wired up yet. {TEAM.name} plays the template marked &quot;Playing today&quot;; the others are seeded
        previews.
      </StubNote>
    </>
  );
}
