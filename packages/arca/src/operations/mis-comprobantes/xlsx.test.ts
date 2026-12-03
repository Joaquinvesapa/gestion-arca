import { unzipSync, strFromU8 } from "fflate";
import { describe, expect, it } from "vitest";

import { V1_HEADERS, parseMisComprobantesCsv } from "./csv.ts";
import { buildMisComprobantesXlsx } from "./xlsx.ts";

const header = V1_HEADERS.map((name) => `"${name}"`).join(";");
const row =
  "2026-11-06;18;81;63609748;63609748;37430006563501;80;30657866330;LITORAL & <GAS>;;;1,00;$;0,00;0,00;0,00;0,00;0,00;0,00;0,00;2520,26;12000,86;0,00;0,00;12000,86;0,00;0,00;0,00;2520,26;14406,12";

describe("buildMisComprobantesXlsx", () => {
  const parsed = parseMisComprobantesCsv(`${header}\n${row}\n`);
  const bytes = buildMisComprobantesXlsx({
    title: "Mis Comprobantes Recibidos - CUIT 30709829943 - 01/11/2026 a 30/11/2026",
    parsed,
  });
  const files = unzipSync(bytes);
  const sheet = strFromU8(files["xl/worksheets/sheet1.xml"]!);

  it("writes a complete SpreadsheetML package", () => {
    expect(Object.keys(files).sort()).toEqual([
      "[Content_Types].xml",
      "_rels/.rels",
      "xl/_rels/workbook.xml.rels",
      "xl/styles.xml",
      "xl/workbook.xml",
      "xl/worksheets/sheet1.xml",
    ]);
  });

  it("has the title row first and the header row second", () => {
    const rows = sheet.match(/<row [^>]*>.*?<\/row>/g) ?? [];
    expect(rows).toHaveLength(3);
    expect(rows[0]).toContain(
      "Mis Comprobantes Recibidos - CUIT 30709829943 - 01/11/2026 a 30/11/2026",
    );
    expect(rows[1]).toContain("Fecha de Emisión");
    expect(rows[1]).toContain("Imp. Total");
  });

  it("stores amounts as numbers and dates as Excel serial dates with a date style", () => {
    // 2026-11-06 is serial 46332 (1900 date system).
    expect(sheet).toMatch(/<c r="A3" s="2"><v>46332<\/v><\/c>/);
    expect(sheet).toMatch(/<c r="AD3" s="3"><v>14406.12<\/v><\/c>/);
    expect(sheet).toMatch(/<c r="C3"><v>81<\/v><\/c>/);
  });

  it("keeps identifiers as text and escapes XML", () => {
    expect(sheet).toContain('<c r="F3" t="inlineStr"><is><t>37430006563501</t></is></c>');
    expect(sheet).toContain("LITORAL &amp; &lt;GAS&gt;");
    expect(sheet).not.toContain("<GAS>");
  });

  it("leaves empty cells out", () => {
    expect(sheet).not.toContain('r="J3"');
  });
});
