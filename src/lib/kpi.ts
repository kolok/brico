/**
 * Audit KPIs (ported from the Django `ProjectAudit` model):
 * - completion: share of criteria that are no longer NOT_HANDLED_YET
 * - compliance: COMPLIANT / PARTIALLY_COMPLIANT among applicable criteria
 */
import type { CriterionStatus } from "@/generated/prisma/enums";

export const CRITERION_STATUSES: readonly CriterionStatus[] = [
  "NOT_HANDLED_YET",
  "NOT_COMPLIANT",
  "PARTIALLY_COMPLIANT",
  "COMPLIANT",
  "NOT_APPLICABLE",
];

export type StatusCounts = Record<CriterionStatus, number> & { ALL: number };

export function emptyCounts(): StatusCounts {
  return {
    NOT_HANDLED_YET: 0,
    NOT_COMPLIANT: 0,
    PARTIALLY_COMPLIANT: 0,
    COMPLIANT: 0,
    NOT_APPLICABLE: 0,
    ALL: 0,
  };
}

/** Build counts from a Prisma `groupBy({ by: ["status"], _count: true })` result. */
export function countsFromGroups(
  groups: ReadonlyArray<{ status: CriterionStatus; _count: number | { _all: number } }>,
): StatusCounts {
  const counts = emptyCounts();
  for (const g of groups) {
    const n = typeof g._count === "number" ? g._count : g._count._all;
    counts[g.status] += n;
    counts.ALL += n;
  }
  return counts;
}

export function countsFromStatuses(statuses: Iterable<CriterionStatus>): StatusCounts {
  const counts = emptyCounts();
  for (const s of statuses) {
    counts[s] += 1;
    counts.ALL += 1;
  }
  return counts;
}

const round2 = (n: number) => Math.round(n * 100) / 100;

export function completionPercentage(c: StatusCounts): number {
  if (c.ALL === 0) return 0;
  return round2(((c.ALL - c.NOT_HANDLED_YET) / c.ALL) * 100);
}

export type Compliance = { compliant: number; partiallyCompliant: number };

export function compliancePercentage(c: StatusCounts): Compliance {
  const applicable = c.ALL - c.NOT_APPLICABLE;
  if (applicable === 0) return { compliant: 0, partiallyCompliant: 0 };
  return {
    compliant: round2((c.COMPLIANT / applicable) * 100),
    partiallyCompliant: round2((c.PARTIALLY_COMPLIANT / applicable) * 100),
  };
}

export type AuditKpis = {
  counts: StatusCounts;
  completion: number;
  compliance: Compliance;
};

export function computeKpis(counts: StatusCounts): AuditKpis {
  return {
    counts,
    completion: completionPercentage(counts),
    compliance: compliancePercentage(counts),
  };
}
