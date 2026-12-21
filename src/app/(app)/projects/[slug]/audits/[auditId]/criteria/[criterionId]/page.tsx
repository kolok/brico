import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PageHeader } from "@/components/common/page-header";
import { Markdown } from "@/components/common/markdown";
import { StatusSelect } from "@/components/audit/status-select";
import { Comments } from "@/components/criteria/comments";
import { Assistant } from "@/components/criteria/assistant";
import { prisma } from "@/lib/db";
import { requirePagePermission } from "@/lib/session";
import { can } from "@/lib/permissions";
import { naturalSortBy } from "@/lib/natural-sort";
import { listUsableProviders } from "@/lib/ai/providers";
import { getAuditCriterionForOrg, or404 } from "@/server/data/scoped";
import { cn } from "@/lib/utils";

export default async function CriterionPage({
  params,
}: PageProps<"/projects/[slug]/audits/[auditId]/criteria/[criterionId]">) {
  const ctx = await requirePagePermission("audit:view");
  const { slug, auditId, criterionId } = await params;
  const item = await or404(getAuditCriterionForOrg(ctx.organization.id, criterionId));
  if (item.audit.id !== auditId || item.audit.project.slug !== slug) notFound();
  const t = await getTranslations();
  const canUseAi = can(ctx.role, "ai:use");

  const [siblings, comments, providers, sessions] = await Promise.all([
    prisma.projectAuditCriterion.findMany({
      where: { auditId: item.auditId },
      select: { id: true, criterion: { select: { publicId: true } } },
    }),
    prisma.comment.findMany({
      where: { auditCriterionId: item.id },
      include: { user: { select: { id: true, name: true, email: true, image: true } } },
      orderBy: { createdAt: "asc" },
    }),
    canUseAi ? listUsableProviders(ctx.organization.id) : Promise.resolve([]),
    canUseAi
      ? prisma.aiSession.findMany({
          where: { auditCriterionId: item.id },
          include: { messages: { orderBy: { createdAt: "asc" } } },
          orderBy: { updatedAt: "desc" },
          take: 30,
        })
      : Promise.resolve([]),
  ]);

  const ordered = naturalSortBy(siblings, (s) => s.criterion.publicId);
  const index = ordered.findIndex((s) => s.id === item.id);
  const prev = ordered[index - 1];
  const next = ordered[index + 1];
  const base = `/projects/${slug}/audits/${auditId}`;
  const archived = item.audit.status === "ARCHIVED";

  const nav = (target: typeof prev, label: string, icon: React.ReactNode, end?: boolean) =>
    target ? (
      <Link
        href={`${base}/criteria/${target.id}`}
        className={buttonVariants({ variant: "outline", size: "sm" })}
        aria-label={label}
      >
        {!end && icon}
        <span className="font-mono text-xs">{target.criterion.publicId}</span>
        {end && icon}
      </Link>
    ) : (
      <span
        className={cn(
          buttonVariants({ variant: "outline", size: "sm" }),
          "pointer-events-none opacity-40",
        )}
        aria-hidden
      >
        {icon}
      </span>
    );

  return (
    <>
      <PageHeader
        title={
          <span className="flex flex-col gap-1">
            <span className="text-muted-foreground font-mono text-sm font-normal">
              {item.criterion.publicId}
            </span>
            {item.criterion.name}
          </span>
        }
        breadcrumbs={[
          { label: t("projects.title"), href: "/projects" },
          { label: item.audit.project.name, href: `/projects/${slug}` },
          { label: item.audit.library.name, href: base },
          { label: item.criterion.publicId },
        ]}
        actions={
          <div className="flex items-center gap-2">
            {nav(prev, t("criteria.previous"), <ChevronLeft />)}
            <span className="text-muted-foreground text-xs tabular-nums">
              {index + 1}/{ordered.length}
            </span>
            {nav(next, t("criteria.next"), <ChevronRight />, true)}
          </div>
        }
      />

      <div className="grid gap-6 lg:grid-cols-5">
        <section className="space-y-4 lg:col-span-2">
          <div className="bg-card space-y-3 rounded-xl border p-4">
            <div className="text-muted-foreground text-xs font-medium">{t("status.label")}</div>
            <StatusSelect
              auditCriterionId={item.id}
              status={item.status}
              disabled={!can(ctx.role, "criterion:update") || archived}
              className="w-full"
            />
            {item.criterion.tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {item.criterion.tags.map((tag) => (
                  <Badge key={tag.id} variant="outline">
                    {tag.name}
                  </Badge>
                ))}
              </div>
            )}
          </div>
          <div className="bg-card rounded-xl border p-4">
            <h2 className="text-muted-foreground mb-2 text-sm font-medium">
              {t("criteria.description")}
            </h2>
            {item.criterion.description ? (
              <Markdown>{item.criterion.description}</Markdown>
            ) : (
              <p className="text-muted-foreground text-sm">{t("criteria.noDescription")}</p>
            )}
          </div>
        </section>

        <section className="lg:col-span-3">
          <Tabs defaultValue="comments">
            <TabsList className="w-full sm:w-auto">
              <TabsTrigger value="comments">
                {t("comments.title")}{" "}
                <Badge variant="secondary" className="ml-1">
                  {comments.length}
                </Badge>
              </TabsTrigger>
              {canUseAi && <TabsTrigger value="assistant">{t("ai.title")}</TabsTrigger>}
            </TabsList>
            <TabsContent value="comments" className="mt-4">
              <Comments
                auditCriterionId={item.id}
                currentUserId={ctx.user.id}
                canCreate={can(ctx.role, "comment:create")}
                canModerate={can(ctx.role, "comment:moderate")}
                comments={comments.map((c) => ({
                  id: c.id,
                  body: c.body,
                  createdAt: c.createdAt.toISOString(),
                  updatedAt: c.updatedAt.toISOString(),
                  author: c.user,
                }))}
              />
            </TabsContent>
            {canUseAi && (
              <TabsContent value="assistant" className="mt-4">
                <Assistant
                  auditCriterionId={item.id}
                  canConfigure={can(ctx.role, "aiProvider:manage")}
                  providers={providers}
                  sessions={sessions.map((s) => ({
                    id: s.id,
                    title: s.title,
                    updatedAt: s.updatedAt.toISOString(),
                    providerId: s.aiProviderId,
                    model: s.model,
                    messages: s.messages.map((m) => ({
                      id: m.id,
                      role: m.role,
                      content: m.content,
                    })),
                  }))}
                />
              </TabsContent>
            )}
          </Tabs>
        </section>
      </div>
    </>
  );
}
