import { describe, expect, it } from "vitest";
import { chatMessage, type ChatMessage } from "@/domain/chat";
import {
  sendTurn,
  withConversationChange,
  withOpening,
  withTurn,
  type ReplySource,
  type UpdateConversation,
} from "@/domain/conversation";
import { runOf, withRun, type HackathonState, type TaskRun } from "@/domain/hackathon";
import { EMPTY_INTERVIEW, type Interview } from "@/domain/interview";

/** A reply source whose reply streams until the test finishes it, so other changes can land in between. */
function fakeStream() {
  let finish: (reply: string) => void = () => {};
  const asked: ChatMessage[][] = [];
  const source: ReplySource = (messages, onText) => {
    asked.push(messages);
    onText("Here is");
    return new Promise((resolve) => (finish = resolve));
  };
  return { source, asked, finish: (reply: string) => finish(reply) };
}

const TASK = "cycle-1-product-owner";
const PERSON = "lena";

/** One participant's run of one task in the hackathon slice, wired the way the role task screen wires it. */
function taskRunStore(start: TaskRun) {
  let state: HackathonState = withRun({ currentCycleId: "cycle-1", taskRuns: {}, quizAnswers: {} }, start);
  const update: UpdateConversation = (change) => {
    state = withRun(state, withConversationChange(runOf(state, TASK, PERSON), change));
  };
  return {
    update,
    run: () => runOf(state, TASK, PERSON),
    handIn: (output: string) => {
      state = withRun(state, { ...runOf(state, TASK, PERSON), status: "done", output });
    },
  };
}

const firstQuestion = chatMessage("user", "Write the opening scene");
const firstReply = chatMessage("assistant", "Here is a first version");
const startedRun: TaskRun = {
  taskId: TASK,
  participantId: PERSON,
  status: "in-progress",
  messages: [firstQuestion, firstReply],
  output: null,
};

const contents = (messages: ChatMessage[]) => messages.map((m) => `${m.role}: ${m.content}`);

describe("a reply that streams while the run changes", () => {
  it("keeps a run handed in during the reply done, with both new turns", async () => {
    const store = taskRunStore(startedRun);
    const stream = fakeStream();
    const sending = sendTurn({ shown: store.run().messages, text: "Make it shorter", update: store.update, source: stream.source });

    store.handIn(firstReply.content);
    stream.finish("A shorter version");
    await sending;

    const run = store.run();
    expect(run.status).toBe("done");
    expect(run.output).toBe(firstReply.content);
    expect(contents(run.messages)).toEqual([
      "user: Write the opening scene",
      "assistant: Here is a first version",
      "user: Make it shorter",
      "assistant: A shorter version",
    ]);
  });

  it("appends the reply after a newer turn instead of replacing it", async () => {
    const store = taskRunStore(startedRun);
    const stream = fakeStream();
    const sending = sendTurn({ shown: store.run().messages, text: "Make it shorter", update: store.update, source: stream.source });

    // A second tab of the same participant sends a turn of its own meanwhile.
    store.update((conversation) => withTurn(conversation, chatMessage("user", "And funnier")));
    stream.finish("A shorter version");
    await sending;

    expect(contents(store.run().messages)).toEqual([
      "user: Write the opening scene",
      "assistant: Here is a first version",
      "user: Make it shorter",
      "user: And funnier",
      "assistant: A shorter version",
    ]);
  });

  it("asks Claude about the turns shown plus the new question", async () => {
    const store = taskRunStore(startedRun);
    const stream = fakeStream();
    const sending = sendTurn({ shown: store.run().messages, text: "Make it shorter", update: store.update, source: stream.source });
    stream.finish("A shorter version");
    await sending;

    expect(contents(stream.asked[0])).toEqual([
      "user: Write the opening scene",
      "assistant: Here is a first version",
      "user: Make it shorter",
    ]);
  });

  it("drops the reply when its question is gone, as after a demo reset", async () => {
    const store = taskRunStore(startedRun);
    const stream = fakeStream();
    const sending = sendTurn({ shown: store.run().messages, text: "Make it shorter", update: store.update, source: stream.source });

    store.update((conversation) => ({ ...conversation, status: "not-started", messages: [] }));
    stream.finish("A shorter version");
    await sending;

    expect(store.run().messages).toEqual([]);
    expect(store.run().status).toBe("not-started");
  });

  it("stores the question even when the reply fails", async () => {
    const store = taskRunStore(startedRun);
    const failing: ReplySource = () => Promise.reject(new Error("The chat request failed with status 500."));

    await expect(
      sendTurn({ shown: store.run().messages, text: "Make it shorter", update: store.update, source: failing }),
    ).rejects.toThrow("status 500");
    expect(contents(store.run().messages).at(-1)).toBe("user: Make it shorter");
  });
});

describe("the entry interview", () => {
  const opening = chatMessage("assistant", "How do you use AI in your work today?");

  /** The interview of one participant, wired the way the interview screen wires it. */
  function interviewStore(start: Interview) {
    let interview = start;
    const update: UpdateConversation = (change) => {
      interview = withConversationChange(withOpening(interview, opening), change);
    };
    return { update, read: () => interview, finish: () => (interview = { ...interview, status: "done" }) };
  }

  it("stores Claude's opening turn before the first answer", async () => {
    const store = interviewStore(EMPTY_INTERVIEW);
    const stream = fakeStream();
    const sending = sendTurn({ shown: [opening], text: "Mostly for code review", update: store.update, source: stream.source });
    stream.finish("What do you review with it?");
    await sending;

    expect(store.read().status).toBe("in-progress");
    expect(contents(store.read().messages)).toEqual([
      "assistant: How do you use AI in your work today?",
      "user: Mostly for code review",
      "assistant: What do you review with it?",
    ]);
  });

  it("stays finished when a reply lands after the participant finished the interview", async () => {
    const store = interviewStore({ status: "in-progress", messages: [opening, chatMessage("user", "Mostly for code review")] });
    const stream = fakeStream();
    const sending = sendTurn({ shown: store.read().messages, text: "And for tests", update: store.update, source: stream.source });

    store.finish();
    stream.finish("Thanks, that is all I need.");
    await sending;

    expect(store.read().status).toBe("done");
    expect(contents(store.read().messages).slice(-2)).toEqual(["user: And for tests", "assistant: Thanks, that is all I need."]);
  });
});
