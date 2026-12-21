import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { Globe, Library, Plus, Upload } from "lucide-react";
import { Badge } from "@/components/ui/badge";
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
import { PageHeader, type Crumb } from "@/components/common/page-header";
import { Markdown } from "@/components/common/markdown";
import { prisma } from "@/lib/db";
import { naturalSortBy } from "@/lib/natural-sort";
import { CriteriaManager } from "./criteria-manager";
import { LibraryActions } from "./library-actions";

type LibraryCard = {
  id: string;
  name: string;
  slug: string;
  description: string;
  organizationId: string | null;
  tags: { name: string }[];
  _count: { criteria: number; audits: number };
};

export async function LibraryGrid({
  libraries,
  hrefFor,
}: {
  libraries: LibraryCard[];
  hrefFor: (l: LibraryCard) => string;
}) {
  const t = await getTranslations("libraries");
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {libraries.map((l) => (
        <Link key={l.id} href={hrefFor(l)} className="group">
          <Card className="group-hover:border-primary/40 group-hover:bg-accent/30 h-full transition-colors">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                {l.organizationId === null ? (
                  <Globe className="text-muted-foreground size-4" />
                ) : (
                  <Library className="text-muted-foreground size-4" />
                )}
                <span className="truncate">{l.name}</span>
              </CardTitle>
              <CardDescription className="line-clamp-2 min-h-10">
                {l.description || t("noDescription")}
              </CardDescription>
            </CardHeader>
            <CardContent className="mt-auto flex flex-wrap gap-1.5">
              <Badge variant="secondary">{t("criteriaCount", { count: l._count.criteria })}</Badge>
              <Badge variant="outline">{t("auditsCount", { count: l._count.audits })}</Badge>
              {l.tags.slice(0, 3).map((tag) => (
                <Badge key={tag.name} variant="outline">
                  {tag.name}
                </Badge>
              ))}
            </CardContent>
          </Card>
        </Link>
      ))}
    </div>
  );
}

export const libraryCardInclude = {
  tags: { select: { name: true } },
  _count: { select: { criteria: true, audits: true } },
} as const;

export async function LibraryEmpty({
  canManage,
  basePath,
}: {
  canManage: boolean;
  basePath: string;
}) {
  const t = await getTranslations("libraries");
  return (
    <Empty className="border">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <Library />
        </EmptyMedia>
        <EmptyTitle>{t("emptyTitle")}</EmptyTitle>
        <EmptyDescription>{t("emptyText")}</EmptyDescription>
      </EmptyHeader>
      {canManage && (
        <EmptyContent className="flex-row justify-center">
          <Link href={`${basePath}/import`} className={buttonVariants()}>
            <Upload /> {t("import")}
          </Link>
          <Link href={`${basePath}/new`} className={buttonVariants({ variant: "outline" })}>
            <Plus /> {t("new")}
          </Link>
        </EmptyContent>
      )}
    </Empty>
  );
}

export async function LibraryHeaderActions({ basePath }: { basePath: string }) {
  const t = await getTranslations("libraries");
  return (
    <>
      <Link href={`${basePath}/import`} className={buttonVariants({ variant: "outline" })}>
        <Upload /> {t("import")}
      </Link>
      <Link href={`${basePath}/new`} className={buttonVariants()}>
        <Plus /> {t("new")}
      </Link>
    </>
  );
}

/** Library detail with its criteria. `editable` enables metadata + criteria edition. */
export async function LibraryDetail({
  libraryId,
  scope,
  editable,
  breadcrumbs,
  importHref,
}: {
  libraryId: string;
  scope: "org" | "global";
  editable: boolean;
  breadcrumbs: Crumb[];
  importHref: string;
}) {
  const t = await getTranslations("libraries");
  const library = await prisma.auditLibrary.findUniqueOrThrow({
    where: { id: libraryId },
    include: {
      tags: { select: { name: true } },
      criteria: { include: { tags: { select: { name: true } } } },
      _count: { select: { audits: true } },
    },
  });
  const criteria = naturalSortBy(library.criteria, (c) => c.publicId).map((c) => ({
    id: c.id,
    publicId: c.publicId,
    name: c.name,
    description: c.description,
    tags: c.tags.map((tg) => tg.name),
  }));
  return (
    <>
      <PageHeader
        title={library.name}
        breadcrumbs={breadcrumbs}
        description={
          <span className="flex flex-wrap items-center gap-1.5">
            {library.organizationId === null && (
              <Badge variant="outline">
                <Globe className="size-3" /> {t("global")}
              </Badge>
            )}
            <Badge variant="secondary">{t("criteriaCount", { count: criteria.length })}</Badge>
            <Badge variant="outline">{t("auditsCount", { count: library._count.audits })}</Badge>
            {library.tags.map((tag) => (
              <Badge key={tag.name} variant="outline">
                {tag.name}
              </Badge>
            ))}
          </span>
        }
        actions={
          <LibraryActions
            scope={scope}
            editable={editable}
            importHref={importHref}
            library={{
              id: library.id,
              name: library.name,
              description: library.description,
              tags: library.tags.map((tg) => tg.name),
            }}
          />
        }
      />
      {library.description && (
        <div className="bg-card mb-6 rounded-xl border p-4">
          <Markdown>{library.description}</Markdown>
        </div>
      )}
      <CriteriaManager libraryId={library.id} criteria={criteria} editable={editable} />
    </>
  );
}
