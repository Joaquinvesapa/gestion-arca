import type { Page } from "playwright";

import { ArcaError } from "../errors.ts";

export const ARCA_PORTAL_URL = "https://portalcf.cloud.afip.gob.ar/portal/app/";
const AUTH_HOST = "auth.afip.gob.ar";

export interface ArcaProbeOptions {
  portalUrl?: string;
  timeoutMs?: number;
}

/**
 * Checks whether the context's cookies still hold a live ARCA session by
 * opening the portal: ARCA sends expired sessions back to the login page.
 * Leaves `page` on the portal when it returns true. Sends no credentials.
 */
export async function isArcaSessionAlive(
  page: Page,
  signal: AbortSignal,
  options: ArcaProbeOptions = {},
): Promise<boolean> {
  const timeoutMs = options.timeoutMs ?? 30_000;
  const portalUrl = new URL(options.portalUrl ?? ARCA_PORTAL_URL);
  signal.throwIfAborted();
  try {
    const response = await page.goto(portalUrl.href, {
      waitUntil: "domcontentloaded",
      timeout: timeoutMs,
    });
    if (response && response.status() >= 500) {
      throw new ArcaError("ARCA_UNAVAILABLE", "ARCA no está respondiendo, se va a reintentar");
    }
  } catch (error) {
    if (error instanceof ArcaError) throw error;
    throw new ArcaError(
      "ARCA_UNAVAILABLE",
      "ARCA no está respondiendo, se va a reintentar",
      error instanceof Error ? error.name : undefined,
    );
  }
  // A client-side redirect to the login can come right after the load.
  await page
    .waitForURL((url) => url.hostname === AUTH_HOST, { timeout: 2_000 })
    .catch(() => undefined);
  const url = new URL(page.url());
  return url.hostname === portalUrl.hostname;
}
