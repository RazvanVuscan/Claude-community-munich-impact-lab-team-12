import { TEAM, roleById } from "@/data/team";
import type { ParticipantId } from "@/domain/team";
import { useAppState, useViewer } from "@/state/store";
import { firstName } from "./display";
import s from "./skill-map.module.css";

/**
 * Demo helper: the "View as" switch in the header, as one row of people on
 * this screen. It switches who is looking, so each map still opens only for
 * its own participant.
 */
export function OtherPeople({ current }: { current: ParticipantId }) {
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
