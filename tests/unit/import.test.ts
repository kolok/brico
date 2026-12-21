import { readFile } from "node:fs/promises";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  ImportFormatError,
  detectKind,
  normalizeHeader,
  parseCsv,
  parseImportFile,
} from "@/lib/import/parse";
import { splitTags, validateRows } from "@/lib/import/validate";
import { criteriaToCsv } from "@/lib/import/export";

const toArrayBuffer = (b: Buffer) =>
  b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer;

describe("normalizeHeader", () => {
  it("maps aliases, accents and spacing", () => {
    expect(normalizeHeader("Référence")).toBe("public_id");
    expect(normalizeHeader(" Public ID ")).toBe("public_id");
    expect(normalizeHeader("Référentiel")).toBe("audit_library");
    expect(normalizeHeader("\uFEFFTitre")).toBe("name");
    expect(normalizeHeader("Autre colonne")).toBe("autre_colonne");
  });
});

describe("detectKind", () => {
  it("accepts csv and xlsx only", () => {
    expect(detectKind("a.CSV")).toBe("csv");
    expect(detectKind("a.xlsx")).toBe("xlsx");
    expect(() => detectKind("a.xls")).toThrow(ImportFormatError);
  });
});

describe("parseCsv", () => {
  it("guesses the delimiter and keeps spreadsheet line numbers", () => {
    const rows = parseCsv("\uFEFFid;nom;tags\n1.1;Premier;a, b\n\n1.2;Second;\n");
    expect(rows).toEqual([
      { line: 2, values: { public_id: "1.1", name: "Premier", tags: "a, b" } },
      { line: 4, values: { public_id: "1.2", name: "Second", tags: "" } },
    ]);
  });

  it("handles quoted multi-line descriptions", () => {
    const rows = parseCsv('public_id,name,description\nX,"Nom, avec virgule","ligne 1\nligne 2"\n');
    expect(rows[0].values).toMatchObject({
      name: "Nom, avec virgule",
      description: "ligne 1\nligne 2",
    });
  });

  it("rejects empty files", () => {
    expect(() => parseCsv("")).toThrow(ImportFormatError);
    expect(() => parseCsv("\n\n")).toThrow(ImportFormatError);
  });

  it("parses the bundled sample without errors", async () => {
    const csv = await readFile(
      path.join(process.cwd(), "public/samples/referentiel-exemple.csv"),
      "utf8",
    );
    const { criteria, errors } = validateRows(parseCsv(csv));
    expect(errors).toEqual([]);
    expect(criteria.length).toBeGreaterThan(10);
  });
});

describe("parseImportFile (xlsx)", () => {
  it("reads the first sheet with aliased headers and skips blank rows", async () => {
    const buffer = await readFile(path.join(process.cwd(), "tests/fixtures/criteria.xlsx"));
    const rows = await parseImportFile("criteria.xlsx", toArrayBuffer(buffer));
    expect(rows.map((r) => r.values.public_id)).toEqual(["1.10", "1.2", "2.1"]);
    expect(rows[0]).toMatchObject({ line: 2, values: { name: "Dixième", tags: "A, B" } });
    expect(rows[2].line).toBe(5);
  });

  it("reports unreadable workbooks", async () => {
    await expect(
      parseImportFile("broken.xlsx", toArrayBuffer(Buffer.from("not a zip"))),
    ).rejects.toMatchObject({
      code: "unreadable_file",
    });
  });
});

describe("validateRows", () => {
  it("validates required fields and duplicates per library", () => {
    const result = validateRows([
      { line: 2, values: { public_id: "1", name: "A", tags: "x; y, X" } },
      { line: 3, values: { public_id: "", name: "B" } },
      { line: 4, values: { public_id: "1", name: "C" } },
      { line: 5, values: { public_id: "1", name: "D", audit_library: "Other" } },
    ]);
    expect(result.criteria.map((c) => c.line)).toEqual([2, 5]);
    expect(result.criteria[0].tags).toEqual(["x", "y"]);
    expect(result.errors).toEqual([
      { line: 3, field: "public_id", code: "required" },
      { line: 4, field: "public_id", code: "duplicate" },
    ]);
    expect(result.libraries).toEqual(["Other"]);
  });

  it("splits tags on commas and semicolons", () => {
    expect(splitTags(" a ,b;; c,a ")).toEqual(["a", "b", "c"]);
  });
});

describe("criteriaToCsv", () => {
  it("round-trips through the parser", () => {
    const csv = criteriaToCsv("lib", [
      {
        publicId: "1.1",
        name: 'Nom "cité"',
        description: "a\nb",
        tags: [{ name: "t1" }, { name: "t2" }],
      },
    ]);
    const { criteria, errors } = validateRows(parseCsv(csv));
    expect(errors).toEqual([]);
    expect(criteria[0]).toMatchObject({
      publicId: "1.1",
      name: 'Nom "cité"',
      description: "a\nb",
      tags: ["t1", "t2"],
      library: "lib",
    });
  });
});
