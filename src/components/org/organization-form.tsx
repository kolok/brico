"use client";

import { useActionState, useEffect } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { FieldGroup } from "@/components/ui/field";
import { FormField } from "@/components/common/form-field";
import { SubmitButton } from "@/components/common/submit-button";
import { useErrorMessage, useFieldError } from "@/components/common/use-action-feedback";
import type { ActionResult } from "@/lib/action";

export function OrganizationForm({
  action,
  initial,
  submitLabel,
  successMessage,
  disabled,
}: {
  action: (prev: ActionResult | null, formData: FormData) => Promise<ActionResult>;
  initial?: { name: string; description: string };
  submitLabel: string;
  successMessage?: string;
  disabled?: boolean;
}) {
  const t = useTranslations("organization");
  const fieldError = useFieldError();
  const errorMessage = useErrorMessage();
  const [state, formAction] = useActionState(action, null);
  const fe = state && !state.ok ? state.fieldErrors : undefined;

  useEffect(() => {
    if (!state) return;
    if (state.ok && successMessage) toast.success(successMessage);
    if (!state.ok && !state.fieldErrors) toast.error(errorMessage(state.error));
  }, [state, successMessage, errorMessage]);

  return (
    <form action={formAction}>
      <fieldset disabled={disabled}>
        <FieldGroup>
          <FormField label={t("name")} htmlFor="name" required error={fieldError(fe, "name")}>
            <Input id="name" name="name" defaultValue={initial?.name} required maxLength={255} />
          </FormField>
          <FormField
            label={t("description")}
            htmlFor="description"
            error={fieldError(fe, "description")}
          >
            <Textarea
              id="description"
              name="description"
              defaultValue={initial?.description}
              rows={3}
            />
          </FormField>
          {!disabled && (
            <div>
              <SubmitButton>{submitLabel}</SubmitButton>
            </div>
          )}
        </FieldGroup>
      </fieldset>
    </form>
  );
}
