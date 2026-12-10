import { Card } from "@/components/ui";
import type { Shortlist as ShortlistData } from "./recommend";

/** The top challenges for the team, from its entry interviews, each with the reason it was picked. */
export function Shortlist({ teamName, shortlist }: { teamName: string; shortlist: ShortlistData }) {
  const { standing, picks } = shortlist;
  if (!picks.length) {
    return (
      <Card title={`Recommended for ${teamName}`} className="mb-6">
        <p className="text-sm text-ink-muted">No entry interview is done yet. The shortlist appears once the first skill map exists.</p>
      </Card>
    );
  }

  return (
    <Card title={`Recommended for ${teamName}`} className="mb-6">
      <p className="mb-4 text-sm text-ink-muted">
        Based on {standing.mapped} of {standing.total} entry interviews. Challenges score higher when each role&apos;s work trains fields where
        that person is still open or tried. Built from every entry map, shared or private, so like the team results it names no one and only
        the facilitator and the L&amp;D manager see it.
      </p>
      <ol className="grid gap-3 lg:grid-cols-3">
        {picks.map((pick, i) => (
          <li key={pick.template.id} className="flex flex-col rounded-md border border-line-strong bg-surface-raised p-4">
            <div className="flex items-baseline justify-between gap-2">
              <span className="coord">Pick {i + 1}</span>
              <span className="font-mono text-[13px] font-semibold tabular-nums text-ink">{pick.match}% match</span>
            </div>
            <a href={`#${pick.template.id}`} className="mt-1 rounded-sm font-semibold hover:underline hover:decoration-signal hover:underline-offset-4">
              {pick.template.title}
            </a>
            <p className="mt-1 text-sm text-ink-muted">{pick.reason}</p>
            {pick.fieldsToLearn.length ? (
              <>
                <p className="mt-auto pt-3 text-xs font-medium text-ink-muted">Still open or tried for most of the team</p>
                <ul className="mt-1 flex flex-wrap gap-1">
                  {pick.fieldsToLearn.map(({ touch, notYetSolid }) => (
                    <li
                      key={touch.field.id}
                      title={`${notYetSolid} of ${standing.mapped} people are still open or tried here`}
                      className="rounded-sm px-2 py-0.5 text-xs text-ink ring-1 ring-inset ring-line-strong"
                    >
                      {touch.field.label} <span className="font-mono tabular-nums text-ink-muted">{notYetSolid}/{standing.mapped}</span>
                    </li>
                  ))}
                </ul>
              </>
            ) : null}
          </li>
        ))}
      </ol>
    </Card>
  );
}
