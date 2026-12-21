"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requirePermission } from "@/lib/session";
import { ActionError, formToObject, runAction, type ActionResult } from "@/lib/action";
import { descriptionSchema, nameSchema } from "@/lib/schemas";
import { uniqueSlug } from "@/lib/slug";
import { getProjectByIdForOrg } from "@/server/data/scoped";

const projectSchema = z.object({ name: nameSchema, description: descriptionSchema });

export async function createProjectAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  let slug = "";
  const result = await runAction(async () => {
    const ctx = await requirePermission("project:create");
    const data = projectSchema.parse(formToObject(formData));
    const orgId = ctx.organization.id;
    if (
      await prisma.project.findUnique({
        where: { organizationId_name: { organizationId: orgId, name: data.name } },
      })
    ) {
      throw new ActionError("conflict", { name: ["name_taken"] });
    }
    slug = await uniqueSlug(data.name, async (s) =>
      Boolean(
        await prisma.project.findUnique({
          where: { organizationId_slug: { organizationId: orgId, slug: s } },
        }),
      ),
    );
    await prisma.project.create({ data: { ...data, slug, organizationId: orgId } });
    return undefined;
  });
  if (!result.ok) return result;
  revalidatePath("/projects");
  redirect(`/projects/${slug}`);
}

export async function updateProjectAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  let slug = "";
  const result = await runAction(async () => {
    const ctx = await requirePermission("project:update");
    const { id, ...rest } = formToObject(formData);
    const project = await getProjectByIdForOrg(ctx.organization.id, id ?? "");
    const data = projectSchema.parse(rest);
    const clash = await prisma.project.findFirst({
      where: { organizationId: ctx.organization.id, name: data.name, NOT: { id: project.id } },
    });
    if (clash) throw new ActionError("conflict", { name: ["name_taken"] });
    slug = project.slug;
    await prisma.project.update({ where: { id: project.id }, data });
    return undefined;
  });
  if (!result.ok) return result;
  revalidatePath(`/projects/${slug}`);
  redirect(`/projects/${slug}`);
}

export async function deleteProjectAction(id: string): Promise<ActionResult> {
  const result = await runAction(async () => {
    const ctx = await requirePermission("project:delete");
    const project = await getProjectByIdForOrg(ctx.organization.id, id);
    await prisma.project.delete({ where: { id: project.id } });
    return undefined;
  });
  if (!result.ok) return result;
  revalidatePath("/projects");
  redirect("/projects");
}
