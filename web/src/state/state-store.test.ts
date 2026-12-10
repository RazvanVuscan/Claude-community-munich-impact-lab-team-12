import { afterEach, describe, expect, it, vi } from "vitest";
import { createSeedState, STATE_VERSION } from "./app-state";
import { createStateStore } from "./state-store";
import { localStorageAdapter, memoryStorage } from "./storage";

const saved = (state: unknown) => JSON.stringify(state);

describe("loading the saved state", () => {
  it("returns a saved after-preset from the first snapshot", () => {
    const after = { ...createSeedState("after"), viewer: { kind: "facilitator" as const } };
    const store = createStateStore(memoryStorage(saved(after)));
    const first = store.getSnapshot();
    expect(first.preset).toBe("after");
    expect(first.viewer).toEqual({ kind: "facilitator" });
    expect(first.hackathon.currentCycleId).toBe(after.hackathon.currentCycleId);
    expect(first.hackathon.currentCycleId).not.toBe(createSeedState("start").hackathon.currentCycleId);
    expect(store.getSnapshot()).toBe(first);
  });

  it.each([
    ["nothing saved", null],
    ["unreadable JSON", "{not json"],
    ["JSON that is not an object", "null"],
    ["an older version", saved({ ...createSeedState("after"), version: STATE_VERSION - 1 })],
  ])("falls back to the start seed for %s", (_, raw) => {
    const state = createStateStore(memoryStorage(raw)).getSnapshot();
    expect(state).toEqual(createSeedState("start"));
  });
});

describe("changing state", () => {
  it("saves every change and tells subscribers", () => {
    const storage = memoryStorage();
    const store = createStateStore(storage);
    const listener = vi.fn();
    store.subscribe(listener);
    store.update((current) => ({ ...current, viewer: { kind: "lnd" } }));
    expect(listener).toHaveBeenCalledTimes(1);
    expect(JSON.parse(storage.read() ?? "").viewer).toEqual({ kind: "lnd" });
  });

  it("follows a change written by another tab", () => {
    const storage = memoryStorage();
    const store = createStateStore(storage);
    const listener = vi.fn();
    const unsubscribe = store.subscribe(listener);
    expect(store.getSnapshot().preset).toBe("start");

    storage.writeFromAnotherTab(saved(createSeedState("after")));
    expect(listener).toHaveBeenCalledTimes(1);
    expect(store.getSnapshot().preset).toBe("after");

    unsubscribe();
    storage.writeFromAnotherTab(saved(createSeedState("start")));
    expect(listener).toHaveBeenCalledTimes(1);
  });
});

describe("the localStorage adapter", () => {
  afterEach(() => vi.unstubAllGlobals());

  function fakeWindow() {
    const items = new Map<string, string>();
    const target = new EventTarget();
    const localStorage = {
      getItem: (key: string) => items.get(key) ?? null,
      setItem: (key: string, value: string) => void items.set(key, value),
    };
    vi.stubGlobal("window", Object.assign(target, { localStorage }));
    /** What the browser does in this tab when another tab writes a key. */
    const storageEvent = (key: string, value: string) => {
      items.set(key, value);
      target.dispatchEvent(Object.assign(new Event("storage"), { key }));
    };
    return { storageEvent };
  }

  it("updates subscribers on a storage event for its key only", () => {
    const { storageEvent } = fakeWindow();
    const store = createStateStore(localStorageAdapter("state"));
    const listener = vi.fn();
    store.subscribe(listener);

    storageEvent("thp-theme", "dark");
    expect(listener).not.toHaveBeenCalled();

    storageEvent("state", saved(createSeedState("after")));
    expect(listener).toHaveBeenCalledTimes(1);
    expect(store.getSnapshot().preset).toBe("after");
  });
});
