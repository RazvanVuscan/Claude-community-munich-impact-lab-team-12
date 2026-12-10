"use client";

import { useMemo, useState } from "react";
import { PageHeader, StubNote } from "@/components/ui";
import { SKILL_AREAS } from "@/data/fields";
import { TEAM } from "@/data/team";
import { canSeeTeamResults } from "@/domain/visibility";
import { useSlice, useViewer } from "@/state/store";
import { ACTIVE_TEMPLATE_ID, TEMPLATES } from "@/data/templates";
import { CoverageTable } from "./CoverageTable";
import { focusesOnArea, templateFocus, type TemplateRow } from "./learning-areas";
import { shortlist } from "./recommend";
import { Shortlist } from "./Shortlist";
import { TemplateCard } from "./TemplateCard";

const ROWS: TemplateRow[] = TEMPLATES.map((template) => ({ template, focus: templateFocus(template) }));

/**
 * The menu of hackathon templates the facilitator picks from. Every template
 * shows which skill map areas it trains, worked out from the role pieces.
 *
 * The shortlist is built from every entry map, private ones included, so it is
 * a team-level result, and the visibility policy shows it only to those who see
 * team-level results.
 */
export function TemplatesScreen() {
  const [areaId, setAreaId] = useState<string | null>(null);
  const [skillMaps] = useSlice("skillMaps");
  const { viewer } = useViewer();
  const seesTeamResults = canSeeTeamResults(viewer);
  const picks = useMemo(() => {
    if (!seesTeamResults) return null;
    const entryMaps = Object.fromEntries(TEAM.participants.map((p) => [p.id, skillMaps.byParticipant[p.id]?.entry ?? null]));
    return shortlist(TEMPLATES, TEAM.participants, entryMaps);
  }, [seesTeamResults, skillMaps]);
  const shown = areaId ? ROWS.filter(({ focus }) => focusesOnArea(focus, areaId)) : ROWS;

  return (
    <>
      <PageHeader
        title="Hackathon templates"
        intro="Fun challenges the platform provides, each with its own piece of work for every role. Pick one by what the team should learn."
      />
      {picks ? <Shortlist teamName={TEAM.name} shortlist={picks} /> : null}
      <div className="mb-5 flex flex-wrap items-center gap-2 text-sm">
        <span className="text-ink-muted">Focus area:</span>
        {[{ id: null, label: "All" }, ...SKILL_AREAS].map((area) => (
          <button
            key={area.id ?? "all"}
            type="button"
            aria-pressed={areaId === area.id}
            onClick={() => setAreaId(area.id)}
            className={`rounded-full border px-3 py-1 ${areaId === area.id ? "border-ink bg-ink text-on-ink" : "border-control bg-surface-raised text-ink hover:bg-surface"}`}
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
