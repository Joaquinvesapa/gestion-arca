import { ArcaError } from "../../errors.ts";

/** Bump when a new export layout is supported; stored with every result. */
export const PARSER_VERSION = "v1";

type ColumnType = "date" | "text" | "integer" | "decimal";

/**
 * Layout v1: ARCA's "Mis Comprobantes" CSV export observed on 2026-12-03
 * (service v2.2.7): `;` separated, UTF-8, quoted header, ISO dates, comma
 * decimals. The layout changed in September 2025, so a different header is a
 * hard error rather than a guess.
 */
const V1_COLUMNS = [
  ["Fecha de Emisión", "date"],
  ["Tipo de Comprobante", "integer"],
  ["Punto de Venta", "integer"],
  ["Número Desde", "integer"],
  ["Número Hasta", "integer"],
  ["Cód. Autorización", "text"],
  ["Tipo Doc. Emisor", "text"],
  ["Nro. Doc. Emisor", "text"],
  ["Denominación Emisor", "text"],
  ["Tipo Doc. Receptor", "text"],
  ["Nro. Doc. Receptor", "text"],
  ["Tipo Cambio", "decimal"],
  ["Moneda", "text"],
  ["Imp. Neto Gravado IVA 0%", "decimal"],
  ["IVA 2,5%", "decimal"],
  ["Imp. Neto Gravado IVA 2,5%", "decimal"],
  ["IVA 5%", "decimal"],
  ["Imp. Neto Gravado IVA 5%", "decimal"],
  ["IVA 10,5%", "decimal"],
  ["Imp. Neto Gravado IVA 10,5%", "decimal"],
  ["IVA 21%", "decimal"],
  ["Imp. Neto Gravado IVA 21%", "decimal"],
  ["IVA 27%", "decimal"],
  ["Imp. Neto Gravado IVA 27%", "decimal"],
  ["Imp. Neto Gravado Total", "decimal"],
  ["Imp. Neto No Gravado", "decimal"],
  ["Imp. Op. Exentas", "decimal"],
  ["Otros Tributos", "decimal"],
  ["Total IVA", "decimal"],
  ["Imp. Total", "decimal"],
] as const satisfies ReadonlyArray<readonly [string, ColumnType]>;

export const V1_HEADERS = V1_COLUMNS.map(([name]) => name);

export type CellValue = string | number | null;

export interface CsvColumn {
  name: string;
  type: ColumnType;
}

export interface ParsedComprobantes {
  parserVersion: string;
  columns: CsvColumn[];
  /** One array per comprobante, aligned with `columns`. Empty cells are null. */
  rows: CellValue[][];
}

function formatChanged(): ArcaError {
  // Never include cell contents: they hold names, CUITs and amounts.
  return new ArcaError("EXPORT_FORMAT_CHANGED", "ARCA cambió el formato del CSV");
}

/** RFC 4180-style reader with `;` as separator. Quoted cells may hold `;`, quotes and newlines. */
function readRecords(text: string): string[][] {
  const records: string[][] = [];
  let record: string[] = [];
  let cell = "";
  let quoted = false;
  let cellStarted = false;
  const endCell = () => {
    record.push(cell);
    cell = "";
    cellStarted = false;
  };
  const endRecord = () => {
    endCell();
    if (record.length > 1 || record[0] !== "") records.push(record);
    record = [];
  };
  for (let i = 0; i < text.length; i += 1) {
    const char = text[i]!;
    if (quoted) {
      if (char === '"') {
        if (text[i + 1] === '"') {
          cell += '"';
          i += 1;
        } else {
          quoted = false;
        }
      } else {
        cell += char;
      }
    } else if (char === '"' && !cellStarted) {
      quoted = true;
      cellStarted = true;
    } else if (char === ";") {
      endCell();
    } else if (char === "\r" || char === "\n") {
      if (char === "\r" && text[i + 1] === "\n") i += 1;
      endRecord();
    } else {
      cell += char;
      cellStarted = true;
    }
  }
  if (quoted) throw formatChanged();
  if (cellStarted || cell !== "" || record.length > 0) endRecord();
  return records;
}

function convert(raw: string, type: ColumnType): CellValue {
  const value = raw.trim();
  if (value === "") return null;
  switch (type) {
    case "text":
      return value;
    case "date":
      if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) throw formatChanged();
      return value;
    case "integer":
      if (!/^\d{1,15}$/.test(value)) throw formatChanged();
      return Number(value);
    case "decimal":
      // Strict on purpose: a thousands separator would mean a layout change.
      if (!/^-?\d+(,\d+)?$/.test(value)) throw formatChanged();
      return Number(value.replace(",", "."));
  }
}

/**
 * Parses ARCA's CSV export. The layout is detected from the header signature;
 * an unknown header, a ragged row or a malformed cell throws a non-retryable
 * EXPORT_FORMAT_CHANGED.
 */
export function parseMisComprobantesCsv(text: string): ParsedComprobantes {
  const records = readRecords(text.replace(/^﻿/, ""));
  const header = records[0]?.map((name) => name.trim());
  const known =
    header !== undefined &&
    header.length === V1_HEADERS.length &&
    header.every((name, index) => name === V1_HEADERS[index]);
  if (!known) throw formatChanged();
  const columns = V1_COLUMNS.map(([name, type]) => ({ name, type }));
  const rows = records.slice(1).map((record) => {
    if (record.length !== columns.length) throw formatChanged();
    return record.map((raw, index) => convert(raw, columns[index]!.type));
  });
  return { parserVersion: PARSER_VERSION, columns, rows };
}
