"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requirePermission, requireUser, CURRENT_ORG_COOKIE } from "@/lib/session";
import { ActionError, formToObject, runAction, type ActionResult } from "@/lib/action";
import { descriptionSchema, nameSchema } from "@/lib/schemas";
import { uniqueSlug } from "@/lib/slug";

const orgSchema = z.object({ name: nameSchema, description: descriptionSchema });

export async function createOrganizationAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const result = await runAction(async () => {
    const user = await requireUser();
    const data = orgSchema.parse(formToObject(formData));
    if (await prisma.organization.findUnique({ where: { name: data.name } })) {
      throw new ActionError("conflict", { name: ["name_taken"] });
    }
    const slug = await uniqueSlug(
      data.name,
      async (s) => !!(await prisma.organization.findUnique({ where: { slug: s } })),
    );
    const hasDefault = await prisma.membership.count({
      where: { userId: user.id, isDefault: true },
    });
    const org = await prisma.organization.create({
      data: {
        name: data.name,
        slug,
        description: data.description,
        memberships: { create: { userId: user.id, role: "ADMIN", isDefault: hasDefault === 0 } },
      },
    });
    (await cookies()).set(CURRENT_ORG_COOKIE, org.id, {
      path: "/",
      httpOnly: true,
      sameSite: "lax",
      maxAge: 31536000,
    });
    return undefined;
  });
  if (!result.ok) return result;
  revalidatePath("/", "layout");
  redirect("/dashboard");
}

export async function updateOrganizationAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  return runAction(async () => {
    const ctx = await requirePermission("org:update");
    const data = orgSchema.parse(formToObject(formData));
    const clash = await prisma.organization.findFirst({
      where: { name: data.name, NOT: { id: ctx.organization.id } },
    });
    if (clash) throw new ActionError("conflict", { name: ["name_taken"] });
    await prisma.organization.update({ where: { id: ctx.organization.id }, data });
    revalidatePath("/", "layout");
    return undefined;
  });
}

export async function deleteOrganizationAction(): Promise<ActionResult> {
  const result = await runAction(async () => {
    const ctx = await requirePermission("org:delete");
    await prisma.organization.delete({ where: { id: ctx.organization.id } });
    (await cookies()).delete(CURRENT_ORG_COOKIE);
    return undefined;
  });
  if (!result.ok) return result;
  revalidatePath("/", "layout");
  redirect("/dashboard");
}

/** Make the current organization the user's default one. */
export async function setDefaultOrganizationAction(): Promise<ActionResult> {
  return runAction(async () => {
    const ctx = await requirePermission("org:view");
    await prisma.$transaction([
      prisma.membership.updateMany({
        where: { userId: ctx.user.id, isDefault: true },
        data: { isDefault: false },
      }),
      prisma.membership.update({
        where: {
          userId_organizationId: { userId: ctx.user.id, organizationId: ctx.organization.id },
        },
        data: { isDefault: true },
      }),
    ]);
    revalidatePath("/", "layout");
    return undefined;
  });
}
