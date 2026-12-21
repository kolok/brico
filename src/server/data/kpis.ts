import "server-only";
import { prisma } from "@/lib/db";
import { computeKpis, countsFromGroups, emptyCounts, type AuditKpis } from "@/lib/kpi";

/** KPIs for many audits in one SQL aggregation. */
export async function kpisForAudits(auditIds: string[]): Promise<Map<string, AuditKpis>> {
  const result = new Map<string, AuditKpis>();
  if (auditIds.length === 0) return result;
  const groups = await prisma.projectAuditCriterion.groupBy({
    by: ["auditId", "status"],
    where: { auditId: { in: auditIds } },
    _count: { _all: true },
  });
  for (const id of auditIds) {
    result.set(id, computeKpis(countsFromGroups(groups.filter((g) => g.auditId === id))));
  }
  return result;
}

export async function kpisForAudit(auditId: string): Promise<AuditKpis> {
  return (await kpisForAudits([auditId])).get(auditId) ?? computeKpis(emptyCounts());
}
