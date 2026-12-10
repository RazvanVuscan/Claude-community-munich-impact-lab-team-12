/**
 * Fixed dates for the seeded demo data, so the seed is the same on every load
 * and on server and client. Live actions use the real clock.
 */
export const DEMO_DATES = {
  interview: "2026-12-09T09:00:00.000Z",
  hackathon: "2026-12-10T10:00:00.000Z",
  practice: "2026-12-17T09:00:00.000Z",
} as const;
