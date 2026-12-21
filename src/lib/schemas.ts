/** Shared zod schemas. Messages are translation keys under `validation.*`. */
import { z } from "zod";
import { MIN_PASSWORD_LENGTH } from "@/lib/passwords";

export const nameSchema = z.string().trim().min(1, "required").max(255, "too_long");
export const descriptionSchema = z.string().trim().max(20000, "too_long").default("");
export const emailSchema = z.string().trim().toLowerCase().pipe(z.email("invalid_email"));
export const passwordSchema = z
  .string()
  .min(MIN_PASSWORD_LENGTH, "password_too_short")
  .max(200, "too_long");
export const optionalUrlSchema = z
  .string()
  .trim()
  .max(2000, "too_long")
  .refine((v) => v === "" || /^https?:\/\/\S+$/i.test(v), "invalid_url")
  .default("");
export const idSchema = z.string().min(1).max(64);
