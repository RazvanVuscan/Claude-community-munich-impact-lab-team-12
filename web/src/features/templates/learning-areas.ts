import { FIELDS, SKILL_AREAS } from "@/data/fields";
import type { Field, FieldId, SkillArea } from "@/domain/skill-map";
import type { HackathonTemplate } from "@/domain/template";

/**
 * What a template trains, read from the role pieces rather than written by
 * hand: a field counts once for every role whose work targets it. A field that
 * at least `FOCUS_THRESHOLD` roles practise is a focus field of the template.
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
  /** Fields at least `FOCUS_THRESHOLD` roles practise, most practised first. */
  focusFields: FieldTouch[];
  areas: AreaFocus[];
}

/** A template together with what it trains, the row every list on the screen shows. */
export interface TemplateRow {
  template: HackathonTemplate;
  focus: TemplateFocus;
}

export const FOCUS_THRESHOLD = 2;

export function isFocus(roles: number): boolean {
  return roles >= FOCUS_THRESHOLD;
}

export function templateFocus(template: HackathonTemplate): TemplateFocus {
  const roles = new Map<FieldId, number>();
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
  return { focusFields: touches.filter((touch) => isFocus(touch.roles)), areas };
}

/** How many roles of the template practise a field, 0 when none does. */
export function rolesPractising(focus: TemplateFocus, fieldId: FieldId): number {
  for (const area of focus.areas) {
    const touch = area.fields.find((candidate) => candidate.field.id === fieldId);
    if (touch) return touch.roles;
  }
  return 0;
}

/** Whether one of the template's focus fields lies in the area. */
export function focusesOnArea(focus: TemplateFocus, areaId: string): boolean {
  return focus.focusFields.some((touch) => touch.field.areaId === areaId);
}
