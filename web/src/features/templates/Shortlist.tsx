import { Card } from "@/components/ui";
import type { Shortlist as ShortlistData } from "./recommend";

/** The top challenges for the team, from its entry interviews, each with the reason it was picked. */
export function Shortlist({ teamName, shortlist }: { teamName: string; shortlist: ShortlistData }) {
  const { standing, picks } = shortlist;
  if (!picks.length) {
    return (
      <Card title={`Recommended for ${teamName}`} className="mb-6">
        <p className="text-sm text-stone-600">No entry interview is done yet. The shortlist appears once the first skill map exists.</p>
      </Card>
    );
  }

  return (
    <Card title={`Recommended for ${teamName}`} className="mb-6">
      <p className="mb-4 text-sm text-stone-500">
        Based on {standing.mapped} of {standing.total} entry interviews. Challenges score higher when each role&apos;s work trains fields where
        that person is still open or tried. Built from every entry map, shared or private, so like the team results it names no one and only
        the facilitator and the L&amp;D manager see it.
      </p>
      <ol className="grid gap-3 lg:grid-cols-3">
        {picks.map((pick, i) => (
          <li key={pick.template.id} className="flex flex-col rounded-lg border border-stone-200 p-4">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-xs font-medium uppercase tracking-wide text-stone-500">Pick {i + 1}</span>
              <span className="text-sm font-semibold tabular-nums text-indigo-700">{pick.match}% match</span>
            </div>
            <a href={`#${pick.template.id}`} className="mt-1 font-semibold hover:text-indigo-700">
              {pick.template.title}
            </a>
            <p className="mt-1 text-sm text-stone-600">{pick.reason}</p>
            {pick.fieldsToLearn.length ? (
              <>
                <p className="mt-auto pt-3 text-xs font-medium text-stone-500">Still open or tried for most of the team</p>
                <ul className="mt-1 flex flex-wrap gap-1">
                  {pick.fieldsToLearn.map(({ touch, notYetSolid }) => (
                    <li
                      key={touch.field.id}
                      title={`${notYetSolid} of ${standing.mapped} people are still open or tried here`}
                      className="rounded-md bg-amber-50 px-2 py-0.5 text-xs text-amber-900"
                    >
                      {touch.field.label} <span className="tabular-nums text-amber-700">{notYetSolid}/{standing.mapped}</span>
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
