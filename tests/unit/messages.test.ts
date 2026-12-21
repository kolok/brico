import { describe, expect, it } from "vitest";
import fr from "../../messages/fr.json";
import en from "../../messages/en.json";

function keys(obj: object, prefix = ""): string[] {
  return Object.entries(obj).flatMap(([k, v]) =>
    v && typeof v === "object" ? keys(v as object, `${prefix}${k}.`) : [`${prefix}${k}`],
  );
}

describe("messages", () => {
  it("have the same keys in French and English", () => {
    expect(keys(en).sort()).toEqual(keys(fr).sort());
  });

  it("have no empty translations", () => {
    const flat = (o: object): string[] =>
      Object.values(o).flatMap((v) => (typeof v === "object" ? flat(v) : [v]));
    for (const value of [...flat(fr), ...flat(en)]) expect(value.trim()).not.toBe("");
  });
});
