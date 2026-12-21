import { getTranslations } from "next-intl/server";
import { PageHeader } from "@/components/common/page-header";
import { Members } from "@/components/settings/members";
import { prisma } from "@/lib/db";
import { requirePagePermission } from "@/lib/session";
import { can } from "@/lib/permissions";

export async function generateMetadata() {
  const t = await getTranslations("nav");
  return { title: t("members") };
}

export default async function MembersPage() {
  const ctx = await requirePagePermission("member:view");
  const t = await getTranslations("members");
  const members = await prisma.membership.findMany({
    where: { organizationId: ctx.organization.id },
    include: { user: { select: { id: true, name: true, email: true, image: true } } },
    orderBy: [{ role: "asc" }, { user: { email: "asc" } }],
  });
  return (
    <>
      <PageHeader title={t("title")} description={t("subtitle", { count: members.length })} />
      <Members
        members={members.map((m) => ({ id: m.id, role: m.role, user: m.user }))}
        currentUserId={ctx.user.id}
        canManage={can(ctx.role, "member:manage")}
      />
    </>
  );
}
