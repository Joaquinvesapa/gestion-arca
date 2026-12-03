import "server-only";
import { VERIFY_CREDENTIAL_OPERATION } from "@gestion-arca/arca";
import { prisma } from "@gestion-arca/db";

import type { ActiveCheck } from "./credential-check.ts";

/** Puts a job on the worker queue; injected so tests never touch pg-boss. */
export type EnqueueOperationJob = (job: { jobId: string; clientId: string }) => Promise<void>;

export type CredentialCheckResult =
  | { ok: true; started: boolean }
  | { ok: false; error: string; notFound?: true };

const NOT_FOUND = "No encontramos ese cliente.";
const NO_CREDENTIAL = "Este cliente no tiene clave fiscal cargada.";
const ENQUEUE_FAILED = "No pudimos iniciar la prueba. Probá de nuevo en unos minutos.";

/** The client's queued or running "Probar clave" check, scoped to the accountant. */
export async function getActiveCredentialCheck(
  userId: string,
  clientId: string,
): Promise<ActiveCheck | null> {
  const job = await prisma.operationJob.findFirst({
    where: {
      clientId,
      status: { in: ["QUEUED", "RUNNING"] },
      run: { userId, operationType: VERIFY_CREDENTIAL_OPERATION },
    },
    orderBy: { createdAt: "desc" },
    select: { status: true, step: true, attempts: true },
  });
  if (!job || (job.status !== "QUEUED" && job.status !== "RUNNING")) return null;
  return { status: job.status, step: job.step, attempts: job.attempts };
}

/**
 * Starts a "Probar clave" check for one of the accountant's clients: an internal
 * verify-credential run with one job, handed to the worker. While a check is
 * queued or running, it starts nothing (`started: false`).
 */
export async function requestCredentialCheck(
  userId: string,
  clientId: string,
  enqueue: EnqueueOperationJob,
): Promise<CredentialCheckResult> {
  const client = await prisma.client.findFirst({
    where: { id: clientId, userId },
    select: { id: true, credential: { select: { id: true } } },
  });
  if (!client) return { ok: false, error: NOT_FOUND, notFound: true };
  if (!client.credential) return { ok: false, error: NO_CREDENTIAL };
  if (await getActiveCredentialCheck(userId, clientId)) return { ok: true, started: false };

  const run = await prisma.operationRun.create({
    data: {
      userId,
      operationType: VERIFY_CREDENTIAL_OPERATION,
      params: {},
      jobs: { create: { clientId } },
    },
    select: { id: true, jobs: { select: { id: true } } },
  });
  const jobId = run.jobs[0]?.id;
  if (!jobId) throw new Error("verify-credential run created without its job");

  try {
    await enqueue({ jobId, clientId });
  } catch {
    // Never log the error: it can carry connection details.
    const now = new Date();
    await prisma.$transaction([
      prisma.operationJob.update({
        where: { id: jobId },
        data: { status: "FAILED", error: ENQUEUE_FAILED, finishedAt: now },
      }),
      prisma.operationRun.update({
        where: { id: run.id },
        data: { status: "FAILED", finishedAt: now },
      }),
    ]);
    return { ok: false, error: ENQUEUE_FAILED };
  }
  return { ok: true, started: true };
}
