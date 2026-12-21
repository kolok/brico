import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { Archive } from "lucide-react";
import { PageHeader } from "@/components/common/page-header";
import { AuditKpiPanel } from "@/components/audit/kpi";
import { AuditActions } from "@/components/audit/audit-actions";
import { CriteriaTable } from "@/components/audit/criteria-table";
import { prisma } from "@/lib/db";
import { requirePagePermission } from "@/lib/session";
import { can } from "@/lib/permissions";
import { naturalSortBy } from "@/lib/natural-sort";
import { computeKpis, countsFromStatuses } from "@/lib/kpi";
import { getAuditForOrg, getProjectForOrg, or404 } from "@/server/data/scoped";

export default async function AuditPage({
  params,
}: PageProps<"/projects/[slug]/audits/[auditId]">) {
  const ctx = await requirePagePermission("audit:view");
  const { slug, auditId } = await params;
  const project = await or404(getProjectForOrg(ctx.organization.id, slug));
  const audit = await or404(getAuditForOrg(ctx.organization.id, auditId));
  if (audit.projectId !== project.id) notFound();
  const t = await getTranslations();

  const items = await prisma.projectAuditCriterion.findMany({
    where: { auditId: audit.id },
    include: {
      criterion: { include: { tags: { select: { name: true } } } },
      _count: { select: { comments: true } },
    },
  });
  const rows = naturalSortBy(items, (i) => i.criterion.publicId).map((i) => ({
    id: i.id,
    publicId: i.criterion.publicId,
    name: i.criterion.name,
    status: i.status,
    tags: i.criterion.tags.map((tg) => tg.name),
    comments: i._count.comments,
  }));
  const kpis = computeKpis(countsFromStatuses(items.map((i) => i.status)));
  const archived = audit.status === "ARCHIVED";

  return (
    <>
      <PageHeader
        title={audit.library.name}
        description={audit.library.description || undefined}
        breadcrumbs={[
          { label: t("projects.title"), href: "/projects" },
          { label: project.name, href: `/projects/${project.slug}` },
          { label: audit.library.name },
        ]}
        actions={
          <AuditActions
            variant="outline"
            audit={{ id: audit.id, name: audit.library.name, status: audit.status }}
            canUpdate={can(ctx.role, "audit:update")}
            canDelete={can(ctx.role, "audit:delete")}
          />
        }
      />
      {archived && (
        <div className="text-muted-foreground mb-4 flex items-center gap-2 rounded-lg border border-dashed px-3 py-2 text-sm">
          <Archive className="size-4" /> {t("audits.archivedNotice")}
        </div>
      )}
      <AuditKpiPanel kpis={kpis} />
      <h2 className="mt-8 mb-3 text-lg font-semibold">{t("criteria.title")}</h2>
      <CriteriaTable
        rows={rows}
        basePath={`/projects/${project.slug}/audits/${audit.id}`}
        canUpdate={can(ctx.role, "criterion:update") && !archived}
      />
    </>
  );
}
