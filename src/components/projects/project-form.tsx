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
import { createProjectAction, updateProjectAction } from "@/server/actions/projects";

export function ProjectForm({
  project,
  cancelHref,
}: {
  project?: { id: string; name: string; description: string };
  cancelHref: string;
}) {
  const t = useTranslations();
  const fieldError = useFieldError();
  const errorMessage = useErrorMessage();
  const [state, action] = useActionState(project ? updateProjectAction : createProjectAction, null);
  const fe = state && !state.ok ? state.fieldErrors : undefined;
  useEffect(() => {
    if (state && !state.ok && !state.fieldErrors) toast.error(errorMessage(state.error));
  }, [state, errorMessage]);

  return (
    <form action={action} className="max-w-2xl">
      {project && <input type="hidden" name="id" value={project.id} />}
      <FieldGroup>
        <FormField
          label={t("projects.name")}
          htmlFor="name"
          required
          error={fieldError(fe, "name")}
        >
          <Input
            id="name"
            name="name"
            defaultValue={project?.name}
            required
            maxLength={255}
            autoFocus
          />
        </FormField>
        <FormField
          label={t("projects.description")}
          htmlFor="description"
          description={t("common.markdownSupported")}
          error={fieldError(fe, "description")}
        >
          <Textarea
            id="description"
            name="description"
            defaultValue={project?.description}
            rows={6}
          />
        </FormField>
        <div className="flex flex-col-reverse gap-2 sm:flex-row">
          <Link href={cancelHref} className={buttonVariants({ variant: "outline" })}>
            {t("common.cancel")}
          </Link>
          <SubmitButton>{project ? t("common.save") : t("projects.create")}</SubmitButton>
        </div>
      </FieldGroup>
    </form>
  );
}
