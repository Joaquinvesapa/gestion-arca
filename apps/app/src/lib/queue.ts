import "server-only";
import {
  OPERATION_JOB_QUEUE,
  OPERATION_JOB_QUEUE_OPTIONS,
  operationJobSendOptions,
} from "@gestion-arca/arca";
import { PgBoss } from "pg-boss";

import type { EnqueueOperationJob } from "./credential-checks.ts";

/**
 * The app only sends jobs; the worker runs them. One lazy pg-boss instance per
 * server process, without the maintenance and scheduling loops (the worker owns
 * those). The queue is created here too, so sending works before the worker's
 * first start (createQueue leaves an existing queue untouched).
 */
let ready: Promise<PgBoss> | undefined;

function boss(): Promise<PgBoss> {
  ready ??= (async () => {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) throw new Error("DATABASE_URL is not set");
    const instance = new PgBoss({ connectionString, supervise: false, schedule: false });
    instance.on("error", () => undefined);
    await instance.start();
    await instance.createQueue(OPERATION_JOB_QUEUE, { ...OPERATION_JOB_QUEUE_OPTIONS });
    return instance;
  })().catch((error: unknown) => {
    ready = undefined;
    throw error;
  });
  return ready;
}

export const enqueueOperationJob: EnqueueOperationJob = async ({ jobId, clientId }) => {
  const id = await (
    await boss()
  ).send(OPERATION_JOB_QUEUE, { jobId }, operationJobSendOptions(clientId));
  if (!id) throw new Error("pg-boss did not accept the job");
};
