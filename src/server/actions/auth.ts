"use server";

import { createHash, randomBytes } from "node:crypto";
import { headers } from "next/headers";
import { AuthError } from "next-auth";
import { z } from "zod";
import { signIn, signOut } from "@/auth";
import { prisma } from "@/lib/db";
import { hashPassword } from "@/lib/passwords";
import { ActionError, formToObject, runAction, type ActionResult } from "@/lib/action";
import { emailSchema, passwordSchema } from "@/lib/schemas";
import { sendMail } from "@/lib/mail";

const RESET_TTL_MS = 60 * 60 * 1000;

/**
 * Public URL for links sent by email. AUTH_URL when set; otherwise the host the
 * request came in on, so the app can be served on several domains (in production
 * the reverse proxy only routes its configured hosts, so Host cannot be forged).
 */
async function publicBaseUrl(): Promise<string> {
  if (process.env.AUTH_URL) return process.env.AUTH_URL.replace(/\/$/, "");
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  if (!host) return "http://localhost:3000";
  const proto = h.get("x-forwarded-proto")?.split(",")[0].trim() ?? "http";
  return `${proto}://${host}`;
}

function safeCallback(url: string | undefined): string {
  return url && url.startsWith("/") && !url.startsWith("//") ? url : "/dashboard";
}

const signupSchema = z
  .object({
    name: z.string().trim().min(1, "required").max(120, "too_long"),
    email: emailSchema,
    password: passwordSchema,
    confirm: z.string(),
  })
  .refine((v) => v.password === v.confirm, { path: ["confirm"], message: "password_mismatch" });

export async function signupAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const result = await runAction(async () => {
    const data = signupSchema.parse(formToObject(formData));
    const existing = await prisma.user.findUnique({ where: { email: data.email } });
    if (existing) throw new ActionError("email_taken", { email: ["email_taken"] });
    await prisma.user.create({
      data: { name: data.name, email: data.email, passwordHash: await hashPassword(data.password) },
    });
    return undefined;
  });
  if (!result.ok) return result;
  // Throws a redirect on success.
  await signIn("credentials", {
    email: formData.get("email"),
    password: formData.get("password"),
    redirectTo: "/onboarding",
  });
  return result;
}

export async function loginAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  try {
    await signIn("credentials", {
      email: formData.get("email"),
      password: formData.get("password"),
      redirectTo: safeCallback(formData.get("callbackUrl")?.toString()),
    });
    return { ok: true, data: undefined };
  } catch (error) {
    if (error instanceof AuthError) return { ok: false, error: "invalid_credentials" };
    throw error; // redirect
  }
}

export async function githubLoginAction(formData: FormData) {
  await signIn("github", { redirectTo: safeCallback(formData.get("callbackUrl")?.toString()) });
}

export async function logoutAction() {
  await signOut({ redirectTo: "/login" });
}

function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export async function forgotPasswordAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  return runAction(async () => {
    const email = emailSchema.parse(formData.get("email") ?? "");
    const user = await prisma.user.findUnique({ where: { email } });
    // Always answer the same way to avoid account enumeration.
    if (!user) return undefined;
    const token = randomBytes(32).toString("base64url");
    await prisma.passwordResetToken.create({
      data: {
        userId: user.id,
        tokenHash: hashToken(token),
        expiresAt: new Date(Date.now() + RESET_TTL_MS),
      },
    });
    const base = await publicBaseUrl();
    await sendMail({
      to: email,
      subject: "COSQUA — password reset",
      text: `Reset your password (valid 1 hour): ${base}/reset-password/${token}`,
    });
    return undefined;
  });
}

const resetSchema = z
  .object({ token: z.string().min(10), password: passwordSchema, confirm: z.string() })
  .refine((v) => v.password === v.confirm, { path: ["confirm"], message: "password_mismatch" });

export async function resetPasswordAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  return runAction(async () => {
    const data = resetSchema.parse(formToObject(formData));
    const record = await prisma.passwordResetToken.findUnique({
      where: { tokenHash: hashToken(data.token) },
    });
    if (!record || record.usedAt || record.expiresAt < new Date())
      throw new ActionError("invalid_token");
    await prisma.$transaction([
      prisma.user.update({
        where: { id: record.userId },
        data: { passwordHash: await hashPassword(data.password) },
      }),
      prisma.passwordResetToken.update({ where: { id: record.id }, data: { usedAt: new Date() } }),
    ]);
    return undefined;
  });
}
