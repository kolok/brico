import { getTranslations } from "next-intl/server";
import { PageHeader } from "@/components/common/page-header";
import { ImportWizard } from "@/components/libraries/import-wizard";
import { prisma } from "@/lib/db";
import { requirePagePermission } from "@/lib/session";

export default async function ImportLibraryPage({ searchParams }: PageProps<"/libraries/import">) {
  const ctx = await requirePagePermission("library:import");
  const t = await getTranslations();
  const into = (await searchParams).into;
  const libraries = await prisma.auditLibrary.findMany({
    where: { organizationId: ctx.organization.id },
    select: { id: true, name: true, slug: true },
    orderBy: { name: "asc" },
  });
  const initial = libraries.find((l) => l.slug === into);
  return (
    <>
      <PageHeader
        title={t("import.title")}
        description={t("import.subtitle")}
        breadcrumbs={[
          { label: t("libraries.title"), href: "/libraries" },
          { label: t("import.title") },
        ]}
      />
      <ImportWizard
        scope="org"
        libraries={libraries}
        basePath="/libraries"
        initialLibraryId={initial?.id}
      />
    </>
  );
}
