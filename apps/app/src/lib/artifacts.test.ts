import { mkdtemp, mkdir, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { resolveArtifactPath, storageDirFromEnv } from "./artifacts.ts";

describe("resolveArtifactPath", () => {
  let root: string;
  let outside: string;

  beforeAll(async () => {
    root = await mkdtemp(join(tmpdir(), "artifacts-root-"));
    outside = await mkdtemp(join(tmpdir(), "artifacts-outside-"));
    await mkdir(join(root, "run1", "job1"), { recursive: true });
    await writeFile(join(root, "run1", "job1", "a.csv"), "x");
    await writeFile(join(outside, "secret.txt"), "secret");
    await symlink(outside, join(root, "run1", "link"));
  });

  afterAll(async () => {
    await rm(root, { recursive: true, force: true });
    await rm(outside, { recursive: true, force: true });
  });

  it("resolves a relative path that is inside the storage directory", async () => {
    expect(await resolveArtifactPath(root, "run1/job1/a.csv")).toBe(
      join(root, "run1", "job1", "a.csv"),
    );
  });

  it.each(["../x", "run1/../../x", "/etc/passwd", "run1/job1/../../../x", "", "..", "a\0b"])(
    "rejects %j",
    async (bad) => {
      expect(await resolveArtifactPath(root, bad)).toBeNull();
    },
  );

  it("rejects a path that escapes through a symlink", async () => {
    expect(await resolveArtifactPath(root, "run1/link/secret.txt")).toBeNull();
  });

  it("rejects a file that does not exist", async () => {
    expect(await resolveArtifactPath(root, "run1/job1/missing.csv")).toBeNull();
  });
});

describe("storageDirFromEnv", () => {
  it("uses STORAGE_DIR when set", () => {
    expect(storageDirFromEnv({ STORAGE_DIR: "/data/storage" }, "/srv/app")).toBe("/data/storage");
  });

  it("falls back to the worker's default folder next to the app", () => {
    expect(storageDirFromEnv({}, "/repo/apps/app")).toBe("/repo/apps/worker/storage");
  });
});
