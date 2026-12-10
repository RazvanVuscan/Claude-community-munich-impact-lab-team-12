"use client";

import { Button, Card } from "@/components/ui";
import { TEAM, roleOf } from "@/data/team";
import { useSlice } from "@/state/store";
import { personName, VERDICT_LABEL, type Decision, type SyncRecord, type Verdict } from "./model";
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
 * human, approves it, and only then does the result enter the build.
 */
export function DecideStep({ record, change }: { record: SyncRecord; change: (change: (r: SyncRecord) => SyncRecord) => void }) {
  const [, updateSync] = useSlice("sync");

  const decide = (participantId: string, patch: Partial<Decision>) =>
    change((r) => {
      const previous = r.decisions[participantId];
      const decision: Decision = {
        participantId,
        verdict: previous?.verdict ?? "accepted",
        approverId: previous?.approverId ?? null,
        mergedAt: null,
        ...patch,
        decidedAt: new Date().toISOString(),
      };
      return { ...r, decisions: { ...r.decisions, [participantId]: decision } };
    });

  const approveMerge = (participantId: string, text: string, approverId: string) => {
    const at = new Date().toISOString();
    updateSync((slice) => {
      const r = slice.records[record.cycleId];
      const decision = r?.decisions[participantId];
      if (!r || !decision) return slice;
      const records = { ...slice.records, [record.cycleId]: { ...r, decisions: { ...r.decisions, [participantId]: { ...decision, mergedAt: at } } } };
      const entry = { cycleId: record.cycleId, participantId, text, approverId, mergedAt: at };
      return { records, sharedBuild: [...slice.sharedBuild.filter((e) => !(e.cycleId === record.cycleId && e.participantId === participantId)), entry] };
    });
  };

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
                  onClick={() => decide(shown.participantId, { verdict, approverId: verdict === "accepted" ? (decision?.approverId ?? null) : null })}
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
                    onChange={(e) => decide(shown.participantId, { verdict: "accepted", approverId: e.target.value || null })}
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
                      <Button onClick={() => approveMerge(shown.participantId, shown.output, decision.approverId!)}>
                        Approve merge as {personName(decision.approverId)}
                      </Button>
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

/** Every decision of this sync with who made it and who approved it. */
export function DecisionLog({ record }: { record: SyncRecord }) {
  const decisions = Object.values(record.decisions).sort((a, b) => a.decidedAt.localeCompare(b.decidedAt));
  return (
    <Card title="Decision log">
      {decisions.length === 0 ? (
        <p className="text-sm text-stone-500">No decisions yet. They are made in step 3.</p>
      ) : (
        <ul className="space-y-2 text-sm">
          {decisions.map((d) => (
            <li key={d.participantId}>
              <span className="font-medium">{personName(d.participantId)}</span>: {VERDICT_LABEL[d.verdict]}
              {d.verdict === "accepted"
                ? d.approverId
                  ? `, approver ${personName(d.approverId)}${d.mergedAt ? ", merged" : ", merge waiting"}`
                  : ", no approver yet"
                : ""}
              <span className="block text-xs text-stone-500">{new Date(d.decidedAt).toLocaleTimeString()}</span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
