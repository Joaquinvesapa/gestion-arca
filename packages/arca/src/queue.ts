import { z } from "zod";

/** pg-boss queue consumed by apps/worker. One message = one OperationJob. */
export const OPERATION_JOB_QUEUE = "operation-job";

/** Retries after the first attempt for retryable failures (ARCA_UNAVAILABLE). */
export const OPERATION_JOB_RETRY_LIMIT = 2;
export const OPERATION_JOB_MAX_ATTEMPTS = OPERATION_JOB_RETRY_LIMIT + 1;

export const operationJobMessageSchema = z.object({
  jobId: z.string().min(1),
});

export type OperationJobMessage = z.infer<typeof operationJobMessageSchema>;
