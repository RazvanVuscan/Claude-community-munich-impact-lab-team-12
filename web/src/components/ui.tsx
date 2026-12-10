import type { ButtonHTMLAttributes, ReactNode } from "react";
import type { WorkStatus } from "@/domain/work-status";
import type { SkillLevel } from "@/domain/skill-map";

/**
 * Small shared building blocks, so the screens look like one product. They
 * follow the "Expedition" design system: colours come from the tokens in
 * styles/tokens.css through the Tailwind utilities declared in globals.css.
 */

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
    <header className="mb-8 flex flex-wrap items-start justify-between gap-4">
      <div>
        <Heading className="text-[30px] leading-9 font-[650] tracking-[-0.015em]">{title}</Heading>
        {intro ? <p className="mt-2 max-w-2xl text-[17px] leading-[26px] text-ink-muted">{intro}</p> : null}
      </div>
      {aside}
    </header>
  );
}

/**
 * A panel. `title` is its mono coordinate label; `floating` lifts it off the
 * hackathon canvas; `tone="claude"` gives the header Claude's colour.
 */
export function Card({
  title,
  children,
  className = "",
  floating = false,
  tone = "default",
}: {
  title?: string;
  children: ReactNode;
  className?: string;
  floating?: boolean;
  tone?: "default" | "claude";
}) {
  const lift = floating ? "shadow-float" : "shadow-card";
  return (
    <section className={`rounded-lg border border-line-strong bg-surface-raised ${lift} ${className}`}>
      {title ? (
        <h2 className={`coord rounded-t-lg border-b border-line px-5 py-3 ${tone === "claude" ? "bg-fjord-soft !text-fjord" : ""}`}>{title}</h2>
      ) : null}
      <div className="p-5">{children}</div>
    </section>
  );
}

const BUTTON_LOOK = {
  primary: "border-signal bg-signal text-on-signal hover:brightness-105 active:translate-y-px",
  secondary: "border-control bg-surface-raised text-ink hover:bg-surface",
  quiet: "border-transparent bg-transparent text-ink hover:bg-surface-sunken",
} as const;

/** One `primary` per view: the waypoint action. Everything else is `secondary` or `quiet`. */
export function Button({
  variant = "primary",
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: keyof typeof BUTTON_LOOK }) {
  return (
    <button
      type="button"
      className={`inline-flex min-h-10 items-center gap-2 rounded-sm border-[1.5px] px-4 text-[15px] font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:brightness-100 ${BUTTON_LOOK[variant]} ${className}`}
      {...props}
    />
  );
}

const PILL = "inline-flex h-[22px] items-center gap-1.5 whitespace-nowrap rounded-full px-2 font-mono text-xs font-medium";

/** Levels are a moss ramp that differs in lightness; open is a dashed outline, never a grey fill. */
const LEVEL_LOOK: Record<SkillLevel, string> = {
  open: "border-[1.5px] border-dashed border-level-open text-ink-muted",
  tried: "border-[1.5px] border-level-solid bg-level-tried text-ink",
  solid: "bg-level-solid text-on-level-solid",
  strong: "bg-level-strong text-on-level-strong",
};

export function LevelBadge({ level }: { level: SkillLevel }) {
  return <span className={`${PILL} ${LEVEL_LOOK[level]}`}>{level}</span>;
}

const STATUS_LOOK: Record<WorkStatus, { label: string; className: string; dot: string }> = {
  "not-started": { label: "not started", className: "text-ink-muted ring-1 ring-inset ring-line-strong", dot: "border-[1.5px] border-control" },
  "in-progress": { label: "in progress", className: "bg-surface-sunken text-ink ring-1 ring-inset ring-line-strong", dot: "bg-ink" },
  done: { label: "done", className: "bg-ink text-on-ink", dot: "bg-on-ink" },
};

export function StatusPill({ status }: { status: WorkStatus }) {
  const look = STATUS_LOOK[status];
  return (
    <span className={`${PILL} ${look.className}`}>
      <span aria-hidden="true" className={`size-2 rounded-full ${look.dot}`} />
      {look.label}
    </span>
  );
}

/** Marks what a screen still lacks, so nobody mistakes a stub for the feature. */
export function StubNote({ children }: { children: ReactNode }) {
  return (
    <p className="mt-8 rounded-md border-[1.5px] border-dashed border-control px-4 py-3 text-[13px] leading-[18px] text-ink-muted">
      <span className="font-semibold text-ink">Skeleton: </span>
      {children}
    </p>
  );
}
