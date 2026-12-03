// Pure helpers for the gestiones list and detail. No imports from @gestion-arca/arca.

export type JobStatus = "QUEUED" | "RUNNING" | "SUCCEEDED" | "FAILED" | "CANCELLED";
export type JobStep = "WAITING" | "LOGIN" | "OPERATION" | null;

/** The artboard's job states (design/mis-comprobantes/05-gestiones.html). */
export type Phase = "queue" | "turn" | "login" | "down" | "done" | "fail";

export const PHASES: readonly Phase[] = ["queue", "turn", "login", "down", "done", "fail"];

export const PHASE_LABELS: Record<Phase, string> = {
  queue: "En cola",
  turn: "Esperando turno",
  login: "Ingresando a ARCA",
  down: "Descargando",
  done: "Listo",
  fail: "Falló",
};

export interface JobProgressInput {
  status: JobStatus;
  step: JobStep;
  attempts: number;
  error: string | null;
}

export function jobPhase(job: JobProgressInput): Phase {
  switch (job.status) {
    case "SUCCEEDED":
      return "done";
    case "FAILED":
    case "CANCELLED":
      return "fail";
    case "RUNNING":
      if (job.step === "LOGIN") return "login";
      if (job.step === "OPERATION") return "down";
      return "turn";
    case "QUEUED":
      // Back in the queue for another attempt: it waits for its turn to try again.
      return job.attempts > 0 ? "turn" : "queue";
  }
}

export interface RunProgress {
  total: number;
  done: number;
  failed: number;
  active: number;
}

export function runProgress(phases: readonly Phase[]): RunProgress {
  const done = phases.filter((p) => p === "done").length;
  const failed = phases.filter((p) => p === "fail").length;
  return { total: phases.length, done, failed, active: phases.length - done - failed };
}

export type OverallState = "running" | "completed" | "partial" | "failed";

export function overallState(phases: readonly Phase[]): OverallState {
  const { total, done, failed, active } = runProgress(phases);
  if (total === 0 || active > 0) return "running";
  if (failed === 0) return "completed";
  return done === 0 ? "failed" : "partial";
}

export const OVERALL_LABELS: Record<OverallState, string> = {
  running: "En curso",
  completed: "Completada",
  partial: "Terminó con fallas",
  failed: "Falló",
};

export function countByPhase(phases: readonly Phase[]): Record<Phase | "all", number> {
  const counts: Record<Phase | "all", number> = {
    all: phases.length,
    queue: 0,
    turn: 0,
    login: 0,
    down: 0,
    done: 0,
    fail: 0,
  };
  for (const phase of phases) counts[phase] += 1;
  return counts;
}

/** Codes the app writes itself on a failed job (the worker writes ArcaErrorCode or these). */
export const ENQUEUE_FAILED_CODE = "ENQUEUE_FAILED";
export const STALE_CODE = "STALE";

/** Failures a new attempt can fix by itself: an ARCA outage, a browser crash, an interruption. */
const RETRYABLE_CODES: ReadonlySet<string> = new Set([
  "ARCA_UNAVAILABLE",
  "BROWSER_CRASHED",
  "INTERRUPTED",
  ENQUEUE_FAILED_CODE,
]);

/**
 * Jobs failed before `errorCode` existed have a null code: for those only, the message of
 * the errors in @gestion-arca/arca (ARCA_UNAVAILABLE, BROWSER_CRASHED) and of the enqueue
 * failure decides.
 */
export const ENQUEUE_FAILED_MESSAGE = "No pudimos poner el trabajo en la cola. Probá de nuevo.";
const LEGACY_RETRYABLE_MESSAGES = [
  /^ARCA no está respondiendo/,
  /^El navegador se cerró inesperadamente/,
  new RegExp(`^${ENQUEUE_FAILED_MESSAGE}`),
];

/** True for failures that a new attempt can fix by itself; decided by code, never by text. */
export function isRetryableFailure(error: string | null, errorCode: string | null = null): boolean {
  if (errorCode !== null) return RETRYABLE_CODES.has(errorCode);
  return error !== null && LEGACY_RETRYABLE_MESSAGES.some((pattern) => pattern.test(error));
}

/** Where the accountant fixes a failure that retrying cannot fix. */
export function failureAdvice(error: string | null): "clave" | "relations" | null {
  if (error === null) return null;
  if (error.startsWith("ARCA rechazó el CUIT o la clave")) return "clave";
  if (error.startsWith("ARCA no lista a esta persona")) return "relations";
  return null;
}

export function kindsLabel(kinds: readonly string[]): string {
  const titles = kinds.map((kind) => (kind === "emitidos" ? "Emitidos" : "Recibidos"));
  if (titles.length === 2) return "Emitidos y recibidos";
  return titles[0] ?? "";
}

/** What a job in progress is doing, for the row's detail line; null when there is nothing to add. */
export function jobMessage(phase: Phase, retrying: boolean, error: string | null): string | null {
  switch (phase) {
    case "queue":
      return "En cola. Entra a ARCA cuando le toque su turno.";
    case "turn":
      return retrying
        ? "ARCA no respondió: se reintenta solo en unos minutos."
        : "Esperando su turno: hacemos una pausa antes de entrar a ARCA.";
    case "login":
      return "Entrando a ARCA con la clave guardada.";
    case "down":
      return "Descargando los comprobantes del período.";
    case "done":
      return null;
    case "fail":
      return error;
  }
}

/** "2026-11-01" -> "01/11/2026". */
export function isoToDisplay(iso: string): string {
  const [year, month, day] = iso.split("-");
  return year && month && day ? `${day}/${month}/${year}` : "—";
}
