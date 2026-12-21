import { describe, expect, it } from "vitest";
import { naturalCompare, naturalSortBy } from "@/lib/natural-sort";
import { slugify, uniqueSlug } from "@/lib/slug";

describe("naturalSortBy", () => {
  it("orders numeric chunks numerically", () => {
    expect(naturalSortBy(["1.10", "10.1", "1.2", "2"], (s) => s)).toEqual([
      "1.2",
      "1.10",
      "2",
      "10.1",
    ]);
    expect(naturalSortBy(["CRI-10", "CRI-2", "CRI-1"], (s) => s)).toEqual([
      "CRI-1",
      "CRI-2",
      "CRI-10",
    ]);
  });

  it("is case-insensitive", () => {
    expect(naturalCompare("abc", "ABC")).toBe(0);
  });
});

describe("slugify", () => {
  it("strips accents and punctuation", () => {
    expect(slugify("  Référentiel Qualité #1 ")).toBe("referentiel-qualite-1");
  });

  it("never returns an empty slug", () => {
    expect(slugify("!!!")).toBe("item");
  });

  it("caps the length", () => {
    expect(slugify("a".repeat(200))).toHaveLength(80);
  });

  it("appends a suffix on collision", async () => {
    const taken = new Set(["projet", "projet-2"]);
    expect(await uniqueSlug("Projet", async (s) => taken.has(s))).toBe("projet-3");
  });
});
