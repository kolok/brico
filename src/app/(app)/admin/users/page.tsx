import { getTranslations } from "next-intl/server";
import { PageHeader } from "@/components/common/page-header";
import { UsersTable } from "@/components/admin/users-table";
import { prisma } from "@/lib/db";
import { requireSuperAdmin } from "@/lib/session";

export default async function AdminUsersPage() {
  const me = await requireSuperAdmin();
  const t = await getTranslations("admin");
  const users = await prisma.user.findMany({
    include: {
      _count: { select: { memberships: true } },
      accounts: { select: { provider: true } },
    },
    orderBy: { createdAt: "desc" },
    take: 500,
  });
  return (
    <>
      <PageHeader title={t("usersTitle")} description={t("usersText", { count: users.length })} />
      <UsersTable
        currentUserId={me.id}
        users={users.map((u) => ({
          id: u.id,
          name: u.name,
          email: u.email,
          createdAt: u.createdAt.toISOString(),
          isSuperAdmin: u.isSuperAdmin,
          organizations: u._count.memberships,
          providers: [
            ...(u.passwordHash ? ["password"] : []),
            ...u.accounts.map((a) => a.provider),
          ],
        }))}
      />
    </>
  );
}
