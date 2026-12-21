import Papa from "papaparse";

export type ExportableCriterion = {
  publicId: string;
  name: string;
  description: string;
  tags: { name: string }[];
};

/** CSV symmetric with the importer (re-importable as-is). */
export function criteriaToCsv(
  librarySlug: string,
  criteria: readonly ExportableCriterion[],
): string {
  return Papa.unparse({
    fields: ["public_id", "name", "description", "tags", "audit_library"],
    data: criteria.map((c) => [
      c.publicId,
      c.name,
      c.description,
      c.tags.map((t) => t.name).join(", "),
      librarySlug,
    ]),
  });
}
