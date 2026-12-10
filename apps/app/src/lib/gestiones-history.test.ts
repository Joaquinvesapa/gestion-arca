import { describe, expect, it } from "vitest";

import {
  countHistoryStatuses,
  filterGestionesHistory,
  historyStatusOf,
  parseServiceFilter,
  resolveNuevaGestionRedirect,
  type HistoryItemInput,
} from "./gestiones-history.ts";

function makeRun(over: Partial<HistoryItemInput> = {}): HistoryItemInput {
  return {
    id: "r1",
    operationId: "mis-comprobantes",
    operationLabel: "Descargar Mis Comprobantes",
    dateFrom: "2026-11-01",
    dateTo: "2026-11-30",
    kinds: ["emitidos", "recibidos"],
    state: "completed",
    queued: false,
    searchText: "Alimentos del Sur S.A. 30714829104 30-71482910-4",
    ...over,
  };
}

describe("historyStatusOf", () => {
  it("separates queued runs from active running ones and groups partial with failed", () => {
    expect(historyStatusOf(makeRun({ state: "running", queued: true }))).toBe("queued");
    expect(historyStatusOf(makeRun({ state: "running", queued: false }))).toBe("running");
    expect(historyStatusOf(makeRun({ state: "completed" }))).toBe("completed");
    expect(historyStatusOf(makeRun({ state: "partial" }))).toBe("failed");
    expect(historyStatusOf(makeRun({ state: "failed" }))).toBe("failed");
  });
});

describe("filterGestionesHistory and counts", () => {
  const items: HistoryItemInput[] = [
    makeRun({ id: "r1", state: "running", queued: false }),
    makeRun({
      id: "r2",
      operationId: "constancia-inscripcion",
      operationLabel: "Descargar constancia de inscripción",
      dateFrom: "",
      dateTo: "",
      kinds: [],
      state: "running",
      queued: true,
      searchText: "Constructora Litoral S.A. 30709441238",
    }),
    makeRun({ id: "r3", state: "completed" }),
    makeRun({
      id: "r4",
      state: "partial",
      searchText: "Taller Belgrano S.R.L. 30698810027",
    }),
  ];

  it("counts every status bucket accurately", () => {
    expect(countHistoryStatuses(items)).toEqual({
      all: 4,
      running: 1,
      queued: 1,
      completed: 1,
      failed: 1,
    });
  });

  it("filters by service, status, and free-text query including client name and CUIT", () => {
    expect(
      filterGestionesHistory({
        items,
        query: "",
        service: "constancia-inscripcion",
        status: "all",
      }).map((x) => x.id),
    ).toEqual(["r2"]);

    expect(
      filterGestionesHistory({ items, query: "", service: "all", status: "failed" }).map(
        (x) => x.id,
      ),
    ).toEqual(["r4"]);

    expect(
      filterGestionesHistory({ items, query: "30-69881002-7", service: "all", status: "all" }).map(
        (x) => x.id,
      ),
    ).toEqual(["r4"]);

    expect(
      filterGestionesHistory({ items, query: "constancia", service: "all", status: "queued" }).map(
        (x) => x.id,
      ),
    ).toEqual(["r2"]);
  });
});

describe("parseServiceFilter and resolveNuevaGestionRedirect", () => {
  const valid = ["mis-comprobantes", "constancia-inscripcion"];

  it("accepts only known public operation ids for ?servicio=", () => {
    expect(parseServiceFilter("mis-comprobantes", valid)).toBe("mis-comprobantes");
    expect(parseServiceFilter(["constancia-inscripcion"], valid)).toBe("constancia-inscripcion");
    expect(parseServiceFilter("unknown-op", valid)).toBe("all");
    expect(parseServiceFilter(undefined, valid)).toBe("all");
  });

  it("redirects /gestiones/nueva to /servicios or /servicios/<slug> when valid", () => {
    expect(resolveNuevaGestionRedirect(undefined, valid)).toBe("/servicios");
    expect(resolveNuevaGestionRedirect("unknown", valid)).toBe("/servicios");
    expect(resolveNuevaGestionRedirect("mis-comprobantes", valid)).toBe(
      "/servicios/mis-comprobantes",
    );
    expect(resolveNuevaGestionRedirect(["constancia-inscripcion"], valid)).toBe(
      "/servicios/constancia-inscripcion",
    );
  });
});

describe("history of Datos registrales", () => {
  const items: HistoryItemInput[] = [
    makeRun({ id: "m1" }),
    makeRun({
      id: "d1",
      operationId: "datos-registrales",
      operationLabel: "Descargar datos registrales",
      dateFrom: "",
      dateTo: "",
      kinds: [],
      searchText: "Constructora Litoral S.A. 30709441238",
    }),
  ];

  const ids = (query: string) =>
    filterGestionesHistory({ items, query, service: "all", status: "all" }).map((x) => x.id);

  it("finds the run by its title and by «PDF oficial», like the constancia", () => {
    expect(ids("datos registrales")).toEqual(["d1"]);
    expect(ids("pdf oficial")).toEqual(["d1"]);
  });
});
