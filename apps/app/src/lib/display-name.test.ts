import { describe, expect, it } from "vitest";

import { initialsFor } from "./display-name.ts";

describe("initialsFor", () => {
  it("uses the first letters of the first two words of the name", () => {
    expect(initialsFor("lucía ferrari", "lferrari")).toBe("LF");
    expect(initialsFor("Ana María López", "ana")).toBe("AM");
  });

  it("falls back to the username when there is no name", () => {
    expect(initialsFor("", "lferrari")).toBe("L");
    expect(initialsFor("   ", "lferrari")).toBe("L");
  });

  it("falls back to ? when there is nothing", () => {
    expect(initialsFor("", null)).toBe("?");
  });
});
