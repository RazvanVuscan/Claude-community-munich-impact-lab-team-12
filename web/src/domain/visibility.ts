import type { ParticipantMaps } from "./skill-map";
import type { ParticipantId, Viewer } from "./team";

/**
 * Who sees what, as one policy over the viewer and what they look at. It
 * mirrors the "Who sees what" table in docs/architecture.md, and a test holds
 * the two together. The menu, the route guard, the home page and every screen
 * that shows or changes someone's data ask it; a hidden link or a disabled
 * button only shows its answer.
 *
 * The policy is closed by default: a screen it does not list is open to no one.
 */

export type ViewerKind = Viewer["kind"];

export const VIEWER_KINDS: readonly ViewerKind[] = ["participant", "facilitator", "lnd"];

/** What a screen shows, which decides who may open it. */
type Audience = "everyone" | "own-data" | "hackathon" | "team-level";

const AUDIENCE: Record<Audience, readonly ViewerKind[]> = {
  /** The home page and the templates menu, which show nothing about a person. */
  everyone: ["participant", "facilitator", "lnd"],
  /** A participant's own entry interview, skill map and learning path. */
  "own-data": ["participant"],
  /** The hackathon and its syncs: how each role used Claude, seen by the team and the facilitator. */
  hackathon: ["participant", "facilitator"],
  /** Figures built from every skill map, shared or private, that never name a person. */
  "team-level": ["facilitator", "lnd"],
};

/**
 * Every screen of the app by its address, and what it shows. A new page needs
 * a line here before anyone can open it; a test checks that every page has one.
 */
const SCREENS: Record<string, Audience> = {
  "/": "everyone",
  "/interview": "own-data",
  "/templates": "everyone",
  "/hackathon": "hackathon",
  "/hackathon/sync": "hackathon",
  "/skill-map": "own-data",
  "/team": "team-level",
};

/** Old addresses that redirect to a screen. They follow the rule of the screen they lead to. */
export const REDIRECTS: Record<string, string> = {
  "/learning-path": "/skill-map",
};

/** Every address the policy has a rule for, redirects included. */
export const KNOWN_PATHS: readonly string[] = [...Object.keys(SCREENS), ...Object.keys(REDIRECTS)];

/** An address without query, hash or trailing slash, so "/team/" and "/team?x" meet the rule for "/team". */
function screenPath(pathname: string): string {
  const path = pathname.split(/[?#]/, 1)[0] || "/";
  const trimmed = path.length > 1 ? path.replace(/\/+$/, "") : path;
  return REDIRECTS[trimmed] ?? trimmed;
}

/**
 * Is there a screen at this address at all? An address no page answers is a
 * "not found", not a screen hidden from this view. Every page has a rule here
 * (the navigation test checks it), so an unknown address has no page behind it.
 */
export function isKnownPath(pathname: string): boolean {
  return Object.hasOwn(SCREENS, screenPath(pathname));
}

/** May this viewer open the screen at this address? An address the policy does not list is closed. */
export function canOpen(viewer: Viewer, pathname: string): boolean {
  const audience = SCREENS[screenPath(pathname)];
  return audience !== undefined && AUDIENCE[audience].includes(viewer.kind);
}

/**
 * May this viewer see team-level results, such as the team results screen and
 * the template shortlist? They are built from private maps too, so only the
 * facilitator and the L&D manager see them, never a participant.
 */
export function canSeeTeamResults(viewer: Viewer): boolean {
  return AUDIENCE["team-level"].includes(viewer.kind);
}

/** The participant behind a view, or null for the facilitator and the L&D manager. */
export function participantOf(viewer: Viewer): ParticipantId | null {
  return viewer.kind === "participant" ? viewer.participantId : null;
}

/**
 * May this viewer see this participant's skill map? A participant always sees
 * their own. A teammate sees it only once its owner shared it with the team.
 * The facilitator and the L&D manager never see a single person's map.
 */
export function canSeeSkillMap(viewer: Viewer, ownerId: ParticipantId, maps: Pick<ParticipantMaps, "shared"> | undefined): boolean {
  const viewerId = participantOf(viewer);
  if (viewerId === null) return false;
  return viewerId === ownerId || maps?.shared === true;
}

/**
 * May the participant behind a view approve the merge of a result into the
 * shared build? Only the approver the team named in the sync may. It takes the
 * acting participant's id, null when no participant is looking, so a state
 * change that guards the merge can ask the same rule.
 */
export function canApproveMerge(actorId: ParticipantId | null, approverId: ParticipantId | null): boolean {
  return actorId !== null && actorId === approverId;
}
