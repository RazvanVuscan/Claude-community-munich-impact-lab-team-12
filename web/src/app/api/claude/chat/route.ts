import { DEFAULT_MOCK_REPLY, type ChatEvent, type ChatRequestBody } from "@/server/chat-protocol";
import { claudeIsLive, describeClaudeError, streamClaudeText, streamMockText } from "@/server/claude";

/** Streams one Claude reply. See chat-protocol.ts for the wire format. */
export async function POST(request: Request) {
  const body = (await request.json()) as ChatRequestBody;
  if (typeof body.system !== "string" || !Array.isArray(body.messages) || body.messages.length === 0) {
    return Response.json({ error: "Expected { system, messages } with at least one message." }, { status: 400 });
  }

  const live = claudeIsLive();
  const chunks = live ? streamClaudeText(body) : streamMockText(body.mockReply ?? DEFAULT_MOCK_REPLY);
  const encoder = new TextEncoder();
  const line = (event: ChatEvent) => encoder.encode(`${JSON.stringify(event)}\n`);

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      try {
        for await (const text of chunks) controller.enqueue(line({ type: "delta", text }));
        controller.enqueue(line({ type: "done", live }));
      } catch (error) {
        console.error("Claude chat failed", error);
        controller.enqueue(line({ type: "error", message: describeClaudeError(error) }));
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store" },
  });
}
