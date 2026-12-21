"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requirePermission, requireSuperAdmin } from "@/lib/session";
import { ActionError, formToObject, runAction, type ActionResult } from "@/lib/action";
import { descriptionSchema, nameSchema } from "@/lib/schemas";
import { slugify, uniqueSlug } from "@/lib/slug";
import { NotFoundError } from "@/lib/permissions";
import { splitTags } from "@/lib/import/validate";
import { ImportFormatError, parseImportFile } from "@/lib/import/parse";
import { validateRows } from "@/lib/import/validate";
import {
  applyImport,
  planImport,
  type ImportPlan,
  type ImportScope,
  type ImportSummary,
  type ImportTarget,
} from "@/server/import";

type Scope = "org" | "global";

/** Resolve and authorize the scope (current org with `action`, or global for super-admins). */
async function resolveScope(
  scope: Scope,
  action: "library:manage" | "library:import",
): Promise<ImportScope> {
  if (scope === "global") {
    await requireSuperAdmin();
    return { kind: "global" };
  }
  const ctx = await requirePermission(action);
  return { kind: "org", organizationId: ctx.organization.id };
}

const scopeOrgId = (s: ImportScope) => (s.kind === "org" ? s.organizationId : null);
const basePath = (s: ImportScope) => (s.kind === "org" ? "/libraries" : "/admin/libraries");

/** Load a library and authorize edition according to its owner. */
async function editableLibrary(id: string) {
  const library = await prisma.auditLibrary.findUnique({ where: { id } });
  if (!library) throw new NotFoundError("Library");
  const scope = await resolveScope(library.organizationId ? "org" : "global", "library:manage");
  if (scopeOrgId(scope) !== library.organizationId) throw new NotFoundError("Library");
  return { library, scope };
}

async function tagIds(scope: ImportScope, names: string[]) {
  const organizationId = scopeOrgId(scope);
  const ids: { id: string }[] = [];
  for (const name of names) {
    const slug = slugify(name);
    const tag =
      (await prisma.tag.findFirst({ where: { organizationId, slug } })) ??
      (await prisma.tag.create({ data: { organizationId, name, slug } }));
    ids.push({ id: tag.id });
  }
  return ids;
}

const librarySchema = z.object({
  name: nameSchema,
  description: descriptionSchema,
  tags: z.string().default(""),
});

export async function createLibraryAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  let target = "";
  const result = await runAction(async () => {
    const { scope: rawScope, ...rest } = formToObject(formData);
    const scope = await resolveScope(rawScope === "global" ? "global" : "org", "library:manage");
    const data = librarySchema.parse(rest);
    const organizationId = scopeOrgId(scope);
    if (await prisma.auditLibrary.findFirst({ where: { organizationId, name: data.name } })) {
      throw new ActionError("conflict", { name: ["name_taken"] });
    }
    const slug = await uniqueSlug(data.name, async (s) =>
      Boolean(await prisma.auditLibrary.findFirst({ where: { organizationId, slug: s } })),
    );
    await prisma.auditLibrary.create({
      data: {
        organizationId,
        name: data.name,
        slug,
        description: data.description,
        tags: { connect: await tagIds(scope, splitTags(data.tags)) },
      },
    });
    target = `${basePath(scope)}/${slug}`;
    return undefined;
  });
  if (!result.ok) return result;
  redirect(target);
}

export async function updateLibraryAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  return runAction(async () => {
    const { id, ...rest } = formToObject(formData);
    const { library, scope } = await editableLibrary(id ?? "");
    const data = librarySchema.parse(rest);
    const clash = await prisma.auditLibrary.findFirst({
      where: { organizationId: library.organizationId, name: data.name, NOT: { id: library.id } },
    });
    if (clash) throw new ActionError("conflict", { name: ["name_taken"] });
    await prisma.auditLibrary.update({
      where: { id: library.id },
      data: {
        name: data.name,
        description: data.description,
        tags: { set: await tagIds(scope, splitTags(data.tags)) },
      },
    });
    revalidatePath(basePath(scope), "layout");
    return undefined;
  });
}

export async function deleteLibraryAction(id: string): Promise<ActionResult> {
  let target = "";
  const result = await runAction(async () => {
    const { library, scope } = await editableLibrary(id);
    const audits = await prisma.projectAudit.count({ where: { libraryId: library.id } });
    if (audits > 0) throw new ActionError("library_in_use");
    await prisma.auditLibrary.delete({ where: { id: library.id } });
    target = basePath(scope);
    return undefined;
  });
  if (!result.ok) return result;
  redirect(target);
}

const criterionSchema = z.object({
  publicId: z.string().trim().min(1, "required").max(255, "too_long"),
  name: nameSchema,
  description: descriptionSchema,
  tags: z.string().default(""),
});

export async function saveCriterionAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  return runAction(async () => {
    const { id, libraryId, ...rest } = formToObject(formData);
    const { library, scope } = await editableLibrary(libraryId ?? "");
    const data = criterionSchema.parse(rest);
    const clash = await prisma.criterion.findFirst({
      where: { libraryId: library.id, publicId: data.publicId, ...(id ? { NOT: { id } } : {}) },
    });
    if (clash) throw new ActionError("conflict", { publicId: ["duplicate"] });
    const tags = await tagIds(scope, splitTags(data.tags));
    if (id) {
      const existing = await prisma.criterion.findFirst({ where: { id, libraryId: library.id } });
      if (!existing) throw new NotFoundError("Criterion");
      await prisma.criterion.update({
        where: { id },
        data: {
          publicId: data.publicId,
          name: data.name,
          description: data.description,
          tags: { set: tags },
        },
      });
    } else {
      const created = await prisma.criterion.create({
        data: {
          libraryId: library.id,
          publicId: data.publicId,
          name: data.name,
          description: data.description,
          tags: { connect: tags },
        },
      });
      const audits = await prisma.projectAudit.findMany({
        where: { libraryId: library.id, status: "ACTIVE" },
        select: { id: true },
      });
      if (audits.length) {
        await prisma.projectAuditCriterion.createMany({
          data: audits.map((a) => ({ auditId: a.id, criterionId: created.id })),
          skipDuplicates: true,
        });
      }
    }
    revalidatePath(basePath(scope), "layout");
    return undefined;
  });
}

export async function deleteCriterionAction(id: string): Promise<ActionResult> {
  return runAction(async () => {
    const criterion = await prisma.criterion.findUnique({ where: { id } });
    if (!criterion) throw new NotFoundError("Criterion");
    const { scope } = await editableLibrary(criterion.libraryId);
    await prisma.criterion.delete({ where: { id } });
    revalidatePath(basePath(scope), "layout");
    return undefined;
  });
}

// ---------------------------------------------------------------------------
// Import
// ---------------------------------------------------------------------------

const MAX_FILE_BYTES = 5 * 1024 * 1024;

async function readImportForm(formData: FormData) {
  const scope = await resolveScope(
    formData.get("scope") === "global" ? "global" : "org",
    "library:import",
  );
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0)
    throw new ActionError("validation", { file: ["required"] });
  if (file.size > MAX_FILE_BYTES) throw new ActionError("validation", { file: ["file_too_large"] });

  const mode = String(formData.get("mode") ?? "file");
  let target: ImportTarget;
  if (mode === "existing") target = { mode, libraryId: String(formData.get("libraryId") ?? "") };
  else if (mode === "new") target = { mode, name: String(formData.get("newLibraryName") ?? "") };
  else target = { mode: "file" };

  let validation;
  try {
    validation = validateRows(await parseImportFile(file.name, await file.arrayBuffer()));
  } catch (error) {
    if (error instanceof ImportFormatError)
      throw new ActionError(error.code, { file: [error.code] });
    throw error;
  }
  return { scope, target, validation };
}

export async function previewImportAction(formData: FormData): Promise<ActionResult<ImportPlan>> {
  return runAction(async () => {
    const { scope, target, validation } = await readImportForm(formData);
    return planImport(scope, target, validation);
  });
}

export async function applyImportAction(
  formData: FormData,
): Promise<ActionResult<ImportSummary & { basePath: string }>> {
  return runAction(async () => {
    const { scope, target, validation } = await readImportForm(formData);
    const plan = await planImport(scope, target, validation);
    if (plan.errors.length > 0) throw new ActionError("import_has_errors");
    const summary = await applyImport(scope, target, validation);
    revalidatePath(basePath(scope), "layout");
    return { ...summary, basePath: basePath(scope) };
  });
}
