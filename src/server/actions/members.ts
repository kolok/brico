"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requirePermission } from "@/lib/session";
import { ActionError, formToObject, runAction, type ActionResult } from "@/lib/action";
import { emailSchema } from "@/lib/schemas";
import { NotFoundError } from "@/lib/permissions";

const roleSchema = z.enum(["ADMIN", "WRITER", "READER"]);

export async function addMemberAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  return runAction(async () => {
    const ctx = await requirePermission("member:manage");
    const data = z.object({ email: emailSchema, role: roleSchema }).parse(formToObject(formData));
    const user = await prisma.user.findUnique({ where: { email: data.email } });
    if (!user) throw new ActionError("user_not_found", { email: ["user_not_found"] });
    const existing = await prisma.membership.findUnique({
      where: { userId_organizationId: { userId: user.id, organizationId: ctx.organization.id } },
    });
    if (existing) throw new ActionError("already_member", { email: ["already_member"] });
    const hasDefault = await prisma.membership.count({
      where: { userId: user.id, isDefault: true },
    });
    await prisma.membership.create({
      data: {
        userId: user.id,
        organizationId: ctx.organization.id,
        role: data.role,
        isDefault: hasDefault === 0,
      },
    });
    revalidatePath("/settings/members");
    return undefined;
  });
}

async function assertNotLastAdmin(organizationId: string, membershipId: string) {
  const admins = await prisma.membership.findMany({
    where: { organizationId, role: "ADMIN" },
    select: { id: true },
  });
  if (admins.length === 1 && admins[0].id === membershipId) throw new ActionError("last_admin");
}

export async function changeMemberRoleAction(
  membershipId: string,
  role: string,
): Promise<ActionResult> {
  return runAction(async () => {
    const ctx = await requirePermission("member:manage");
    const newRole = roleSchema.parse(role);
    const membership = await prisma.membership.findFirst({
      where: { id: membershipId, organizationId: ctx.organization.id },
    });
    if (!membership) throw new NotFoundError("Membership");
    if (membership.role === "ADMIN" && newRole !== "ADMIN")
      await assertNotLastAdmin(ctx.organization.id, membership.id);
    await prisma.membership.update({ where: { id: membership.id }, data: { role: newRole } });
    revalidatePath("/", "layout");
    return undefined;
  });
}

export async function removeMemberAction(membershipId: string): Promise<ActionResult> {
  return runAction(async () => {
    const ctx = await requirePermission("member:manage");
    const membership = await prisma.membership.findFirst({
      where: { id: membershipId, organizationId: ctx.organization.id },
    });
    if (!membership) throw new NotFoundError("Membership");
    if (membership.role === "ADMIN") await assertNotLastAdmin(ctx.organization.id, membership.id);
    await prisma.membership.delete({ where: { id: membership.id } });
    revalidatePath("/", "layout");
    return undefined;
  });
}

/** Leave the current organization (any role, except the last admin). */
export async function leaveOrganizationAction(): Promise<ActionResult> {
  return runAction(async () => {
    const ctx = await requirePermission("org:view");
    const membership = await prisma.membership.findUniqueOrThrow({
      where: {
        userId_organizationId: { userId: ctx.user.id, organizationId: ctx.organization.id },
      },
    });
    if (membership.role === "ADMIN") await assertNotLastAdmin(ctx.organization.id, membership.id);
    await prisma.membership.delete({ where: { id: membership.id } });
    revalidatePath("/", "layout");
    return undefined;
  });
}
