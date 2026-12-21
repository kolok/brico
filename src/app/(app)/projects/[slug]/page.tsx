import Link from "next/link";
import { getFormatter, getTranslations } from "next-intl/server";
import { ClipboardCheck, Plus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
  CardAction,
} from "@/components/ui/card";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PageHeader } from "@/components/common/page-header";
import { Markdown } from "@/components/common/markdown";
import { CompactKpi } from "@/components/audit/kpi";
import { AuditActions } from "@/components/audit/audit-actions";
import { ProjectActions } from "@/components/projects/project-actions";
import { ResourceList } from "@/components/projects/resource-list";
import { prisma } from "@/lib/db";
import { requirePagePermission } from "@/lib/session";
import { can } from "@/lib/permissions";
import { getProjectForOrg, or404 } from "@/server/data/scoped";
import { kpisForAudits } from "@/server/data/kpis";

export async function generateMetadata({ params }: PageProps<"/projects/[slug]">) {
  return { title: (await params).slug };
}

export default async function ProjectPage({ params, searchParams }: PageProps<"/projects/[slug]">) {
  const ctx = await requirePagePermission("project:view");
  const { slug } = await params;
  const tab = (await searchParams).tab === "resources" ? "resources" : "audits";
  const project = await or404(getProjectForOrg(ctx.organization.id, slug));
  const t = await getTranslations();
  const format = await getFormatter();

  const [audits, resources] = await Promise.all([
    prisma.projectAudit.findMany({
      where: { projectId: project.id },
      include: { library: true },
      orderBy: [{ status: "asc" }, { createdAt: "desc" }],
    }),
    prisma.resource.findMany({ where: { projectId: project.id }, orderBy: { name: "asc" } }),
  ]);
  const kpis = await kpisForAudits(audits.map((a) => a.id));
  const canCreateAudit = can(ctx.role, "audit:create");

  return (
    <>
      <PageHeader
        title={project.name}
        breadcrumbs={[{ label: t("projects.title"), href: "/projects" }, { label: project.name }]}
        actions={
          <>
            {canCreateAudit && (
              <Link href={`/projects/${project.slug}/audits/new`} className={buttonVariants()}>
                <Plus /> {t("audits.new")}
              </Link>
            )}
            <ProjectActions
              project={project}
              canUpdate={can(ctx.role, "project:update")}
              canDelete={can(ctx.role, "project:delete")}
            />
          </>
        }
      />
      {project.description && (
        <div className="bg-card mb-6 rounded-xl border p-4">
          <Markdown>{project.description}</Markdown>
        </div>
      )}

      <Tabs defaultValue={tab}>
        <TabsList>
          <TabsTrigger value="audits">
            {t("projects.tabAudits")}{" "}
            <Badge variant="secondary" className="ml-1">
              {audits.length}
            </Badge>
          </TabsTrigger>
          <TabsTrigger value="resources">
            {t("projects.tabResources")}{" "}
            <Badge variant="secondary" className="ml-1">
              {resources.length}
            </Badge>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="audits" className="mt-4">
          {audits.length === 0 ? (
            <Empty className="border">
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <ClipboardCheck />
                </EmptyMedia>
                <EmptyTitle>{t("audits.emptyTitle")}</EmptyTitle>
                <EmptyDescription>{t("audits.emptyText")}</EmptyDescription>
              </EmptyHeader>
              {canCreateAudit && (
                <EmptyContent>
                  <Link href={`/projects/${project.slug}/audits/new`} className={buttonVariants()}>
                    <Plus /> {t("audits.new")}
                  </Link>
                </EmptyContent>
              )}
            </Empty>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {audits.map((a) => (
                <Card key={a.id} className={a.status === "ARCHIVED" ? "opacity-70" : undefined}>
                  <CardHeader>
                    <CardTitle className="truncate">
                      <Link
                        href={`/projects/${project.slug}/audits/${a.id}`}
                        className="hover:underline"
                      >
                        {a.library.name}
                      </Link>
                    </CardTitle>
                    <CardDescription className="flex flex-wrap items-center gap-2">
                      {a.status === "ARCHIVED" && (
                        <Badge variant="outline">{t("audits.statusArchived")}</Badge>
                      )}
                      <span>
                        {t("audits.startedOn", {
                          date: format.dateTime(a.createdAt, { dateStyle: "medium" }),
                        })}
                      </span>
                    </CardDescription>
                    <CardAction>
                      <AuditActions
                        audit={{ id: a.id, name: a.library.name, status: a.status }}
                        canUpdate={can(ctx.role, "audit:update")}
                        canDelete={can(ctx.role, "audit:delete")}
                      />
                    </CardAction>
                  </CardHeader>
                  <CardContent>
                    <Link href={`/projects/${project.slug}/audits/${a.id}`} className="block">
                      <CompactKpi kpis={kpis.get(a.id)!} />
                    </Link>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="resources" className="mt-4">
          <ResourceList
            projectId={project.id}
            resources={resources}
            canCreate={can(ctx.role, "resource:create")}
            canUpdate={can(ctx.role, "resource:update")}
            canDelete={can(ctx.role, "resource:delete")}
          />
        </TabsContent>
      </Tabs>
    </>
  );
}
