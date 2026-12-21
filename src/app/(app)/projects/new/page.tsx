import { getTranslations } from "next-intl/server";
import { PageHeader } from "@/components/common/page-header";
import { ProjectForm } from "@/components/projects/project-form";
import { requirePagePermission } from "@/lib/session";

export async function generateMetadata() {
  const t = await getTranslations("projects");
  return { title: t("new") };
}

export default async function NewProjectPage() {
  await requirePagePermission("project:create");
  const t = await getTranslations("projects");
  return (
    <>
      <PageHeader
        title={t("new")}
        breadcrumbs={[{ label: t("title"), href: "/projects" }, { label: t("new") }]}
      />
      <ProjectForm cancelHref="/projects" />
    </>
  );
}
