import { StatusPill } from "@/components/ui";
import { TEAM, roleById } from "@/data/team";
import { promptCount, runOf } from "@/domain/hackathon";
import type { Participant } from "@/domain/team";
import type { HackathonTemplate } from "@/features/templates/types";
import { useSlice } from "@/state/store";
import type { DayCycle } from "./day-structure";
import { dayTask } from "./day-tasks";

/**
 * How each role is using Claude in this cycle, as one card per role on the
 * canvas. Hackathon work is shared team work, so the team and the facilitator
 * see this view; the L&D manager does not. The viewer's own card is ringed.
 */
export function TeamRoute({ cycle, template, viewer }: { cycle: DayCycle; template: HackathonTemplate; viewer: Participant | null }) {
  const [hackathon] = useSlice("hackathon");
  return (
    <section aria-labelledby="team-route-title">
      <h2 id="team-route-title" className="coord mb-3">
        How each role is using Claude
      </h2>
      <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        {TEAM.participants.map((p) => {
          const task = dayTask(template, cycle, p.roleId);
          const you = viewer?.id === p.id;
          const prompts = promptCount(hackathon, p.id);
          return (
            <li
              key={p.id}
              className={`flex flex-col gap-1.5 rounded-md bg-surface-raised p-3 shadow-card ${you ? "border-2 border-signal" : "border border-line-strong"}`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="coord">{roleById(p.roleId)?.label}</span>
                {you ? <span className="text-xs font-semibold text-signal-text">You</span> : null}
              </div>
              <span className="font-semibold">{p.name.split(" ")[0]}</span>
              <span className="flex-1 text-[13px] leading-[18px] text-ink-muted">{task.title}</span>
              <span className="mt-1 flex flex-wrap items-center justify-between gap-2">
                <StatusPill status={runOf(hackathon, task.id, p.id).status} />
                <span className="font-mono text-xs text-ink-muted tabular-nums">
                  {prompts} {prompts === 1 ? "prompt" : "prompts"}
                </span>
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
