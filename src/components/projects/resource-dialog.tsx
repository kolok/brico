"use client";

import { useActionState, useEffect } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { FieldGroup } from "@/components/ui/field";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/common/form-field";
import { SubmitButton } from "@/components/common/submit-button";
import { useErrorMessage, useFieldError } from "@/components/common/use-action-feedback";
import { saveResourceAction } from "@/server/actions/resources";

export const RESOURCE_TYPES = [
  "FRONTEND_CODE",
  "BACKEND_CODE",
  "INFRASTRUCTURE",
  "TECHNICAL_DOCUMENTATION",
  "BUSINESS_DOCUMENTATION",
] as const;

export type ResourceValue = {
  id: string;
  name: string;
  type: string;
  url: string;
  description: string;
};

function ResourceForm({
  projectId,
  resource,
  onDone,
}: {
  projectId: string;
  resource?: ResourceValue;
  onDone: () => void;
}) {
  const t = useTranslations();
  const fieldError = useFieldError();
  const errorMessage = useErrorMessage();
  const [state, action] = useActionState(saveResourceAction, null);
  const fe = state && !state.ok ? state.fieldErrors : undefined;

  useEffect(() => {
    if (!state) return;
    if (state.ok) {
      toast.success(t("resources.saved"));
      onDone();
    } else if (!state.fieldErrors) toast.error(errorMessage(state.error));
  }, [state, onDone, t, errorMessage]);

  return (
    <form action={action}>
      <input type="hidden" name="projectId" value={projectId} />
      {resource && <input type="hidden" name="id" value={resource.id} />}
      <FieldGroup>
        <FormField
          label={t("resources.name")}
          htmlFor="res-name"
          required
          error={fieldError(fe, "name")}
        >
          <Input id="res-name" name="name" defaultValue={resource?.name} required maxLength={255} />
        </FormField>
        <FormField
          label={t("resources.type")}
          htmlFor="res-type"
          required
          error={fieldError(fe, "type")}
        >
          <NativeSelect
            id="res-type"
            name="type"
            defaultValue={resource?.type ?? ""}
            required
            className="w-full"
          >
            <NativeSelectOption value="" disabled>
              {t("common.select")}
            </NativeSelectOption>
            {RESOURCE_TYPES.map((rt) => (
              <NativeSelectOption key={rt} value={rt}>
                {t(`resourceTypes.${rt}`)}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </FormField>
        <FormField label={t("resources.url")} htmlFor="res-url" error={fieldError(fe, "url")}>
          <Input
            id="res-url"
            name="url"
            type="url"
            inputMode="url"
            defaultValue={resource?.url}
            placeholder="https://github.com/org/repo"
          />
        </FormField>
        <FormField
          label={t("resources.description")}
          htmlFor="res-desc"
          error={fieldError(fe, "description")}
        >
          <Textarea
            id="res-desc"
            name="description"
            defaultValue={resource?.description}
            rows={3}
          />
        </FormField>
      </FieldGroup>
      <DialogFooter className="mt-6">
        <Button type="button" variant="outline" onClick={onDone}>
          {t("common.cancel")}
        </Button>
        <SubmitButton>{t("common.save")}</SubmitButton>
      </DialogFooter>
    </form>
  );
}

export function ResourceDialog({
  projectId,
  resource,
  open,
  onOpenChange,
}: {
  projectId: string;
  resource?: ResourceValue;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const t = useTranslations("resources");
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{resource ? t("edit") : t("new")}</DialogTitle>
          <DialogDescription>{t("dialogDescription")}</DialogDescription>
        </DialogHeader>
        {open && (
          <ResourceForm
            projectId={projectId}
            resource={resource}
            onDone={() => onOpenChange(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
