/**
 * Parse a quality-framework file (CSV or XLSX) into raw rows keyed by
 * normalized column names. Pure: no database access.
 */
import Papa from "papaparse";
import { readSheet } from "read-excel-file/universal-single-thread";

export type RawRow = { line: number; values: Record<string, string> };

export class ImportFormatError extends Error {
  constructor(
    public readonly code: "unsupported_format" | "empty_file" | "unreadable_file" | "too_many_rows",
  ) {
    super(code);
    this.name = "ImportFormatError";
  }
}

export const MAX_IMPORT_ROWS = 5000;

/** Canonical column names and accepted aliases (case/space/accents-insensitive). */
const COLUMN_ALIASES: Record<string, string> = {
  public_id: "public_id",
  publicid: "public_id",
  id: "public_id",
  reference: "public_id",
  ref: "public_id",
  code: "public_id",
  name: "name",
  title: "name",
  nom: "name",
  titre: "name",
  description: "description",
  tags: "tags",
  tag: "tags",
  audit_library: "audit_library",
  library: "audit_library",
  referentiel: "audit_library",
};

export function normalizeHeader(header: string): string {
  const key = header
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/^\uFEFF/, "")
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, "_");
  return COLUMN_ALIASES[key] ?? key;
}

export type FileKind = "csv" | "xlsx";

export function detectKind(fileName: string): FileKind {
  const lower = fileName.toLowerCase();
  if (lower.endsWith(".csv") || lower.endsWith(".txt")) return "csv";
  if (lower.endsWith(".xlsx")) return "xlsx";
  throw new ImportFormatError("unsupported_format");
}

function cellToString(value: unknown): string {
  if (value === null || value === undefined) return "";
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  return String(value).trim();
}

function toRows(matrix: unknown[][]): RawRow[] {
  const nonEmpty = (r: unknown[]) => r.some((c) => cellToString(c) !== "");
  const headerIndex = matrix.findIndex(nonEmpty);
  if (headerIndex === -1) throw new ImportFormatError("empty_file");
  const headers = matrix[headerIndex].map((h) => normalizeHeader(cellToString(h)));
  const rows: RawRow[] = [];
  for (let i = headerIndex + 1; i < matrix.length; i++) {
    const r = matrix[i];
    if (!r || !nonEmpty(r)) continue;
    const values: Record<string, string> = {};
    headers.forEach((h, idx) => {
      if (h) values[h] = cellToString(r[idx]);
    });
    // Spreadsheet line number (1-based, header included) for error messages.
    rows.push({ line: i + 1, values });
  }
  if (rows.length > MAX_IMPORT_ROWS) throw new ImportFormatError("too_many_rows");
  return rows;
}

export function parseCsv(text: string): RawRow[] {
  const result = Papa.parse<string[]>(text.replace(/^\uFEFF/, ""), {
    skipEmptyLines: false,
    delimitersToGuess: [",", ";", "\t", "|"],
  });
  if (result.data.length === 0) throw new ImportFormatError("empty_file");
  return toRows(result.data);
}

export async function parseXlsx(buffer: ArrayBuffer): Promise<RawRow[]> {
  let data: unknown[][];
  try {
    data = (await readSheet(buffer)) as unknown[][];
  } catch {
    throw new ImportFormatError("unreadable_file");
  }
  return toRows(data);
}

export async function parseImportFile(fileName: string, buffer: ArrayBuffer): Promise<RawRow[]> {
  const kind = detectKind(fileName);
  if (kind === "csv") return parseCsv(new TextDecoder("utf-8").decode(buffer));
  return parseXlsx(buffer);
}
