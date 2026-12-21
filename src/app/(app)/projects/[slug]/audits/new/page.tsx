import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { Library } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { PageHeader } from "@/components/common/page-header";
import { NewAuditForm } from "@/components/audit/new-audit-form";
import { prisma } from "@/lib/db";
import { requirePagePermission } from "@/lib/session";
import { can } from "@/lib/permissions";
import { getProjectForOrg, or404, usableLibrariesWhere } from "@/server/data/scoped";

export default async function NewAuditPage({ params }: PageProps<"/projects/[slug]/audits/new">) {
  const ctx = await requirePagePermission("audit:create");
  const { slug } = await params;
  const project = await or404(getProjectForOrg(ctx.organization.id, slug));
  const t = await getTranslations();
  const libraries = await prisma.auditLibrary.findMany({
    where: usableLibrariesWhere(ctx.organization.id),
    include: {
      _count: { select: { criteria: true } },
      audits: { where: { projectId: project.id, status: "ACTIVE" }, select: { id: true } },
    },
    orderBy: [{ organizationId: { sort: "asc", nulls: "last" } }, { name: "asc" }],
  });

  return (
    <>
      <PageHeader
        title={t("audits.new")}
        description={t("audits.newDescription")}
        breadcrumbs={[
          { label: t("projects.title"), href: "/projects" },
          { label: project.name, href: `/projects/${project.slug}` },
          { label: t("audits.new") },
        ]}
      />
      {libraries.length === 0 ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <Library />
            </EmptyMedia>
            <EmptyTitle>{t("libraries.emptyTitle")}</EmptyTitle>
            <EmptyDescription>{t("libraries.emptyText")}</EmptyDescription>
          </EmptyHeader>
          {can(ctx.role, "library:import") && (
            <EmptyContent>
              <Link href="/libraries/import" className={buttonVariants()}>
                {t("libraries.import")}
              </Link>
            </EmptyContent>
          )}
        </Empty>
      ) : (
        <NewAuditForm
          projectId={project.id}
          projectSlug={project.slug}
          libraries={libraries.map((l) => ({
            id: l.id,
            name: l.name,
            description: l.description,
            criteriaCount: l._count.criteria,
            isGlobal: l.organizationId === null,
            alreadyActive: l.audits.length > 0,
          }))}
        />
      )}
    </>
  );
}
