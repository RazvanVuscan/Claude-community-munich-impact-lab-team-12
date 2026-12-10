import { Button, LevelBadge } from "@/components/ui";
import { fieldById } from "@/data/fields";
import type { LevelCorrection } from "@/domain/skill-map";

/**
 * Tells the participant that evidence from their work points to a lower level
 * than they described in the entry interview, and asks whether they agree.
 * Nothing changes on the map until they answer yes.
 */
export function LevelCorrectionCard({
  correction,
  onAccept,
  onDecline,
}: {
  correction: LevelCorrection;
  onAccept: () => void;
  onDecline: () => void;
}) {
  const field = fieldById(correction.fieldId);
  const where = correction.evidence.source === "practice" ? "a practice task" : "the hackathon";
  return (
    <section className="rounded-xl border border-amber-300 bg-amber-50 p-5 shadow-sm">
      <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-amber-900">A change to your map needs your answer</h2>
      <p className="text-sm leading-6 text-stone-800">
        In the entry interview you described <span className="font-medium">{field?.label}</span> at{" "}
        <LevelBadge level={correction.from} />. Your work in {where} points to <LevelBadge level={correction.to} />:{" "}
        {correction.evidence.text} On this platform, evidence from your work supersedes what was said in the entry
        interview, because your map is meant to show what you have actually done. Are you OK with changing this field
        from {correction.from} to {correction.to}?
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <Button onClick={onAccept}>Yes, change it to {correction.to}</Button>
        <Button variant="secondary" onClick={onDecline}>
          No, keep {correction.from} for now
        </Button>
        <span className="text-xs text-stone-600">If you keep it, the next piece of work on this field will ask again.</span>
      </div>
    </section>
  );
}
