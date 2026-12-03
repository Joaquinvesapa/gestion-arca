import { describe, expect, it } from "vitest";

import { ArcaError } from "../../errors.ts";
import { parseMisComprobantesCsv, PARSER_VERSION, V1_HEADERS } from "./csv.ts";

const header = V1_HEADERS.map((name) => `"${name}"`).join(";");
const row =
  "2026-11-06;18;81;63609748;63609748;37430006563501;80;30657866330;LITORAL GAS S A;;;1,00;$;0,00;0,00;0,00;0,00;0,00;0,00;0,00;2520,26;12000,86;0,00;0,00;12000,86;0,00;0,00;0,00;2520,26;14406,12";

describe("parseMisComprobantesCsv", () => {
  it("has the 30 observed columns", () => {
    expect(V1_HEADERS).toHaveLength(30);
  });

  it("parses the observed layout with typed cells", () => {
    const parsed = parseMisComprobantesCsv(`${header}\r\n${row}\r\n`);
    expect(parsed.parserVersion).toBe(PARSER_VERSION);
    expect(parsed.rows).toHaveLength(1);
    const [cells] = parsed.rows;
    const at = (name: string) => cells?.[V1_HEADERS.indexOf(name as never)];
    expect(at("Fecha de Emisión")).toBe("2026-11-06");
    expect(at("Tipo de Comprobante")).toBe(18);
    expect(at("Número Desde")).toBe(63609748);
    expect(at("Cód. Autorización")).toBe("37430006563501");
    expect(at("Nro. Doc. Emisor")).toBe("30657866330");
    expect(at("Denominación Emisor")).toBe("LITORAL GAS S A");
    expect(at("Nro. Doc. Receptor")).toBeNull();
    expect(at("Tipo Cambio")).toBe(1);
    expect(at("Moneda")).toBe("$");
    expect(at("IVA 21%")).toBe(2520.26);
    expect(at("Imp. Total")).toBe(14406.12);
  });

  it("accepts a BOM, a missing final newline and quoted cells with separators", () => {
    const quoted = row.replace("LITORAL GAS S A", '"GAS; S ""A"""');
    const parsed = parseMisComprobantesCsv(`﻿${header}\n${quoted}`);
    expect(parsed.rows[0]?.[V1_HEADERS.indexOf("Denominación Emisor")]).toBe('GAS; S "A"');
  });

  it("returns no rows for a header-only file", () => {
    expect(parseMisComprobantesCsv(`${header}\n`).rows).toEqual([]);
  });

  it("fails with a non-retryable EXPORT_FORMAT_CHANGED on an unknown header", () => {
    const text = `"Fecha";"Total"\n2026-11-06;1,00\n`;
    expect(() => parseMisComprobantesCsv(text)).toThrow(ArcaError);
    expect(() => parseMisComprobantesCsv(text)).toThrow(
      expect.objectContaining({
        code: "EXPORT_FORMAT_CHANGED",
        message: "ARCA cambió el formato del CSV",
        retryable: false,
      }),
    );
  });

  it("fails on a malformed cell without echoing its content", () => {
    const bad = row.replace("14406,12", "abc");
    const attempt = () => parseMisComprobantesCsv(`${header}\n${bad}\n`);
    expect(attempt).toThrow(expect.objectContaining({ code: "EXPORT_FORMAT_CHANGED" }));
    expect(attempt).not.toThrow(/abc/);
  });

  it("fails when a row has the wrong number of cells", () => {
    expect(() => parseMisComprobantesCsv(`${header}\n2026-11-06;18\n`)).toThrow(
      "ARCA cambió el formato del CSV",
    );
  });
});
