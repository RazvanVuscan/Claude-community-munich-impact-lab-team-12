import { DEFAULT_LEARNING_PATH_WEEKS } from "@/domain/learning-path";
import type { Team, Viewer } from "@/domain/team";

/** The one demo team. Names and companies are invented. */
export const TEAM: Team = {
  id: "team-kolibri",
  name: "Team Kolibri",
  customer: "Nordwind Logistics",
  provider: "Alpenglow AI Services",
  facilitatorName: "Lena Fischer",
  learningPathWeeks: DEFAULT_LEARNING_PATH_WEEKS,
  lndManagerName: "Henrik Vogt",
  roles: [
    { id: "product-owner", label: "Product Owner", focus: "sets goals, writes and prioritises the backlog, talks to stakeholders" },
    { id: "developer", label: "Developer", focus: "designs and builds the software, reviews code" },
    { id: "designer", label: "UX Designer", focus: "researches users, designs flows and screens" },
    { id: "qa", label: "QA Engineer", focus: "finds risks, writes and runs tests, guards release quality" },
    { id: "analyst", label: "Data Analyst", focus: "sizes problems with data, builds reports and forecasts" },
  ],
  participants: [
    { id: "p-mara", name: "Mara Lindner", roleId: "product-owner" },
    { id: "p-jonas", name: "Jonas Weber", roleId: "developer" },
    { id: "p-aylin", name: "Aylin Demir", roleId: "designer" },
    { id: "p-tomasz", name: "Tomasz Kowalski", roleId: "qa" },
    { id: "p-sophie", name: "Sophie Brandt", roleId: "analyst" },
  ],
};

/** The participant the demo follows by default. */
export const LEAD_PARTICIPANT_ID = "p-mara";

export function participantById(id: string) {
  return TEAM.participants.find((p) => p.id === id);
}

export function roleById(id: string) {
  return TEAM.roles.find((r) => r.id === id);
}

export function roleOf(participantId: string) {
  const participant = participantById(participantId);
  return participant ? roleById(participant.roleId) : undefined;
}

/** Who a view belongs to, in words, for example "Mara Lindner, Product Owner". */
export function describeViewer(viewer: Viewer): string {
  if (viewer.kind === "facilitator") return `${TEAM.facilitatorName}, facilitator from ${TEAM.provider}`;
  if (viewer.kind === "lnd") return `${TEAM.lndManagerName}, L&D manager at ${TEAM.customer}`;
  const participant = participantById(viewer.participantId);
  return participant ? `${participant.name}, ${roleById(participant.roleId)?.label}` : "an unknown participant";
}
