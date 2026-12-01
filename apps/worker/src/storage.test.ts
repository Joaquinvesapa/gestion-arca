import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { createArtifactSaver, sanitizeFileName } from "./storage.ts";

describe("sanitizeFileName", () => {
  it("strips directories and traversal", () => {
    expect(sanitizeFileName("../../etc/passwd")).toBe("passwd");
    expect(sanitizeFileName("..\\..\\win.ini")).toBe("win.ini");
    expect(sanitizeFileName("/abs/path/a.csv")).toBe("a.csv");
  });
  it("replaces unsafe characters and never returns empty", () => {
    expect(sanitizeFileName("a b*?.csv")).toBe("a b_.csv");
    expect(sanitizeFileName("..")).toBe("file");
    expect(sanitizeFileName("")).toBe("file");
  });
});

describe("createArtifactSaver", () => {
  let dir: string;
  beforeEach(async () => {
    dir = await mkdtemp(join(tmpdir(), "arca-storage-"));
  });
  afterEach(async () => {
    await rm(dir, { recursive: true, force: true });
  });

  it("writes under runId/jobId and returns a relative path", async () => {
    const save = createArtifactSaver(dir, "run1", "job1");
    const saved = await save({
      kind: "csv",
      fileName: "../../evil.csv",
      mimeType: "text/csv",
      data: new TextEncoder().encode("hi"),
    });
    expect(saved.path).toBe(join("run1", "job1", "evil.csv"));
    expect(saved.sizeBytes).toBe(2);
    expect(await readFile(join(dir, saved.path), "utf8")).toBe("hi");
  });

  it("rejects traversal in run/job ids", async () => {
    const save = createArtifactSaver(dir, "..", "job1");
    await expect(
      save({ kind: "x", fileName: "a", mimeType: "text/plain", data: new Uint8Array() }),
    ).rejects.toThrow("Invalid storage path segment");
  });
});
