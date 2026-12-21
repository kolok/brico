import { getTranslations } from "next-intl/server";
import { LibraryDetail } from "@/components/libraries/library-views";
import { requirePagePermission } from "@/lib/session";
import { getGlobalLibrary, or404 } from "@/server/data/scoped";

export default async function GlobalLibraryPage({ params }: PageProps<"/libraries/global/[slug]">) {
  const ctx = await requirePagePermission("library:view");
  const { slug } = await params;
  const library = await or404(getGlobalLibrary(slug));
  const t = await getTranslations("libraries");
  return (
    <LibraryDetail
      libraryId={library.id}
      scope="global"
      editable={false}
      importHref={
        ctx.user.isSuperAdmin ? `/admin/libraries/import?into=${library.slug}` : "/libraries"
      }
      breadcrumbs={[
        { label: t("title"), href: "/libraries" },
        { label: t("global") },
        { label: library.name },
      ]}
    />
  );
}
