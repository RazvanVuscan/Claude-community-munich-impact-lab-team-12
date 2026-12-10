"use client";

import { Card, PageHeader, StubNote } from "@/components/ui";
import { CAPABILITIES } from "@/data/capabilities";
import { TEAM } from "@/data/team";
import { promptCount } from "@/domain/hackathon";
import { completionPercent } from "@/domain/learning-path";
import { SKILL_LEVELS, teamDistribution } from "@/domain/skill-map";
import { useAppState } from "@/state/store";

/** Team-level results for the L&D manager and the provider. It never names a person. */
export function TeamScreen() {
  const state = useAppState();
  const ids = TEAM.participants.map((p) => p.id);
  const entryMaps = ids.map((id) => state.skillMaps.byParticipant[id]?.entry ?? null);
  const currentMaps = ids.map((id) => state.skillMaps.byParticipant[id]?.current ?? null);
  const mapped = (maps: Array<unknown>) => `${maps.filter(Boolean).length} of ${ids.length} maps`;
  const prompts = ids.reduce((sum, id) => sum + promptCount(state.hackathon, id), 0);
  const runs = Object.values(state.hackathon.taskRuns);
  const practice = ids.flatMap((id) => state.learningPath.byParticipant[id] ?? []);
  const figures = [
    ["Team members", String(ids.length)],
    ["Hackathon tasks handed in", `${runs.filter((r) => r.status === "done").length} of ${runs.length}`],
    ["Prompts to Claude in the hackathon", String(prompts)],
    ["Practice tasks done", `${completionPercent(practice)}%`],
  ];

  return (
    <>
      <PageHeader title={`${TEAM.name}, ${TEAM.customer}`} intro="Adoption and skill growth at team level. Individual maps stay with their owners." />
      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {figures.map(([label, value]) => (
          <Card key={label}>
            <p className="text-sm text-stone-500">{label}</p>
            <p className="mt-1 text-2xl font-semibold tabular-nums">{value}</p>
          </Card>
        ))}
      </div>
      <Card title="People per level, entry interview compared with today">
        <p className="mb-2 text-sm text-stone-500">
          Built from {mapped(entryMaps)} at entry and {mapped(currentMaps)} today. Anyone without a map yet is left out.
        </p>
        <table className="w-full text-left text-sm">
          <thead className="text-stone-500">
            <tr>
              <th className="py-2 font-medium">Capability</th>
              {SKILL_LEVELS.map((level) => (
                <th key={level} className="py-2 text-right font-medium">
                  {level}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {CAPABILITIES.map((capability) => {
              const before = teamDistribution(entryMaps, capability.id);
              const now = teamDistribution(currentMaps, capability.id);
              return (
                <tr key={capability.id} className="border-t border-stone-100">
                  <td className="py-2">{capability.label}</td>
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
