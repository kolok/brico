"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { getCurrentUser, CURRENT_ORG_COOKIE } from "@/lib/session";
import { isLocale, LOCALE_COOKIE } from "@/i18n/config";
import { ForbiddenError } from "@/lib/permissions";
import { runAction } from "@/lib/action";

const ONE_YEAR = 60 * 60 * 24 * 365;

export async function setLocaleAction(locale: string) {
  if (!isLocale(locale)) return;
  (await cookies()).set(LOCALE_COOKIE, locale, { path: "/", maxAge: ONE_YEAR, sameSite: "lax" });
  const user = await getCurrentUser();
  if (user) await prisma.user.update({ where: { id: user.id }, data: { locale } });
  revalidatePath("/", "layout");
}

/** Switch the current organization (validated against memberships). */
export async function switchOrganizationAction(organizationId: string) {
  return runAction(async () => {
    const user = await getCurrentUser();
    if (!user) throw new ForbiddenError();
    const membership = await prisma.membership.findUnique({
      where: { userId_organizationId: { userId: user.id, organizationId } },
    });
    if (!membership) throw new ForbiddenError();
    (await cookies()).set(CURRENT_ORG_COOKIE, organizationId, {
      path: "/",
      maxAge: ONE_YEAR,
      sameSite: "lax",
      httpOnly: true,
    });
    revalidatePath("/", "layout");
    return undefined;
  });
}
