import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { AuthShell } from "@/components/auth/auth-card";
import { OrganizationForm } from "@/components/org/organization-form";
import { getOrgContext, requireUser } from "@/lib/session";
import { createOrganizationAction } from "@/server/actions/organizations";

export async function generateMetadata() {
  const t = await getTranslations("onboarding");
  return { title: t("title") };
}

export default async function OnboardingPage() {
  await requireUser();
  const ctx = await getOrgContext();
  const t = await getTranslations("onboarding");
  return (
    <AuthShell
      title={ctx ? t("titleAnother") : t("title")}
      description={t("description")}
      footer={
        ctx ? (
          <Link href="/dashboard" className="text-foreground font-medium hover:underline">
            {t("backToApp")}
          </Link>
        ) : (
          t("invitedHint")
        )
      }
    >
      <OrganizationForm action={createOrganizationAction} submitLabel={t("create")} />
    </AuthShell>
  );
}
