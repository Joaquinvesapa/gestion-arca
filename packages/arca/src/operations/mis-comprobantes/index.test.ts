import { strFromU8, strToU8, unzipSync, zipSync } from "fflate";
import { chromium, type Browser, type BrowserContext } from "playwright";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";

import { ArcaError } from "../../errors.ts";
import type { ArtifactInput, OperationContext } from "../../operation.ts";
import { OFFLINE_LAUNCH_OPTIONS } from "../../test/fake-arca.ts";
import { V1_HEADERS } from "./csv.ts";
import {
  installFakeMisComprobantes,
  takeEscapedMisComprobantesRequests,
  type FakeMisComprobantesOptions,
} from "./fake-mis-comprobantes.ts";
import { createMisComprobantes, misComprobantes } from "./index.ts";

const OWN = "20111111112";
const FIDEICOMISO = "30222222224";
const SUCESION = "23333333339";
const persons = [
  { name: "PEREZ JUAN", cuit: OWN },
  { name: "PEREZ JUAN", cuit: OWN },
  { name: "FIDEICOMISO TEST", cuit: FIDEICOMISO },
  { name: "SUCESION TEST", cuit: SUCESION },
];
const params = {
  kinds: ["emitidos", "recibidos"] as ("emitidos" | "recibidos")[],
  dateFrom: "2026-11-01",
  dateTo: "2026-11-30",
};

let browser: Browser;
let context: BrowserContext;
const logs: string[] = [];
beforeAll(async () => {
  browser = await chromium.launch(OFFLINE_LAUNCH_OPTIONS);
});
afterAll(async () => {
  await browser.close();
});
beforeEach(async () => {
  context = await browser.newContext();
  logs.length = 0;
});
afterEach(async () => {
  await context.close();
  const escaped = takeEscapedMisComprobantesRequests();
  if (escaped.length > 0) throw new Error(`Requests left the fake ARCA: ${escaped.join(", ")}`);
});

const operation = createMisComprobantes({ timeoutMs: 2_000, pauseBetweenSteps: async () => {} });

async function execute(
  fakeOptions: FakeMisComprobantesOptions,
  target: string,
  runParams = params,
) {
  const fake = await installFakeMisComprobantes(context, fakeOptions);
  const page = await context.newPage();
  const saved: ArtifactInput[] = [];
  const operationContext: OperationContext = {
    page,
    client: { id: "client-1", cuit: OWN, loginCuit: OWN, name: "PEREZ JUAN" },
    target: { cuit: target },
    saveArtifact: async (input) => {
      saved.push(input);
      return {
        kind: input.kind,
        path: `/x/${input.fileName}`,
        fileName: input.fileName,
        mimeType: input.mimeType,
        sizeBytes: input.data.byteLength,
      };
    },
    log: (message) => logs.push(message),
    signal: new AbortController().signal,
  };
  const run = operation.run(operationContext, runParams);
  return { fake, saved, run, page };
}

describe("mis-comprobantes operation definition", () => {
  it("is the public gestión with a Spanish label and the params schema", () => {
    expect(misComprobantes.id).toBe("mis-comprobantes");
    expect(misComprobantes.label).toBe("Descargar Mis Comprobantes");
    expect(misComprobantes.internal).toBeUndefined();
    expect(misComprobantes.description).toMatch(/comprobantes/i);
    expect(
      misComprobantes.paramsSchema.safeParse({
        ...params,
        dateFrom: "2020-01-01",
        dateTo: "2020-01-31",
      }).success,
    ).toBe(true);
  });
});

describe("mis-comprobantes run against a fake ARCA", () => {
  it("picks the person by CUIT, checks the header and downloads both kinds", async () => {
    const { fake, saved, run, page } = await execute({ persons }, FIDEICOMISO);
    const result = await run;

    // The card is matched by CUIT; the positional index is whatever ARCA uses.
    expect(fake.pickedIndexes).toEqual([2]);
    expect(fake.queries).toEqual([
      { kind: "E", range: "01/11/2026 - 30/11/2026" },
      { kind: "R", range: "01/11/2026 - 30/11/2026" },
    ]);
    expect(fake.csvDownloads).toBe(2);
    expect(result.targetCuit).toBe(FIDEICOMISO);
    expect(result.parserVersion).toBe("v1");
    expect(result.kinds.emitidos?.count).toBe(1);
    expect(result.kinds.recibidos?.count).toBe(1);

    expect(saved.map((file) => [file.kind, file.fileName, file.mimeType])).toEqual([
      [
        "mis-comprobantes-emitidos-csv",
        `mis-comprobantes_${FIDEICOMISO}_emitidos_2026-11-01_2026-11-30.csv`,
        "text/csv",
      ],
      [
        "mis-comprobantes-emitidos-xlsx",
        `mis-comprobantes_${FIDEICOMISO}_emitidos_2026-11-01_2026-11-30.xlsx`,
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      ],
      [
        "mis-comprobantes-recibidos-csv",
        `mis-comprobantes_${FIDEICOMISO}_recibidos_2026-11-01_2026-11-30.csv`,
        "text/csv",
      ],
      [
        "mis-comprobantes-recibidos-xlsx",
        `mis-comprobantes_${FIDEICOMISO}_recibidos_2026-11-01_2026-11-30.xlsx`,
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      ],
    ]);
    expect(result.kinds.recibidos?.csvFile?.fileName).toBe(saved[2]?.fileName);
    expect(result.kinds.recibidos?.xlsxFile?.fileName).toBe(saved[3]?.fileName);

    // The CSV is ARCA's file, unzipped; the xlsx is ours, with the title row.
    const csv = strFromU8(saved[2]!.data);
    expect(csv.startsWith(`"${V1_HEADERS[0]}"`)).toBe(true);
    expect(csv).toContain("14406,12");
    const sheet = strFromU8(unzipSync(saved[3]!.data)["xl/worksheets/sheet1.xml"]!);
    expect(sheet).toContain(
      `Mis Comprobantes Recibidos - CUIT ${FIDEICOMISO} - 01/11/2026 a 30/11/2026`,
    );
    expect(sheet).toContain("<v>14406.12</v>");

    // Only the main page is left: the service popup was closed.
    expect(context.pages()).toEqual([page]);
  });

  it("goes straight to the index for a single person and honors the chosen kinds", async () => {
    const { fake, saved, run } = await execute(
      { persons: [{ name: "PEREZ JUAN", cuit: OWN }] },
      OWN,
      { ...params, kinds: ["recibidos"] },
    );
    const result = await run;
    expect(fake.pickedIndexes).toEqual([]);
    expect(Object.keys(result.kinds)).toEqual(["recibidos"]);
    expect(saved).toHaveLength(2);
    expect(fake.queries.map((query) => query.kind)).toEqual(["R"]);
  });

  it("picks the own person's first card when the picker lists it twice", async () => {
    const { fake, run } = await execute({ persons }, OWN, { ...params, kinds: ["emitidos"] });
    await run;
    expect(fake.pickedIndexes).toEqual([0]);
  });

  it("fails without downloading when the header names another person", async () => {
    const { fake, saved, run } = await execute({ persons, headerCuit: SUCESION }, FIDEICOMISO);
    await expect(run).rejects.toMatchObject({ code: "WRONG_PERSON", retryable: false });
    expect(fake.queries).toEqual([]);
    expect(fake.csvDownloads).toBe(0);
    expect(saved).toEqual([]);
  });

  it("fails without downloading when #cuitConsultada names another person", async () => {
    const { fake, saved, run } = await execute({ persons, optionCuit: SUCESION }, FIDEICOMISO);
    await expect(run).rejects.toMatchObject({ code: "WRONG_PERSON", retryable: false });
    expect(fake.queries).toEqual([]);
    expect(saved).toEqual([]);
  });

  it("fails when ARCA does not list the target person", async () => {
    const { fake, saved, run } = await execute({ persons }, "27999999994");
    await expect(run).rejects.toMatchObject({
      code: "PERSON_NOT_AVAILABLE",
      message: "ARCA no lista a esta persona para Mis Comprobantes",
      retryable: false,
    });
    expect(fake.pickedIndexes).toEqual([]);
    expect(saved).toEqual([]);
  });

  it("fails when the client lacks the Mis Comprobantes service", async () => {
    const { saved, run, page } = await execute({ persons, services: ["adminrel"] }, OWN);
    await expect(run).rejects.toMatchObject({
      code: "SERVICE_NOT_ENABLED",
      message: "El cliente no tiene habilitado el servicio Mis Comprobantes en ARCA",
      retryable: false,
    });
    expect(saved).toEqual([]);
    expect(context.pages()).toEqual([page]);
  });

  it("waits for the delayed services list and proceeds", async () => {
    const { run } = await execute({ persons }, OWN);
    await expect(run).resolves.toMatchObject({ targetCuit: OWN });
  });

  it("fails with UNEXPECTED_PAGE when the list never renders (header logo is not a service)", async () => {
    const { saved, run, page } = await execute({ persons, noServiceList: true }, OWN);
    await expect(run).rejects.toMatchObject({
      code: "UNEXPECTED_PAGE",
      message: "ARCA no mostró la lista de servicios",
    });
    expect(saved).toEqual([]);
    expect(context.pages()).toEqual([page]);
  });

  it("returns count 0 for zero results without downloading or failing", async () => {
    const { fake, saved, run } = await execute(
      {
        persons,
        results: { emitidos: [], recibidos: [{ date: "2026-11-07", type: 18, amount: "1,00" }] },
      },
      FIDEICOMISO,
    );
    const result = await run;
    expect(result.kinds.emitidos).toEqual({ count: 0, csvFile: null, xlsxFile: null });
    expect(result.kinds.recibidos?.count).toBe(1);
    expect(fake.csvDownloads).toBe(1);
    expect(saved).toHaveLength(2);
  });

  it("fails with EXPORT_FORMAT_CHANGED on an unknown CSV layout and saves nothing", async () => {
    const { saved, run } = await execute(
      { persons, csvOverride: '"Fecha";"Total"\r\n2026-11-06;1,00\r\n' },
      FIDEICOMISO,
    );
    await expect(run).rejects.toMatchObject({
      code: "EXPORT_FORMAT_CHANGED",
      message: "ARCA cambió el formato del CSV",
      retryable: false,
    });
    expect(saved).toEqual([]);
  });

  it("fails when the ZIP has no CSV", async () => {
    // The fake serves a CSV; a ZIP without one is covered through the unzip helper.
    const { extractCsv } = await import("./index.ts");
    expect(() => extractCsv(zipSync({ "a.txt": strToU8("x") }))).toThrow(ArcaError);
  });

  it("never logs CUITs, names, amounts or page text", async () => {
    const { run } = await execute({ persons }, FIDEICOMISO);
    await run;
    const text = logs.join("\n");
    expect(logs.length).toBeGreaterThan(0);
    for (const secret of [OWN, FIDEICOMISO, "FIDEICOMISO", "PEREZ", "14406"]) {
      expect(text).not.toContain(secret);
    }
  });
});
