"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requirePermission } from "@/lib/session";
import { formToObject, runAction, type ActionResult } from "@/lib/action";
import { descriptionSchema, nameSchema, optionalUrlSchema } from "@/lib/schemas";
import { getProjectByIdForOrg, getResourceForOrg } from "@/server/data/scoped";

const resourceSchema = z.object({
  name: nameSchema,
  type: z.enum(
    [
      "FRONTEND_CODE",
      "BACKEND_CODE",
      "INFRASTRUCTURE",
      "TECHNICAL_DOCUMENTATION",
      "BUSINESS_DOCUMENTATION",
    ],
    {
      error: "required",
    },
  ),
  url: optionalUrlSchema,
  description: descriptionSchema,
});

export async function saveResourceAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  return runAction(async () => {
    const { id, projectId, ...rest } = formToObject(formData);
    const ctx = await requirePermission(id ? "resource:update" : "resource:create");
    const project = await getProjectByIdForOrg(ctx.organization.id, projectId ?? "");
    const data = resourceSchema.parse(rest);
    if (id) {
      const resource = await getResourceForOrg(ctx.organization.id, id);
      await prisma.resource.update({ where: { id: resource.id }, data });
    } else {
      await prisma.resource.create({ data: { ...data, projectId: project.id } });
    }
    revalidatePath(`/projects/${project.slug}`);
    return undefined;
  });
}

export async function deleteResourceAction(id: string): Promise<ActionResult> {
  return runAction(async () => {
    const ctx = await requirePermission("resource:delete");
    const resource = await getResourceForOrg(ctx.organization.id, id);
    await prisma.resource.delete({ where: { id: resource.id } });
    revalidatePath("/projects", "layout");
    return undefined;
  });
}
