/**
 * Uniform result type and error mapping for Server Actions.
 * Error codes are translated client-side (messages: errors.<code>).
 */
import "server-only";
import { unstable_rethrow } from "next/navigation";
import { z } from "zod";
import { ForbiddenError, NotFoundError } from "@/lib/permissions";
import { Prisma } from "@/generated/prisma/client";

export type FieldErrors = Record<string, string[]>;

export type ActionResult<T = undefined> =
  { ok: true; data: T } | { ok: false; error: string; fieldErrors?: FieldErrors };

/** Business-rule failure with a translatable code (e.g. "last_admin"). */
export class ActionError extends Error {
  constructor(
    public readonly code: string,
    public readonly fieldErrors?: FieldErrors,
  ) {
    super(code);
    this.name = "ActionError";
  }
}

export function zodFieldErrors(error: z.ZodError): FieldErrors {
  const out: FieldErrors = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "_";
    (out[key] ??= []).push(issue.message);
  }
  return out;
}

/** Run an action body and map known errors to an ActionResult. */
export async function runAction<T>(fn: () => Promise<T>): Promise<ActionResult<T>> {
  try {
    return { ok: true, data: await fn() };
  } catch (error) {
    unstable_rethrow(error); // let redirect()/notFound() through
    if (error instanceof ActionError)
      return { ok: false, error: error.code, fieldErrors: error.fieldErrors };
    if (error instanceof z.ZodError)
      return { ok: false, error: "validation", fieldErrors: zodFieldErrors(error) };
    if (error instanceof ForbiddenError) return { ok: false, error: "forbidden" };
    if (error instanceof NotFoundError) return { ok: false, error: "not_found" };
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === "P2002") return { ok: false, error: "conflict" };
      if (error.code === "P2025") return { ok: false, error: "not_found" };
    }
    console.error("[action] unexpected error", error);
    return { ok: false, error: "unexpected" };
  }
}

/** Read a FormData into a plain object of strings (last value wins). */
export function formToObject(formData: FormData): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of formData.entries()) if (typeof v === "string") out[k] = v;
  return out;
}
