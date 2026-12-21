import { getTranslations } from "next-intl/server";
import { LibraryDetail } from "@/components/libraries/library-views";
import { getGlobalLibrary, or404 } from "@/server/data/scoped";

export default async function AdminLibraryPage({ params }: PageProps<"/admin/libraries/[slug]">) {
  const { slug } = await params;
  const library = await or404(getGlobalLibrary(slug));
  const t = await getTranslations("admin");
  return (
    <LibraryDetail
      libraryId={library.id}
      scope="global"
      editable
      importHref={`/admin/libraries/import?into=${library.slug}`}
      breadcrumbs={[
        { label: t("librariesTitle"), href: "/admin/libraries" },
        { label: library.name },
      ]}
    />
  );
}
