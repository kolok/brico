import { getTranslations } from "next-intl/server";
import { LibraryDetail } from "@/components/libraries/library-views";
import { requirePagePermission } from "@/lib/session";
import { can } from "@/lib/permissions";
import { getOwnLibraryForOrg, or404 } from "@/server/data/scoped";

export default async function LibraryPage({ params }: PageProps<"/libraries/[slug]">) {
  const ctx = await requirePagePermission("library:view");
  const { slug } = await params;
  const library = await or404(getOwnLibraryForOrg(ctx.organization.id, slug));
  const t = await getTranslations("libraries");
  return (
    <LibraryDetail
      libraryId={library.id}
      scope="org"
      editable={can(ctx.role, "library:manage")}
      importHref={`/libraries/import?into=${library.slug}`}
      breadcrumbs={[{ label: t("title"), href: "/libraries" }, { label: library.name }]}
    />
  );
}
