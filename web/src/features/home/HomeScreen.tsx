"use client";

import Link from "next/link";
import { NAV_ITEMS, canView } from "@/app/navigation";
import { Card, PageHeader } from "@/components/ui";
import { HACKATHON } from "@/data/hackathon";
import { TEAM, roleById } from "@/data/team";
import { useViewer } from "@/state/store";

/** The start of the demo path: who is looking, and the screens open to that view. */
export function HomeScreen() {
  const { viewer, participant } = useViewer();
  const who = participant
    ? `${participant.name}, ${roleById(participant.roleId)?.label}`
    : viewer.kind === "facilitator"
      ? `${TEAM.facilitatorName}, facilitator from ${TEAM.provider}`
      : `${TEAM.lndManagerName}, L&D manager at ${TEAM.customer}`;
  const items = NAV_ITEMS.filter((item) => canView(item.href, viewer.kind));

  return (
    <>
      <PageHeader
        title={`${TEAM.name} at ${TEAM.customer}`}
        intro={`You are viewing the platform as ${who}. Today's challenge is "${HACKATHON.challenge.title}".`}
      />
      <ol className="grid gap-4 md:grid-cols-2">
        {items.map((item, i) => (
          <li key={item.href}>
            <Link href={item.href} className="block h-full">
              <Card className="h-full transition hover:border-indigo-300">
                <p className="text-xs font-medium uppercase tracking-wide text-stone-500">Step {i + 1}</p>
                <h2 className="mt-1 text-lg font-semibold">{item.label}</h2>
                <p className="mt-1 text-sm text-stone-600">{item.summary}</p>
              </Card>
            </Link>
          </li>
        ))}
      </ol>
    </>
  );
}
