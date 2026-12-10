import type { ButtonHTMLAttributes, ReactNode } from "react";
import type { WorkStatus } from "@/domain/work-status";
import type { SkillLevel } from "@/domain/skill-map";

/** Small shared building blocks, so the screens look like one product. */

/** `level` is "h2" when the screen sits below another screen's h1 on the same page. */
export function PageHeader({
  title,
  intro,
  aside,
  level: Heading = "h1",
}: {
  title: string;
  intro?: string;
  aside?: ReactNode;
  level?: "h1" | "h2";
}) {
  return (
    <header className="mb-6 flex flex-wrap items-start justify-between gap-4">
      <div>
        <Heading className="text-2xl font-semibold tracking-tight">{title}</Heading>
        {intro ? <p className="mt-1 max-w-2xl text-stone-600">{intro}</p> : null}
      </div>
      {aside}
    </header>
  );
}

export function Card({ title, children, className = "" }: { title?: string; children: ReactNode; className?: string }) {
  return (
    <section className={`rounded-xl border border-stone-200 bg-white p-5 shadow-sm ${className}`}>
      {title ? <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-stone-500">{title}</h2> : null}
      {children}
    </section>
  );
}

export function Button({
  variant = "primary",
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "secondary" }) {
  const look =
    variant === "primary"
      ? "bg-indigo-600 text-white hover:bg-indigo-700"
      : "border border-stone-300 bg-white text-stone-800 hover:bg-stone-50";
  return (
    <button
      type="button"
      className={`rounded-lg px-3.5 py-2 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-50 ${look} ${className}`}
      {...props}
    />
  );
}

const LEVEL_LOOK: Record<SkillLevel, string> = {
  open: "bg-stone-100 text-stone-500",
  tried: "bg-amber-100 text-amber-800",
  solid: "bg-teal-100 text-teal-800",
  strong: "bg-teal-600 text-white",
};

export function LevelBadge({ level }: { level: SkillLevel }) {
  return <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${LEVEL_LOOK[level]}`}>{level}</span>;
}

const STATUS_LOOK: Record<WorkStatus, { label: string; className: string }> = {
  "not-started": { label: "not started", className: "bg-stone-100 text-stone-600" },
  "in-progress": { label: "in progress", className: "bg-indigo-100 text-indigo-800" },
  done: { label: "done", className: "bg-teal-100 text-teal-800" },
};

export function StatusPill({ status }: { status: WorkStatus }) {
  const look = STATUS_LOOK[status];
  return <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${look.className}`}>{look.label}</span>;
}

/** Marks what a screen still lacks, so nobody mistakes a stub for the feature. */
export function StubNote({ children }: { children: ReactNode }) {
  return (
    <p className="mt-6 rounded-lg border border-dashed border-stone-300 bg-stone-50 px-4 py-3 text-sm text-stone-600">
      <span className="font-medium text-stone-800">Skeleton: </span>
      {children}
    </p>
  );
}
