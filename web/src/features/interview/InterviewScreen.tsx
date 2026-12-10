"use client";

import Link from "next/link";
import { ClaudeChat } from "@/components/ClaudeChat";
import { Button, Card, PageHeader, StatusPill, StubNote } from "@/components/ui";
import { participantScreen } from "@/components/participantScreen";
import { DEMO_DATES } from "@/data/demo-clock";
import { roleById } from "@/data/team";
import type { ChatMessage } from "@/domain/chat";
import { EMPTY_INTERVIEW } from "@/domain/interview";
import { statusAfterActivity } from "@/domain/work-status";
import { withParticipant, type Participant } from "@/domain/team";
import { finishEntryInterview } from "@/domain/team-work";
import { updateState, useSlice } from "@/state/store";
import { INTERVIEW_OPENING, interviewMockReply, interviewSystemPrompt } from "./prompts";

/** Claude opens the interview, so a new conversation starts with this turn. */
const OPENING_TURN: ChatMessage = { role: "assistant", content: INTERVIEW_OPENING, at: DEMO_DATES.interview };

export const InterviewScreen = participantScreen(Interview);

function Interview({ participant }: { participant: Participant }) {
  const [interviews, updateInterviews] = useSlice("interview");
  const interview = interviews.byParticipant[participant.id] ?? EMPTY_INTERVIEW;
  const role = roleById(participant.roleId);
  const messages = interview.messages.length > 0 ? interview.messages : [OPENING_TURN];

  const save = (next: ChatMessage[]) =>
    updateInterviews((slice) => ({
      ...slice,
      byParticipant: withParticipant(slice.byParticipant, participant.id, { status: statusAfterActivity(interview.status), messages: next }),
    }));

  const finish = () => updateState((state) => finishEntryInterview(state, participant.id));

  return (
    <>
      <PageHeader
        title="Entry interview"
        intro="A short chat with Claude about how you work with AI today. Your first skill map is drawn from it."
        aside={<StatusPill status={interview.status} />}
      />
      <Card title="Interview with Claude" tone="claude">
        <ClaudeChat
          system={interviewSystemPrompt(participant, role)}
          messages={messages}
          onMessagesChange={save}
          mockReply={(all) => interviewMockReply(all.filter((m) => m.role === "user").length)}
          placeholder="Answer Claude's question"
          disabled={interview.status === "done"}
        />
        <div className="mt-4 flex items-center gap-3">
          {interview.status === "done" ? (
            <Link className="text-sm font-semibold text-fjord hover:underline" href="/skill-map">
              See your skill map
            </Link>
          ) : (
            <Button variant="secondary" onClick={finish} disabled={interview.messages.length < 2}>
              Finish interview
            </Button>
          )}
        </div>
      </Card>
      <StubNote>
        The chat is live. Still to build: Claude turns the transcript into entry levels with evidence (askClaudeJson),
        and the interview ends on its own.
      </StubNote>
    </>
  );
}
