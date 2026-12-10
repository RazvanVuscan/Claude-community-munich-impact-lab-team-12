"use client";

import { useId, type KeyboardEvent } from "react";
import { SKILL_AREAS, fieldsInArea } from "@/data/fields";
import { levelOf, type FieldId, type SkillMap } from "@/domain/skill-map";
import { LEVEL_TEXT, levelSummary } from "./levels";
import s from "./skill-map.module.css";

/** Pointy-top hexes on axial coordinates: each area is an island of three fields. */
const SIZE = 48;
const SQ3 = Math.sqrt(3);
const ISLAND_OFFSETS: Array<[number, number]> = [
  [0, 0],
  [1, 0],
  [0, 1],
];
/** Distance between island centres, in hex widths. */
const ISLAND_SPACING = 3.1;

function px(q: number, r: number): [number, number] {
  return [SIZE * SQ3 * (q + r / 2), SIZE * 1.5 * r];
}

function hex(cx: number, cy: number, size: number): string {
  const points: string[] = [];
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI / 180) * (60 * i - 30);
    points.push(`${(cx + size * Math.cos(a)).toFixed(1)},${(cy + size * Math.sin(a)).toFixed(1)}`);
  }
  return points.join(" ");
}

interface Placed {
  id: FieldId;
  label: string;
  short: string;
  x: number;
  y: number;
}

const ISLANDS = SKILL_AREAS.map((area, i) => {
  const tiles: Placed[] = fieldsInArea(area.id).map((field, j) => {
    const [dq, dr] = ISLAND_OFFSETS[j] ?? [j - 1, 1];
    const [x, y] = px(dq, dr);
    return { id: field.id, label: field.label, short: field.short, x: x + i * ISLAND_SPACING * SIZE * SQ3, y };
  });
  const x = tiles.reduce((sum, t) => sum + t.x, 0) / Math.max(tiles.length, 1);
  return { area, tiles, x };
});
const ALL_TILES = ISLANDS.flatMap((i) => i.tiles);
const MIN_X = Math.min(...ALL_TILES.map((t) => t.x));
const MAX_X = Math.max(...ALL_TILES.map((t) => t.x));
const MAX_Y = Math.max(...ALL_TILES.map((t) => t.y));
const TOP = -SIZE * 1.6;
const VIEW = {
  x: MIN_X - 1.7 * SIZE,
  y: TOP - 52,
  w: MAX_X - MIN_X + 3.4 * SIZE,
  h: MAX_Y + SIZE * 1.9 - (TOP - 52),
};

export interface TileMark {
  /** Text in the accent circle, such as a cycle number or "+1". */
  badge?: string;
  dim?: boolean;
}

export function HexMap({
  map,
  selected,
  marks,
  onSelect,
}: {
  map: SkillMap | null;
  selected: FieldId;
  marks: Record<FieldId, TileMark>;
  onSelect: (id: FieldId) => void;
}) {
  const fogId = `fog-${useId().replace(/:/g, "")}`;
  const gridId = `${fogId}-grid`;
  const onKey = (id: FieldId) => (e: KeyboardEvent) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onSelect(id);
    }
  };

  return (
    <div className={s.mapFrame}>
      <svg
        viewBox={`${VIEW.x.toFixed(0)} ${VIEW.y.toFixed(0)} ${VIEW.w.toFixed(0)} ${VIEW.h.toFixed(0)}`}
        role="group"
        aria-label="Skill map as an archipelago: one island per area, one tile per field"
      >
        <defs>
          <pattern id={fogId} width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <rect className={s.fogBg} width="7" height="7" />
            <line className={s.fogLine} x1="0" y1="0" x2="0" y2="7" />
          </pattern>
          <pattern id={gridId} width="64" height="64" patternUnits="userSpaceOnUse">
            <path className={s.seaGrid} d="M64 0H0V64" />
          </pattern>
        </defs>
        <rect className={s.sea} x={VIEW.x} y={VIEW.y} width={VIEW.w} height={VIEW.h} />
        <rect x={VIEW.x} y={VIEW.y} width={VIEW.w} height={VIEW.h} fill={`url(#${gridId})`} />
        {ALL_TILES.map((t) => (
          <polygon key={`sh-${t.id}`} className={s.shallow} points={hex(t.x, t.y, SIZE * 1.55)} />
        ))}
        {ALL_TILES.map((t) => (
          <polygon key={`co-${t.id}`} className={s.coast} points={hex(t.x, t.y, SIZE * 1.16)} />
        ))}
        {ISLANDS.map(({ area, tiles, x }) => (
          <g key={area.id}>
            {tiles.map((t) => {
              const level = levelOf(map, t.id);
              const mark = marks[t.id] ?? {};
              const lines = t.short.split("\n");
              const shift = mark.badge ? 5 : 0;
              const cls = [s.tileG, s[`st-${level}`], t.id === selected ? s.tileSel : "", mark.dim ? s.tileDim : ""].join(" ");
              const bx = t.x + SIZE * 0.42;
              const by = t.y - SIZE * 0.58;
              return (
                <g
                  key={t.id}
                  className={cls}
                  tabIndex={0}
                  role="button"
                  aria-pressed={t.id === selected}
                  aria-label={`${t.label}, ${LEVEL_TEXT[level].label}`}
                  onClick={() => onSelect(t.id)}
                  onKeyDown={onKey(t.id)}
                >
                  <polygon
                    className={s.tile}
                    points={hex(t.x, t.y, SIZE * 0.94)}
                    style={level === "open" ? { fill: `url(#${fogId})` } : undefined}
                  />
                  {lines.length === 1 ? (
                    <text className={s.tl} x={t.x.toFixed(1)} y={(t.y + 4.5 + shift).toFixed(1)}>
                      {lines[0]}
                    </text>
                  ) : (
                    <>
                      <text className={s.tl} x={t.x.toFixed(1)} y={(t.y - 3 + shift).toFixed(1)}>
                        {lines[0]}
                      </text>
                      <text className={s.tl} x={t.x.toFixed(1)} y={(t.y + 12 + shift).toFixed(1)}>
                        {lines[1]}
                      </text>
                    </>
                  )}
                  {mark.badge ? (
                    <>
                      <circle className={s.badge} cx={bx.toFixed(1)} cy={by.toFixed(1)} r={10} />
                      <text className={s.badgeT} x={bx.toFixed(1)} y={(by + 4).toFixed(1)}>
                        {mark.badge}
                      </text>
                    </>
                  ) : null}
                </g>
              );
            })}
            <text className={s.isleName} x={x.toFixed(1)} y={(TOP - 22).toFixed(1)}>
              {area.label}
            </text>
            <text className={s.isleSub} x={x.toFixed(1)} y={(TOP - 5).toFixed(1)}>
              {levelSummary(tiles.map((t) => levelOf(map, t.id)))}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}
