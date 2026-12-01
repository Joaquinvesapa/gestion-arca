import { ArcaError } from "./errors.ts";
import type { ArcaOperation } from "./operation.ts";

/**
 * Every available operation. Add new ones here.
 * Roadmap: "mis-comprobantes" (download emitted/received comprobantes) first.
 */
// oxlint-disable-next-line typescript/no-explicit-any -- heterogeneous registry
export const operations: readonly ArcaOperation<any, unknown>[] = [];

// oxlint-disable-next-line typescript/no-explicit-any -- heterogeneous registry
export function getOperation(id: string): ArcaOperation<any, unknown> {
  const operation = operations.find((candidate) => candidate.id === id);
  if (!operation) throw new ArcaError("UNKNOWN_OPERATION", `Operación desconocida: ${id}`);
  return operation;
}
