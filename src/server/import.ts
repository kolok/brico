/**
 * Quality-framework import: plan (dry run) and apply (transaction).
 * Upsert on (library, public_id); tags are created on the fly in the scope
 * of the import (organization or global). Criteria missing from the file
 * are kept (the import never deletes).
 */
import "server-only";
import { prisma } from "@/lib/db";
import { slugify, uniqueSlug } from "@/lib/slug";
import { ActionError } from "@/lib/action";
import type { ParsedCriterion, RowError, ValidationResult } from "@/lib/import/validate";
import type { Prisma } from "@/generated/prisma/client";

export type ImportScope = { kind: "org"; organizationId: string } | { kind: "global" };

export type ImportTarget =
  { mode: "existing"; libraryId: string } | { mode: "new"; name: string } | { mode: "file" };

export type LibraryPlan = {
  key: string;
  name: string;
  libraryId: string | null;
  isNew: boolean;
  toCreate: number;
  toUpdate: number;
  unchanged: number;
};

export type ImportPlan = {
  libraries: LibraryPlan[];
  errors: RowError[];
  totalRows: number;
};

const scopeOrgId = (scope: ImportScope) => (scope.kind === "org" ? scope.organizationId : null);

type Group = {
  key: string;
  name: string;
  library: { id: string; name: string } | null;
  rows: ParsedCriterion[];
};

async function findLibraryByNameOrSlug(
  scope: ImportScope,
  value: string,
  db: Prisma.TransactionClient | typeof prisma,
) {
  const organizationId = scopeOrgId(scope);
  return db.auditLibrary.findFirst({
    where: {
      organizationId,
      OR: [{ slug: slugify(value) }, { name: { equals: value, mode: "insensitive" } }],
    },
    select: { id: true, name: true },
  });
}

async function groupRows(
  scope: ImportScope,
  target: ImportTarget,
  validation: ValidationResult,
  db: Prisma.TransactionClient | typeof prisma,
): Promise<{ groups: Group[]; errors: RowError[] }> {
  const errors: RowError[] = [...validation.errors];

  if (target.mode === "existing") {
    const library = await db.auditLibrary.findFirst({
      where: { id: target.libraryId, organizationId: scopeOrgId(scope) },
      select: { id: true, name: true },
    });
    if (!library) throw new ActionError("not_found");
    return {
      groups: [{ key: library.id, name: library.name, library, rows: validation.criteria }],
      errors,
    };
  }

  if (target.mode === "new") {
    const name = target.name.trim();
    if (!name) throw new ActionError("validation", { newLibraryName: ["required"] });
    const existing = await findLibraryByNameOrSlug(scope, name, db);
    if (existing) throw new ActionError("conflict", { newLibraryName: ["name_taken"] });
    return {
      groups: [{ key: `new:${name}`, name, library: null, rows: validation.criteria }],
      errors,
    };
  }

  // mode "file": one group per audit_library value.
  const byKey = new Map<string, Group>();
  for (const row of validation.criteria) {
    if (!row.library) {
      errors.push({ line: row.line, field: "audit_library", code: "library_required" });
      continue;
    }
    const key = slugify(row.library);
    let group = byKey.get(key);
    if (!group) {
      group = {
        key,
        name: row.library,
        library: await findLibraryByNameOrSlug(scope, row.library, db),
        rows: [],
      };
      byKey.set(key, group);
    }
    group.rows.push(row);
  }
  return { groups: [...byKey.values()], errors };
}

function sameTags(a: string[], b: string[]) {
  const norm = (x: string[]) =>
    x
      .map((t) => slugify(t))
      .sort()
      .join("|");
  return norm(a) === norm(b);
}

export async function planImport(
  scope: ImportScope,
  target: ImportTarget,
  validation: ValidationResult,
): Promise<ImportPlan> {
  const { groups, errors } = await groupRows(scope, target, validation, prisma);
  const libraries: LibraryPlan[] = [];
  for (const g of groups) {
    const existing = g.library
      ? await prisma.criterion.findMany({
          where: { libraryId: g.library.id, publicId: { in: g.rows.map((r) => r.publicId) } },
          include: { tags: { select: { name: true } } },
        })
      : [];
    const byPublicId = new Map(existing.map((c) => [c.publicId, c]));
    let toCreate = 0;
    let toUpdate = 0;
    let unchanged = 0;
    for (const row of g.rows) {
      const current = byPublicId.get(row.publicId);
      if (!current) toCreate++;
      else if (
        current.name !== row.name ||
        current.description !== row.description ||
        !sameTags(
          current.tags.map((t) => t.name),
          row.tags,
        )
      )
        toUpdate++;
      else unchanged++;
    }
    libraries.push({
      key: g.key,
      name: g.library?.name ?? g.name,
      libraryId: g.library?.id ?? null,
      isNew: !g.library,
      toCreate,
      toUpdate,
      unchanged,
    });
  }
  return { libraries, errors, totalRows: validation.criteria.length + validation.errors.length };
}

export type ImportSummary = {
  libraries: { id: string; name: string; slug: string }[];
  created: number;
  updated: number;
};

export async function applyImport(
  scope: ImportScope,
  target: ImportTarget,
  validation: ValidationResult,
): Promise<ImportSummary> {
  const organizationId = scopeOrgId(scope);
  return prisma.$transaction(
    async (tx) => {
      const { groups } = await groupRows(scope, target, validation, tx);
      const tagCache = new Map<string, string>();

      async function tagId(name: string): Promise<string> {
        const slug = slugify(name);
        const cached = tagCache.get(slug);
        if (cached) return cached;
        const existing = await tx.tag.findFirst({
          where: { organizationId, slug },
          select: { id: true },
        });
        const id =
          existing?.id ??
          (await tx.tag.create({ data: { organizationId, name, slug }, select: { id: true } })).id;
        tagCache.set(slug, id);
        return id;
      }

      const summary: ImportSummary = { libraries: [], created: 0, updated: 0 };
      for (const g of groups) {
        let library = g.library
          ? await tx.auditLibrary.findUniqueOrThrow({ where: { id: g.library.id } })
          : null;
        if (!library) {
          const slug = await uniqueSlug(g.name, async (s) =>
            Boolean(await tx.auditLibrary.findFirst({ where: { organizationId, slug: s } })),
          );
          library = await tx.auditLibrary.create({ data: { organizationId, name: g.name, slug } });
        }
        summary.libraries.push({ id: library.id, name: library.name, slug: library.slug });

        const existing = await tx.criterion.findMany({
          where: { libraryId: library.id, publicId: { in: g.rows.map((r) => r.publicId) } },
          include: { tags: { select: { name: true } } },
        });
        const byPublicId = new Map(existing.map((c) => [c.publicId, c]));

        for (const row of g.rows) {
          const current = byPublicId.get(row.publicId);
          if (
            current &&
            current.name === row.name &&
            current.description === row.description &&
            sameTags(
              current.tags.map((t) => t.name),
              row.tags,
            )
          ) {
            continue; // unchanged
          }
          const tags = { set: [] as { id: string }[] };
          for (const t of row.tags) tags.set.push({ id: await tagId(t) });
          if (current) {
            await tx.criterion.update({
              where: { id: current.id },
              data: { name: row.name, description: row.description, tags },
            });
            summary.updated++;
          } else {
            const created = await tx.criterion.create({
              data: {
                libraryId: library.id,
                publicId: row.publicId,
                name: row.name,
                description: row.description,
                tags: { connect: tags.set },
              },
            });
            // New criteria are added to the library's active audits.
            const audits = await tx.projectAudit.findMany({
              where: { libraryId: library.id, status: "ACTIVE" },
              select: { id: true },
            });
            if (audits.length) {
              await tx.projectAuditCriterion.createMany({
                data: audits.map((a) => ({ auditId: a.id, criterionId: created.id })),
                skipDuplicates: true,
              });
            }
            summary.created++;
          }
        }
      }
      return summary;
    },
    { timeout: 120_000, maxWait: 10_000 },
  );
}
