"use client";

import { useActionState, useEffect, useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { ListChecks, MoreHorizontal, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { FieldGroup } from "@/components/ui/field";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { FormField } from "@/components/common/form-field";
import { SubmitButton } from "@/components/common/submit-button";
import { ConfirmDialog } from "@/components/common/confirm-button";
import { Markdown } from "@/components/common/markdown";
import { useErrorMessage, useFieldError } from "@/components/common/use-action-feedback";
import { deleteCriterionAction, saveCriterionAction } from "@/server/actions/libraries";

export type CriterionItem = {
  id: string;
  publicId: string;
  name: string;
  description: string;
  tags: string[];
};

function CriterionForm({
  libraryId,
  criterion,
  onDone,
}: {
  libraryId: string;
  criterion?: CriterionItem;
  onDone: () => void;
}) {
  const t = useTranslations();
  const fieldError = useFieldError();
  const errorMessage = useErrorMessage();
  const [state, action] = useActionState(saveCriterionAction, null);
  const fe = state && !state.ok ? state.fieldErrors : undefined;
  useEffect(() => {
    if (!state) return;
    if (state.ok) {
      toast.success(t("criteria.saved"));
      onDone();
    } else if (!state.fieldErrors) toast.error(errorMessage(state.error));
  }, [state, onDone, t, errorMessage]);
  return (
    <form action={action}>
      <input type="hidden" name="libraryId" value={libraryId} />
      {criterion && <input type="hidden" name="id" value={criterion.id} />}
      <FieldGroup>
        <div className="grid gap-4 sm:grid-cols-3">
          <FormField
            label={t("criteria.publicId")}
            htmlFor="c-pid"
            required
            error={fieldError(fe, "publicId")}
          >
            <Input
              id="c-pid"
              name="publicId"
              defaultValue={criterion?.publicId}
              required
              maxLength={255}
              className="font-mono"
            />
          </FormField>
          <div className="sm:col-span-2">
            <FormField
              label={t("criteria.name")}
              htmlFor="c-name"
              required
              error={fieldError(fe, "name")}
            >
              <Input
                id="c-name"
                name="name"
                defaultValue={criterion?.name}
                required
                maxLength={255}
              />
            </FormField>
          </div>
        </div>
        <FormField
          label={t("criteria.description")}
          htmlFor="c-desc"
          description={t("common.markdownSupported")}
          error={fieldError(fe, "description")}
        >
          <Textarea id="c-desc" name="description" defaultValue={criterion?.description} rows={6} />
        </FormField>
        <FormField
          label={t("libraries.tags")}
          htmlFor="c-tags"
          description={t("libraries.tagsHint")}
        >
          <Input id="c-tags" name="tags" defaultValue={criterion?.tags.join(", ")} />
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

export function CriteriaManager({
  libraryId,
  criteria,
  editable,
}: {
  libraryId: string;
  criteria: CriterionItem[];
  editable: boolean;
}) {
  const t = useTranslations();
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState<CriterionItem | "new" | null>(null);
  const [deleting, setDeleting] = useState<CriterionItem | null>(null);
  const [expanded, setExpanded] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return criteria;
    return criteria.filter(
      (c) =>
        c.publicId.toLowerCase().includes(q) ||
        c.name.toLowerCase().includes(q) ||
        c.tags.some((tg) => tg.toLowerCase().includes(q)),
    );
  }, [criteria, query]);

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="relative w-full sm:max-w-xs">
          <Search className="text-muted-foreground pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2" />
          <Input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t("criteria.search")}
            className="pl-8"
          />
        </div>
        <span className="text-muted-foreground text-xs sm:ml-auto">
          {t("criteria.shown", { shown: filtered.length, total: criteria.length })}
        </span>
        {editable && (
          <Button size="sm" onClick={() => setEditing("new")}>
            <Plus /> {t("criteria.new")}
          </Button>
        )}
      </div>

      {criteria.length === 0 ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <ListChecks />
            </EmptyMedia>
            <EmptyTitle>{t("criteria.emptyTitle")}</EmptyTitle>
            <EmptyDescription>
              {editable ? t("criteria.emptyEditable") : t("criteria.emptyText")}
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <ul className="bg-card divide-y overflow-hidden rounded-xl border">
          {filtered.map((c) => (
            <li key={c.id} className="p-3 sm:px-4">
              <div className="flex items-start gap-3">
                <button
                  type="button"
                  className="min-w-0 flex-1 text-left"
                  onClick={() => setExpanded(expanded === c.id ? null : c.id)}
                  aria-expanded={expanded === c.id}
                >
                  <div className="flex items-baseline gap-2">
                    <span className="text-muted-foreground shrink-0 font-mono text-xs">
                      {c.publicId}
                    </span>
                    <span className="font-medium">{c.name}</span>
                  </div>
                  {c.tags.length > 0 && (
                    <div className="mt-1 flex flex-wrap gap-1">
                      {c.tags.map((tg) => (
                        <Badge key={tg} variant="outline" className="text-[11px]">
                          {tg}
                        </Badge>
                      ))}
                    </div>
                  )}
                </button>
                {editable && (
                  <DropdownMenu>
                    <DropdownMenuTrigger
                      render={
                        <Button variant="ghost" size="icon-sm" aria-label={t("common.actions")} />
                      }
                    >
                      <MoreHorizontal />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => setEditing(c)}>
                        <Pencil /> {t("common.edit")}
                      </DropdownMenuItem>
                      <DropdownMenuItem variant="destructive" onClick={() => setDeleting(c)}>
                        <Trash2 /> {t("common.delete")}
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                )}
              </div>
              {expanded === c.id && (
                <div className="mt-2 border-t pt-2">
                  {c.description ? (
                    <Markdown>{c.description}</Markdown>
                  ) : (
                    <p className="text-muted-foreground text-sm">{t("criteria.noDescription")}</p>
                  )}
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      <Dialog open={editing !== null} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>{editing === "new" ? t("criteria.new") : t("criteria.edit")}</DialogTitle>
            <DialogDescription>{t("criteria.dialogDescription")}</DialogDescription>
          </DialogHeader>
          {editing !== null && (
            <CriterionForm
              key={editing === "new" ? "new" : editing.id}
              libraryId={libraryId}
              criterion={editing === "new" ? undefined : editing}
              onDone={() => setEditing(null)}
            />
          )}
        </DialogContent>
      </Dialog>
      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={t("criteria.deleteTitle")}
        description={deleting ? t("criteria.deleteText", { id: deleting.publicId }) : undefined}
        confirmLabel={t("common.delete")}
        successMessage={t("criteria.deleted")}
        onConfirm={() => deleteCriterionAction(deleting!.id)}
      />
    </div>
  );
}
