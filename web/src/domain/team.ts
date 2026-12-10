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

export interface Participant {
  id: string;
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
  lndManagerName: string;
  roles: Role[];
  participants: Participant[];
}

/**
 * Who is looking at the app. There are no real accounts in the prototype,
 * so the header lets the demo presenter switch between these views.
 */
export type Viewer =
  | { kind: "participant"; participantId: string }
  | { kind: "facilitator" }
  | { kind: "lnd" };
