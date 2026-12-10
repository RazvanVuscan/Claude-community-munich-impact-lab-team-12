"use client";

import { Card, LevelBadge, PageHeader, StubNote } from "@/components/ui";
import { participantScreen } from "@/components/participantScreen";
import { SKILL_AREAS, fieldsInArea } from "@/data/fields";
import { growth, levelOf } from "@/domain/skill-map";
import { withEntryFor, type Participant } from "@/domain/team";
import { useSlice } from "@/state/store";

export const SkillMapScreen = participantScreen(SkillMap);

function SkillMap({ participant }: { participant: Participant }) {
  const [skillMaps, update] = useSlice("skillMaps");
  const maps = skillMaps.byParticipant[participant.id];

  if (!maps?.entry) {
    return (
      <>
        <PageHeader title="Your skill map" />
        <Card>
          <p className="text-stone-600">Your map appears after the entry interview.</p>
        </Card>
      </>
    );
  }

  const toggleShared = () =>
    update((slice) => ({
      ...slice,
      byParticipant: withEntryFor(slice.byParticipant, participant.id, { ...maps, shared: !maps.shared }),
    }));

  return (
    <>
      <PageHeader
        title="Your skill map"
        intro="Each field is one concrete thing you can do with Claude. A level is backed by evidence, so the map shows what you have done."
        aside={
          <div className="max-w-xs text-sm text-stone-600">
            <label className="flex items-center gap-2">
              <input type="checkbox" name="share-map" checked={maps.shared} onChange={toggleShared} />
              Share my map with the team
            </label>
            <p className="mt-1 text-xs text-stone-500">
              Shared or not, your map counts toward the team-level results for the L&amp;D manager and the provider.
              Those results are meant to show the team as a whole, never you alone.
            </p>
          </div>
        }
      />
      <div className="grid gap-6 md:grid-cols-2">
        {SKILL_AREAS.map((area) => (
          <Card key={area.id} title={area.label}>
            <ul className="space-y-4">
              {fieldsInArea(area.id).map((field) => {
                const entry = levelOf(maps.entry, field.id);
                const current = levelOf(maps.current, field.id);
                const evidence = maps.current?.[field.id]?.evidence ?? [];
                return (
                  <li key={field.id}>
                    <div className="flex items-center justify-between gap-3">
                      <span className="font-medium">{field.label}</span>
                      <span className="flex shrink-0 items-center gap-1.5 text-stone-400">
                        <LevelBadge level={entry} />
                        {growth(maps.entry, maps.current, field.id) > 0 ? (
                          <>
                            <span aria-label="grew to">→</span>
                            <LevelBadge level={current} />
                          </>
                        ) : null}
                      </span>
                    </div>
                    <p className="mt-1 text-sm text-stone-500">{evidence.at(-1)?.text ?? field.description}</p>
                  </li>
                );
              })}
            </ul>
          </Card>
        ))}
      </div>
      <StubNote>
        The before and after levels come from seeded data. Still to build: the map as a visual, the full evidence
        per field, and the team view of the maps that were shared.
      </StubNote>
    </>
  );
}
