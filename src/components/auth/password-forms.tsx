"use client";

import { useActionState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { CheckCircle2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { FieldGroup } from "@/components/ui/field";
import { buttonVariants } from "@/components/ui/button";
import { FormField } from "@/components/common/form-field";
import { SubmitButton } from "@/components/common/submit-button";
import { useErrorMessage, useFieldError } from "@/components/common/use-action-feedback";
import { forgotPasswordAction, resetPasswordAction } from "@/server/actions/auth";

export function ForgotPasswordForm() {
  const t = useTranslations("auth");
  const fieldError = useFieldError();
  const [state, action] = useActionState(forgotPasswordAction, null);
  if (state?.ok) {
    return (
      <div className="flex flex-col items-center gap-3 text-center text-sm">
        <CheckCircle2 className="text-status-compliant size-8" />
        <p>{t("resetEmailSent")}</p>
      </div>
    );
  }
  return (
    <form action={action}>
      <FieldGroup>
        <FormField
          label={t("email")}
          htmlFor="email"
          error={fieldError(state && !state.ok ? state.fieldErrors : undefined, "_")}
        >
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
            className="h-10"
          />
        </FormField>
        <SubmitButton className="h-10 w-full">{t("sendResetLink")}</SubmitButton>
      </FieldGroup>
    </form>
  );
}

export function ResetPasswordForm({ token }: { token: string }) {
  const t = useTranslations("auth");
  const fieldError = useFieldError();
  const errorMessage = useErrorMessage();
  const [state, action] = useActionState(resetPasswordAction, null);
  if (state?.ok) {
    return (
      <div className="flex flex-col items-center gap-4 text-center text-sm">
        <CheckCircle2 className="text-status-compliant size-8" />
        <p>{t("passwordUpdated")}</p>
        <Link href="/login" className={buttonVariants({ className: "w-full" })}>
          {t("signIn")}
        </Link>
      </div>
    );
  }
  const fe = state && !state.ok ? state.fieldErrors : undefined;
  return (
    <form action={action}>
      <input type="hidden" name="token" value={token} />
      <FieldGroup>
        {state && !state.ok && !fe && (
          <p role="alert" className="text-destructive text-sm">
            {errorMessage(state.error)}
          </p>
        )}
        <FormField
          label={t("newPassword")}
          htmlFor="password"
          description={t("passwordHint")}
          error={fieldError(fe, "password")}
        >
          <Input
            id="password"
            name="password"
            type="password"
            autoComplete="new-password"
            required
            minLength={8}
            className="h-10"
          />
        </FormField>
        <FormField label={t("confirmPassword")} htmlFor="confirm" error={fieldError(fe, "confirm")}>
          <Input
            id="confirm"
            name="confirm"
            type="password"
            autoComplete="new-password"
            required
            className="h-10"
          />
        </FormField>
        <SubmitButton className="h-10 w-full">{t("updatePassword")}</SubmitButton>
      </FieldGroup>
    </form>
  );
}
