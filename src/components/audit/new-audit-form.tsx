"use client";

import { useActionState, useEffect, useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Globe, Library } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { SubmitButton } from "@/components/common/submit-button";
import { useErrorMessage, useFieldError } from "@/components/common/use-action-feedback";
import { cn } from "@/lib/utils";
import { createAuditAction } from "@/server/actions/audits";

export type LibraryOption = {
  id: string;
  name: string;
  description: string;
  criteriaCount: number;
  isGlobal: boolean;
  alreadyActive: boolean;
};

export function NewAuditForm({
  projectId,
  projectSlug,
  libraries,
}: {
  projectId: string;
  projectSlug: string;
  libraries: LibraryOption[];
}) {
  const t = useTranslations();
  const fieldError = useFieldError();
  const errorMessage = useErrorMessage();
  const [state, action] = useActionState(createAuditAction, null);
  const [selected, setSelected] = useState<string>("");
  const fe = state && !state.ok ? state.fieldErrors : undefined;
  useEffect(() => {
    if (state && !state.ok && !state.fieldErrors) toast.error(errorMessage(state.error));
  }, [state, errorMessage]);

  return (
    <form action={action} className="space-y-6">
      <input type="hidden" name="projectId" value={projectId} />
      <fieldset>
        <legend className="mb-3 text-sm font-medium">{t("audits.chooseLibrary")}</legend>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {libraries.map((l) => (
            <label
              key={l.id}
              className={cn(
                "bg-card hover:border-primary/40 relative flex cursor-pointer flex-col gap-2 rounded-xl border p-4 transition-colors",
                selected === l.id && "border-primary ring-primary/20 ring-2",
                l.criteriaCount === 0 && "cursor-not-allowed opacity-50",
              )}
            >
              <input
                type="radio"
                name="libraryId"
                value={l.id}
                className="sr-only"
                disabled={l.criteriaCount === 0}
                checked={selected === l.id}
                onChange={() => setSelected(l.id)}
              />
              <div className="flex items-start gap-2">
                {l.isGlobal ? (
                  <Globe className="text-muted-foreground mt-0.5 size-4" />
                ) : (
                  <Library className="text-muted-foreground mt-0.5 size-4" />
                )}
                <span className="font-medium">{l.name}</span>
              </div>
              {l.description && (
                <p className="text-muted-foreground line-clamp-2 text-sm">{l.description}</p>
              )}
              <div className="mt-auto flex flex-wrap gap-1.5">
                <Badge variant="secondary">
                  {t("libraries.criteriaCount", { count: l.criteriaCount })}
                </Badge>
                {l.isGlobal && <Badge variant="outline">{t("libraries.global")}</Badge>}
                {l.alreadyActive && <Badge variant="outline">{t("audits.alreadyActive")}</Badge>}
              </div>
            </label>
          ))}
        </div>
        {fieldError(fe, "libraryId") && (
          <p className="text-destructive mt-2 text-sm">{fieldError(fe, "libraryId")}</p>
        )}
      </fieldset>
      <div className="flex flex-col-reverse gap-2 sm:flex-row">
        <Link href={`/projects/${projectSlug}`} className={buttonVariants({ variant: "outline" })}>
          {t("common.cancel")}
        </Link>
        <SubmitButton disabled={!selected}>{t("audits.start")}</SubmitButton>
      </div>
    </form>
  );
}
