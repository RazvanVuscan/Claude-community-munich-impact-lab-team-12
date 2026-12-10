"use client";

import { Card, LevelBadge, PageHeader, StubNote } from "@/components/ui";
import { participantScreen } from "@/components/participantScreen";
import { SKILL_AREAS, fieldsInArea } from "@/data/fields";
import { levelOf, type FieldId, type ParticipantMaps } from "@/domain/skill-map";
import { acceptCorrection, declineCorrection, keptInterviewLevel } from "@/domain/skill-map-evidence";
import { withParticipant, type Participant } from "@/domain/team";
import { useSlice } from "@/state/store";
import { LevelCorrectionCard } from "./LevelCorrectionCard";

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

  /** Changes this participant's maps, starting from the latest saved state. */
  const changeMaps = (change: (latest: ParticipantMaps) => ParticipantMaps) =>
    update((slice) => ({
      ...slice,
      byParticipant: withParticipant(slice.byParticipant, participant.id, change(slice.byParticipant[participant.id] ?? maps)),
    }));
  const toggleShared = () => changeMaps((latest) => ({ ...latest, shared: !latest.shared }));
  const pendingFor = (fieldId: FieldId) => maps.pendingCorrections.some((c) => c.fieldId === fieldId);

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
      {maps.pendingCorrections.length > 0 ? (
        <div className="mb-6 space-y-4">
          {maps.pendingCorrections.map((correction) => (
            <LevelCorrectionCard
              key={correction.fieldId}
              correction={correction}
              onAccept={() => changeMaps((latest) => acceptCorrection(latest, correction.fieldId))}
              onDecline={() => changeMaps((latest) => declineCorrection(latest, correction.fieldId))}
            />
          ))}
        </div>
      ) : null}
      <div className="grid gap-6 md:grid-cols-2">
        {SKILL_AREAS.map((area) => (
          <Card key={area.id} title={area.label}>
            <ul className="space-y-4">
              {fieldsInArea(area.id).map((field) => {
                const entryLevel = levelOf(maps.entry, field.id);
                const currentLevel = levelOf(maps.current, field.id);
                const evidence = maps.current?.[field.id]?.evidence ?? [];
                return (
                  <li key={field.id}>
                    <div className="flex items-center justify-between gap-3">
                      <span className="font-medium">{field.label}</span>
                      <span className="flex shrink-0 items-center gap-1.5 text-stone-400">
                        <LevelBadge level={entryLevel} />
                        {currentLevel !== entryLevel ? (
                          <>
                            <span aria-label="now at">→</span>
                            <LevelBadge level={currentLevel} />
                          </>
                        ) : null}
                      </span>
                    </div>
                    <p className="mt-1 text-sm text-stone-500">{evidence.at(-1)?.text ?? field.description}</p>
                    {pendingFor(field.id) ? (
                      <p className="mt-1 text-xs font-medium text-amber-800">A change to this level waits for your answer above.</p>
                    ) : null}
                    {keptInterviewLevel(maps, field.id) ? (
                      <p className="mt-1 text-xs text-stone-500">
                        You kept the level from your entry interview, although your latest work points lower. The next
                        piece of work on this field will ask again.
                      </p>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          </Card>
        ))}
      </div>
      <StubNote>
        The levels, the evidence and the level corrections come from seeded data. Still to build: the map as a visual, the full evidence
        per field, and the team view of the maps that were shared.
      </StubNote>
    </>
  );
}
