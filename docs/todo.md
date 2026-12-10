# Todo

This file is the single list of planned, ongoing and finished work on the prototype. Each workstream has its own section, and a workstream edits only its own section, so that parallel work does not collide here. Within a section, tasks are in the order they should be done: a task that others depend on comes first. How the parts fit together is described in [architecture.md](architecture.md).

## Skeleton

The skeleton is in place, and the issues from the review of PR #2 are fixed: every route checks who is looking, team results leave out missing maps, the seed data follows the evidence and open-field rules, and the key is read from a `.env` in the repository root. The production build and the linter pass. One thing is still open.

- [ ] Verify a live Claude call. Done when, with `ANTHROPIC_API_KEY` in the root `.env`, a reply streams in the entry interview and the header shows "Claude live".

## Entry interview

- [ ] Turn the transcript into the entry skill map with `askClaudeJson`. Done when finishing the interview fills `skillMaps.byParticipant[id].entry` with a level and one piece of evidence per field mentioned, and the levels match what was said.
- [ ] End the interview on its own once Claude has enough. Done when Claude closes the conversation after it has covered every area of the map, and the "Finish interview" button is gone.

## Hackathon cycle

- [ ] Write evidence to the skill map when a task is handed in. Done when handing in a task adds evidence to `current` for exactly the task's `capabilityIds` with `withEvidence`, the way the seed data does.
- [ ] Show the quiz of each learning unit. Done when a participant can answer it once per cycle and the answer is stored in `hackathon.quizAnswers`.
- [ ] Let the facilitator move the team to the next cycle. Done when the facilitator's button changes `hackathon.currentCycleId` and every participant's view opens on the new cycle.
- [ ] Show teammates' handed-in results. Done when a participant in cycle 3 can read every result handed in during cycles 1 and 2.
- [ ] Show what Claude did per role, not only counts. Done when the shared "How each role is using Claude" view shows each role's last result next to its prompt count.
- [ ] Add the feedback survey at the end of the hackathon. Done when every participant can answer a short survey and the answers appear only as team totals.

## Skill map

- [ ] Draw the map as a visual with areas, fields and the four levels. Done when before and after are visible at a glance without reading a list.
- [ ] Show all evidence behind a field. Done when opening a field lists every piece of evidence with its source and date.
- [ ] Add the team view of the maps that were shared. Done when participants see the shared maps of their teammates and never a private one.
- [ ] Hand over the artifacts at the end of the hackathon. Done when every participant can open what they built in the project and their skill map in one place after the event.

## Learning path

- [ ] Collect the team's current sprint challenges. Done when a participant can enter and edit them and they appear in `learningPath.sprintChallenges`.
- [ ] Generate the practice tasks. Done when the path is built from the fields at level `open` and the sprint challenges, the way the seed data is, and every task names both.
- [ ] Let a participant submit practice and get feedback from Claude. Done when the submission and Claude's feedback are stored on the task and only that participant sees them.
- [ ] Write practice evidence to the skill map. Done when a finished practice task adds evidence to its field with `withEvidence`.

## Team results

- [ ] Decide whether the team screen needs a chart or the provider's adoption report for the demo. Done when the decision is recorded here and, if yes, built.

## Risks and open issues

- The chat route of a public deployment is open to anyone who knows the address. See the deployment section of the architecture document.
- Team-level results of five people can reveal a single person. In the "after" demo data two maps are shared, so subtracting them from the team totals narrows the private maps down further. This is an open point in the problem statement and the prototype does nothing about it.
- Whether the facilitator's view of the hackathon ends when the event does is an open point in the problem statement. The prototype keeps it open: in the "after" demo data the facilitator still sees how each role used Claude.
