# Todo

This file is the single list of planned, ongoing and finished work on the prototype. Each workstream has its own section, and a workstream edits only its own section, so that parallel work does not collide here. How the parts fit together is described in [architecture.md](architecture.md).

## Skeleton

The skeleton is done and verified: the production build and the linter pass, and a browser run in demo mode clicked through every screen in all three views without errors. One thing is still open.

- [ ] Verify a live Claude call. The call type-checks against the SDK, but it has only run in demo mode because no API key was available. Done when a reply streams in the entry interview with `ANTHROPIC_API_KEY` set and the header shows "Claude live".

## Entry interview

- [ ] Turn the transcript into the entry skill map with `askClaudeJson`: a level and evidence per field. Done when finishing the interview fills `skillMaps.byParticipant[id].entry` with levels that match what was said.
- [ ] End the interview on its own once Claude has enough, instead of the "Finish interview" button.

## Hackathon cycle

- [ ] Show the quiz of each learning unit and store the answer in `hackathon.quizAnswers`.
- [ ] Let the facilitator move the team to the next cycle through `hackathon.currentCycleId`.
- [ ] Show teammates' handed-in results, so that cycle 3 can build on them.
- [ ] Write evidence to the skill map when a task is handed in, using `withEvidence` and the task's `capabilityIds`.

## Skill map

- [ ] Draw the map as a visual with areas, fields and the four levels, before and after.
- [ ] Show all evidence behind a field.
- [ ] Add the team view of the maps that were shared.

## Learning path

- [ ] Collect the team's current sprint challenges.
- [ ] Generate the practice tasks from the open fields of the map and the sprint challenges.
- [ ] Let a participant submit practice and get feedback from Claude that only they see.
- [ ] Write practice evidence to the skill map.

## Team results

- [ ] Decide whether the one team-level screen needs a chart or the provider's adoption report for the demo.

## Risks and open issues

- The chat route of a public deployment is open to anyone who knows the address. See the deployment section of the architecture document.
- Team-level results of five people can reveal a single person. This is an open point in the problem statement and the prototype does nothing about it.
