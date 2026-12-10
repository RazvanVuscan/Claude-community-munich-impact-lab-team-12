"use client";

import { Card, PageHeader, StubNote } from "@/components/ui";
import { FIELDS } from "@/data/fields";
import { HACKATHON } from "@/data/hackathon";
import { TEAM } from "@/data/team";
import { SKILL_LEVELS, type SkillMap } from "@/domain/skill-map";
import { mapCount, teamDistribution, teamResults } from "@/domain/team-results";
import { useAppState } from "@/state/store";

/** Team-level results for the L&D manager and the provider. It never names a person. */
export function TeamScreen() {
  const state = useAppState();
  const results = teamResults({
    participants: TEAM.participants,
    hackathon: HACKATHON,
    hackathonState: state.hackathon,
    skillMaps: state.skillMaps,
    learningPath: state.learningPath,
  });
  const figures: Array<{ label: string; value: string }> = [
    { label: "Team members", value: String(results.memberCount) },
    { label: "Hackathon tasks handed in", value: `${results.tasksHandedIn} of ${results.tasksExpected}` },
    { label: "Prompts to Claude in the hackathon", value: String(results.promptsInHackathon) },
    { label: "Practice tasks done", value: `${results.practiceDonePercent}%` },
  ];

  return (
    <>
      <PageHeader title={`${TEAM.name}, ${TEAM.customer}`} intro="Adoption and skill growth at team level. Individual maps stay with their owners." />
      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {figures.map(({ label, value }) => (
          <Card key={label}>
            <p className="text-sm text-stone-500">{label}</p>
            <p className="mt-1 text-2xl font-semibold tabular-nums">{value}</p>
          </Card>
        ))}
      </div>
      <Card title="People per level, entry interview compared with today">
        <p className="mb-2 text-sm text-stone-500">
          Built from {mapsText(results.entryMaps)} at entry and {mapsText(results.currentMaps)} today. Anyone without a map yet is left out.
        </p>
        <table className="w-full text-left text-sm">
          <thead className="text-stone-500">
            <tr>
              <th className="py-2 font-medium">Field</th>
              {SKILL_LEVELS.map((level) => (
                <th key={level} className="py-2 text-right font-medium">
                  {level}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {FIELDS.map((field) => {
              const before = teamDistribution(results.entryMaps, field.id);
              const now = teamDistribution(results.currentMaps, field.id);
              return (
                <tr key={field.id} className="border-t border-stone-100">
                  <td className="py-2">{field.label}</td>
                  {SKILL_LEVELS.map((level) => (
                    <td key={level} className="py-2 text-right tabular-nums">
                      <span className="text-stone-400">{before[level]} → </span>
                      {now[level]}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </Card>
      <StubNote>This is the one team-level screen in scope. A chart and the adoption report for the provider are not built.</StubNote>
    </>
  );
}

/** For example "4 of 5 maps". */
function mapsText(maps: Array<SkillMap | null>): string {
  const { existing, total } = mapCount(maps);
  return `${existing} of ${total} maps`;
}
