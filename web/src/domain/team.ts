/**
 * People and roles. The platform splits hackathon work along real job roles,
 * so a role id is the key that ties a participant to their tasks.
 */
export type RoleId = "product-owner" | "developer" | "designer" | "qa" | "analyst";

export interface Role {
  id: RoleId;
  label: string;
  /** What this role does day to day, used in prompts and task briefs. */
  focus: string;
}

/** Identifies one participant across every slice of the app state. */
export type ParticipantId = string;

export interface Participant {
  id: ParticipantId;
  name: string;
  roleId: RoleId;
}

export interface Team {
  id: string;
  name: string;
  customer: string;
  /** The company that brings Claude to the customer and supplies the facilitator. */
  provider: string;
  facilitatorName: string;
  /** Length of the learning path in weeks, set by the provider for this team. */
  learningPathWeeks: number;
  lndManagerName: string;
  roles: Role[];
  participants: Participant[];
}

/**
 * Who is looking at the app. There are no real accounts in the prototype,
 * so the header lets the demo presenter switch between these views.
 */
export type Viewer =
  | { kind: "participant"; participantId: ParticipantId }
  | { kind: "facilitator" }
  | { kind: "lnd" };

/** A viewer as one string, for the "View as" select: the participant id, or the kind. */
export function viewerKey(viewer: Viewer): string {
  return viewer.kind === "participant" ? viewer.participantId : viewer.kind;
}

export function viewerFromKey(key: string): Viewer {
  return key === "facilitator" || key === "lnd" ? { kind: key } : { kind: "participant", participantId: key };
}

/** Returns a copy of a participant-keyed record with one participant's value replaced. */
export function withParticipant<Value>(
  byParticipant: Record<ParticipantId, Value>,
  participantId: ParticipantId,
  value: Value,
): Record<ParticipantId, Value> {
  return { ...byParticipant, [participantId]: value };
}
