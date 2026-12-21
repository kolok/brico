import { getTranslations } from "next-intl/server";
import { PageHeader } from "@/components/common/page-header";
import { OrganizationForm } from "@/components/org/organization-form";
import { OrganizationPreferences } from "@/components/settings/organization-danger-zone";
import { requireOrgContext } from "@/lib/session";
import { can } from "@/lib/permissions";
import { updateOrganizationAction } from "@/server/actions/organizations";

export async function generateMetadata() {
  const t = await getTranslations("nav");
  return { title: t("organization") };
}

export default async function OrganizationSettingsPage() {
  const ctx = await requireOrgContext();
  const t = await getTranslations("organization");
  const canUpdate = can(ctx.role, "org:update");
  const membership = ctx.organizations.find((o) => o.id === ctx.organization.id)!;
  return (
    <>
      <PageHeader title={t("title")} description={t("subtitle")} />
      <div className="grid gap-8 lg:grid-cols-2">
        <section className="bg-card rounded-xl border p-4 sm:p-6">
          <OrganizationForm
            key={ctx.organization.id}
            action={updateOrganizationAction}
            initial={ctx.organization}
            submitLabel={t("save")}
            successMessage={t("saved")}
            disabled={!canUpdate}
          />
        </section>
        <OrganizationPreferences
          isDefault={membership.isDefault}
          canDelete={can(ctx.role, "org:delete")}
          name={ctx.organization.name}
        />
      </div>
    </>
  );
}
