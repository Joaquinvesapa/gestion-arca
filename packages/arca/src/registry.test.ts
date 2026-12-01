import { describe, expect, it } from "vitest";

import { ArcaError } from "./errors.ts";
import { getOperation, operations } from "./registry.ts";

function thrownBy(fn: () => unknown): unknown {
  try {
    fn();
  } catch (error) {
    return error;
  }
  throw new Error("expected function to throw");
}

describe("operation registry", () => {
  it("has unique operation ids", () => {
    const ids = operations.map((operation) => operation.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("rejects unknown operations with a non-retryable UNKNOWN_OPERATION", () => {
    const error = thrownBy(() => getOperation("does-not-exist"));
    expect(error).toBeInstanceOf(ArcaError);
    expect(error).toMatchObject({ code: "UNKNOWN_OPERATION", retryable: false });
  });
});

describe("ArcaError", () => {
  it("only retries when ARCA is unavailable", () => {
    expect(new ArcaError("ARCA_UNAVAILABLE", "x").retryable).toBe(true);
    expect(new ArcaError("INVALID_CREDENTIALS", "x").retryable).toBe(false);
  });
});
