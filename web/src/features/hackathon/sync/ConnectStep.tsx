"use client";

import { useState } from "react";
import { useDictation } from "@/client/dictation";
import { DictationButton } from "@/components/DictationButton";
import { Button } from "@/components/ui";
import { TEAM, roleOf } from "@/data/team";
import type { RoleId } from "@/domain/team";
import type { ChangeRecord, SyncRecord } from "@/domain/sync";
import { personName, roleLabel } from "./model";
import { RoleArrows } from "./RoleArrows";

/** Step 2: each person names one dependency on another role; conflicts are flagged. */
export function ConnectStep({ record, change }: { record: SyncRecord; change: ChangeRecord }) {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <RoleArrows dependencies={record.dependencies} conflicts={record.conflicts} />
      <div className="space-y-4 text-sm">
        <ul className="space-y-2">
          {record.dependencies.map((d) => (
            <li key={d.id} className="flex items-start justify-between gap-2">
              <span>
                <span className="font-medium">{personName(d.fromParticipantId)}</span> needs from{" "}
                <span className="font-medium">{roleLabel(d.toRoleId)}</span>: {d.need}
              </span>
              <button
                type="button"
                className="text-xs text-ink-muted hover:text-danger"
                onClick={() => change((r) => ({ ...r, dependencies: r.dependencies.filter((x) => x.id !== d.id) }))}
                aria-label={`Remove ${personName(d.fromParticipantId)}'s dependency`}
              >
                remove
              </button>
            </li>
          ))}
        </ul>
        {record.conflicts.length > 0 ? (
          <div className="rounded-lg border-[1.5px] border-danger bg-surface-raised p-3">
            <p className="font-semibold text-danger">Conflicts flagged</p>
            <ul className="mt-1 space-y-1 text-ink">
              {record.conflicts.map((c) => (
                <li key={c.id}>
                  {roleLabel(c.roleIds[0])} and {roleLabel(c.roleIds[1])}: {c.text}
                </li>
              ))}
            </ul>
            <p className="mt-1 text-xs text-ink-muted">Unresolved conflicts go to both roles as tasks for the next cycle.</p>
          </div>
        ) : null}
        <AddDependency record={record} change={change} />
      </div>
    </div>
  );
}

function AddDependency({ record, change }: { record: SyncRecord; change: ChangeRecord }) {
  const [from, setFrom] = useState(TEAM.participants[0].id);
  const [pickedTo, setTo] = useState<RoleId | null>(null);
  const fromRole = roleOf(from)?.id;
  const otherRoles = TEAM.roles.filter((r) => r.id !== fromRole);
  // A person never depends on their own role, so a stale pick falls back to the first other role.
  const to = otherRoles.some((r) => r.id === pickedTo) ? (pickedTo as RoleId) : otherRoles[0].id;
  const [need, setNeed] = useState("");
  const dictation = useDictation((text) => setNeed((current) => `${current} ${text}`.trim()));
  const add = () => {
    if (!need.trim()) return;
    const id = `${record.cycleId}-dep-${Date.now()}`;
    change((r) => ({ ...r, dependencies: [...r.dependencies, { id, fromParticipantId: from, toRoleId: to, need: need.trim() }] }));
    setNeed("");
  };
  return (
    <div className="space-y-2 rounded-lg border border-line p-3">
      <p className="font-medium">Add a dependency</p>
      <div className="flex flex-wrap items-center gap-2">
        <select className="rounded-sm border-[1.5px] border-control bg-surface-raised px-2 py-1" value={from} onChange={(e) => setFrom(e.target.value)} aria-label="Who needs it">
          {TEAM.participants.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
        <span>needs from</span>
        <select className="rounded-sm border-[1.5px] border-control bg-surface-raised px-2 py-1" value={to} onChange={(e) => setTo(e.target.value as RoleId)} aria-label="Which role delivers">
          {otherRoles.map((r) => (
            <option key={r.id} value={r.id}>
              {r.label}
            </option>
          ))}
        </select>
      </div>
      <input
        className="w-full rounded-sm border-[1.5px] border-control bg-surface-raised px-2 py-1.5"
        value={need}
        onChange={(e) => setNeed(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && add()}
        placeholder="What exactly do you need?"
        aria-label="What is needed"
      />
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="secondary" disabled={!need.trim()} onClick={add}>
          Add
        </Button>
        <DictationButton dictation={dictation} />
      </div>
    </div>
  );
}
