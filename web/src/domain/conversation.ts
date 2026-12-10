import { chatMessage, type ChatMessage } from "./chat";
import { statusAfterActivity, type WorkStatus } from "./work-status";

/**
 * A conversation with Claude as app state keeps it: the turns so far and how
 * far the work it belongs to is. A run of a role task and an entry interview
 * are both one, with fields of their own around it.
 */
export interface Conversation {
  status: WorkStatus;
  messages: ChatMessage[];
}

/** A change to a conversation, given the conversation as it is stored when the change runs. */
export type ConversationChange = (conversation: Conversation) => Conversation;

/**
 * Applies a change to the conversation as it is stored at that moment, never
 * to a copy from an earlier render. Each screen that holds a chat supplies one
 * for its slice, so a reply that lands late still sees a hand-in or a newer turn.
 */
export type UpdateConversation = (change: ConversationChange) => void;

/**
 * The port between the chat and whoever answers. It receives the turns so far,
 * calls onText with the reply so far as it streams, and resolves with the whole
 * reply or rejects. In the app the adapter is `claudeReplies()` in
 * `client/claude.ts`; tests pass a fake stream.
 */
export type ReplySource = (messages: ChatMessage[], onText: (textSoFar: string) => void) => Promise<string>;

/**
 * Adds one turn at the end. A new turn puts the work in progress, but work that
 * is done stays done: the one place that rule is applied to a chat.
 */
export function withTurn<C extends Conversation>(conversation: C, turn: ChatMessage): C {
  return { ...conversation, status: statusAfterActivity(conversation.status), messages: [...conversation.messages, turn] };
}

function sameTurn(a: ChatMessage, b: ChatMessage): boolean {
  return a.role === b.role && a.at === b.at && a.content === b.content;
}

/**
 * Adds Claude's reply to the question it answers. It goes after everything
 * stored by now, so turns and a hand-in that arrived while it streamed are
 * kept. When the question is no longer stored, because the demo data was
 * reset meanwhile, the reply has nothing to answer and is dropped.
 */
export function withReply<C extends Conversation>(conversation: C, question: ChatMessage, reply: ChatMessage): C {
  return conversation.messages.some((turn) => sameTurn(turn, question)) ? withTurn(conversation, reply) : conversation;
}

/** A conversation Claude opens begins with its opening turn, even before anything is stored. */
export function withOpening<C extends Conversation>(conversation: C, opening: ChatMessage): C {
  return conversation.messages.length > 0 ? conversation : { ...conversation, messages: [opening] };
}

/** Applies a conversation change to a record that holds a conversation, keeping its other fields. */
export function withConversationChange<C extends Conversation>(record: C, change: ConversationChange): C {
  return { ...record, ...change(record) };
}

export interface SendTurnInput {
  /** The turns the participant sees, which is what Claude answers to. */
  shown: ChatMessage[];
  text: string;
  update: UpdateConversation;
  source: ReplySource;
  onText?: (textSoFar: string) => void;
}

/**
 * Sends one question and stores the answer. Both turns are appended through
 * `update`, each to the conversation as stored at that moment, so a reply that
 * streams for a while never overwrites what changed in between.
 */
export async function sendTurn({ shown, text, update, source, onText = () => {} }: SendTurnInput): Promise<void> {
  const question = chatMessage("user", text);
  update((conversation) => withTurn(conversation, question));
  const reply = await source([...shown, question], onText);
  update((conversation) => withReply(conversation, question, chatMessage("assistant", reply)));
}
