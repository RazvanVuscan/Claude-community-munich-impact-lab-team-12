"use client";

import Link from "next/link";
import { NAV_ITEMS } from "@/app/navigation";
import { Card, PageHeader } from "@/components/ui";
import { CORRECTIONS_HREF, useWaitingCorrections, waitingText } from "@/components/waiting-corrections";
import { HACKATHON } from "@/data/hackathon";
import { TEAM, describeViewer } from "@/data/team";
import { canOpen } from "@/domain/visibility";
import { useViewer } from "@/state/store";

/** The start of the demo path: who is looking, and the screens open to that view. */
export function HomeScreen() {
  const { viewer } = useViewer();
  const who = describeViewer(viewer);
  const items = NAV_ITEMS.filter((item) => canOpen(viewer, item.href));
  const waiting = useWaitingCorrections();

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
              <Card className="h-full transition hover:shadow-float">
                <p className="coord">Step {i + 1}</p>
                <h2 className="mt-1 text-lg font-semibold">{item.label}</h2>
                <p className="mt-1 text-sm text-ink-muted">{item.summary}</p>
                {item.href === CORRECTIONS_HREF && waiting > 0 ? (
                  <p className="mt-2 text-sm font-semibold text-signal-text">{waitingText(waiting)}.</p>
                ) : null}
              </Card>
            </Link>
          </li>
        ))}
      </ol>
    </>
  );
}
