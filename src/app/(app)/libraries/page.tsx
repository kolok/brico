import { getTranslations } from "next-intl/server";
import { PageHeader } from "@/components/common/page-header";
import {
  LibraryEmpty,
  LibraryGrid,
  LibraryHeaderActions,
  libraryCardInclude,
} from "@/components/libraries/library-views";
import { prisma } from "@/lib/db";
import { requirePagePermission } from "@/lib/session";
import { can } from "@/lib/permissions";

export async function generateMetadata() {
  const t = await getTranslations("nav");
  return { title: t("libraries") };
}

export default async function LibrariesPage() {
  const ctx = await requirePagePermission("library:view");
  const t = await getTranslations("libraries");
  const canManage = can(ctx.role, "library:manage");
  const [own, global] = await Promise.all([
    prisma.auditLibrary.findMany({
      where: { organizationId: ctx.organization.id },
      include: libraryCardInclude,
      orderBy: { name: "asc" },
    }),
    prisma.auditLibrary.findMany({
      where: { organizationId: null },
      include: libraryCardInclude,
      orderBy: { name: "asc" },
    }),
  ]);
  return (
    <>
      <PageHeader
        title={t("title")}
        description={t("subtitle")}
        actions={canManage && <LibraryHeaderActions basePath="/libraries" />}
      />
      <section className="space-y-3">
        <h2 className="text-lg font-semibold">
          {t("orgLibraries", { org: ctx.organization.name })}
        </h2>
        {own.length === 0 ? (
          <LibraryEmpty canManage={canManage} basePath="/libraries" />
        ) : (
          <LibraryGrid libraries={own} hrefFor={(l) => `/libraries/${l.slug}`} />
        )}
      </section>
      {global.length > 0 && (
        <section className="mt-10 space-y-3">
          <h2 className="text-lg font-semibold">{t("globalLibraries")}</h2>
          <p className="text-muted-foreground text-sm">{t("globalText")}</p>
          <LibraryGrid libraries={global} hrefFor={(l) => `/libraries/global/${l.slug}`} />
        </section>
      )}
    </>
  );
}
