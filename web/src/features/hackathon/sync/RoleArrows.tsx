import { TEAM, roleOf } from "@/data/team";
import type { RoleId } from "@/domain/team";
import type { Conflict, Dependency } from "@/domain/sync";

const SIZE = 360;
const CENTER = SIZE / 2;
const RADIUS = 130;
const NODE = 34;

/** The roles on a circle, so every pair can be joined by a straight arrow. */
function positions(): Record<string, { x: number; y: number }> {
  const result: Record<string, { x: number; y: number }> = {};
  TEAM.roles.forEach((role, i) => {
    const angle = (i / TEAM.roles.length) * 2 * Math.PI - Math.PI / 2;
    result[role.id] = { x: CENTER + RADIUS * Math.cos(angle), y: CENTER + RADIUS * Math.sin(angle) };
  });
  return result;
}

/** A line between two node centres, shortened so it ends at the node's edge. */
function edge(from: { x: number; y: number }, to: { x: number; y: number }, offset: number) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const length = Math.hypot(dx, dy) || 1;
  const [ux, uy] = [dx / length, dy / length];
  // Shift sideways so that A->B and B->A do not draw on top of each other.
  const [sx, sy] = [-uy * offset, ux * offset];
  return {
    x1: from.x + ux * NODE + sx,
    y1: from.y + uy * NODE + sy,
    x2: to.x - ux * (NODE + 6) + sx,
    y2: to.y - uy * (NODE + 6) + sy,
  };
}

/**
 * Who needs what from whom, as arrows between roles: an arrow points from
 * the role that needs something to the role that has to deliver it.
 * Conflicts are drawn as red dashed lines.
 */
export function RoleArrows({ dependencies, conflicts }: { dependencies: Dependency[]; conflicts: Conflict[] }) {
  const at = positions();
  const fromRole = (d: Dependency): RoleId | undefined => roleOf(d.fromParticipantId)?.id;
  return (
    <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="mx-auto w-full max-w-sm" role="img" aria-label="Dependencies between roles">
      <defs>
        <marker id="sync-arrow" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M 0 0 L 10 5 L 0 10 z" fill="var(--ink)" />
        </marker>
      </defs>
      {conflicts.map((c) => {
        const line = edge(at[c.roleIds[0]], at[c.roleIds[1]], 0);
        return <line key={c.id} {...line} stroke="var(--danger)" strokeWidth={3} strokeDasharray="6 5" />;
      })}
      {dependencies.map((d) => {
        const from = fromRole(d);
        if (!from || from === d.toRoleId) return null;
        const line = edge(at[from], at[d.toRoleId], 5);
        return <line key={d.id} {...line} stroke="var(--ink)" strokeWidth={2} markerEnd="url(#sync-arrow)" />;
      })}
      {TEAM.roles.map((role) => {
        const { x, y } = at[role.id];
        const flagged = conflicts.some((c) => c.roleIds.includes(role.id));
        return (
          <g key={role.id}>
            <circle cx={x} cy={y} r={NODE} fill="var(--surface-raised)" stroke={flagged ? "var(--danger)" : "var(--line-strong)"} strokeWidth={2} />
            {role.label.split(" ").map((word, i, words) => (
              <text key={word} x={x} y={y + (i - (words.length - 1) / 2) * 13 + 4} textAnchor="middle" fontSize="11" fill="var(--ink)">
                {word}
              </text>
            ))}
          </g>
        );
      })}
    </svg>
  );
}
