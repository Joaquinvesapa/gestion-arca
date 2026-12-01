import { mkdir, writeFile } from "node:fs/promises";
import { basename, isAbsolute, join, relative, resolve } from "node:path";

import type { ArtifactInput, SavedArtifact } from "@gestion-arca/arca";

/** Reduces an arbitrary name to a single safe path segment. */
export function sanitizeFileName(name: string): string {
  const base = basename(name.replaceAll("\\", "/"));
  const cleaned = base
    .replace(/[^\w.\- ]+/g, "_")
    .replace(/^\.+/, "")
    .trim();
  return cleaned.length > 0 ? cleaned.slice(0, 200) : "file";
}

function safeSegment(value: string): string {
  if (!/^[\w-]+$/.test(value)) throw new Error("Invalid storage path segment");
  return value;
}

export function createArtifactSaver(storageDir: string, runId: string, jobId: string) {
  const root = resolve(storageDir);
  return async function saveArtifact(input: ArtifactInput): Promise<SavedArtifact> {
    const fileName = sanitizeFileName(input.fileName);
    const target = resolve(root, safeSegment(runId), safeSegment(jobId), fileName);
    const rel = relative(root, target);
    if (rel.startsWith("..") || isAbsolute(rel)) throw new Error("Path traversal rejected");
    await mkdir(resolve(target, ".."), { recursive: true });
    await writeFile(target, input.data);
    return {
      kind: input.kind,
      path: join(safeSegment(runId), safeSegment(jobId), fileName),
      fileName,
      mimeType: input.mimeType,
      sizeBytes: input.data.byteLength,
    };
  };
}
