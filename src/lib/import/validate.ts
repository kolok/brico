/**
 * Validate raw rows into criteria. Pure: no database access.
 * Columns (from the historical Django import): public_id, name, description,
 * tags (comma separated), audit_library (optional, name or slug).
 */
import { z } from "zod";
import type { RawRow } from "./parse";

export type ParsedCriterion = {
  line: number;
  publicId: string;
  name: string;
  description: string;
  tags: string[];
  library: string | null;
};

export type RowError = { line: number; field: string; code: string };

export type ValidationResult = {
  criteria: ParsedCriterion[];
  errors: RowError[];
  /** Distinct `audit_library` values found in the file. */
  libraries: string[];
};

const rowSchema = z.object({
  public_id: z.string().trim().min(1, "required").max(255, "too_long"),
  name: z.string().trim().min(1, "required").max(255, "too_long"),
  description: z.string().trim().max(20000, "too_long").default(""),
  tags: z.string().default(""),
  audit_library: z.string().trim().max(255, "too_long").default(""),
});

export function splitTags(value: string): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of value.split(/[,;]/)) {
    const tag = raw.trim();
    const key = tag.toLowerCase();
    if (tag && !seen.has(key)) {
      seen.add(key);
      out.push(tag.slice(0, 100));
    }
  }
  return out;
}

export function validateRows(rows: readonly RawRow[]): ValidationResult {
  const criteria: ParsedCriterion[] = [];
  const errors: RowError[] = [];
  const seen = new Map<string, number>();
  const libraries = new Set<string>();

  for (const row of rows) {
    const parsed = rowSchema.safeParse({
      public_id: row.values.public_id ?? "",
      name: row.values.name ?? "",
      description: row.values.description ?? "",
      tags: row.values.tags ?? "",
      audit_library: row.values.audit_library ?? "",
    });
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        errors.push({ line: row.line, field: String(issue.path[0] ?? ""), code: issue.message });
      }
      continue;
    }
    const v = parsed.data;
    const library = v.audit_library || null;
    const dedupeKey = `${library ?? ""}::${v.public_id}`;
    if (seen.has(dedupeKey)) {
      errors.push({ line: row.line, field: "public_id", code: "duplicate" });
      continue;
    }
    seen.set(dedupeKey, row.line);
    if (library) libraries.add(library);
    criteria.push({
      line: row.line,
      publicId: v.public_id,
      name: v.name,
      description: v.description,
      tags: splitTags(v.tags),
      library,
    });
  }
  return { criteria, errors, libraries: [...libraries] };
}

/** Columns the importer understands, for the UI help text and the sample file. */
export const IMPORT_COLUMNS = [
  "public_id",
  "name",
  "description",
  "tags",
  "audit_library",
] as const;
