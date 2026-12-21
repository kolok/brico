import { describe, expect, it } from "vitest";
import {
  completionPercentage,
  compliancePercentage,
  computeKpis,
  countsFromGroups,
  countsFromStatuses,
  emptyCounts,
} from "@/lib/kpi";

describe("kpi", () => {
  it("returns zeros for an empty audit", () => {
    const k = computeKpis(emptyCounts());
    expect(k.completion).toBe(0);
    expect(k.compliance).toEqual({ compliant: 0, partiallyCompliant: 0 });
  });

  it("computes completion over all criteria", () => {
    const c = countsFromStatuses(["NOT_HANDLED_YET", "COMPLIANT", "NOT_APPLICABLE"]);
    expect(completionPercentage(c)).toBe(66.67);
  });

  it("excludes non-applicable criteria from compliance", () => {
    const c = countsFromStatuses([
      "COMPLIANT",
      "PARTIALLY_COMPLIANT",
      "NOT_COMPLIANT",
      "NOT_APPLICABLE",
    ]);
    expect(compliancePercentage(c)).toEqual({ compliant: 33.33, partiallyCompliant: 33.33 });
  });

  it("returns zero compliance when nothing is applicable", () => {
    expect(compliancePercentage(countsFromStatuses(["NOT_APPLICABLE"]))).toEqual({
      compliant: 0,
      partiallyCompliant: 0,
    });
  });

  it("reads Prisma groupBy results", () => {
    const c = countsFromGroups([
      { status: "COMPLIANT", _count: 3 },
      { status: "NOT_HANDLED_YET", _count: { _all: 1 } },
    ]);
    expect(c.ALL).toBe(4);
    expect(c.COMPLIANT).toBe(3);
    expect(completionPercentage(c)).toBe(75);
  });
});
