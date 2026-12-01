import type { Page } from "playwright";

import { ArcaError } from "../errors.ts";

export interface ArcaLoginCredentials {
  cuit: string;
  /** Clave fiscal in plain text; lives only in memory for the job. */
  password: string;
}

/**
 * Logs `page` in to ARCA with the client's clave fiscal.
 *
 * Skeleton: the real flow (AFIP/ARCA login form, captcha-free path, error
 * detection mapping to INVALID_CREDENTIALS / ARCA_UNAVAILABLE) comes later.
 * Never log or include the password in errors.
 */
export function loginToArca(
  _page: Page,
  _credentials: ArcaLoginCredentials,
  _signal: AbortSignal,
): Promise<void> {
  return Promise.reject(
    new ArcaError("UNEXPECTED_PAGE", "El login en ARCA aún no está implementado"),
  );
}
