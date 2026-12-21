/**
 * Data Access Layer: current user, current organization and permission checks.
 * Always call these from the server (pages, Server Actions, Route Handlers).
 */
import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/db";
import { can, ForbiddenError, type Action } from "@/lib/permissions";
import type { Role } from "@/generated/prisma/enums";

export const CURRENT_ORG_COOKIE = "cosqua_org";

export type CurrentUser = {
  id: string;
  email: string;
  name: string | null;
  image: string | null;
  isSuperAdmin: boolean;
  locale: string | null;
};

export type OrgSummary = { id: string; name: string; slug: string; role: Role; isDefault: boolean };

export type OrgContext = {
  user: CurrentUser;
  organization: { id: string; name: string; slug: string; description: string };
  role: Role;
  organizations: OrgSummary[];
};

/** The signed-in user, or null. Memoized per request. */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const session = await auth();
  const id = session?.user?.id;
  if (!id) return null;
  return prisma.user.findUnique({
    where: { id },
    select: { id: true, email: true, name: true, image: true, isSuperAdmin: true, locale: true },
  });
});

export async function requireUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

export async function requireSuperAdmin(): Promise<CurrentUser> {
  const user = await requireUser();
  if (!user.isSuperAdmin) throw new ForbiddenError();
  return user;
}

/**
 * Resolve the current organization (cookie → default membership → first
 * membership), always validated against the user's memberships. Returns null
 * when the user belongs to no organization.
 */
export const getOrgContext = cache(async (): Promise<OrgContext | null> => {
  const user = await getCurrentUser();
  if (!user) return null;
  const memberships = await prisma.membership.findMany({
    where: { userId: user.id },
    include: { organization: true },
    orderBy: { organization: { name: "asc" } },
  });
  if (memberships.length === 0) return null;

  const wanted = (await cookies()).get(CURRENT_ORG_COOKIE)?.value;
  const current =
    memberships.find((m) => m.organizationId === wanted) ??
    memberships.find((m) => m.isDefault) ??
    memberships[0];

  return {
    user,
    role: current.role,
    organization: {
      id: current.organization.id,
      name: current.organization.name,
      slug: current.organization.slug,
      description: current.organization.description,
    },
    organizations: memberships.map((m) => ({
      id: m.organization.id,
      name: m.organization.name,
      slug: m.organization.slug,
      role: m.role,
      isDefault: m.isDefault,
    })),
  };
});

/** For pages: signed-in user with an organization, else redirect (login / onboarding). */
export async function requireOrgContext(): Promise<OrgContext> {
  await requireUser();
  const ctx = await getOrgContext();
  if (!ctx) redirect("/onboarding");
  return ctx;
}

/**
 * The security boundary for every mutation and read: resolves the current
 * organization and throws ForbiddenError unless the user's role grants `action`.
 */
export async function requirePermission(action: Action): Promise<OrgContext> {
  const ctx = await getOrgContext();
  if (!ctx) throw new ForbiddenError(action);
  if (!can(ctx.role, action)) throw new ForbiddenError(action);
  return ctx;
}

/** For pages: like requirePermission but renders the 403 page instead of throwing. */
export async function requirePagePermission(action: Action): Promise<OrgContext> {
  const ctx = await requireOrgContext();
  if (!can(ctx.role, action)) redirect("/forbidden");
  return ctx;
}
