import { createHash } from "node:crypto";

import { unzipSync, strFromU8 } from "fflate";
import { describe, expect, it } from "vitest";

import { V1_HEADERS, parseMisComprobantesCsv } from "./csv.ts";
import { buildMisComprobantesXlsx, countDescriptionSources } from "./xlsx.ts";

const sha256 = (bytes: Uint8Array) => createHash("sha256").update(bytes).digest("hex");

// Hashes of the template parts of ARCA's own export (generic, no client data).
const TEMPLATE_HASHES: Record<string, string> = {
  "[Content_Types].xml": "182eea8686dc027f2fb40da3655410d3c0d3064dfda2788cf578f7ef50fce132",
  "_rels/.rels": "f2f3948a1b6f661f2a5169a86b7029166acd4b79d7abfd37fa2b646fe302bfd6",
  "xl/_rels/workbook.xml.rels": "2cc71db7dd87e6e83c47b55febb9df59413ea399d88c252b783026fcc890dd38",
  "xl/workbook.xml": "481df30774b53e9b1717b717e3028e24ca87ba6aaf6c57130990d7e16a96c910",
  "xl/styles.xml": "4fd48c88023e36b0efcdae18d845e871a3a04d32f1144f35a80fa701e6f3c527",
};

const EXCEL_HEADERS = [
  "Fecha",
  "Tipo",
  "Punto de Venta",
  "Número Desde",
  "Número Hasta",
  "Cód. Autorización",
  "Tipo Doc. Emisor",
  "Nro. Doc. Emisor",
  "Denominación Emisor",
  "Tipo Doc. Receptor",
  "Nro. Doc. Receptor",
  "Tipo Cambio",
  "Moneda",
  "Neto Grav. IVA 0%",
  "IVA 2,5%",
  "Neto Grav. IVA 2,5%",
  "IVA 5%",
  "Neto Grav. IVA 5%",
  "IVA 10,5%",
  "Neto Grav. IVA 10,5%",
  "IVA 21%",
  "Neto Grav. IVA 21%",
  "IVA 27%",
  "Neto Grav. IVA 27%",
  "Neto Gravado Total",
  "Neto No Gravado",
  "Op. Exentas",
  "Otros Tributos",
  "Total IVA",
  "Imp. Total",
];

const header = V1_HEADERS.map((name) => `"${name}"`).join(";");

function recibidosRow(overrides: Record<number, string> = {}): string {
  const cells = Array.from({ length: 30 }, () => "0,00");
  Object.assign(cells, {
    0: "2026-01-02",
    1: "6",
    2: "5",
    3: "123",
    4: "123",
    5: "76014348073555",
    6: "80",
    7: "30111111118",
    8: "Proveedor <Test> & Co",
    9: "",
    10: "20222222223",
    11: "1,00",
    12: "$",
    28: "17182,50",
    29: "14406,12",
    ...overrides,
  });
  return cells.join(";");
}

function build(csv: string, extra: Partial<Parameters<typeof buildMisComprobantesXlsx>[0]> = {}) {
  const files = unzipSync(
    buildMisComprobantesXlsx({
      title: "Mis Comprobantes Recibidos - CUIT 20999999995",
      parsed: parseMisComprobantesCsv(csv),
      ...extra,
    }),
  );
  return { files, sheet: strFromU8(files["xl/worksheets/sheet1.xml"]!) };
}

describe("buildMisComprobantesXlsx", () => {
  const { files, sheet } = build(`${header}\n${recibidosRow()}\n`);

  it("writes exactly ARCA's six package parts, the template ones byte-identical", () => {
    expect(Object.keys(files).sort()).toEqual([
      "[Content_Types].xml",
      "_rels/.rels",
      "xl/_rels/workbook.xml.rels",
      "xl/styles.xml",
      "xl/workbook.xml",
      "xl/worksheets/sheet1.xml",
    ]);
    for (const [name, hash] of Object.entries(TEMPLATE_HASHES)) {
      expect([name, sha256(files[name]!)]).toEqual([name, hash]);
    }
    expect(strFromU8(files["xl/workbook.xml"]!)).toContain('<sheet name="Sheet1"');
  });

  it("writes ARCA's sheet root, namespaces and double-spaced tags", () => {
    expect(
      sheet.startsWith(
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:mc="http://schemas.openxmlformats.org/markup-compatibility/2006" xmlns:x14ac="http://schemas.microsoft.com/office/spreadsheetml/2009/9/ac" mc:Ignorable="x14ac"><cols >',
      ),
    ).toBe(true);
    expect(sheet).toContain('<sheetData><row  r="1">');
    expect(
      sheet.endsWith(
        '</sheetData><mergeCells count="1"><mergeCell  ref="A1:AD1"/></mergeCells></worksheet>',
      ),
    ).toBe(true);
  });

  it("has the merged title row without a period", () => {
    expect(sheet).toContain(
      '<row  r="1"><c t="inlineStr" r="A1" s="51"><is><t>Mis Comprobantes Recibidos - CUIT 20999999995</t></is></c></row>',
    );
  });

  it("writes ARCA's 30 header names in CSV order, bold", () => {
    const row2 = /<row  r="2">(.*?)<\/row>/.exec(sheet)![1]!;
    const names = [
      ...row2.matchAll(/<c t="inlineStr" r="[A-Z]+2" s="2"><is><t>(.*?)<\/t><\/is><\/c>/g),
    ].map((match) => match[1]);
    expect(names).toEqual(EXCEL_HEADERS);
  });

  it("writes amounts, integers and texts the DataTables way", () => {
    expect(sheet).toContain('<c t="inlineStr" r="A3"><is><t>02/01/2026</t></is></c>');
    expect(sheet).toContain('<c t="inlineStr" r="B3"><is><t>6 - Factura B</t></is></c>');
    expect(sheet).toContain('<c r="C3" s="65"><v>5</v></c>');
    expect(sheet).toContain('<c r="F3" s="65"><v>76014348073555</v></c>');
    expect(sheet).toContain('<c t="inlineStr" r="G3"><is><t>CUIT</t></is></c>');
    expect(sheet).toContain("<is><t>Proveedor &lt;Test&gt; &amp; Co</t></is>");
    expect(sheet).toContain('<c r="L3" s="65"><v>1</v></c>');
    expect(sheet).toContain('<c r="N3" s="65"><v>0</v></c>');
    expect(sheet).toContain('<c r="AD3" s="66"><v>14406.12</v></c>');
    expect(sheet).toContain('<c t="n" r="AC3"><v>17182.5</v></c>');
  });

  it("omits empty cells", () => {
    expect(sheet).not.toContain('r="J3"');
  });

  it("keeps credit notes positive and a 14-digit CAE exact", () => {
    const credit = build(
      `${header}\n${recibidosRow({ 1: "8", 5: "12345678901234", 29: "100,00" })}\n`,
    ).sheet;
    expect(credit).toContain("8 - Nota de Crédito B");
    expect(credit).toContain('<c r="F3" s="65"><v>12345678901234</v></c>');
    expect(credit).toContain('<c r="AD3" s="65"><v>100</v></c>');
  });

  it("uses the page's descriptions before the fallback, and the code when unknown", () => {
    const { sheet: withPage } = build(
      `${header}\n${recibidosRow({ 1: "6", 6: "86", 9: "99" })}\n${recibidosRow({ 1: "999", 6: "77", 9: "" })}\n`,
      {
        descriptions: {
          comprobante: { "6": "6 - Factura B (página)" },
          document: { "86": "CUIL (página)" },
        },
      },
    );
    expect(withPage).toContain(
      '<c t="inlineStr" r="B3"><is><t>6 - Factura B (página)</t></is></c>',
    );
    expect(withPage).toContain('<c t="inlineStr" r="G3"><is><t>CUIL (página)</t></is></c>');
    expect(withPage).toContain('<c t="inlineStr" r="J3"><is><t>Doc. (Otro)</t></is></c>');
    expect(withPage).toContain('<c r="B4" s="65"><v>999</v></c>');
    expect(withPage).toContain('<c r="G4" s="65"><v>77</v></c>');
  });

  it("prefixes the code when the page gives only the description", () => {
    const { sheet: prefixed } = build(`${header}\n${recibidosRow()}\n`, {
      descriptions: { comprobante: { "6": "Factura B (página)" } },
    });
    expect(prefixed).toContain("<t>6 - Factura B (página)</t>");
  });

  it("counts description sources", () => {
    const parsed = parseMisComprobantesCsv(
      `${header}\n${recibidosRow()}\n${recibidosRow({ 1: "8", 6: "86" })}\n`,
    );
    expect(
      countDescriptionSources(parsed, {
        comprobante: { "6": "Factura B" },
        document: {},
      }),
    ).toEqual({ page: 1, fallback: 3 });
  });

  it("sizes columns like DataTables: 1.3 x longest, 52 over 40, minimum 6", () => {
    const wide = "X".repeat(41);
    const csv = `${header};"Obs"\n${recibidosRow({ 8: wide })};\n`;
    const { sheet: sized } = build(csv);
    const cols = [
      ...sized.matchAll(/<col min="(\d+)" max="(\d+)" width="([^"]+)" customWidth="1"\/>/g),
    ];
    expect(cols).toHaveLength(31);
    const width = (index: number) => cols[index]![3];
    expect(width(0)).toBe(String(10 * 1.3)); // "02/01/2026"
    expect(width(3)).toBe("15.600000000000001"); // "Número Desde" (12)
    expect(width(24)).toBe("23.400000000000002"); // "Neto Gravado Total" (18)
    expect(width(8)).toBe("52"); // 41 characters
    expect(width(30)).toBe("6"); // "Obs" with no data
    expect(cols[5]![1]).toBe("6");
    expect(cols[5]![2]).toBe("6");
  });

  it("titles emitidos files and keeps unknown columns under their CSV name", () => {
    const { sheet: emitidos } = build(
      '"Fecha de Emisión";"Tipo de Comprobante";"Punto de Venta";"Número Desde";"Imp. Total";"Observaciones"\n2026-11-06;11;5;123;1210,50;nota extra\n',
      { title: "Mis Comprobantes Emitidos - CUIT 20999999995" },
    );
    expect(emitidos).toContain("Mis Comprobantes Emitidos - CUIT 20999999995");
    expect(emitidos).toContain("<t>Observaciones</t>");
    expect(emitidos).toContain('<c t="inlineStr" r="F3"><is><t>nota extra</t></is></c>');
    expect(emitidos).toContain('<c t="n" r="E3"><v>1210.5</v></c>');
    expect(emitidos).toContain('<mergeCell  ref="A1:F1"/>');
  });
});
