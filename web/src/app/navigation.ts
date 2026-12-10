/**
 * The screens of the prototype in the order of the demo path. Each entry is
 * one tab; a new screen is one more line here and one rule in the visibility
 * policy, `domain/visibility.ts`, which decides who sees the tab and who may
 * open the screen behind it.
 */
export interface NavItem {
  href: string;
  label: string;
  /** One sentence for the home page. */
  summary: string;
}

export const NAV_ITEMS: NavItem[] = [
  { href: "/interview", label: "Entry interview", summary: "A short chat with Claude that produces the first skill map." },
  { href: "/templates", label: "Templates", summary: "The menu of hackathon challenges and what each one teaches." },
  { href: "/hackathon", label: "Hackathon", summary: "Short cycles: a learning unit, then a task for every role." },
  { href: "/skill-map", label: "Skill map / Learning path", summary: "What a person can do, backed by evidence, and the practice tasks that grow it." },
  { href: "/team", label: "Team results", summary: "Adoption and skill growth at team level, without naming anyone." },
];

/** The tab a path belongs to, for marking it active. The home page belongs to none. */
export function navItemFor(pathname: string): NavItem | undefined {
  return NAV_ITEMS.find((item) => pathname === item.href || pathname.startsWith(`${item.href}/`));
}
