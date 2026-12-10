import { CAPABILITIES } from "@/data/capabilities";
import type { Participant, Role } from "@/domain/team";

/** System prompt for the entry interview. Kept here so the wording can evolve with the feature. */
export function interviewSystemPrompt(participant: Participant, role: Role | undefined): string {
  const fields = CAPABILITIES.map((c) => `- ${c.label}: ${c.description}`).join("\n");
  return [
    `You are holding a short entry interview with ${participant.name}, a ${role?.label ?? "team member"}, before a team hackathon about working with AI.`,
    `Their role: ${role?.focus ?? "not specified"}.`,
    "Your goal is to learn what they have actually done with AI so far, so that a first skill map can be drawn. Ask for concrete recent examples, not opinions.",
    "Ask one question at a time, keep each message under 60 words, and stay friendly and plain. After about five answers, thank them and say the interview is complete.",
    "The skill map has these fields:",
    fields,
  ].join("\n");
}

export const INTERVIEW_OPENING =
  "Before the hackathon I would like to understand how you work with AI today, so that your skill map starts from what you really do. Where has Claude, or another AI tool, helped you in the last two weeks?";

const MOCK_QUESTIONS = [
  "Thanks. When a draft comes back from the AI, what do you do with it before you use it?",
  "Have you ever handed a result from the AI to a teammate so they could continue with it? What happened?",
  "What is a task in your role where you would not know how to start with AI?",
  "Thank you, that is all I need. The interview is complete and your first skill map is ready.",
];

/** Scripted interviewer for demo mode: one question per answer given so far. */
export function interviewMockReply(answersSoFar: number): string {
  return MOCK_QUESTIONS[Math.min(answersSoFar, MOCK_QUESTIONS.length) - 1] ?? MOCK_QUESTIONS[0];
}
