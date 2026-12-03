import { describe, expect, it } from "vitest";

import {
  countByPhase,
  ENQUEUE_FAILED_MESSAGE,
  failureAdvice,
  isRetryableFailure,
  isoToDisplay,
  jobMessage,
  jobPhase,
  kindsLabel,
  overallState,
  PHASE_LABELS,
  runProgress,
} from "./gestion-states.ts";

const job = (over: Partial<Parameters<typeof jobPhase>[0]> = {}) => ({
  status: "QUEUED" as const,
  step: null,
  attempts: 0,
  error: null,
  ...over,
});

describe("jobPhase", () => {
  it("maps the worker's status and step to the artboard's phases", () => {
    expect(jobPhase(job())).toBe("queue");
    expect(jobPhase(job({ status: "RUNNING", step: "WAITING" }))).toBe("turn");
    expect(jobPhase(job({ status: "RUNNING", step: null }))).toBe("turn");
    expect(jobPhase(job({ status: "RUNNING", step: "LOGIN" }))).toBe("login");
    expect(jobPhase(job({ status: "RUNNING", step: "OPERATION" }))).toBe("down");
    expect(jobPhase(job({ status: "SUCCEEDED" }))).toBe("done");
    expect(jobPhase(job({ status: "FAILED", error: "x" }))).toBe("fail");
    expect(jobPhase(job({ status: "CANCELLED" }))).toBe("fail");
  });

  it("shows a job queued for another attempt as waiting for its turn", () => {
    expect(
      jobPhase(job({ attempts: 1, error: "ARCA no está respondiendo, se va a reintentar" })),
    ).toBe("turn");
  });

  it("labels the phases in Spanish", () => {
    expect(PHASE_LABELS).toEqual({
      queue: "En cola",
      turn: "Esperando turno",
      login: "Ingresando a ARCA",
      down: "Descargando",
      done: "Listo",
      fail: "Falló",
    });
  });
});

describe("runProgress and overallState", () => {
  it("counts done jobs and picks the overall state", () => {
    const running = ["done", "down", "queue"] as const;
    expect(runProgress([...running])).toEqual({ total: 3, done: 1, failed: 0, active: 2 });
    expect(overallState([...running])).toBe("running");
    expect(overallState(["done", "done"])).toBe("completed");
    expect(overallState(["done", "fail"])).toBe("partial");
    expect(overallState(["fail", "fail"])).toBe("failed");
    expect(overallState(["fail", "queue"])).toBe("running");
    expect(overallState([])).toBe("running");
  });

  it("counts jobs per phase for the filters", () => {
    expect(countByPhase(["done", "done", "fail", "turn"])).toEqual({
      all: 4,
      queue: 0,
      turn: 1,
      login: 0,
      down: 0,
      done: 2,
      fail: 1,
    });
  });
});

describe("failures", () => {
  it("only retries what an ARCA outage or a browser crash broke", () => {
    expect(isRetryableFailure("ARCA no está respondiendo, se va a reintentar")).toBe(true);
    expect(isRetryableFailure("El navegador se cerró inesperadamente")).toBe(true);
    expect(isRetryableFailure(ENQUEUE_FAILED_MESSAGE)).toBe(true);
    expect(isRetryableFailure("ARCA rechazó el CUIT o la clave fiscal")).toBe(false);
    expect(isRetryableFailure("ARCA no lista a esta persona para Mis Comprobantes")).toBe(false);
    expect(isRetryableFailure("ARCA está operando sobre otra persona: no se descargó nada")).toBe(
      false,
    );
    expect(isRetryableFailure(null)).toBe(false);
  });

  it("decides by error code, never by the message", () => {
    for (const code of ["ARCA_UNAVAILABLE", "BROWSER_CRASHED", "INTERRUPTED", "ENQUEUE_FAILED"]) {
      expect(isRetryableFailure("ARCA no pudo entregar el archivo, se va a reintentar", code)).toBe(
        true,
      );
      expect(isRetryableFailure(null, code)).toBe(true);
    }
    for (const code of [
      "INVALID_CREDENTIALS",
      "WRONG_PERSON",
      "PERSON_NOT_AVAILABLE",
      "SERVICE_NOT_ENABLED",
      "EXPORT_FORMAT_CHANGED",
      "INTERNAL",
      "STALE",
    ]) {
      // Even when the text looks retryable, the code wins.
      expect(isRetryableFailure("ARCA no está respondiendo, se va a reintentar", code)).toBe(false);
    }
  });

  it("points to the page that fixes the failure", () => {
    expect(failureAdvice("ARCA rechazó el CUIT o la clave fiscal")).toBe("clave");
    expect(failureAdvice("ARCA no lista a esta persona para Mis Comprobantes")).toBe("relations");
    expect(failureAdvice("ARCA no está respondiendo, se va a reintentar")).toBeNull();
    expect(failureAdvice(null)).toBeNull();
  });
});

describe("kindsLabel", () => {
  it("names the chosen kinds", () => {
    expect(kindsLabel(["emitidos"])).toBe("Emitidos");
    expect(kindsLabel(["recibidos"])).toBe("Recibidos");
    expect(kindsLabel(["emitidos", "recibidos"])).toBe("Emitidos y recibidos");
  });
});

describe("jobMessage", () => {
  it("says what each phase is doing", () => {
    expect(jobMessage("queue", false, null)).toBe(
      "En cola. Entra a ARCA cuando le toque su turno.",
    );
    expect(jobMessage("turn", false, null)).toBe(
      "Esperando su turno: hacemos una pausa antes de entrar a ARCA.",
    );
    expect(jobMessage("turn", true, null)).toBe(
      "ARCA no respondió: se reintenta solo en unos minutos.",
    );
    expect(jobMessage("login", false, null)).toBe("Entrando a ARCA con la clave guardada.");
    expect(jobMessage("down", false, null)).toBe("Descargando los comprobantes del período.");
    expect(jobMessage("done", false, null)).toBeNull();
    expect(jobMessage("fail", false, "Motivo")).toBe("Motivo");
  });
});

describe("isoToDisplay", () => {
  it("formats YYYY-MM-DD as dd/mm/aaaa", () => {
    expect(isoToDisplay("2026-11-01")).toBe("01/11/2026");
    expect(isoToDisplay("")).toBe("—");
  });
});
