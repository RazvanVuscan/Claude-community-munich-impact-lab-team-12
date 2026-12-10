# Architecture of the Prototype

This document describes how the prototype in `web/` is put together and where each part of the product plugs in. The product itself is described in [initial-problem-statement.md](initial-problem-statement.md); the open work is in [todo.md](todo.md).

## What the prototype is

The prototype is one clickable path through one team's hackathon, built on seeded demo data. It follows Team Kolibri, five people with five different roles, from the entry interview through the hackathon to the skill map and the learning path, and it has one team-level screen for the Learning and Development manager and the provider. Real accounts, the account reset and monitoring beyond that one screen are out of scope.

Because there are no accounts, two controls in the header stand in for them. "View as" switches between the five participants, the facilitator and the L&D manager. "Demo data" loads one of two presets: the start of the hackathon, where the lead participant has not done the entry interview yet, and the state after the hackathon, where every seeded role task (cycles 1 to 3) is handed in, the hackathon screen opens on cycle 3, and the learning path is in its second week. Cycles 4 to 6 have no seeded work yet. Choosing a preset resets all data to it.

## Stack

The app is a Next.js 16 application with the App Router, TypeScript and Tailwind CSS 4. We chose it because one project then holds the screens and the server route that calls Claude, the API key stays on the server, and file-based routing gives every feature its own folder. This version of Next.js differs from older ones in places, so `web/AGENTS.md` points to the documentation shipped in `node_modules/next/dist/docs/`.

There is no database. State lives in the browser and is saved to `localStorage`, which keeps the demo where it was after a reload and lets a second tab, such as the facilitator's view, follow along. The seed data is the same on every load.

## Layout of `web/src`

| Folder | Holds |
| --- | --- |
| `app/` | Routes. Each page only renders its feature's screen; the one exception is `/skill-map`, which shows the skill map and, below it, the learning path as one tab. `navigation.ts` lists the tabs; who may open them is decided by the visibility policy in `domain/visibility.ts`. |
| `app/api/claude/` | The server routes that call Claude. |
| `features/<name>/` | One folder per feature: its screen, its prompts and anything only it needs. |
| `domain/` | Types and pure functions, named after the feature slice they serve. The skill map has two files: `skill-map.ts` with its types and `skill-map-evidence.ts` with the rules for how work evidence changes a map. `team-results.ts` computes the team-level figures from the slices. `sync.ts` holds the sync's types and the state changes behind its decisions and shared build. `visibility.ts` is the policy for who sees what (see [Who sees what](#who-sees-what)). `team.ts` (people, roles and views), `chat.ts`, `conversation.ts` (how a chat's turns are stored, see [Calling Claude](#calling-claude)) and `work-status.ts` are shared by all of them. |
| `data/` | Seeded demo data: the team, the skill map fields in `fields.ts`, the hackathon, and one seed file per slice. `seed-map-evidence.ts` builds the seeded maps from what each participant said per field in the entry interview and the evidence from work; `seed-entry-profiles.ts` holds the one-sentence summary and two figures the skill map shows for each participant's entry map. |
| `state/` | The store: `app-state.ts` defines the state, `store.ts` the hooks. |
| `server/` | `claude.ts`, the only module that talks to the Claude API, and `chat-protocol.ts`, the request types and wire format that `client/` and `components/` import as well. |
| `client/` | Browser helpers: calls to the app's own routes, and `dictation.ts`, the speech-to-text hook. |
| `components/` | Shared UI: the shell with its route guard, the theme switch, the chat window with its `useConversation()` hook and small building blocks. |
| `styles/` | `tokens.css`, the design tokens copied from the design system (see [look-and-feel.md](look-and-feel.md)). |

## State

`AppState` has one slice per feature: `interview`, `hackathon`, `skillMaps`, `learningPath` and `sync`. A screen reads and changes its slice with `useSlice("hackathon")`, which returns the slice and an update function. The update function receives the latest slice, so it is safe to call after a streamed reply. `useViewer()` returns who is looking, and `useAppState()` returns everything for screens that combine slices, such as the team results.

Hackathon work is stored per participant, `hackathon.taskRuns[taskId][participantId]`, because a team can have several people in one role and each of them works on the role task. Use `runOf()` and `withRun()` from `domain/hackathon.ts` to read and change a run.

The skill map is the contract between the features. The interview writes the baseline to `skillMaps.byParticipant[id].entry` and the same levels to `current`, every level resting on the interview; the rules below read the level from `current`, so with `current` left empty no correction could ever arise. The hackathon and the learning path add evidence to `current` through `withHandedInTask()` and `withFinishedPractice()` from `domain/skill-map-evidence.ts`, which build the evidence and call `withWorkEvidence()`, and the sync between cycles adds its own through `withSyncEvidence()`; the skill map and team screens only read. Handing in a role task (`handInRoleTask()` in `features/hackathon/hand-in.ts`) and finishing a practice task (`finishPracticeTask()` in `features/learning-path/finish-practice.ts`) each change their own slice and the participant's map in one `updateState()` call, so the work and its evidence never disagree. Until Claude assesses the work itself, `levelShownByWork()` takes work to show one level above where the field stands, so live work never lowers a level; only the seeded corrections do. Work evidence supersedes the interview: on a field whose level still rests on the interview, the first work evidence sets the level the work showed. If that is lower, it becomes a pending `LevelCorrection`, which the skill map screen explains to the participant, and the level changes only when they accept it with `acceptCorrection()`. While a correction waits, the menu and the home page show a count that points to the skill map. If they decline, the interview level stays, the field says so, and the next work evidence asks again. Once a level rests on work, it only moves up. Every level carries the evidence behind it.

The seed data keeps to the same contract. Hackathon evidence on a map comes only from the fields that the participant's handed-in role tasks target. Each practice task targets a field that was still at level `open` after the hackathon, and every finished practice task adds evidence to its field. The length of the learning path comes from the team, where the provider sets it.

When the shape of `AppState` changes, raise `STATE_VERSION` in `state/app-state.ts`, so browsers drop saved state that no longer fits.

## Speaking instead of typing

Every chat box has a button underneath that turns speech into text, so a participant can speak an answer instead of formulating it in writing. `useDictation()` in `client/dictation.ts` wraps the browser's own speech recognition, the Web Speech API, and listens in the browser's language. What it hears goes into the draft, where the participant can read and fix it before sending; nothing is sent on its own. It needs no key and no server route. Chrome, Edge and Safari support it, Firefox does not, and there the button is hidden. The browser hands the audio to its maker's speech service, Google's in Chrome and Microsoft's in Edge, so spoken answers leave the machine; a line next to the button says so. Sending a message while the button listens stops it at once and keeps the words heard so far in that message. Every text box a participant writes in must have the button: `ClaudeChat` brings it along, and any other text box adds `DictationButton` with its own `useDictation()`.

## Who sees what

Visibility is one policy over the viewer and what they look at, in `domain/visibility.ts`. It answers four questions: may this viewer open a screen (`canOpen()`), see team-level results (`canSeeTeamResults()`), see a participant's skill map (`canSeeSkillMap()`), and approve a merge into the shared build (`canApproveMerge()`). Every caller asks it rather than deciding for itself: the menu, the route guard in `AppShell` and the home page ask `canOpen()`, so a screen hidden from the menu is also closed to anyone who types its address; `TemplatesScreen` asks `canSeeTeamResults()` before it builds the shortlist; and `DecideStep` asks `canApproveMerge()` before it enables "Approve merge". A hidden link or a disabled button only shows the policy's answer, so a new screen, figure or action that shows or changes a participant's data needs a rule in the policy and a row in the table below.

The policy is closed by default. It lists every screen by its address, and an address it does not list is open to no one, so a new page stays closed until it has a rule; a test enumerates every `page.tsx` under `app/` to make sure none is missing. An old address that redirects, such as `/learning-path`, follows the rule of the screen it leads to. `app/navigation.ts` only holds the tabs, their labels and their order. Participant screens can rely on a participant being present; wrap them with `participantScreen()` from `components/participantScreen.tsx`, which passes the participant in.

| What | Participant | Facilitator | L&D manager |
| --- | --- | --- | --- |
| Home page | yes | yes | yes |
| Entry interview, skill map, learning path | own data only | no | no |
| A teammate's skill map, once they shared it | yes | no | no |
| Hackathon and its syncs, including how each role used Claude | yes | yes | no |
| Approving a merge into the shared build | only the approver | no | no |
| Team results | no | yes | yes |
| Templates menu | yes | yes | yes |
| Template shortlist on that menu | no | yes | yes |

`domain/visibility.test.ts` reads this table and checks every cell against the policy, so the table and the policy cannot say different things. This follows the visibility rules of the problem statement. The template shortlist is built from every entry map, private ones included, so it is a team-level result and follows the team results row. The rule for a teammate's shared map is in the policy, but no screen shows one yet; the team view of shared maps is listed in [todo.md](todo.md). Whether the facilitator's view of the hackathon ends with the event is still open, and so is how team results stay anonymous in a team of five; both are listed there too.

## Templates and the shortlist

A template is a challenge the platform offers, ready to run, with a role piece for every role: the work that role does across the cycles and the skill map fields it targets. The role pieces of the template the demo team plays are derived from the seeded role tasks of cycles 1 to 3 in `data/hackathon.ts`, so they cannot drift from what runs there; its demo line and day come from its slices (see [hackathon-day.md](hackathon-day.md#the-day)), and only its difficulty and "best for" line are written by hand. The other five are seeded previews.

What a template trains is computed, not written by hand. A field counts once for every role piece that targets it, and a field that two or more roles practise is a focus field of the template. The card shows every area with its fields and highlights the focus fields, the area filter keeps the templates with a focus field in that area, and the table at the bottom compares all templates field by field.

The shortlist ranks the templates for the team from the entry maps in `skillMaps` and only reads them. For every role piece, every person in that role with an entry map and every field the piece targets, it adds 3 for open, 2 for tried, 1 for solid and 0 for strong, and divides by the maximum. A field missing from an entry map was not mentioned in the interview and counts as open. The team's average entry level over every field then sets the difficulty it fits: below 0.8 Starter, below 1.6 Intermediate, otherwise Advanced. A template loses 15% of its match for each step its difficulty sits away from that. People without an entry map are left out, and reasons count people and never name them.

## Look and feel

The design system, its tokens, the meaning of each colour, the two themes and the hackathon canvas are described in [look-and-feel.md](look-and-feel.md).

## The hackathon day and the sync

The fixed day every template runs, the role task per cycle and the ten-minute sync between cycles are described in [hackathon-day.md](hackathon-day.md).

## Calling Claude

All calls go through `server/claude.ts`, and there are two ways to use it.

For anything chat-like, use the `ClaudeChat` component. The screen holds the conversation with `useConversation()` from `components/useConversation.ts` and passes it in, so the screen also knows while a reply streams; the role task's hand-in button is disabled until the reply is complete. The hook takes three things: the turns to show, read from app state; an `update` function that applies a change to the conversation as it is stored at that moment, which each screen writes for its slice; and a reply source. The entry interview and the role tasks already use it.

How turns are stored is decided in one place, `domain/conversation.ts`. `sendTurn()` appends the participant's question, waits for the reply and then appends the reply, each time through `update`, so a reply that streams for a while lands after whatever changed in between and never replaces it: a hand-in during the reply keeps the run done, and a turn from a second tab stays. `withTurn()` applies the status rule, that a new turn puts work in progress and work that is done stays done. A reply whose question is no longer stored, because the demo data was reset meanwhile, is dropped. The reply source is a port, `ReplySource`: in the app it is `claudeReplies()` from `client/claude.ts`, which posts to `/api/claude/chat` with the system prompt and the scripted demo reply, and the tests in `domain/conversation.test.ts` pass a fake stream that they finish at the moment they choose.

For answers the app has to act on, add a route under `app/api/<feature>/` that calls `askClaudeJson()` with a Zod schema, and call that route from the browser with `postJson()`. Turning an interview transcript into skill levels is the first case for this.

The model is `claude-opus-5-5` unless `CLAUDE_MODEL` says otherwise. Requests opt into the server-side fallback, so a declined request is retried on another model.

The API key goes into a `.env` file in the repository root, which git ignores. Next.js only reads env files inside `web/`, so `next.config.ts` loads the root file; a value that is already set, from the shell or from `web/.env.local`, wins. Without `ANTHROPIC_API_KEY` or `ANTHROPIC_AUTH_TOKEN`, or with `CLAUDE_MOCK=1`, the app runs in demo mode. The chat streams a scripted reply that the caller supplies as `mockReply`, and `askClaudeJson()` returns the `mock` value the caller passes. Every new Claude call should supply both, so that the demo never depends on the network.

## Where each workstream plugs in

The six workstreams can run at the same time, because each one owns its folder and, where it has one, its slice. The team results screen has no slice of its own; it only reads the others.

| Workstream | Route | Owns | Starting point |
| --- | --- | --- | --- |
| Entry interview | `/interview` | `features/interview/`, `domain/interview.ts`, `data/seed-interview.ts` | The chat works. `finish()` in `InterviewScreen.tsx` writes an empty baseline where the derived map belongs. |
| Hackathon cycle | `/hackathon`, `/hackathon/sync` | `features/hackathon/` (the sync in `features/hackathon/sync/` with the `sync` slice), `domain/hackathon.ts`, `data/hackathon.ts`, `data/seed-hackathon.ts`, `domain/sync.ts`, `data/seed-sync.ts` | One task per role and cycle works with Claude, and handing it in adds evidence to the task's fields on the skill map. The sync between cycles runs as described in [hackathon-day.md](hackathon-day.md#the-sync-between-cycles). The quiz data is seeded but not shown. |
| Skill map | `/skill-map` | `features/skill-map/`, `domain/skill-map.ts`, `domain/skill-map-evidence.ts`, `data/fields.ts`, `data/seed-skill-maps.ts`, `data/seed-map-evidence.ts`, `data/seed-entry-profiles.ts` | The map is drawn as islands per area with fog over open fields, each field tile labelled with `Field.short`; Before and Today switch between the entry map and the latest one, and Today opens once work has added evidence. Before shows the participant's entry profile. A detail panel lists every piece of evidence for the selected field and, for a field still open or tried, the `Field.quickWin`; the route shows the hackathon task that trains it, and any level correction waiting for an answer sits above the map. The hackathon and learning path workstreams call `withWorkEvidence()` and do not change it. |
| Learning path | `/skill-map#learning-path` | `features/learning-path/`, `domain/learning-path.ts`, `data/seed-learning-path.ts` | `LearningPathSection` sits below the map on the skill map tab, with an h2 so the page keeps one h1; `/learning-path` redirects there. Seeded tasks and feedback render as a list. "Mark as done" finishes a task and adds evidence to its field on the skill map; submitting practice with Claude's feedback is still to build. |
| Hackathon templates | `/templates` | `features/templates/` | The menu of templates with what each trains, and the shortlist for the team, both described in [Templates and the shortlist](#templates-and-the-shortlist). Choosing a template for a team is not wired up. |
| Team results | `/team` | `features/team/`, `domain/team-results.ts` | Figures and distributions per field, entry compared with today, from every map that exists. |

To keep the workstreams from colliding, each one changes only what it owns. The home page in `features/home/` belongs to the shell, together with the shared files in `components/`, `state/`, `server/`, `client/`, `app/navigation.ts`, `domain/team.ts`, `domain/chat.ts`, `domain/work-status.ts`, `data/team.ts`, `data/presets.ts` and `data/demo-clock.ts`; in those, a workstream adds and does not rewrite. Something only one feature needs belongs in that feature's folder. A new server route goes under `app/api/<feature>/`.

## Deploying

The app deploys to Vercel, or to any host that runs Next.js, with `web` as the root directory and `ANTHROPIC_API_KEY` set as an environment variable of the host instead of a `.env` file. The chat route has no login in front of it, so anyone who knows the address of a public deployment can spend the key's budget. For the demo, run it locally or keep the address private.
