# Demo video: script and shot list

2:00 exactly, 1920x1080. There is no narrator: on-screen captions carry the story, one line each,
in the bottom third (they move to the top when the spotlight would sit under them). Only Mara's own
inputs are spoken (Piper TTS), and they are typed into the input at the same time. Soft music plays
under everything and ducks while Mara speaks. The top-right badge always shows who is acting, and it
flashes with "Now acting: ..." on every role switch.

## Voice lines (Mara)

| # | Where | Line |
| --- | --- | --- |
| V1 | Entry interview, answer 1 | "I use Claude now and then, mostly for first drafts and meeting summaries." |
| V2 | Entry interview, answer 2 | "I skim it and fix the tone. Honestly, I'm never sure how to check if it's right." |
| V3 | Cycle 4, her task | "Draft user stories for ordering and pickup, with acceptance criteria." |

Typed by the team in cycle 2 (silent): "Draft the architecture map: menu, ordering, stock and nutrition
check." and "You assumed one lunch shift. We run two. What else did you assume?"

## Shot list

| Time | Acting (badge) | Screen and action | Spotlight / camera | Caption | Role-specific difference shown |
| --- | --- | --- | --- | --- | --- |
| 0:00–0:08 | none | Title card: "Team Hackathon Platform" and "From purchased seats to a team that works with AI." Fades into the app. | none | none | none |
| 0:08–0:25 | Mara · Product Owner | Entry interview. Mara answers V1 (voice and typing), sends; Claude asks about drafts; she answers V2, sends; Claude asks the next question; she clicks Finish interview. | Zoom 1.2x on the interview card | "Before the day, Mara has a short entry interview with Claude." / "She answers by voice; her words land in the chat." / "Claude asks what she does with a draft before using it." / "Intermediate: drafts with Claude, unsure how to check them." | Entry interview tab only exists for participants |
| 0:25–0:30 | Mara · Product Owner | Skill map, Before: her pre-hackathon map forms tile by tile, with fog on open fields. | Spotlight on the map | "Her skill map before the hackathon: fog over the open fields." | Her own map |
| 0:30–0:45 | Lena · Facilitator | Templates. View as switches to the facilitator: the nav changes and the team shortlist appears. Scroll through the six challenges, back to the shortlist, pick The Mars Canteen, open its day plan. | Spotlight shortlist, then the pick, then the day-plan timeline | "The facilitator picks the challenge for the day." / "Six challenges, each training different skills." / "Only the facilitator sees the team's recommended shortlist." / "She picks The Mars Canteen and opens its day plan." | Shortlist and Team results tab only for the facilitator |
| 0:45–1:05 | Whole team | Hackathon, cycle 2 (Map, together). Click cycle 2 in the day strip; learning unit "Checking Claude's output"; team task architecture map; the team briefs Claude at the shared session; Claude's draft with assumptions appears; the team types its challenge. | Day strip, learning unit, team task, Claude's draft, challenge input | "Cycle 2 runs together: one shared Claude session on the big screen." / "Shared learning unit: check Claude's output before you use it." / "Team task: the architecture map for the canteen." / "Mara drives; the team briefs Claude together." / "Claude drafts the map and names the assumptions it made." / "The team challenges the draft before anyone uses it." | Together cycle: one shared session, rotating driver |
| 1:05–1:25 | Mara · Product Owner | Cycle 4 (Build, roles). Her learning unit "User stories with Claude"; the role table (every role builds something else); her task; V3 by voice and typing, send; Claude drafts the stories. | Learning unit, role table, Claude's reply | "Cycle 4 fans out: every role works with its own Claude." / "Mara's learning unit is made for Product Owners: user stories." / "Every other role builds something different in this cycle." / "Her own task: the user stories, briefed by voice." / "Claude drafts the stories and flags two assumptions to check." | PO-specific unit and task; other roles' tasks flashed |
| 1:25–1:42 | Whole team · Facilitator leads | Sync after cycle 4. Facilitator starts it; Show; Connect (role arrows, conflict flagged); Decide (Mara's stories into the shared build, approver Tomasz); Next (one task per role for cycle 5). | Countdown, conflict, decision log, role tasks, countdown | "The 10-minute sync. Only the facilitator can move it on." / "Show: each person's result, with what Claude did." / "Connect: who needs what from whom. One conflict is flagged." / "Decide: Mara's stories go into the shared build, with an approver." / "Every decision lands in the log, approver named." / "Next: one task per role for cycle 5, while the clock runs." | Only the facilitator's buttons are enabled |
| 1:42–1:56 | Mara · Product Owner | Skill map / Learning path (after the hackathon). Before, then Today: tiles with +1 badges; scroll to her learning path. | Zoom 1.3x and spotlight on the map, then Week 1 practice task | "After the hackathon: Mara's map, before and today." / "Fields grew with evidence from her work: +1 on each." / "Her learning path: on-the-job practice for the next weeks." | Personal map and path, only for participants |
| 1:56–2:00 | none | End card: "Team Hackathon Platform" and "Learn by doing. Together." | none | none | none |

## How it was made

- App: `web/` from main at 5ef8b6b, production build, `CLAUDE_MOCK=1` (scripted Claude replies).
- Browser: Playwright Chromium at 1920x1080, frames from the DevTools screencast (JPEG q92), timed by their capture timestamps.
- Voice: Piper TTS, en_US "lessac" medium voice, local and free.
- Music: a soft four-chord pad synthesised with ffmpeg, about -16 dB under the voice, sidechain-ducked.
- Between scenes the data switches off camera under a short paper-coloured fade: the "start of the hackathon" data for scenes 2 to 6, and Mara's entry map plus the "after the hackathon" data for the map scenes.
