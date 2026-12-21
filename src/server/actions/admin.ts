"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireSuperAdmin } from "@/lib/session";
import { ActionError, runAction, type ActionResult } from "@/lib/action";
import { NotFoundError } from "@/lib/permissions";

export async function setSuperAdminAction(userId: string, value: boolean): Promise<ActionResult> {
  return runAction(async () => {
    const me = await requireSuperAdmin();
    if (me.id === userId && !value) throw new ActionError("cannot_demote_self");
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundError("User");
    await prisma.user.update({ where: { id: userId }, data: { isSuperAdmin: value } });
    revalidatePath("/admin/users");
    return undefined;
  });
}
