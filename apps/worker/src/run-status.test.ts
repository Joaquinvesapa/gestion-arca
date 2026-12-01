import { describe, expect, it } from "vitest";

import { computeRunStatus } from "./run-status.ts";

describe("computeRunStatus", () => {
  it("is PENDING without jobs", () => expect(computeRunStatus([])).toBe("PENDING"));
  it("is RUNNING while any job is queued or running", () => {
    expect(computeRunStatus(["SUCCEEDED", "QUEUED"])).toBe("RUNNING");
    expect(computeRunStatus(["FAILED", "RUNNING"])).toBe("RUNNING");
  });
  it("is COMPLETED when all succeeded", () =>
    expect(computeRunStatus(["SUCCEEDED", "SUCCEEDED"])).toBe("COMPLETED"));
  it("is PARTIAL when mixed", () =>
    expect(computeRunStatus(["SUCCEEDED", "FAILED"])).toBe("PARTIAL"));
  it("is FAILED when none succeeded", () => {
    expect(computeRunStatus(["FAILED", "FAILED"])).toBe("FAILED");
    expect(computeRunStatus(["FAILED", "CANCELLED"])).toBe("FAILED");
  });
  it("is CANCELLED when all cancelled", () =>
    expect(computeRunStatus(["CANCELLED"])).toBe("CANCELLED"));
});
