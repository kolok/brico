/**
 * Organization-scoped loaders. Every lookup filters by the current
 * organization so an id/slug from another organization behaves as "not found".
 */
import "server-only";
import { prisma } from "@/lib/db";
import { NotFoundError } from "@/lib/permissions";

export async function getProjectForOrg(organizationId: string, slug: string) {
  const project = await prisma.project.findUnique({
    where: { organizationId_slug: { organizationId, slug } },
  });
  if (!project) throw new NotFoundError("Project");
  return project;
}

export async function getProjectByIdForOrg(organizationId: string, id: string) {
  const project = await prisma.project.findFirst({ where: { id, organizationId } });
  if (!project) throw new NotFoundError("Project");
  return project;
}

export async function getResourceForOrg(organizationId: string, id: string) {
  const resource = await prisma.resource.findFirst({ where: { id, project: { organizationId } } });
  if (!resource) throw new NotFoundError("Resource");
  return resource;
}

export async function getAuditForOrg(organizationId: string, id: string) {
  const audit = await prisma.projectAudit.findFirst({
    where: { id, project: { organizationId } },
    include: { project: true, library: true },
  });
  if (!audit) throw new NotFoundError("Audit");
  return audit;
}

export async function getAuditCriterionForOrg(organizationId: string, id: string) {
  const item = await prisma.projectAuditCriterion.findFirst({
    where: { id, audit: { project: { organizationId } } },
    include: {
      criterion: { include: { tags: true } },
      audit: { include: { project: true, library: true } },
    },
  });
  if (!item) throw new NotFoundError("Criterion");
  return item;
}

/** Libraries usable by an organization: its own + global ones. */
export function usableLibrariesWhere(organizationId: string) {
  return { OR: [{ organizationId }, { organizationId: null }] };
}

/** A library the organization may *edit* (its own only). */
export async function getOwnLibraryForOrg(organizationId: string, slug: string) {
  const library = await prisma.auditLibrary.findUnique({
    where: { organizationId_slug: { organizationId, slug } },
  });
  if (!library) throw new NotFoundError("Library");
  return library;
}

export async function getGlobalLibrary(slug: string) {
  const library = await prisma.auditLibrary.findFirst({ where: { slug, organizationId: null } });
  if (!library) throw new NotFoundError("Library");
  return library;
}

/** In pages: turn a NotFoundError into Next's 404. */
export async function or404<T>(promise: Promise<T>): Promise<T> {
  const { notFound } = await import("next/navigation");
  try {
    return await promise;
  } catch (error) {
    if (error instanceof NotFoundError) notFound();
    throw error;
  }
}
