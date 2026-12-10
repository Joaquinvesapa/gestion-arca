// Pure helpers for the gestiones list and detail. No imports from @gestion-arca/arca.
import type { FormClient, FormPerson } from "./gestion-form.ts";

/** Id of the constancia operation (same string as CONSTANCIA_INSCRIPCION_OPERATION in @gestion-arca/arca). */
export const CONSTANCIA_OPERATION_ID = "constancia-inscripcion";

/** Id of the Datos registrales operation (same string as DATOS_REGISTRALES_OPERATION in @gestion-arca/arca). */
export const DATOS_REGISTRALES_OPERATION_ID = "datos-registrales";

/**
 * Operations that run inside ARCA's Sistema registral: they share the person rule (the own
 * person and the represented ones holding "Sistema registral"), take no period and print PDFs.
 */
export function isRegistralOperation(operationId: string): boolean {
  return operationId === CONSTANCIA_OPERATION_ID || operationId === DATOS_REGISTRALES_OPERATION_ID;
}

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

/** Label of a job's phase; the Sistema registral operations print a PDF where Mis Comprobantes downloads. */
export function phaseLabel(phase: Phase, operation?: string): string {
  return phase === "down" && operation !== undefined && isRegistralOperation(operation)
    ? "Generando PDF"
    : PHASE_LABELS[phase];
}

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

/**
 * Where the accountant fixes a failure that retrying cannot fix. A code that names the cause
 * ("the person lacks the service") decides first; otherwise the message does.
 */
export function failureAdvice(
  error: string | null,
  errorCode: string | null = null,
): "clave" | "relations" | null {
  if (errorCode === "SERVICE_NOT_ENABLED" || errorCode === "PERSON_NOT_AVAILABLE") {
    return "relations";
  }
  if (errorCode === "INVALID_CREDENTIALS") return "clave";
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
export function jobMessage(
  phase: Phase,
  retrying: boolean,
  error: string | null,
  operation?: string,
): string | null {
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
      if (operation === CONSTANCIA_OPERATION_ID) {
        return "Imprimiendo la constancia de ARCA. Si es monotributista, sigue con la de Opción.";
      }
      if (operation === DATOS_REGISTRALES_OPERATION_ID) return "Esperando el reporte de ARCA…";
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

// ---------------------------------------------------------------------------------------
// Constancia de inscripción (design/constancia-inscripcion)
// ---------------------------------------------------------------------------------------

/** "Vence pronto": this many days or fewer before the vigencia ends (S7). */
export const CONSTANCIA_SOON_DAYS = 7;

export type ConstanciaStatus = "never" | "expired" | "soon" | "ok";

export interface PersonConstancia {
  status: ConstanciaStatus;
  /** ISO date the latest constancia is valid until; null when there is none. */
  validUntil: string | null;
  /** Days from today to validUntil (negative once expired); null when there is none. */
  daysLeft: number | null;
}

const dayNumber = (iso: string): number => Math.round(Date.parse(`${iso}T00:00:00Z`) / 86_400_000);

/**
 * Status of a person's latest Inscripción from its `validUntil` and today's date in Buenos
 * Aires (both ISO). Valid through the whole validUntil day; "soon" from 7 days before it.
 */
export function constanciaStatus(validUntil: string | null, today: string): PersonConstancia {
  if (validUntil === null) return { status: "never", validUntil: null, daysLeft: null };
  const daysLeft = dayNumber(validUntil) - dayNumber(today);
  const status: ConstanciaStatus =
    daysLeft < 0 ? "expired" : daysLeft <= CONSTANCIA_SOON_DAYS ? "soon" : "ok";
  return { status, validUntil, daysLeft };
}

/**
 * Informative notice when the client's marking differs from what ARCA showed. Only the
 * client's own person can be marked (`ivaCondition`); represented persons never warn.
 */
export function constanciaMismatch(input: {
  own: boolean;
  marked: boolean;
  arca: boolean;
}): "unmarked" | "marked" | null {
  if (!input.own || input.marked === input.arca) return null;
  return input.arca ? "unmarked" : "marked";
}

export const CONSTANCIA_STATUS_LABELS: Record<ConstanciaStatus, string> = {
  never: "Nunca descargada",
  expired: "Vencida",
  soon: "Vence pronto",
  ok: "Vigente",
};

/** A person of "Nueva gestión" with what the constancia launcher needs, computed on the server. */
export interface LauncherPersonExtras {
  /** Holds the "Sistema registral" service (the own person always does). */
  registral: boolean;
  /** Shows the "Monotributista" pill. */
  monotributista: boolean;
  /** Why: the client's marking or a previous constancia. */
  monotributistaWhy: "marked" | "constancia" | null;
  constancia: PersonConstancia;
}

export type LauncherPerson = FormPerson & LauncherPersonExtras;

/** A client of "Nueva gestión": every person carries the constancia data next to `hasService`. */
export type LauncherClient = Omit<FormClient, "persons"> & { persons: LauncherPerson[] };

const SEVERITY: Record<ConstanciaStatus, number> = { never: 4, expired: 3, soon: 2, ok: 1 };

/** The worst of several persons' constancias (a client's status is its worst person); null when none. */
export function worstConstancia(list: readonly PersonConstancia[]): PersonConstancia | null {
  let worst: PersonConstancia | null = null;
  for (const item of list) {
    if (!worst || SEVERITY[item.status] > SEVERITY[worst.status]) worst = item;
  }
  return worst;
}

/** The small line under the status badge: when it expires, or expired. */
export function constanciaNote(constancia: PersonConstancia): string {
  const { status, validUntil, daysLeft } = constancia;
  if (validUntil === null || daysLeft === null) return "";
  const date = isoToDisplay(validUntil);
  switch (status) {
    case "never":
      return "";
    case "expired":
      return `Venció el ${date}`;
    case "soon":
      return `Vigente hasta el ${date} (${daysLeft === 0 ? "hoy" : `${daysLeft} ${daysLeft === 1 ? "día" : "días"}`})`;
    case "ok":
      return `Hasta el ${date}`;
  }
}

/**
 * Provisional estimate for the constancia (design/constancia-inscripcion/01): 45-120 s between
 * clients plus 20-60 s per person, doubled at most for the second PDF of a monotributista.
 */
export function estimateConstanciaSeconds(input: {
  clients: number;
  persons: number;
}): { low: number; high: number } | null {
  if (input.clients < 1) return null;
  return {
    low: (input.clients - 1) * 45 + input.persons * 20,
    high: (input.clients - 1) * 120 + input.persons * 60 * 2,
  };
}

/**
 * Provisional estimate for Datos registrales (design/datos-registrales/01): 45-120 s between
 * clients plus 20-60 s per person, one PDF each.
 */
export function estimateDatosRegistralesSeconds(input: {
  clients: number;
  persons: number;
}): { low: number; high: number } | null {
  if (input.clients < 1) return null;
  return {
    low: (input.clients - 1) * 45 + input.persons * 20,
    high: (input.clients - 1) * 120 + input.persons * 60,
  };
}

/** Title shown for an operation: the Sistema registral ones read as the artboards name them. */
export function operationTitle(id: string, label: string): string {
  if (id === CONSTANCIA_OPERATION_ID) return "Constancia de inscripción";
  if (id === DATOS_REGISTRALES_OPERATION_ID) return "Datos registrales";
  return label;
}
