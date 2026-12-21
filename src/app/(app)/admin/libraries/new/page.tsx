import { getTranslations } from "next-intl/server";
import { PageHeader } from "@/components/common/page-header";
import { LibraryForm } from "@/components/libraries/library-form";

export default async function AdminNewLibraryPage() {
  const t = await getTranslations();
  return (
    <>
      <PageHeader
        title={t("libraries.newGlobal")}
        breadcrumbs={[
          { label: t("admin.librariesTitle"), href: "/admin/libraries" },
          { label: t("libraries.new") },
        ]}
      />
      <LibraryForm scope="global" cancelHref="/admin/libraries" />
    </>
  );
}
