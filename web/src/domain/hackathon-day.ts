import type { FieldId } from "./skill-map";
import type { RoleId } from "./team";

/**
 * The hackathon day, the same for every template. The learning units are
 * fixed; only the project slice of each cycle changes with the template. The
 * day itself is in data/hackathon-day.ts; what one team does in it is
 * answered by the hackathon plan (domain/hackathon-plan.ts).
 */

/** The roles the day splits the project into in cycle 3. */
export type SliceRole = "product" | "design" | "development" | "business" | "lead";

/** The pattern every template's project follows, one step per cycle. */
export type ProjectStep = "define" | "map" | "slice" | "build" | "stress-test" | "integrate";

export type CycleMode = "together" | "fan-out";

export interface DayLearningUnit {
  title: string;
  points: string[];
}

export interface DayCycle {
  /** 1 to 6, also the cycle id suffix: "cycle-1" to "cycle-6". */
  number: number;
  id: string;
  start: string;
  phase: 1 | 2 | 3;
  phaseLabel: string;
  mode: CycleMode;
  /** How the driver and Claude sessions work in this mode. */
  modeNote: string;
  step: ProjectStep;
  /** The fixed learning unit. The build cycle has one per role, in the day's `roleUnits`. */
  unit: DayLearningUnit;
  /**
   * The fields every role task of this cycle trains. In the build cycle each
   * role builds its own part, so the task trains the fields of the role's piece.
   */
  trains: FieldId[] | "role-piece";
  /** Minutes of learning, building and the closing block. */
  learn: number;
  build: number;
  close: number;
  closeLabel: "Review" | "Sync" | "Dry run";
  /** Something that always happens in this cycle, regardless of the template. */
  note?: string;
  /** The sync checklist runs at the end of this cycle. */
  sync: boolean;
}

export interface DayBreak {
  kind: "kickoff" | "lunch" | "demo";
  start: string;
  minutes: number;
  title: string;
  items: string[];
}

export type DayBlock = ({ kind: "cycle" } & DayCycle) | DayBreak;

/** The fixed day as the hackathon plan needs it. */
export interface HackathonDay {
  /** The cycles in order. */
  cycles: DayCycle[];
  /** Which slice each real job role takes. */
  sliceRoleOf: Record<RoleId, SliceRole>;
  /** The cycle 4 learning unit for each slice role. */
  roleUnits: Record<SliceRole, DayLearningUnit>;
}

/** What a template puts into the fixed day: one project slice per cycle. */
export interface CycleSlice {
  /** What the team works on in this cycle. */
  work: string;
  /** The concrete output at the end of the cycle. */
  output: string;
}

export interface TemplateSlices {
  /** Six slices, cycle 1 to cycle 6. */
  cycles: [CycleSlice, CycleSlice, CycleSlice, CycleSlice, CycleSlice, CycleSlice];
  /** The part each role takes on at the end of cycle 3. */
  roleSplit: Record<SliceRole, string>;
  /** The first version each role builds in cycle 4. */
  firstVersions: Record<SliceRole, string>;
  /** The outside disruption injected in cycle 5. */
  disruption: string;
  /** The integrated demo built in cycle 6. */
  demo: string;
}

export function cycleMinutes(cycle: DayCycle): number {
  return cycle.learn + cycle.build + cycle.close;
}
