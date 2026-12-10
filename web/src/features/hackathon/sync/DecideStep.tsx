"use client";

import { Button, Card } from "@/components/ui";
import { TEAM, roleOf } from "@/data/team";
import { withDecision, withMerge, type SyncRecord, type SyncState, type Verdict } from "@/domain/sync";
import { personName, VERDICT_LABEL } from "./model";
import { mergeDraft } from "./seed";

const VERDICTS: Verdict[] = ["accepted", "rework", "dropped"];

const VERDICT_LOOK: Record<Verdict, string> = {
  accepted: "bg-teal-600 text-white border-teal-600",
  rework: "bg-amber-500 text-white border-amber-500",
  dropped: "bg-stone-600 text-white border-stone-600",
};

/**
 * Step 3: the team marks each result and names one approver per accepted
 * result. Claude drafts the merge into the shared build; the approver, a
 * human, approves it in their own view, and only then does the result enter
 * the build. Changing a decision takes the result out of the build again.
 */
export function DecideStep({
  record,
  changeSync,
  viewerId,
}: {
  record: SyncRecord;
  changeSync: (change: (slice: SyncState) => SyncState) => void;
  viewerId: string | null;
}) {
  const decide = (participantId: string, verdict: Verdict, approverId: string | null) =>
    changeSync((slice) => withDecision(slice, record.cycleId, participantId, { verdict, approverId }, new Date().toISOString()));

  const approveMerge = (participantId: string, text: string) =>
    changeSync((slice) => withMerge(slice, record.cycleId, participantId, text, new Date().toISOString()));

  return (
    <ul className="space-y-3">
      {record.shown.map((shown) => {
        const decision = record.decisions[shown.participantId];
        const author = TEAM.participants.find((p) => p.id === shown.participantId);
        return (
          <li key={shown.participantId} className="rounded-lg border border-stone-200 p-3 text-sm">
            <p>
              <span className="font-semibold">{author?.name}</span>
              <span className="text-stone-500"> · {roleOf(shown.participantId)?.label}</span>
            </p>
            <p className="mt-1">{shown.output}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {VERDICTS.map((verdict) => (
                <button
                  key={verdict}
                  type="button"
                  aria-pressed={decision?.verdict === verdict}
                  onClick={() => decide(shown.participantId, verdict, verdict === "accepted" ? (decision?.approverId ?? null) : null)}
                  className={`rounded-full border px-3 py-1 text-xs font-medium ${decision?.verdict === verdict ? VERDICT_LOOK[verdict] : "border-stone-300 text-stone-700 hover:bg-stone-50"}`}
                >
                  {VERDICT_LABEL[verdict]}
                </button>
              ))}
            </div>
            {decision?.verdict === "accepted" ? (
              <div className="mt-3 space-y-2 rounded-md bg-stone-50 p-2">
                <label className="flex flex-wrap items-center gap-2">
                  <span>Approver</span>
                  <select
                    className="rounded-md border border-stone-300 px-2 py-1"
                    value={decision.approverId ?? ""}
                    onChange={(e) => decide(shown.participantId, "accepted", e.target.value || null)}
                  >
                    <option value="">Choose one person</option>
                    {TEAM.participants
                      .filter((p) => p.id !== shown.participantId)
                      .map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                  </select>
                </label>
                {decision.approverId ? (
                  <>
                    <p>
                      <span className="text-xs font-semibold uppercase tracking-wide text-stone-500">Claude&apos;s merge draft: </span>
                      {mergeDraft(shown.output, author?.name ?? "", roleOf(shown.participantId)?.label ?? "")}
                    </p>
                    {decision.mergedAt ? (
                      <p className="text-teal-700">Merged into the shared build, approved by {personName(decision.approverId)}.</p>
                    ) : (
                      <span className="inline-flex flex-wrap items-center gap-2">
                        <Button disabled={viewerId !== decision.approverId} onClick={() => approveMerge(shown.participantId, shown.output)}>
                          Approve merge as {personName(decision.approverId)}
                        </Button>
                        {viewerId !== decision.approverId ? (
                          <span className="text-xs text-stone-500">Only the approver can approve. Switch to {personName(decision.approverId)}&apos;s view.</span>
                        ) : null}
                      </span>
                    )}
                  </>
                ) : null}
              </div>
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}

/** Every decision of this sync in order, with its time and approver; changed decisions stay listed. */
export function DecisionLog({ record }: { record: SyncRecord }) {
  return (
    <Card title="Decision log">
      {record.log.length === 0 ? (
        <p className="text-sm text-stone-500">No decisions yet. They are made in step 3.</p>
      ) : (
        <ol className="space-y-2 text-sm">
          {record.log.map((entry, i) => (
            <li key={i}>
              <span className="font-medium">{personName(entry.participantId)}</span>:{" "}
              {entry.merged
                ? `merged into the shared build, approved by ${personName(entry.approverId ?? "")}`
                : `${VERDICT_LABEL[entry.verdict]}${entry.verdict === "accepted" ? (entry.approverId ? `, approver ${personName(entry.approverId)}` : ", no approver yet") : ""}`}
              <span className="block text-xs text-stone-500">{new Date(entry.at).toLocaleTimeString()}</span>
            </li>
          ))}
        </ol>
      )}
    </Card>
  );
}
