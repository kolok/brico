import { getTranslations } from "next-intl/server";
import { PageHeader } from "@/components/common/page-header";
import { ProjectForm } from "@/components/projects/project-form";
import { requirePagePermission } from "@/lib/session";
import { getProjectForOrg, or404 } from "@/server/data/scoped";

export default async function EditProjectPage({ params }: PageProps<"/projects/[slug]/edit">) {
  const ctx = await requirePagePermission("project:update");
  const { slug } = await params;
  const project = await or404(getProjectForOrg(ctx.organization.id, slug));
  const t = await getTranslations("projects");
  return (
    <>
      <PageHeader
        title={t("edit")}
        breadcrumbs={[
          { label: t("title"), href: "/projects" },
          { label: project.name, href: `/projects/${project.slug}` },
          { label: t("edit") },
        ]}
      />
      <ProjectForm project={project} cancelHref={`/projects/${project.slug}`} />
    </>
  );
}
