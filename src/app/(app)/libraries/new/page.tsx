import { getTranslations } from "next-intl/server";
import { PageHeader } from "@/components/common/page-header";
import { LibraryForm } from "@/components/libraries/library-form";
import { requirePagePermission } from "@/lib/session";

export default async function NewLibraryPage() {
  await requirePagePermission("library:manage");
  const t = await getTranslations("libraries");
  return (
    <>
      <PageHeader
        title={t("new")}
        breadcrumbs={[{ label: t("title"), href: "/libraries" }, { label: t("new") }]}
      />
      <LibraryForm scope="org" cancelHref="/libraries" />
    </>
  );
}
