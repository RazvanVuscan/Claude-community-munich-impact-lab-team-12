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
        <Heading className="text-[30px] leading-9 font-[650] tracking-[-0.015em]">{title}</Heading>
        {intro ? <p className="mt-1 max-w-2xl text-[17px] leading-[26px] text-ink-muted">{intro}</p> : null}
      </div>
      {aside}
    </header>
  );
}

export function Card({ title, children, className = "" }: { title?: string; children: ReactNode; className?: string }) {
  return (
    <section className={`rounded-[10px] border border-line-strong bg-surface-raised p-4 shadow-sm ${className}`}>
      {title ? <h2 className="mb-3 font-mono text-[11px] leading-4 font-medium uppercase tracking-[0.08em] text-ink-muted">{title}</h2> : null}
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
      ? "bg-signal text-on-signal hover:brightness-95"
      : "border border-control-border bg-surface-raised text-ink hover:bg-surface-sunken";
  return (
    <button
      type="button"
      className={`rounded-[6px] px-3.5 py-2 text-[15px] font-semibold transition duration-[120ms] ease-out disabled:cursor-not-allowed disabled:opacity-50 ${look} ${className}`}
      {...props}
    />
  );
}

const LEVEL_LOOK: Record<SkillLevel, string> = {
  open: "border-[1.5px] border-dashed border-level-open text-ink-muted",
  tried: "bg-level-tried text-ink",
  solid: "bg-level-solid text-on-level-solid",
  strong: "bg-level-strong text-on-level-strong",
};

export function LevelBadge({ level }: { level: SkillLevel }) {
  return <span className={`inline-block rounded-full px-2.5 py-0.5 font-mono text-xs font-medium ${LEVEL_LOOK[level]}`}>{level}</span>;
}

const STATUS_LOOK: Record<WorkStatus, { label: string; className: string }> = {
  "not-started": { label: "not started", className: "border border-line-strong text-ink-muted" },
  "in-progress": { label: "in progress", className: "bg-fjord-soft text-ink" },
  done: { label: "done", className: "bg-level-strong text-on-level-strong" },
};

export function StatusPill({ status }: { status: WorkStatus }) {
  const look = STATUS_LOOK[status];
  return <span className={`inline-block rounded-full px-2.5 py-0.5 font-mono text-xs font-medium ${look.className}`}>{look.label}</span>;
}

/** Marks what a screen still lacks, so nobody mistakes a stub for the feature. */
export function StubNote({ children }: { children: ReactNode }) {
  return (
    <p className="mt-6 rounded-[10px] border border-dashed border-control-border bg-surface-sunken px-4 py-3 text-[13px] leading-[18px] text-ink-muted">
      <span className="font-semibold text-ink">Skeleton: </span>
      {children}
    </p>
  );
}
