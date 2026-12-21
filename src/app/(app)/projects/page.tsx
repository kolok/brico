import Link from "next/link";
import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { FolderKanban, Plus } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { PageHeader } from "@/components/common/page-header";
import { SearchInput } from "@/components/common/search-input";
import { CompactKpi } from "@/components/audit/kpi";
import { prisma } from "@/lib/db";
import { requirePagePermission } from "@/lib/session";
import { can } from "@/lib/permissions";
import { kpisForAudits } from "@/server/data/kpis";

export async function generateMetadata() {
  const t = await getTranslations("nav");
  return { title: t("projects") };
}

export default async function ProjectsPage({ searchParams }: PageProps<"/projects">) {
  const ctx = await requirePagePermission("project:view");
  const t = await getTranslations("projects");
  const q = (await searchParams).q;
  const query = typeof q === "string" ? q.trim() : "";

  const projects = await prisma.project.findMany({
    where: {
      organizationId: ctx.organization.id,
      ...(query ? { name: { contains: query, mode: "insensitive" } } : {}),
    },
    include: {
      audits: { where: { status: "ACTIVE" }, select: { id: true } },
      _count: { select: { resources: true, audits: true } },
    },
    orderBy: { name: "asc" },
  });
  const kpis = await kpisForAudits(projects.flatMap((p) => p.audits.map((a) => a.id)));

  return (
    <>
      <PageHeader
        title={t("title")}
        description={t("subtitle")}
        actions={
          can(ctx.role, "project:create") && (
            <Link href="/projects/new" className={buttonVariants()}>
              <Plus /> {t("new")}
            </Link>
          )
        }
      />
      <div className="mb-4">
        <Suspense>
          <SearchInput placeholder={t("searchPlaceholder")} />
        </Suspense>
      </div>
      {projects.length === 0 ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <FolderKanban />
            </EmptyMedia>
            <EmptyTitle>{query ? t("noResults") : t("emptyTitle")}</EmptyTitle>
            <EmptyDescription>
              {query ? t("noResultsText", { query }) : t("emptyText")}
            </EmptyDescription>
          </EmptyHeader>
          {!query && can(ctx.role, "project:create") && (
            <EmptyContent>
              <Link href="/projects/new" className={buttonVariants()}>
                <Plus /> {t("new")}
              </Link>
            </EmptyContent>
          )}
        </Empty>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {projects.map((p) => (
            <Link key={p.id} href={`/projects/${p.slug}`} className="group">
              <Card className="group-hover:border-primary/40 group-hover:bg-accent/30 h-full transition-colors">
                <CardHeader>
                  <CardTitle className="truncate">{p.name}</CardTitle>
                  <CardDescription className="line-clamp-2 min-h-10">
                    {p.description || t("noDescription")}
                  </CardDescription>
                </CardHeader>
                <CardContent className="mt-auto space-y-3">
                  {p.audits.length > 0 ? (
                    <div className="space-y-2">
                      {p.audits.slice(0, 2).map((a) => (
                        <CompactKpi key={a.id} kpis={kpis.get(a.id)!} />
                      ))}
                    </div>
                  ) : (
                    <p className="text-muted-foreground text-xs">{t("noActiveAudit")}</p>
                  )}
                  <div className="text-muted-foreground flex gap-3 text-xs">
                    <span>{t("auditsCount", { count: p._count.audits })}</span>
                    <span>·</span>
                    <span>{t("resourcesCount", { count: p._count.resources })}</span>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </>
  );
}
