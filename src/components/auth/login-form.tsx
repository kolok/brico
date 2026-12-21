"use client";

import { useActionState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { Input } from "@/components/ui/input";
import { FieldGroup } from "@/components/ui/field";
import { FormField } from "@/components/common/form-field";
import { SubmitButton } from "@/components/common/submit-button";
import { useErrorMessage } from "@/components/common/use-action-feedback";
import { loginAction } from "@/server/actions/auth";

export function LoginForm({
  callbackUrl,
  initialError,
}: {
  callbackUrl?: string;
  initialError?: string;
}) {
  const t = useTranslations("auth");
  const errorMessage = useErrorMessage();
  const [state, action] = useActionState(loginAction, null);
  const error = state && !state.ok ? state.error : initialError;

  return (
    <form action={action}>
      <input type="hidden" name="callbackUrl" value={callbackUrl ?? "/dashboard"} />
      <FieldGroup>
        {error && (
          <p
            role="alert"
            className="border-destructive/30 bg-destructive/10 text-destructive rounded-md border px-3 py-2 text-sm"
          >
            {errorMessage(error)}
          </p>
        )}
        <FormField label={t("email")} htmlFor="email">
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
            className="h-10"
          />
        </FormField>
        <FormField
          label={
            <span className="flex w-full items-center justify-between">
              {t("password")}
              <Link
                href="/forgot-password"
                className="text-muted-foreground hover:text-foreground text-xs font-normal"
              >
                {t("forgotPassword")}
              </Link>
            </span>
          }
          htmlFor="password"
        >
          <Input
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            required
            className="h-10"
          />
        </FormField>
        <SubmitButton className="h-10 w-full">{t("signIn")}</SubmitButton>
      </FieldGroup>
    </form>
  );
}
