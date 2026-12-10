"use client";

import { Card, LevelBadge, PageHeader, StubNote } from "@/components/ui";
import { SKILL_AREAS, capabilitiesInArea } from "@/data/capabilities";
import { growth, levelOf } from "@/domain/skill-map";
import type { Participant } from "@/domain/team";
import { useSlice, useViewer } from "@/state/store";

export function SkillMapScreen() {
  const { participant } = useViewer();
  // AppShell opens this screen only in a participant's view.
  return participant ? <SkillMap participant={participant} /> : null;
}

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
      byParticipant: { ...slice.byParticipant, [participant.id]: { ...maps, shared: !maps.shared } },
    }));

  return (
    <>
      <PageHeader
        title="Your skill map"
        intro="Each field is one capability. A level is backed by evidence, so the map shows what you have done."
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
              {capabilitiesInArea(area.id).map((capability) => {
                const entry = levelOf(maps.entry, capability.id);
                const current = levelOf(maps.current, capability.id);
                const evidence = maps.current?.[capability.id]?.evidence ?? [];
                return (
                  <li key={capability.id}>
                    <div className="flex items-center justify-between gap-3">
                      <span className="font-medium">{capability.label}</span>
                      <span className="flex shrink-0 items-center gap-1.5 text-stone-400">
                        <LevelBadge level={entry} />
                        {growth(maps.entry, maps.current, capability.id) > 0 ? (
                          <>
                            <span aria-label="grew to">→</span>
                            <LevelBadge level={current} />
                          </>
                        ) : null}
                      </span>
                    </div>
                    <p className="mt-1 text-sm text-stone-500">{evidence.at(-1)?.text ?? capability.description}</p>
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
