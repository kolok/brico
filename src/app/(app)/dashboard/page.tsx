import Link from "next/link";
import { getFormatter, getTranslations } from "next-intl/server";
import { Activity, CheckCircle2, FolderKanban, Gauge, Plus } from "lucide-react";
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
import { CompactKpi, formatPercent } from "@/components/audit/kpi";
import { prisma } from "@/lib/db";
import { requireOrgContext } from "@/lib/session";
import { can } from "@/lib/permissions";
import { kpisForAudits } from "@/server/data/kpis";

export async function generateMetadata() {
  const t = await getTranslations("nav");
  return { title: t("dashboard") };
}

export default async function DashboardPage() {
  const ctx = await requireOrgContext();
  const t = await getTranslations("dashboard");
  const format = await getFormatter();
  const orgId = ctx.organization.id;

  const [projectCount, activeAudits] = await Promise.all([
    prisma.project.count({ where: { organizationId: orgId } }),
    prisma.projectAudit.findMany({
      where: { status: "ACTIVE", project: { organizationId: orgId } },
      include: { project: true, library: true },
      orderBy: { updatedAt: "desc" },
    }),
  ]);
  const kpis = await kpisForAudits(activeAudits.map((a) => a.id));

  // Most recently touched audits (by latest criterion change).
  const lastChanges = await prisma.projectAuditCriterion.groupBy({
    by: ["auditId"],
    where: { auditId: { in: activeAudits.map((a) => a.id) } },
    _max: { updatedAt: true },
  });
  const lastChange = new Map(lastChanges.map((g) => [g.auditId, g._max.updatedAt]));
  const recent = [...activeAudits]
    .sort((a, b) => (lastChange.get(b.id)?.getTime() ?? 0) - (lastChange.get(a.id)?.getTime() ?? 0))
    .slice(0, 6);

  const all = [...kpis.values()];
  const avg = (f: (k: (typeof all)[number]) => number) =>
    all.length ? all.reduce((s, k) => s + f(k), 0) / all.length : 0;
  const avgCompletion = Math.round(avg((k) => k.completion) * 10) / 10;
  const avgCompliance = Math.round(avg((k) => k.compliance.compliant) * 10) / 10;
  const nonCompliant = all.reduce((s, k) => s + k.counts.NOT_COMPLIANT, 0);

  const stats = [
    { label: t("projects"), value: String(projectCount), icon: FolderKanban },
    { label: t("activeAudits"), value: String(activeAudits.length), icon: Activity },
    { label: t("avgCompletion"), value: formatPercent(avgCompletion), icon: Gauge },
    {
      label: t("avgCompliance"),
      value: formatPercent(avgCompliance),
      icon: CheckCircle2,
      hint: t("nonCompliantCount", { count: nonCompliant }),
    },
  ];

  return (
    <>
      <PageHeader
        title={t("greeting", { name: ctx.user.name?.split(" ")[0] ?? "" })}
        description={t("subtitle", { org: ctx.organization.name })}
        actions={
          can(ctx.role, "project:create") && (
            <Link href="/projects/new" className={buttonVariants()}>
              <Plus /> {t("newProject")}
            </Link>
          )
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map((s) => (
          <Card key={s.label} size="sm">
            <CardHeader>
              <CardDescription className="flex items-center gap-2">
                <s.icon className="size-4" /> {s.label}
              </CardDescription>
              <CardTitle className="text-2xl tabular-nums">{s.value}</CardTitle>
              {s.hint && <p className="text-muted-foreground text-xs">{s.hint}</p>}
            </CardHeader>
          </Card>
        ))}
      </div>

      <section className="mt-8">
        <h2 className="mb-3 text-lg font-semibold">{t("recentAudits")}</h2>
        {recent.length === 0 ? (
          <Empty className="border">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <Gauge />
              </EmptyMedia>
              <EmptyTitle>{t("noAuditsTitle")}</EmptyTitle>
              <EmptyDescription>
                {projectCount === 0 ? t("noProjectsText") : t("noAuditsText")}
              </EmptyDescription>
            </EmptyHeader>
            {can(ctx.role, "project:create") && (
              <EmptyContent>
                <Link
                  href={projectCount === 0 ? "/projects/new" : "/projects"}
                  className={buttonVariants()}
                >
                  {projectCount === 0 ? t("createFirstProject") : t("goToProjects")}
                </Link>
              </EmptyContent>
            )}
          </Empty>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {recent.map((a) => {
              const k = kpis.get(a.id)!;
              const changed = lastChange.get(a.id);
              return (
                <Link
                  key={a.id}
                  href={`/projects/${a.project.slug}/audits/${a.id}`}
                  className="group"
                >
                  <Card className="group-hover:border-primary/40 group-hover:bg-accent/30 h-full transition-colors">
                    <CardHeader>
                      <CardDescription className="truncate">{a.project.name}</CardDescription>
                      <CardTitle className="truncate">{a.library.name}</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2">
                      <CompactKpi kpis={k} />
                      {changed && (
                        <p className="text-muted-foreground text-xs">
                          {t("updated", { when: format.relativeTime(changed) })}
                        </p>
                      )}
                    </CardContent>
                  </Card>
                </Link>
              );
            })}
          </div>
        )}
      </section>
    </>
  );
}
