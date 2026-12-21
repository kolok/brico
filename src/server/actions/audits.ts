"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requirePermission } from "@/lib/session";
import { ActionError, runAction, type ActionResult } from "@/lib/action";
import { NotFoundError } from "@/lib/permissions";
import {
  getAuditCriterionForOrg,
  getAuditForOrg,
  getProjectByIdForOrg,
  usableLibrariesWhere,
} from "@/server/data/scoped";

export async function createAuditAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  let target = "";
  const result = await runAction(async () => {
    const ctx = await requirePermission("audit:create");
    const project = await getProjectByIdForOrg(
      ctx.organization.id,
      String(formData.get("projectId") ?? ""),
    );
    const libraryId = String(formData.get("libraryId") ?? "");
    if (!libraryId) throw new ActionError("validation", { libraryId: ["required"] });
    const library = await prisma.auditLibrary.findFirst({
      where: { id: libraryId, ...usableLibrariesWhere(ctx.organization.id) },
      include: { criteria: { select: { id: true } } },
    });
    if (!library) throw new NotFoundError("Library");
    if (library.criteria.length === 0)
      throw new ActionError("library_empty", { libraryId: ["library_empty"] });
    const audit = await prisma.projectAudit.create({
      data: {
        projectId: project.id,
        libraryId: library.id,
        criteria: { createMany: { data: library.criteria.map((c) => ({ criterionId: c.id })) } },
      },
    });
    target = `/projects/${project.slug}/audits/${audit.id}`;
    return undefined;
  });
  if (!result.ok) return result;
  redirect(target);
}

export async function setAuditStatusAction(
  auditId: string,
  status: "ACTIVE" | "ARCHIVED",
): Promise<ActionResult> {
  return runAction(async () => {
    const ctx = await requirePermission("audit:update");
    const audit = await getAuditForOrg(ctx.organization.id, auditId);
    await prisma.projectAudit.update({
      where: { id: audit.id },
      data: { status: z.enum(["ACTIVE", "ARCHIVED"]).parse(status) },
    });
    revalidatePath(`/projects/${audit.project.slug}`, "layout");
    return undefined;
  });
}

export async function deleteAuditAction(auditId: string): Promise<ActionResult> {
  let target = "";
  const result = await runAction(async () => {
    const ctx = await requirePermission("audit:delete");
    const audit = await getAuditForOrg(ctx.organization.id, auditId);
    await prisma.projectAudit.delete({ where: { id: audit.id } });
    target = `/projects/${audit.project.slug}`;
    return undefined;
  });
  if (!result.ok) return result;
  revalidatePath(target);
  redirect(target);
}

const statusSchema = z.enum([
  "NOT_HANDLED_YET",
  "NOT_COMPLIANT",
  "PARTIALLY_COMPLIANT",
  "COMPLIANT",
  "NOT_APPLICABLE",
]);

export async function setCriterionStatusAction(
  auditCriterionId: string,
  status: string,
): Promise<ActionResult> {
  return runAction(async () => {
    const ctx = await requirePermission("criterion:update");
    const item = await getAuditCriterionForOrg(ctx.organization.id, auditCriterionId);
    if (item.audit.status === "ARCHIVED") throw new ActionError("audit_archived");
    await prisma.projectAuditCriterion.update({
      where: { id: item.id },
      data: { status: statusSchema.parse(status), updatedById: ctx.user.id },
    });
    revalidatePath(`/projects/${item.audit.project.slug}/audits/${item.audit.id}`, "layout");
    return undefined;
  });
}
