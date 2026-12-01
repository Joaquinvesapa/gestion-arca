/**
 * Errors an operation may raise. `code` drives retries and UI; `message` is
 * shown to the accountant, so it must never contain credentials or raw HTML.
 */
export type ArcaErrorCode =
  | "INVALID_CREDENTIALS" // ARCA rejected the clave fiscal: do not retry.
  | "ARCA_UNAVAILABLE" // ARCA is down or slow: retry later.
  | "UNEXPECTED_PAGE" // ARCA changed its UI or flow: needs a code fix.
  | "INVALID_PARAMS" // The run params failed the operation schema.
  | "UNKNOWN_OPERATION";

const RETRYABLE: ReadonlySet<ArcaErrorCode> = new Set(["ARCA_UNAVAILABLE"]);

export class ArcaError extends Error {
  override name = "ArcaError";
  readonly code: ArcaErrorCode;

  constructor(code: ArcaErrorCode, message: string, options?: ErrorOptions) {
    super(message, options);
    this.code = code;
  }

  get retryable(): boolean {
    return RETRYABLE.has(this.code);
  }
}
