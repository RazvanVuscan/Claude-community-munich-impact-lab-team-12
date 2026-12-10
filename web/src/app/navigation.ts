import type { Viewer } from "@/domain/team";

/**
 * The screens of the prototype in the order of the demo path. Each feature
 * owns one route; a new screen is one more line here. `viewers` decides both
 * who sees the link and who may open the screen.
 */
export interface NavItem {
  href: string;
  label: string;
  /** One sentence for the home page. */
  summary: string;
  /** Which views see the link and may open the screen. */
  viewers: Array<Viewer["kind"]>;
}

export const NAV_ITEMS: NavItem[] = [
  { href: "/interview", label: "Entry interview", summary: "A short chat with Claude that produces the first skill map.", viewers: ["participant"] },
  { href: "/templates", label: "Templates", summary: "The menu of hackathon challenges and what each one teaches.", viewers: ["participant", "facilitator", "lnd"] },
  { href: "/hackathon", label: "Hackathon", summary: "Short cycles: a learning unit, then a task for every role.", viewers: ["participant", "facilitator"] },
  { href: "/skill-map", label: "Skillmap / Learning path", summary: "What a person can do, backed by evidence, and the practice tasks that grow it.", viewers: ["participant"] },
  { href: "/team", label: "Team results", summary: "Adoption and skill growth at team level, without naming anyone.", viewers: ["facilitator", "lnd"] },
];

/**
 * Screens that keep their own route but have no menu entry. The learning path
 * is shown under the skill map tab; its old route stays guarded the same way.
 */
const UNLISTED_ITEMS: NavItem[] = [
  { href: "/learning-path", label: "Learning path", summary: "Practice tasks tied to the team's sprint, with feedback from Claude.", viewers: ["participant"] },
];

/** The screen a path belongs to. The home page belongs to none. */
export function navItemFor(pathname: string): NavItem | undefined {
  return [...NAV_ITEMS, ...UNLISTED_ITEMS].find((item) => pathname === item.href || pathname.startsWith(`${item.href}/`));
}

/**
 * The one rule for who may open a screen. The menu, the home page and the
 * route guard in AppShell all ask it, so hiding a link and blocking the
 * screen behind it cannot drift apart. The home page is open to every view.
 */
export function canView(pathname: string, kind: Viewer["kind"]): boolean {
  const item = navItemFor(pathname);
  return !item || item.viewers.includes(kind);
}
