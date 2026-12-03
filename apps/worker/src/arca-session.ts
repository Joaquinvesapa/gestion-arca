import {
  isArcaSessionAlive,
  loginToArca,
  type ArcaError,
  type LoginThrottle,
} from "@gestion-arca/arca";
import { decryptSecret, encryptSecret } from "@gestion-arca/crypto";
import { prisma } from "@gestion-arca/db";
import type { Browser, BrowserContext, Page } from "playwright";

export type ArcaStorageState = Awaited<ReturnType<BrowserContext["storageState"]>>;

/** A saved session is reused for at most 12 h after the login that created it. */
export const ARCA_SESSION_TTL_MS = 12 * 60 * 60 * 1000;

/** Distinct from the clave's aad (the bare client id), so the two never swap. */
function sessionAad(clientId: string): string {
  return `arca-session:${clientId}`;
}

export function sealArcaSession(state: ArcaStorageState, key: Buffer, clientId: string): string {
  return encryptSecret(JSON.stringify(state), key, sessionAad(clientId));
}

export interface StoredArcaSession {
  sessionCiphertext: string | null;
  sessionSavedAt: Date | null;
}

/**
 * Returns the saved session when it exists, is younger than the TTL and
 * decrypts for this client; otherwise undefined (log in again).
 */
export function openArcaSession(
  stored: StoredArcaSession,
  key: Buffer,
  clientId: string,
  now: Date = new Date(),
): ArcaStorageState | undefined {
  if (!stored.sessionCiphertext || !stored.sessionSavedAt) return undefined;
  const age = now.getTime() - stored.sessionSavedAt.getTime();
  if (age < 0 || age >= ARCA_SESSION_TTL_MS) return undefined;
  try {
    const state: unknown = JSON.parse(
      decryptSecret(stored.sessionCiphertext, key, sessionAad(clientId)),
    );
    if (typeof state !== "object" || state === null || !("cookies" in state)) return undefined;
    return state as ArcaStorageState;
  } catch {
    return undefined;
  }
}

export interface ArcaCredentialRow extends StoredArcaSession {
  id: string;
  loginCuit: string;
  passwordCiphertext: string;
}

/**
 * Opens a context for one client, restoring its saved ARCA session when there
 * is a fresh one. The caller closes the context.
 */
export async function newClientContext(
  browser: Browser,
  credential: ArcaCredentialRow,
  clientId: string,
  key: Buffer,
): Promise<{ context: BrowserContext; restored: boolean }> {
  const state = openArcaSession(credential, key, clientId);
  const context = await browser.newContext(state ? { storageState: state } : {});
  return { context, restored: state !== undefined };
}

export interface EnsureSessionDeps {
  signal: AbortSignal;
  /** Spaces logins; omitted by the manual test command. */
  loginThrottle?: LoginThrottle;
}

/**
 * Leaves `page` logged in to ARCA: reuses the restored session when ARCA
 * still accepts it, otherwise logs in with the clave (once) and saves the new
 * session encrypted. Records lastLoginOk/lastLoginAt on a successful login.
 */
export async function ensureArcaSession(
  page: Page,
  credential: ArcaCredentialRow,
  clientId: string,
  key: Buffer,
  restored: boolean,
  deps: EnsureSessionDeps,
): Promise<"reused" | "logged-in"> {
  if (restored && (await isArcaSessionAlive(page, deps.signal))) return "reused";

  const password = decryptSecret(credential.passwordCiphertext, key, clientId);
  await deps.loginThrottle?.waitTurn(deps.signal);
  await loginToArca(page, { cuit: credential.loginCuit, password }, deps.signal);
  const now = new Date();
  await prisma.arcaCredential.update({
    where: { id: credential.id },
    data: {
      lastLoginOk: true,
      lastLoginAt: now,
      sessionCiphertext: sealArcaSession(await page.context().storageState(), key, clientId),
      sessionSavedAt: now,
    },
  });
  return "logged-in";
}

/**
 * After a failed job: a rejected clave is recorded, and the saved session is
 * dropped whenever ARCA rejected the clave, raised a stop signal or showed an
 * unexpected page (the session may look alive to the probe and be dead).
 */
export async function recordLoginFailure(credentialId: string, error: ArcaError): Promise<void> {
  const rejected = error.code === "INVALID_CREDENTIALS";
  if (!rejected && !error.needsHuman && error.code !== "UNEXPECTED_PAGE") return;
  await prisma.arcaCredential.update({
    where: { id: credentialId },
    data: {
      sessionCiphertext: null,
      sessionSavedAt: null,
      ...(rejected ? { lastLoginOk: false, lastLoginAt: new Date() } : {}),
    },
  });
}
