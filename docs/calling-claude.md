# Calling Claude

This document describes how the prototype talks to Claude and how participants speak instead of typing. The overall structure is in [architecture.md](architecture.md).

All calls go through `server/claude.ts`, and there are two ways to use it.

For anything chat-like, use the `ClaudeChat` component. The screen holds the conversation with `useConversation()` from `components/useConversation.ts` and passes it in, so the screen also knows while a reply streams; the role task's hand-in button is disabled until the reply is complete. The hook takes three things: the turns to show, read from app state; an `update` function that applies a change to the conversation as it is stored at that moment, which each screen writes for its slice; and a reply source. The entry interview and the role tasks already use it.

How turns are stored is decided in one place, `domain/conversation.ts`. `sendTurn()` appends the participant's question, waits for the reply and then appends the reply, each time through `update`, so a reply that streams for a while lands after whatever changed in between and never replaces it: a hand-in during the reply keeps the run done, and a turn from a second tab stays. `withTurn()` applies the status rule, that a new turn puts work in progress and work that is done stays done. A reply whose question is no longer stored, because the demo data was reset meanwhile, is dropped. The reply source is a port, `ReplySource`: in the app it is `claudeReplies()` from `client/claude.ts`, which posts to `/api/claude/chat` with the system prompt and the scripted demo reply, and the tests in `domain/conversation.test.ts` pass a fake stream that they finish at the moment they choose.

For answers the app has to act on, add a route under `app/api/<feature>/` that calls `askClaudeJson()` with a Zod schema, and call that route from the browser with `postJson()`. Turning an interview transcript into skill levels is the first case for this.

The model is `claude-opus-5-5` unless `CLAUDE_MODEL` says otherwise. Requests opt into the server-side fallback, so a declined request is retried on another model.

The API key goes into a `.env` file in the repository root, which git ignores. Next.js only reads env files inside `web/`, so `next.config.ts` loads the root file; a value that is already set, from the shell or from `web/.env.local`, wins. Without `ANTHROPIC_API_KEY` or `ANTHROPIC_AUTH_TOKEN`, or with `CLAUDE_MOCK=1`, the app runs in demo mode. The chat streams a scripted reply that the caller supplies as `mockReply`, and `askClaudeJson()` returns the `mock` value the caller passes. Every new Claude call should supply both, so that the demo never depends on the network.


## Speaking instead of typing

Every chat box has a button underneath that turns speech into text, so a participant can speak an answer instead of formulating it in writing. `useDictation()` in `client/dictation.ts` wraps the browser's own speech recognition, the Web Speech API, and listens in the browser's language. What it hears goes into the draft, where the participant can read and fix it before sending; nothing is sent on its own. It needs no key and no server route. Chrome, Edge and Safari support it, Firefox does not, and there the button is hidden. The browser hands the audio to its maker's speech service, Google's in Chrome and Microsoft's in Edge, so spoken answers leave the machine; a line next to the button says so. Sending a message while the button listens stops it at once and keeps the words heard so far in that message. Every text box a participant writes in must have the button: `ClaudeChat` brings it along, and any other text box adds `DictationButton` with its own `useDictation()`.
