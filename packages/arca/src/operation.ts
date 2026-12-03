import type { Page } from "playwright";
import type { z } from "zod";

/** Data the worker hands to an operation for one client. */
export interface OperationContext {
  /** Playwright page already logged in to ARCA as this client. */
  page: Page;
  client: {
    id: string;
    cuit: string;
    /** CUIT used to log in to ARCA, usually equal to `cuit`. */
    loginCuit: string;
    name: string;
  };
  /**
   * The person the operation must act on: the CUIT of the job's target. It equals
   * `client.cuit` for the client's own person, or is a represented person's CUIT.
   */
  target: { cuit: string };
  /** Writes a produced file under STORAGE_DIR and returns its metadata. */
  saveArtifact(input: ArtifactInput): Promise<SavedArtifact>;
  log(message: string): void;
  signal: AbortSignal;
}

export interface ArtifactInput {
  kind: string;
  fileName: string;
  mimeType: string;
  data: Uint8Array;
}

export interface SavedArtifact {
  kind: string;
  path: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
}

/**
 * An automation over ARCA. Each operation lives in its own folder under
 * src/operations/<id>/ and is registered in src/registry.ts.
 */
export interface ArcaOperation<TParams = unknown, TResult = unknown> {
  /** Stable id stored in OperationRun.operationType, e.g. "mis-comprobantes". */
  id: string;
  /** Label and description shown to the accountant (Spanish). */
  label: string;
  description: string;
  /** Internal operations (e.g. verify-credential) are never offered as a gestión. */
  internal?: boolean;
  /** Validates OperationRun.params before any job is queued. */
  paramsSchema: z.ZodType<TParams>;
  run(context: OperationContext, params: TParams): Promise<TResult>;
}

/** Identity helper that keeps params/result types inferred. */
export function defineOperation<TParams, TResult>(
  operation: ArcaOperation<TParams, TResult>,
): ArcaOperation<TParams, TResult> {
  return operation;
}
