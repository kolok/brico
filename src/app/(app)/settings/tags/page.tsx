import { getTranslations } from "next-intl/server";
import { PageHeader } from "@/components/common/page-header";
import { TagsManager } from "@/components/settings/tags";
import { prisma } from "@/lib/db";
import { requirePagePermission } from "@/lib/session";

export async function generateMetadata() {
  const t = await getTranslations("nav");
  return { title: t("tags") };
}

export default async function TagsPage() {
  const ctx = await requirePagePermission("tag:manage");
  const t = await getTranslations("tags");
  const tags = await prisma.tag.findMany({
    where: { organizationId: ctx.organization.id },
    include: { _count: { select: { criteria: true, libraries: true } } },
    orderBy: { name: "asc" },
  });
  return (
    <>
      <PageHeader title={t("title")} description={t("subtitle")} />
      <TagsManager
        tags={tags.map((tg) => ({
          id: tg.id,
          name: tg.name,
          usage: tg._count.criteria + tg._count.libraries,
        }))}
      />
    </>
  );
}
