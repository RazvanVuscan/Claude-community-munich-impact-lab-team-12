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

- [ ] Turn the transcript into the entry skill map with `askClaudeJson`. Done when finishing the interview fills `skillMaps.byParticipant[id].entry` and `current` with the same levels and one piece of evidence per field mentioned, every level resting on the interview, the levels match what was said, and lower work evidence on one of those fields afterwards raises a level correction. The interview also has to produce the participant's entry profile (one sentence and two figures, seeded today in `data/seed-entry-profiles.ts`); until it does, a live interview shows the seeded profile on the "Before" map. Work handed in before the interview is already on `current`, so the interview has to keep that evidence when it writes the baseline.
- [ ] End the interview on its own once Claude has enough. Done when Claude closes the conversation after it has covered every area of the map, and the "Finish interview" button is gone.

## Hackathon cycle

- [x] Write evidence to the skill map when a task is handed in. Done when handing in a task adds evidence to `current` for exactly the task's `fieldIds` with `withWorkEvidence`, at the level the work showed, the way the seed data does.
- [ ] Let Claude assess the level that handed-in work shows. Done when handing in a role task or finishing a practice task asks Claude, with `askClaudeJson`, which level the result shows per field, and passes that to `withWorkEvidence` instead of `levelShownByWork()`'s one level up, so live work can raise a level correction the way the seeded one does.
- [ ] Show the quiz of each learning unit. Done when a participant can answer it once per cycle and the answer is stored in `hackathon.quizAnswers`.
- [ ] Let the facilitator move the team to the next cycle. Done when the facilitator's button changes `hackathon.currentCycleId` and every participant's view opens on the new cycle.
- [ ] Show teammates' handed-in results. Done when a participant in cycle 3 can read every result handed in during cycles 1 and 2.
- [ ] Show what Claude did per role, not only counts. Done when the shared "How each role is using Claude" view shows each role's last result next to its prompt count.
- [x] Run the ten-minute sync between cycles. Done: `/hackathon/sync` runs Show, Connect, Decide and Next with a countdown, saves each sync, fills the shared build with approved results only, and moves the team to the next cycle.
- [ ] Let the sync call Claude live for the merge draft and the next tasks. Done when both come from `askClaudeJson()` with the seeded text as `mock`.
- [ ] Give the skill map a field for approving. Done when sync approvals write evidence to it instead of to `verify`.
- [ ] Show the sync's records in a facilitator view. Done when the facilitator sees every sync's decisions, approvers and open tasks across cycles.
- [ ] Add the feedback survey at the end of the hackathon. Done when every participant can answer a short survey, every free-text answer has the button for speaking instead of typing, and the answers appear only as team totals.

## Skill map

- [x] Draw the map as a visual with areas, fields and the four levels. Done when before and after are visible at a glance without reading a list.
- [x] Show all evidence behind a field. Done when opening a field lists every piece of evidence with its source and date.
- [ ] Add the team view of the maps that were shared. Done when participants see the shared maps of their teammates and never a private one.
- [ ] Hand over the artifacts at the end of the hackathon. Done when every participant can open what they built in the project and their skill map in one place after the event.

## Learning path

- [ ] Collect the team's current sprint challenges. Done when a participant can enter and edit them, the text box has the button for speaking instead of typing, and they appear in `learningPath.sprintChallenges`.
- [ ] Generate the practice tasks. Done when the path is built from the fields at level `open` and the sprint challenges, the way the seed data is, and every task names both.
- [ ] Let a participant submit practice and get feedback from Claude. Done when the submission and Claude's feedback are stored on the task and only that participant sees them, and the submission box has the button for speaking instead of typing. Submitting finishes the task through `finishPracticeTask()`, which replaces the "Mark as done" button.
- [x] Write practice evidence to the skill map. Done when a finished practice task adds evidence to its field with `withWorkEvidence`, at the level the practice showed.
- [ ] Follow accepted level corrections. Done when accepting a correction that takes a field back to `open` adds a practice task for that field to the path, and the path never targets a field whose correction still waits for an answer.

## Team results

- [ ] Decide whether the team screen needs a chart or the provider's adoption report for the demo. Done when the decision is recorded here and, if yes, built.
- [ ] Show the success measures of the hackathon day. Done when the team screen shows whether the team demoed its project and the team totals of the survey and the quizzes.

## Templates

- [ ] Let the facilitator choose a template for the team. Done when choosing one on the templates screen sets the challenge the hackathon screen runs, and the "Playing today" mark follows the choice.
- [ ] Derive the remaining templates' role pieces from real cycle data. Done when every template has cycles and role tasks like `data/hackathon.ts`, and its card is computed from them the way the Mars Canteen card is.

## Out of scope for the prototype

The problem statement asks for these, but the prototype stands in for them with demo controls. They stay here so that they are not lost.

- Sign-in with the participant's existing Claude account, and the account reset before the hackathon with the restore afterwards. The "View as" switch stands in for accounts. Done when a participant signs in with Claude and the reset and restore follow the open point in the problem statement.
- The learning path and its to-dos in the participant's day-to-day tools. Done when a practice task appears in a tool the team already uses with Claude.
- The provider setting the length of the learning path. The length is a team setting, three months by default, with no screen to change it. Done when the provider can set it per team.
- Claude usage in the team's day-to-day tools as a success measure of the learning path. Done when the team results show it at team level.

## Risks and open issues

- Speaking instead of typing uses the browser's speech recognition. The browser hands the audio to its maker's speech service, Google's in Chrome and Microsoft's in Edge, so spoken interview answers leave the machine. Decide before a real customer uses it whether that is acceptable or whether transcription needs a provider under a data agreement.
- The chat route of a public deployment is open to anyone who knows the address. See the deployment section of the architecture document.
- Team-level results of five people can reveal a single person. In the "after" demo data two maps are shared, so subtracting them from the team totals narrows the private maps down further. The facilitator has a second way in: they see both the per-role hackathon view and the team results, and with one person per role and evidence that follows the handed-in tasks, the two together point to individual levels. The template shortlist adds a third: it is built from every entry map, and a count such as "4/4 still open or tried" states the level of every mapped person in that field. Like the team results it is hidden from participants, but the facilitator and the L&D manager see it. This is an open point in the problem statement and the prototype does nothing about it.
- Whether the facilitator's view of the hackathon ends when the event does is an open point in the problem statement. The prototype keeps it open: in the "after" demo data the facilitator still sees how each role used Claude. The same question applies to the team, which the problem statement gives this view "during the hackathon"; in the "after" demo data participants still see it too.
