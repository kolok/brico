import { getTranslations } from "next-intl/server";
import { PageHeader } from "@/components/common/page-header";
import {
  LibraryEmpty,
  LibraryGrid,
  LibraryHeaderActions,
  libraryCardInclude,
} from "@/components/libraries/library-views";
import { prisma } from "@/lib/db";

export default async function AdminLibrariesPage() {
  const t = await getTranslations("admin");
  const libraries = await prisma.auditLibrary.findMany({
    where: { organizationId: null },
    include: libraryCardInclude,
    orderBy: { name: "asc" },
  });
  return (
    <>
      <PageHeader
        title={t("librariesTitle")}
        description={t("librariesText")}
        actions={<LibraryHeaderActions basePath="/admin/libraries" />}
      />
      {libraries.length === 0 ? (
        <LibraryEmpty canManage basePath="/admin/libraries" />
      ) : (
        <LibraryGrid libraries={libraries} hrefFor={(l) => `/admin/libraries/${l.slug}`} />
      )}
    </>
  );
}
