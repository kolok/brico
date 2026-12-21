"use client";

import { useActionState, useEffect } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { FieldGroup } from "@/components/ui/field";
import { buttonVariants } from "@/components/ui/button";
import { FormField } from "@/components/common/form-field";
import { SubmitButton } from "@/components/common/submit-button";
import { useErrorMessage, useFieldError } from "@/components/common/use-action-feedback";
import { createLibraryAction, updateLibraryAction } from "@/server/actions/libraries";

export function LibraryForm({
  scope,
  library,
  cancelHref,
  onSaved,
}: {
  scope: "org" | "global";
  library?: { id: string; name: string; description: string; tags: string[] };
  cancelHref?: string;
  onSaved?: () => void;
}) {
  const t = useTranslations();
  const fieldError = useFieldError();
  const errorMessage = useErrorMessage();
  const [state, action] = useActionState(library ? updateLibraryAction : createLibraryAction, null);
  const fe = state && !state.ok ? state.fieldErrors : undefined;
  useEffect(() => {
    if (!state) return;
    if (state.ok) {
      toast.success(t("libraries.saved"));
      onSaved?.();
    } else if (!state.fieldErrors) toast.error(errorMessage(state.error));
  }, [state, errorMessage, onSaved, t]);

  return (
    <form action={action} className="max-w-2xl">
      <input type="hidden" name="scope" value={scope} />
      {library && <input type="hidden" name="id" value={library.id} />}
      <FieldGroup>
        <FormField
          label={t("libraries.name")}
          htmlFor="lib-name"
          required
          error={fieldError(fe, "name")}
        >
          <Input id="lib-name" name="name" defaultValue={library?.name} required maxLength={255} />
        </FormField>
        <FormField
          label={t("libraries.description")}
          htmlFor="lib-desc"
          description={t("common.markdownSupported")}
          error={fieldError(fe, "description")}
        >
          <Textarea id="lib-desc" name="description" defaultValue={library?.description} rows={4} />
        </FormField>
        <FormField
          label={t("libraries.tags")}
          htmlFor="lib-tags"
          description={t("libraries.tagsHint")}
          error={fieldError(fe, "tags")}
        >
          <Input
            id="lib-tags"
            name="tags"
            defaultValue={library?.tags.join(", ")}
            placeholder="ISO 25010, Accessibility"
          />
        </FormField>
        <div className="flex flex-col-reverse gap-2 sm:flex-row">
          {cancelHref && (
            <Link href={cancelHref} className={buttonVariants({ variant: "outline" })}>
              {t("common.cancel")}
            </Link>
          )}
          <SubmitButton>{library ? t("common.save") : t("libraries.create")}</SubmitButton>
        </div>
      </FieldGroup>
    </form>
  );
}
