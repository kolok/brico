import { getTranslations } from "next-intl/server";
import { PageHeader } from "@/components/common/page-header";
import { ImportWizard } from "@/components/libraries/import-wizard";
import { prisma } from "@/lib/db";

export default async function AdminImportPage({
  searchParams,
}: PageProps<"/admin/libraries/import">) {
  const t = await getTranslations();
  const into = (await searchParams).into;
  const libraries = await prisma.auditLibrary.findMany({
    where: { organizationId: null },
    select: { id: true, name: true, slug: true },
    orderBy: { name: "asc" },
  });
  const initial = libraries.find((l) => l.slug === into);
  return (
    <>
      <PageHeader
        title={t("import.titleGlobal")}
        description={t("import.subtitleGlobal")}
        breadcrumbs={[
          { label: t("admin.librariesTitle"), href: "/admin/libraries" },
          { label: t("import.title") },
        ]}
      />
      <ImportWizard
        scope="global"
        libraries={libraries}
        basePath="/admin/libraries"
        initialLibraryId={initial?.id}
      />
    </>
  );
}
