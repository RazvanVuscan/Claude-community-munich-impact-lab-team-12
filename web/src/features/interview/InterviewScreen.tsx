"use client";

import Link from "next/link";
import { ClaudeChat } from "@/components/ClaudeChat";
import { Button, Card, PageHeader, StatusPill, StubNote } from "@/components/ui";
import { DEMO_DATES } from "@/data/demo-clock";
import { roleById } from "@/data/team";
import type { ChatMessage } from "@/domain/chat";
import { EMPTY_INTERVIEW } from "@/domain/interview";
import { progressAfterActivity } from "@/domain/progress";
import { EMPTY_PARTICIPANT_MAPS } from "@/domain/skill-map";
import type { Participant } from "@/domain/team";
import { useSlice, useViewer } from "@/state/store";
import { INTERVIEW_OPENING, interviewMockReply, interviewSystemPrompt } from "./prompts";

/** Claude opens the interview, so a new conversation starts with this turn. */
const OPENING_TURN: ChatMessage = { role: "assistant", content: INTERVIEW_OPENING, at: DEMO_DATES.interview };

export function InterviewScreen() {
  const { participant } = useViewer();
  // AppShell opens this screen only in a participant's view.
  return participant ? <Interview participant={participant} /> : null;
}

function Interview({ participant }: { participant: Participant }) {
  const [interviews, updateInterviews] = useSlice("interview");
  const [, updateMaps] = useSlice("skillMaps");
  const interview = interviews.byParticipant[participant.id] ?? EMPTY_INTERVIEW;
  const role = roleById(participant.roleId);
  const messages = interview.messages.length > 0 ? interview.messages : [OPENING_TURN];

  const save = (next: ChatMessage[]) =>
    updateInterviews((slice) => ({
      ...slice,
      byParticipant: {
        ...slice.byParticipant,
        [participant.id]: { status: progressAfterActivity(interview.status), messages: next },
      },
    }));

  const finish = () => {
    updateInterviews((slice) => ({
      ...slice,
      byParticipant: { ...slice.byParticipant, [participant.id]: { status: "done", messages } },
    }));
    // The baseline starts empty here; deriving it from the transcript is the interview workstream's job.
    updateMaps((slice) => {
      const maps = slice.byParticipant[participant.id] ?? EMPTY_PARTICIPANT_MAPS;
      return {
        ...slice,
        byParticipant: { ...slice.byParticipant, [participant.id]: { ...maps, entry: maps.entry ?? {}, current: maps.current ?? {} } },
      };
    });
  };

  return (
    <>
      <PageHeader
        title="Entry interview"
        intro="A short chat with Claude about how you work with AI today. Your first skill map is drawn from it."
        aside={<StatusPill status={interview.status} />}
      />
      <Card>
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
            <Link className="text-sm font-medium text-indigo-700 hover:underline" href="/skill-map">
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
