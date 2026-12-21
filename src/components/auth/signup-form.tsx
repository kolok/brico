"use client";

import { useActionState } from "react";
import { useTranslations } from "next-intl";
import { Input } from "@/components/ui/input";
import { FieldGroup } from "@/components/ui/field";
import { FormField } from "@/components/common/form-field";
import { SubmitButton } from "@/components/common/submit-button";
import { useErrorMessage, useFieldError } from "@/components/common/use-action-feedback";
import { signupAction } from "@/server/actions/auth";

export function SignupForm() {
  const t = useTranslations("auth");
  const fieldError = useFieldError();
  const errorMessage = useErrorMessage();
  const [state, action] = useActionState(signupAction, null);
  const fe = state && !state.ok ? state.fieldErrors : undefined;
  const globalError = state && !state.ok && !fe ? errorMessage(state.error) : null;

  return (
    <form action={action}>
      <FieldGroup>
        {globalError && (
          <p role="alert" className="text-destructive text-sm">
            {globalError}
          </p>
        )}
        <FormField label={t("name")} htmlFor="name" error={fieldError(fe, "name")}>
          <Input id="name" name="name" autoComplete="name" required className="h-10" />
        </FormField>
        <FormField label={t("email")} htmlFor="email" error={fieldError(fe, "email")}>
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
          label={t("password")}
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
        <SubmitButton className="h-10 w-full">{t("createAccount")}</SubmitButton>
      </FieldGroup>
    </form>
  );
}
