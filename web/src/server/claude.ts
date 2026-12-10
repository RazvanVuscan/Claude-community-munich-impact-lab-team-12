import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import type { z } from "zod";

/**
 * The one place that talks to the Claude API. Route handlers call these
 * functions; nothing in the browser ever sees the API key.
 *
 * Without credentials, or with CLAUDE_MOCK=1, every call returns a scripted
 * reply, so the prototype stays clickable in a demo without network access.
 */
export const CLAUDE_MODEL = process.env.CLAUDE_MODEL ?? "claude-opus-5-5";

/** Opts into a server-side retry on another model if the first one declines. */
const FALLBACK_BETA = "server-side-fallback-2026-07-01";

export type Effort = "low" | "medium" | "high";

export interface ClaudeTurn {
  role: "user" | "assistant";
  content: string;
}

export interface ClaudeRequest {
  system: string;
  messages: ClaudeTurn[];
  /** Low keeps a chat snappy; raise it when the answer needs more thought. */
  effort?: Effort;
}

export function claudeIsLive(): boolean {
  if (process.env.CLAUDE_MOCK === "1") return false;
  return Boolean(process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN);
}

let client: Anthropic | null = null;

function getClient(): Anthropic {
  client ??= new Anthropic();
  return client;
}

/** Turns an SDK error into one sentence a demo presenter can act on. */
export function describeClaudeError(error: unknown): string {
  if (error instanceof Anthropic.AuthenticationError) return "Claude rejected the API key. Check ANTHROPIC_API_KEY.";
  if (error instanceof Anthropic.RateLimitError) return "Claude is rate limited right now. Try again in a moment.";
  if (error instanceof Anthropic.APIConnectionError) return "Could not reach the Claude API. Check the network.";
  if (error instanceof Anthropic.APIError) return `Claude returned an error (${error.status ?? "no status"}): ${error.message}`;
  return error instanceof Error ? error.message : "Unknown error while calling Claude.";
}

const REFUSAL_NOTE = "Claude declined to answer this request.";

/**
 * Streams a reply as text chunks. Use it for every chat-like interaction:
 * the entry interview, work on a role task, and practice feedback.
 */
export async function* streamClaudeText(request: ClaudeRequest): AsyncGenerator<string> {
  const stream = getClient().beta.messages.stream({
    model: CLAUDE_MODEL,
    max_tokens: 16000,
    betas: [FALLBACK_BETA],
    fallbacks: "default",
    output_config: { effort: request.effort ?? "low" },
    system: request.system,
    messages: request.messages,
  });
  for await (const event of stream) {
    if (event.type === "content_block_delta" && event.delta.type === "text_delta") {
      yield event.delta.text;
    }
  }
  const final = await stream.finalMessage();
  if (final.stop_reason === "refusal") yield `\n\n${REFUSAL_NOTE}`;
}

/**
 * Asks Claude for data in a fixed shape, validated against a Zod schema. Use it
 * whenever the app needs to act on the answer, for example to turn an interview
 * transcript into skill map entries. `mock` is returned when Claude is not live.
 */
export async function askClaudeJson<Schema extends z.ZodType>(
  request: ClaudeRequest & { schema: Schema; mock: z.infer<Schema> },
): Promise<{ data: z.infer<Schema>; live: boolean }> {
  if (!claudeIsLive()) return { data: request.mock, live: false };
  const message = await getClient().beta.messages.parse({
    model: CLAUDE_MODEL,
    max_tokens: 16000,
    betas: [FALLBACK_BETA],
    fallbacks: "default",
    output_config: { effort: request.effort ?? "medium", format: betaZodOutputFormat(request.schema) },
    system: request.system,
    messages: request.messages,
  });
  if (message.stop_reason === "refusal") throw new Error(REFUSAL_NOTE);
  if (message.parsed_output == null) throw new Error("Claude's answer did not match the expected shape.");
  return { data: message.parsed_output as z.infer<Schema>, live: true };
}

/** Scripted reply for demo mode, delivered in chunks so the UI still streams. */
export async function* streamMockText(reply: string): AsyncGenerator<string> {
  for (const word of reply.split(/(?<=\s)/)) {
    await new Promise((resolve) => setTimeout(resolve, 25));
    yield word;
  }
}
