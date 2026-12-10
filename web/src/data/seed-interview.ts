import type { ChatMessage } from "@/domain/chat";
import type { Interview, InterviewState } from "@/domain/interview";
import { DEMO_DATES } from "./demo-clock";
import { LEAD_PARTICIPANT_ID, TEAM, roleOf } from "./team";
import type { DemoPreset } from "./presets";

function turn(role: ChatMessage["role"], content: string): ChatMessage {
  return { role, content, at: DEMO_DATES.interview };
}

function finishedInterview(participantId: string): Interview {
  const role = roleOf(participantId)?.label ?? "team member";
  return {
    status: "done",
    messages: [
      turn("assistant", `Before the hackathon I would like to understand how you work with AI today. As a ${role}, where has Claude helped you in the last two weeks?`),
      turn("user", "Mostly for first drafts. I paste my notes in and ask for a cleaner version."),
      turn("assistant", "That is a good start. When the draft comes back, what do you do with it before you use it?"),
      turn("user", "I read it once and fix what sounds off. I rarely go back and ask for changes."),
      turn("assistant", "Thank you. I have what I need for your first skill map, and you can see it now."),
    ],
  };
}

export function seedInterviews(preset: DemoPreset): InterviewState {
  const byParticipant: Record<string, Interview> = {};
  for (const participant of TEAM.participants) {
    const pending = preset === "start" && participant.id === LEAD_PARTICIPANT_ID;
    byParticipant[participant.id] = pending ? { status: "not-started", messages: [] } : finishedInterview(participant.id);
  }
  return { byParticipant };
}
