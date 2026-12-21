"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requirePermission } from "@/lib/session";
import { can, ForbiddenError, NotFoundError } from "@/lib/permissions";
import { runAction, type ActionResult } from "@/lib/action";
import { getAuditCriterionForOrg } from "@/server/data/scoped";

const bodySchema = z.string().trim().min(1, "required").max(10000, "too_long");

function criterionPath(item: Awaited<ReturnType<typeof getAuditCriterionForOrg>>) {
  return `/projects/${item.audit.project.slug}/audits/${item.audit.id}/criteria/${item.id}`;
}

export async function addCommentAction(
  auditCriterionId: string,
  body: string,
): Promise<ActionResult> {
  return runAction(async () => {
    const ctx = await requirePermission("comment:create");
    const item = await getAuditCriterionForOrg(ctx.organization.id, auditCriterionId);
    await prisma.comment.create({
      data: { auditCriterionId: item.id, userId: ctx.user.id, body: bodySchema.parse(body) },
    });
    revalidatePath(criterionPath(item));
    return undefined;
  });
}

async function loadComment(commentId: string, organizationId: string) {
  const comment = await prisma.comment.findFirst({
    where: { id: commentId, auditCriterion: { audit: { project: { organizationId } } } },
  });
  if (!comment) throw new NotFoundError("Comment");
  return comment;
}

/** Authors edit their own comments. */
export async function updateCommentAction(commentId: string, body: string): Promise<ActionResult> {
  return runAction(async () => {
    const ctx = await requirePermission("comment:create");
    const comment = await loadComment(commentId, ctx.organization.id);
    if (comment.userId !== ctx.user.id) throw new ForbiddenError("comment:create");
    await prisma.comment.update({
      where: { id: comment.id },
      data: { body: bodySchema.parse(body) },
    });
    const item = await getAuditCriterionForOrg(ctx.organization.id, comment.auditCriterionId);
    revalidatePath(criterionPath(item));
    return undefined;
  });
}

/** Authors delete their own comments; admins may delete any. */
export async function deleteCommentAction(commentId: string): Promise<ActionResult> {
  return runAction(async () => {
    const ctx = await requirePermission("comment:view");
    const comment = await loadComment(commentId, ctx.organization.id);
    const isAuthor = comment.userId === ctx.user.id && can(ctx.role, "comment:create");
    if (!isAuthor && !can(ctx.role, "comment:moderate"))
      throw new ForbiddenError("comment:moderate");
    await prisma.comment.delete({ where: { id: comment.id } });
    const item = await getAuditCriterionForOrg(ctx.organization.id, comment.auditCriterionId);
    revalidatePath(criterionPath(item));
    return undefined;
  });
}
