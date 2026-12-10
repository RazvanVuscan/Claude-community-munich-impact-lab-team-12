import { describe, expect, it } from "vitest";
import { statusAfterActivity } from "@/domain/work-status";

describe("statusAfterActivity", () => {
  it("starts work that had not started", () => {
    expect(statusAfterActivity("not-started")).toBe("in-progress");
  });

  it("keeps finished work finished", () => {
    expect(statusAfterActivity("done")).toBe("done");
  });
});
