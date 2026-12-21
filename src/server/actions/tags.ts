"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requirePermission } from "@/lib/session";
import { ActionError, formToObject, runAction, type ActionResult } from "@/lib/action";
import { slugify } from "@/lib/slug";
import { NotFoundError } from "@/lib/permissions";

const tagName = z.string().trim().min(1, "required").max(100, "too_long");

export async function saveTagAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  return runAction(async () => {
    const ctx = await requirePermission("tag:manage");
    const { id, name: rawName } = formToObject(formData);
    const name = tagName.parse(rawName ?? "");
    const organizationId = ctx.organization.id;
    const slug = slugify(name);
    const clash = await prisma.tag.findFirst({
      where: { organizationId, slug, ...(id ? { NOT: { id } } : {}) },
    });
    if (clash) throw new ActionError("conflict", { name: ["name_taken"] });
    if (id) {
      const tag = await prisma.tag.findFirst({ where: { id, organizationId } });
      if (!tag) throw new NotFoundError("Tag");
      await prisma.tag.update({ where: { id }, data: { name, slug } });
    } else {
      await prisma.tag.create({ data: { organizationId, name, slug } });
    }
    revalidatePath("/settings/tags");
    return undefined;
  });
}

export async function deleteTagAction(id: string): Promise<ActionResult> {
  return runAction(async () => {
    const ctx = await requirePermission("tag:manage");
    const tag = await prisma.tag.findFirst({ where: { id, organizationId: ctx.organization.id } });
    if (!tag) throw new NotFoundError("Tag");
    await prisma.tag.delete({ where: { id } });
    revalidatePath("/settings/tags");
    return undefined;
  });
}
