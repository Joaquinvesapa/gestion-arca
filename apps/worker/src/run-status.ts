export type JobStatus = "QUEUED" | "RUNNING" | "SUCCEEDED" | "FAILED" | "CANCELLED";
export type RunStatus = "PENDING" | "RUNNING" | "COMPLETED" | "PARTIAL" | "FAILED" | "CANCELLED";

/** Derives the parent run status from its jobs' statuses. */
export function computeRunStatus(jobs: readonly JobStatus[]): RunStatus {
  if (jobs.length === 0) return "PENDING";
  if (jobs.some((s) => s === "QUEUED" || s === "RUNNING")) return "RUNNING";
  if (jobs.every((s) => s === "CANCELLED")) return "CANCELLED";
  const succeeded = jobs.filter((s) => s === "SUCCEEDED").length;
  if (succeeded === jobs.length) return "COMPLETED";
  if (succeeded === 0) return "FAILED";
  return "PARTIAL";
}

export function isRunFinished(status: RunStatus): boolean {
  return status !== "PENDING" && status !== "RUNNING";
}
