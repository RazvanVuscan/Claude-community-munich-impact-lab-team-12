"use client";

import { Button, Card } from "@/components/ui";
import { TEAM, roleOf } from "@/data/team";
import type { SyncRecord, Verdict } from "@/domain/sync";
import { approveMerge, decideOnResult } from "@/domain/team-work";
import { canApproveMerge } from "@/domain/visibility";
import { updateState } from "@/state/store";
import { personName, VERDICT_LABEL } from "./model";
import { mergeDraft } from "./seed";
import { SYNC_DAY } from "./sync-day";

const VERDICTS: Verdict[] = ["accepted", "rework", "dropped"];

const VERDICT_LOOK: Record<Verdict, string> = {
  accepted: "border-ink bg-ink text-on-ink",
  rework: "border-ink bg-ink text-on-ink",
  dropped: "border-ink bg-ink text-on-ink",
};

/**
 * Step 3: the team marks each result and names one approver per accepted
 * result. Claude drafts the merge into the shared build; the approver, a
 * human, approves it in their own view, and only then does the result enter
 * the build. Changing a decision takes the result out of the build again.
 */
export function DecideStep({ record, viewerId }: { record: SyncRecord; viewerId: string | null }) {
  const decide = (participantId: string, verdict: Verdict, approverId: string | null) => {
    const at = new Date().toISOString();
    updateState((state) => decideOnResult(state, record.cycleId, participantId, { verdict, approverId }, at, SYNC_DAY));
  };

  // The domain checks that the viewer is the approver; the button only says so.
  const approve = (participantId: string) => {
    const at = new Date().toISOString();
    if (viewerId) updateState((state) => approveMerge(state, record.cycleId, participantId, viewerId, at, SYNC_DAY));
  };

  return (
    <ul className="space-y-3">
      {record.shown.map((shown) => {
        const decision = record.decisions[shown.participantId];
        const author = TEAM.participants.find((p) => p.id === shown.participantId);
        return (
          <li key={shown.participantId} className="rounded-lg border border-line p-3 text-sm">
            <p>
              <span className="font-semibold">{author?.name}</span>
              <span className="text-ink-muted"> · {roleOf(shown.participantId)?.label}</span>
            </p>
            <p className="mt-1">{shown.output}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {VERDICTS.map((verdict) => (
                <button
                  key={verdict}
                  type="button"
                  aria-pressed={decision?.verdict === verdict}
                  onClick={() => decide(shown.participantId, verdict, verdict === "accepted" ? (decision?.approverId ?? null) : null)}
                  className={`rounded-full border px-3 py-1 text-xs font-medium ${decision?.verdict === verdict ? VERDICT_LOOK[verdict] : "border-control text-ink hover:bg-surface-sunken"}`}
                >
                  {VERDICT_LABEL[verdict]}
                </button>
              ))}
            </div>
            {decision?.verdict === "accepted" ? (
              <div className="mt-3 space-y-2 rounded-md bg-surface-sunken p-2">
                <label className="flex flex-wrap items-center gap-2">
                  <span>Approver</span>
                  <select
                    className="rounded-sm border-[1.5px] border-control bg-surface-raised px-2 py-1"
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
                      <span className="coord">Claude&apos;s merge draft: </span>
                      {mergeDraft(shown.output, author?.name ?? "", roleOf(shown.participantId)?.label ?? "")}
                    </p>
                    {decision.mergedAt ? (
                      <p className="font-medium text-ink">Merged into the shared build, approved by {personName(decision.approverId)}.</p>
                    ) : (
                      <span className="inline-flex flex-wrap items-center gap-2">
                        <Button disabled={!canApproveMerge(viewerId, decision.approverId)} onClick={() => approve(shown.participantId)}>
                          Approve merge as {personName(decision.approverId)}
                        </Button>
                        {!canApproveMerge(viewerId, decision.approverId) ? (
                          <span className="text-xs text-ink-muted">Only the approver can approve. Switch to {personName(decision.approverId)}&apos;s view.</span>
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
        <p className="text-sm text-ink-muted">No decisions yet. They are made in step 3.</p>
      ) : (
        <ol className="space-y-2 text-sm">
          {record.log.map((entry, i) => (
            <li key={i}>
              <span className="font-medium">{personName(entry.participantId)}</span>:{" "}
              {entry.merged
                ? `merged into the shared build, approved by ${personName(entry.approverId ?? "")}`
                : `${VERDICT_LABEL[entry.verdict]}${entry.verdict === "accepted" ? (entry.approverId ? `, approver ${personName(entry.approverId)}` : ", no approver yet") : ""}`}
              <span className="block text-xs text-ink-muted">{new Date(entry.at).toLocaleTimeString()}</span>
            </li>
          ))}
        </ol>
      )}
    </Card>
  );
}
