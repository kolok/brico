import { getTranslations } from "next-intl/server";
import { PageHeader } from "@/components/common/page-header";
import { AIProvidersManager } from "@/components/settings/ai-providers";
import { prisma } from "@/lib/db";
import { requirePagePermission } from "@/lib/session";
import { toProviderDTO } from "@/lib/ai/providers";

export async function generateMetadata() {
  const t = await getTranslations("nav");
  return { title: t("aiProviders") };
}

export default async function AIProvidersPage() {
  const ctx = await requirePagePermission("aiProvider:view");
  const t = await getTranslations("aiProviders");
  const providers = await prisma.aIProvider.findMany({
    where: { organizationId: ctx.organization.id },
    orderBy: [{ isDefault: "desc" }, { name: "asc" }],
  });
  return (
    <>
      <PageHeader title={t("title")} description={t("subtitle")} />
      <AIProvidersManager providers={providers.map(toProviderDTO)} />
    </>
  );
}
