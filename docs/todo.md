# Todo

This file is the single list of planned, ongoing and finished work on the prototype. Each workstream has its own section, and a workstream edits only its own section, so that parallel work does not collide here. Within a section, tasks are in the order they should be done: a task that others depend on comes first. How the parts fit together is described in [architecture.md](architecture.md).

## Dependencies between workstreams

The workstreams can start at the same time on the seeded data, but some tasks need another workstream's result before they work with live data:

- Generating practice tasks needs the entry map from the interview and the hackathon evidence on the map, because the path targets the fields still at level `open`.
- The skill map visual and the team results only show live growth once the interview writes the entry map and the hackathon writes evidence.
- Practice feedback needs the generated practice tasks.

So the first task of the entry interview and the first task of the hackathon cycle unblock the most work.

## Skeleton

- [ ] Verify a live Claude call. Done when, with `ANTHROPIC_API_KEY` in the root `.env`, a reply streams in the entry interview and the header shows "Claude live".

## Entry interview

- [ ] Turn the transcript into the entry skill map with `askClaudeJson`, passing the result to `finishEntryInterview()` as its `baseline`. Done when finishing the interview fills `skillMaps.byParticipant[id].entry` and `current` with the same levels and one piece of evidence per field mentioned, every level resting on the interview, the levels match what was said, and lower work evidence on one of those fields afterwards raises a level correction. The interview also has to produce the participant's entry summary (one sentence and two figures, seeded today in `data/seed-entry-summaries.ts`); until it does, a live interview shows the seeded profile on the "Before" map. Work handed in before the interview is already on `current`, so the interview has to keep that evidence when it writes the baseline.
- [ ] End the interview on its own once Claude has enough. Done when Claude closes the conversation after it has covered every area of the map, and the "Finish interview" button is gone.

## Hackathon cycle

- [x] Write evidence to the skill map when a task is handed in. Done when handing in a task adds evidence to `current` for exactly the task's `fieldIds` with `withEvidenceFromWork`, at the level the work showed, the way the seed data does.
- [ ] Let Claude assess the level that handed-in work shows. Done when handing in a role task or finishing a practice task asks Claude, with `askClaudeJson`, which level the result shows per field, and passes that to `withEvidenceFromWork` as `shownLevel` instead of its one-level-up rule, so live work can raise a level correction the way the seeded one does.
- [ ] Show the quiz of each learning unit. Done when a participant can answer it once per cycle and the answer is stored in `hackathon.quizAnswers`. Only cycles 1 to 3 have a quiz (in `data/hackathon.ts`); the units of cycles 4 to 6 in `data/hackathon-day.ts` need one first.
- [x] Let the facilitator move the team to the next cycle. Done: closing the sync with the facilitator's button changes `hackathon.currentCycleId`, never backwards, and the hackathon screen opens on the new cycle.
- [ ] Seed the afternoon of the day. Done when the "after" preset has handed-in runs for cycles 4 to 6, opens on cycle 6, and the learning path still targets fields that are open after the whole day; the seeded practice tasks only target fields still open, so seeding more evidence changes which tasks each path gets.
- [ ] Narrow the fields a cycle 4 task trains. Done when handing in a cycle 4 task adds evidence to the fields of the role's own learning unit, not to every field of the role's piece (for the Mars Canteen product owner that is six fields at once).
- [ ] Show the whole day on the skill map's route. Done when `features/skill-map/HackathonRoute.tsx` lists all six cycles from the day structure instead of the three seeded ones.
- [x] Log the sync decisions. Done: every sync keeps an append-only decision log with time and approver in `sync.records`, readable by everyone who opens the sync.
- [ ] Show teammates' handed-in results. Done when a participant in cycle 3 can read every result handed in during cycles 1 and 2.
- [ ] Show what Claude did per role, not only counts. Done when the shared "How each role is using Claude" view shows each role's last result next to its prompt count.
- [x] Run the ten-minute sync between cycles. Done: `/hackathon/sync` runs Show, Connect, Decide and Next with a countdown, saves each sync, fills the shared build with approved results only, and moves the team to the next cycle.
- [ ] Let the sync call Claude live for the merge draft and the next tasks. Done when both come from `askClaudeJson()` with the seeded text as `mock`.
- [ ] Give the skill map a field for approving. Done when sync approvals write evidence to it instead of to `verify`.
- [ ] Give the short review and the dry run their own shape. Done when the review after cycles 1 to 3 is shorter than the full sync (it runs the same four steps today) and the dry run after cycle 6 rehearses the final demo instead of planning a next cycle.
- [ ] Show each role its tasks from the last sync. Done when the hackathon screen of the next cycle shows the viewer's role its confirmed next task, and the checklist card for cycles 4 and 5, whose ticks are not saved, is removed or folded into the sync.
- [ ] Show the sync's records in a facilitator view. Done when the facilitator sees every sync's decisions, approvers and open tasks across cycles.
- [ ] Add the feedback survey at the end of the hackathon. Done when every participant can answer a short survey, every free-text answer has the button for speaking instead of typing, and the answers appear only as team totals.

## Skill map

- [x] Draw the map as a visual with areas, fields and the four levels. Done when before and after are visible at a glance without reading a list.
- [x] Show all evidence behind a field. Done when opening a field lists every piece of evidence with its source and date.
- [ ] Add the team view of the maps that were shared. Done when participants see the shared maps of their teammates and never a private one, deciding through `canSeeSkillMap()` in `domain/visibility.ts`.
- [ ] Hand over the artifacts at the end of the hackathon. Done when every participant can open what they built in the project and their skill map in one place after the event.

## Learning path

- [ ] Collect the team's current sprint challenges. Done when a participant can enter and edit them, the text box has the button for speaking instead of typing, and they appear in `learningPath.sprintChallenges`.
- [ ] Generate the practice tasks. Done when the path is built from the fields at level `open` and the sprint challenges through `buildLearningPath()`, the way the seed replay builds it, and every task names both.
- [ ] Let a participant submit practice and get feedback from Claude. Done when the submission and Claude's feedback are stored on the task and only that participant sees them, and the submission box has the button for speaking instead of typing. Submitting finishes the task through `finishPracticeTask()`, which replaces the "Mark as done" button.
- [x] Write practice evidence to the skill map. Done when a finished practice task adds evidence to its field with `withEvidenceFromWork` (through `finishPracticeTask()` in `domain/team-work/`), at the level the practice showed.
- [ ] Follow accepted level corrections. Done when accepting a correction that takes a field back to `open` adds a practice task for that field to the path, and the path never targets a field whose correction still waits for an answer.

## Team results

- [ ] Decide whether the team screen needs a chart or the provider's adoption report for the demo. Done when the decision is recorded here and, if yes, built.
- [ ] Show the success measures of the hackathon day. Done when the team screen shows whether the team demoed its project and the team totals of the survey and the quizzes.

## Templates

- [ ] Let the facilitator choose a template for the team. Done when choosing one on the templates screen sets the challenge the hackathon screen runs, and the "Playing today" mark follows the choice.
- [ ] Derive the remaining templates' role pieces from their slices. Done when every template's role pieces and fields are computed from its slices and the hackathon plan's `roleTask()` (`data/template-slices.ts`, `domain/hackathon-plan.ts`) the way the Mars Canteen card is computed from `data/hackathon.ts`, and no piece is written by hand.
- [x] Move the day's shared types out of the feature folders. Done: `DayCycle` and `TemplateSlices` live in `domain/hackathon-day.ts`, the fixed day and `SLICE_ROLE_OF` in `data/hackathon-day.ts`, and no feature imports another; lint enforces it.

## Platform

- [ ] Support dynamic routes in the visibility policy. Done when a page such as `/team/[id]` can be given a rule in `domain/visibility.ts`, which today matches exact addresses only, and the route test covers it.
- [ ] Check the CI workflow on GitHub. Done when the first pull request from `v2` shows the `check` job green on Node 20.

## Look and feel

- [x] Remove the flash of the light theme on load in Night camp. Done when a reload in the dark theme paints dark from the first frame, for example through a small inline script in `app/layout.tsx` that sets `data-theme` before hydration.
- [ ] Let the hackathon canvas collapse its panels to their headers. Done when the learning unit and the team task can each be folded to a header and unfolded again, and the choice survives switching cycles.
- [ ] Check contrast and keyboard focus on every screen in both themes. Done when every text pair holds 4.5:1 (3:1 for large text and control borders) and every control shows the focus ring.
- [ ] Take type sizes and radii from the tokens only. Done when screens use the type classes of `tokens.css` (`.title`, `.small`) instead of inline sizes such as `text-[30px] leading-9 font-[650]` and `text-[13px] leading-[18px]`, `globals.css` points its radii and font stacks at the token variables instead of repeating their values, and `coord` sets no colour, so no caller needs a `!text-*` override.
- [ ] Make `Card`'s layout reachable. Done when a caller can lay out a card's body (flex, padding) without the inner `p-5` wrapper swallowing it, for example through a `bodyClassName` prop.

## Out of scope for the prototype

The problem statement asks for these, but the prototype stands in for them with demo controls. They stay here so that they are not lost.

- Sign-in with the participant's existing Claude account, and the account reset before the hackathon with the restore afterwards. The "View as" switch stands in for accounts. Done when a participant signs in with Claude and the reset and restore follow the open point in the problem statement.
- The learning path and its to-dos in the participant's day-to-day tools. Done when a practice task appears in a tool the team already uses with Claude.
- The provider setting the length of the learning path. The length is a team setting, three months by default, with no screen to change it. Done when the provider can set it per team.
- Claude usage in the team's day-to-day tools as a success measure of the learning path. Done when the team results show it at team level.

## Risks and open issues

- A participant can chat with Claude and hand in a role task for a cycle the team hasn't reached, because `handInRoleTask()` has no cycle guard. Decide whether work ahead of the team is allowed before the demo relies on it.
- Speaking instead of typing uses the browser's speech recognition. The browser hands the audio to its maker's speech service, Google's in Chrome and Microsoft's in Edge, so spoken interview answers leave the machine. Decide before a real customer uses it whether that is acceptable or whether transcription needs a provider under a data agreement.
- The chat route of a public deployment is open to anyone who knows the address. See the deployment section of the architecture document.
- Team-level results of five people can reveal a single person. In the "after" demo data two maps are shared, so subtracting them from the team totals narrows the private maps down further. The facilitator has a second way in: they see both the per-role hackathon view and the team results, and with one person per role and evidence that follows the handed-in tasks, the two together point to individual levels. The template shortlist adds a third: it is built from every entry map, and a count such as "4/4 still open or tried" states the level of every mapped person in that field. Like the team results it is hidden from participants, but the facilitator and the L&D manager see it. This is an open point in the problem statement and the prototype does nothing about it.
- Whether the facilitator's view of the hackathon ends when the event does is an open point in the problem statement. The prototype keeps it open: in the "after" demo data the facilitator still sees how each role used Claude. The same question applies to the team, which the problem statement gives this view "during the hackathon"; in the "after" demo data participants still see it too.
