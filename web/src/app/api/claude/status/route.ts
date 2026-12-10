import { CLAUDE_MODEL, claudeIsLive } from "@/server/claude";

/** Tells the header whether replies come from Claude or from the demo script. */
export async function GET() {
  return Response.json({ live: claudeIsLive(), model: CLAUDE_MODEL }, { headers: { "Cache-Control": "no-store" } });
}
