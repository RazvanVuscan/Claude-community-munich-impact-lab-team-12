"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { NAV_ITEMS, navItemFor } from "@/app/navigation";
import { DEMO_PRESETS, type DemoPreset } from "@/data/presets";
import { TEAM, roleById } from "@/data/team";
import { viewerFromKey, viewerKey } from "@/domain/team";
import { canOpen, isKnownPath } from "@/domain/visibility";
import { useDemoPreset, useStateLoaded, useViewer } from "@/state/store";
import { ThemeSwitch } from "./ThemeSwitch";
import { Card } from "./ui";
import { CORRECTIONS_HREF, useWaitingCorrections, waitingText } from "./waiting-corrections";

/**
 * Header, navigation and the demo controls that stand in for real accounts.
 *
 * The saved state exists only in the browser, so the server and the first
 * render while the page hydrates show a neutral frame: the header without
 * the menu and view controls, and an empty main. Everything that reads state
 * renders from the first render after that, against the saved state, never
 * against a placeholder. The content then passes the route guard: a screen
 * the current view may not open shows a notice instead.
 */
export function AppShell({ children }: { children: ReactNode }) {
  const loaded = useStateLoaded();

  return (
    <div className="flex min-h-screen flex-col">
      <header className="relative z-50 border-b border-line-strong bg-surface-raised">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-6 py-3">
          <Link href="/" className="rounded-sm text-base font-bold tracking-[-0.01em]">
            Team Hackathon Platform
          </Link>
          {loaded ? <Menu /> : null}
          <div className="ml-auto flex flex-wrap items-center gap-3 text-sm">
            <ClaudeStatus />
            <ThemeSwitch />
            {loaded ? (
              <>
                <ViewerSwitcher />
                <PresetSwitcher />
              </>
            ) : null}
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-8" aria-busy={!loaded}>
        {loaded ? <RouteGuard>{children}</RouteGuard> : null}
      </main>
    </div>
  );
}

function Menu() {
  const pathname = usePathname();
  const { viewer } = useViewer();
  const items = NAV_ITEMS.filter((item) => canOpen(viewer, item.href));
  const waiting = useWaitingCorrections();

  return (
    <nav className="flex flex-wrap gap-0.5 text-sm">
      {items.map((item) => {
        const active = navItemFor(pathname)?.href === item.href;
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`inline-flex items-center rounded-t-sm px-2.5 py-1.5 ${active ? "font-semibold text-ink shadow-[inset_0_-2px_0_var(--signal)]" : "rounded-b-sm text-ink-muted hover:bg-surface-sunken hover:text-ink"}`}
          >
            {item.label}
            {item.href === CORRECTIONS_HREF && waiting > 0 ? (
              <>
                <span aria-hidden="true" className="ml-1.5 inline-grid h-5 min-w-5 place-items-center rounded-full bg-signal px-1.5 font-mono text-[11px] font-semibold text-on-signal">
                  {waiting}
                </span>
                <span className="sr-only">, {waitingText(waiting)}</span>
              </>
            ) : null}
          </Link>
        );
      })}
    </nav>
  );
}

/**
 * Opens a screen only to the views that may see it. It mounts once, when the
 * content first appears, and that is also when it scrolls to the address's
 * fragment, such as `/skill-map#learning-path`: the browser looked for the
 * target while the page loaded, before the content existed.
 */
function RouteGuard({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { viewer } = useViewer();
  useEffect(() => {
    const id = decodeURIComponent(window.location.hash.slice(1));
    if (id) document.getElementById(id)?.scrollIntoView();
  }, []);
  // An unknown address renders Next's not-found page (app/not-found.tsx), which shows nothing from the state.
  return !isKnownPath(pathname) || canOpen(viewer, pathname) ? children : <NotInThisView />;
}

function NotInThisView() {
  return (
    <Card>
      <p className="text-ink-muted">
        This screen is not part of the current view. Under &quot;View as&quot;, choose someone who can see it.
      </p>
    </Card>
  );
}

const SELECT = "rounded-sm border-[1.5px] border-control bg-surface-raised px-2 py-1.5 text-sm text-ink";

function ViewerSwitcher() {
  const { viewer, setViewer } = useViewer();
  return (
    <label className="flex items-center gap-1.5 text-ink-muted">
      View as
      <select name="view-as" className={SELECT} value={viewerKey(viewer)} onChange={(e) => setViewer(viewerFromKey(e.target.value))}>
        <optgroup label={TEAM.name}>
          {TEAM.participants.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}, {roleById(p.roleId)?.label}
            </option>
          ))}
        </optgroup>
        <optgroup label="Other views">
          <option value="facilitator">{TEAM.facilitatorName}, Facilitator</option>
          <option value="lnd">{TEAM.lndManagerName}, L&amp;D manager</option>
        </optgroup>
      </select>
    </label>
  );
}

function PresetSwitcher() {
  const { preset, resetTo } = useDemoPreset();
  return (
    <label className="flex items-center gap-1.5 text-ink-muted">
      Demo data
      <select
        name="demo-preset"
        className={SELECT}
        value={preset}
        onChange={(e) => resetTo(e.target.value as DemoPreset)}
        title="Choosing a preset resets all demo data to it."
      >
        {DEMO_PRESETS.map((p) => (
          <option key={p.id} value={p.id}>
            {p.label}
          </option>
        ))}
      </select>
    </label>
  );
}

function ClaudeStatus() {
  const [live, setLive] = useState<boolean | null>(null);
  useEffect(() => {
    fetch("/api/claude/status")
      .then((response) => response.json())
      .then((status: { live: boolean }) => setLive(status.live))
      .catch(() => setLive(false));
  }, []);
  if (live === null) return null;
  return (
    <span
      className={`inline-flex h-6 items-center gap-1.5 rounded-full px-2 font-mono text-xs font-medium ${live ? "bg-fjord-soft text-ink" : "text-ink-muted ring-1 ring-inset ring-line-strong"}`}
      title={live ? "Replies come from the Claude API." : "No API key is set, so replies are scripted."}
    >
      <span aria-hidden="true" className={`size-2 rounded-full ${live ? "bg-fjord" : "border-[1.5px] border-dashed border-control"}`} />
      {live ? "Claude live" : "Claude demo mode"}
    </span>
  );
}
