import type { RoleTask } from "@/domain/hackathon";
import type { RoleId } from "@/domain/team";
import { TEAM } from "@/data/team";
import type { Conflict, Dependency } from "./model";

/**
 * Seeded content for the sync, so it runs in demo mode without logged work
 * and without an API key. Lines are written per role and fit every cycle.
 */
const SHOW: Record<RoleId, { claudeDid: string; selfDid: string }> = {
  "product-owner": {
    claudeDid: "Drafted the first version from the colony roster and the shift plan in under two minutes.",
    selfDid: "Cut two goals that nobody could measure on launch day and reordered the rest.",
  },
  developer: {
    claudeDid: "Wrote the first draft of the code and listed the edge cases it had not handled.",
    selfDid: "Found that pickup slots could be double-booked and made Claude add a lock.",
  },
  designer: {
    claudeDid: "Proposed five screens and critiqued them against the glove constraint.",
    selfDid: "Tested the buttons on a phone with gloves on and doubled their size.",
  },
  qa: {
    claudeDid: "Listed twelve risks for the lunch rush and ranked them by impact.",
    selfDid: "Removed four risks that tested nothing and added the network outage Claude missed.",
  },
  analyst: {
    claudeDid: "Estimated demand per dish with its assumptions spelled out.",
    selfDid: "Checked the break length against the shift plan: 20 minutes, not 45, and corrected the peak.",
  },
};

export function seededShow(roleId: RoleId, task: RoleTask) {
  return { output: `${task.expectedResult} (${task.title.toLowerCase()})`, ...SHOW[roleId] };
}

/** One dependency per person: who needs what from which role. */
const NEEDS: Record<RoleId, [to: RoleId, need: string]> = {
  "product-owner": ["analyst", "the demand numbers behind the three launch goals"],
  developer: ["designer", "the final screen list, so the order API matches the flow"],
  designer: ["developer", "which order states the API can return, to show them on screen"],
  qa: ["developer", "the endpoint's limit per minute, to test the lunch rush against it"],
  analyst: ["product-owner", "the launch goals the dashboard has to track"],
};

/** A seeded contradiction between two parts of the build. */
const CONFLICT: Omit<Conflict, "id"> = {
  roleIds: ["developer", "analyst"],
  text: "The API plans 45-minute pickup windows, but the demand estimate assumes a 20-minute lunch break.",
};

export function seededConnect(cycleId: string): { dependencies: Dependency[]; conflicts: Conflict[] } {
  const dependencies = TEAM.participants.map((p) => {
    const [toRoleId, need] = NEEDS[p.roleId];
    return { id: `${cycleId}-dep-${p.id}`, fromParticipantId: p.id, toRoleId, need };
  });
  return { dependencies, conflicts: [{ id: `${cycleId}-conflict-1`, ...CONFLICT }] };
}

/** What Claude drafts when an accepted result is merged into the shared build. */
export function mergeDraft(output: string, authorName: string, roleLabel: string): string {
  return `Add "${output}" by ${authorName} (${roleLabel}) to the shared build. Keep the original wording, link it to the items it depends on, and mark the assumptions it rests on as checked.`;
}
