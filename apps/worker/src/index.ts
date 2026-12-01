import {
  OPERATION_JOB_QUEUE,
  OPERATION_JOB_RETRY_LIMIT,
  operationJobMessageSchema,
} from "@gestion-arca/arca";
import { PgBoss } from "pg-boss";
import { chromium } from "playwright";

import { loadEnv } from "./env.ts";
import { runJob } from "./run-job.ts";

const env = loadEnv();
const log = (message: string): void => {
  console.log(`${new Date().toISOString()} [worker] ${message}`);
};

const abort = new AbortController();
const boss = new PgBoss(env.DATABASE_URL);
boss.on("error", (error) => log(`pg-boss error: ${error.message}`));

await boss.start();
await boss.createQueue(OPERATION_JOB_QUEUE, {
  retryLimit: OPERATION_JOB_RETRY_LIMIT,
  retryDelay: 30,
  retryBackoff: true,
  expireInSeconds: 900,
});
const browser = await chromium.launch({ headless: env.HEADLESS });

await boss.work(
  OPERATION_JOB_QUEUE,
  { batchSize: 1, localConcurrency: env.WORKER_CONCURRENCY },
  async (jobs) => {
    for (const queued of jobs) {
      const { jobId } = operationJobMessageSchema.parse(queued.data);
      await runJob(jobId, { browser, storageDir: env.STORAGE_DIR, signal: abort.signal, log });
    }
  },
);
log(`ready: queue=${OPERATION_JOB_QUEUE} concurrency=${env.WORKER_CONCURRENCY}`);

let stopping = false;
async function shutdown(signal: string): Promise<void> {
  if (stopping) return;
  stopping = true;
  log(`${signal} received, shutting down`);
  abort.abort();
  await boss
    .stop({ graceful: true, timeout: 20_000 })
    .catch((e: unknown) => log(`stop: ${String(e)}`));
  await browser.close().catch(() => undefined);
  process.exit(0);
}
process.on("SIGINT", () => void shutdown("SIGINT"));
process.on("SIGTERM", () => void shutdown("SIGTERM"));
