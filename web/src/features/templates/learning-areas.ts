import { FIELDS, SKILL_AREAS } from "@/data/fields";
import type { Field, SkillArea } from "@/domain/skill-map";
import type { HackathonTemplate } from "./types";

/**
 * What a template teaches, read from the role pieces rather than written by
 * hand: a field counts once for every role whose work targets it. A field that
 * at least two roles practise is a main learning area of the template.
 */
export interface FieldTouch {
  field: Field;
  roles: number;
}

export interface AreaFocus {
  area: SkillArea;
  /** Role pieces that touch a field in this area. */
  touches: number;
  fields: FieldTouch[];
}

export interface TemplateFocus {
  main: FieldTouch[];
  areas: AreaFocus[];
}

const MAIN_THRESHOLD = 2;

export function templateFocus(template: HackathonTemplate): TemplateFocus {
  const roles = new Map<string, number>();
  for (const piece of template.pieces) {
    for (const id of new Set(piece.fieldIds)) roles.set(id, (roles.get(id) ?? 0) + 1);
  }
  const touches: FieldTouch[] = FIELDS.filter((field) => roles.has(field.id))
    .map((field) => ({ field, roles: roles.get(field.id) ?? 0 }))
    .sort((a, b) => b.roles - a.roles);
  const areas = SKILL_AREAS.map((area) => {
    const fields = touches.filter((touch) => touch.field.areaId === area.id);
    return { area, fields, touches: fields.reduce((sum, touch) => sum + touch.roles, 0) };
  });
  return { main: touches.filter((touch) => touch.roles >= MAIN_THRESHOLD), areas };
}

