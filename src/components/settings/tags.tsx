"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Check, Pencil, Plus, Tags as TagsIcon, Trash2, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { ConfirmDialog } from "@/components/common/confirm-button";
import { SubmitButton } from "@/components/common/submit-button";
import { useErrorMessage, useFieldError } from "@/components/common/use-action-feedback";
import { deleteTagAction, saveTagAction } from "@/server/actions/tags";

export type TagRow = { id: string; name: string; usage: number };

function TagForm({ tag, onDone }: { tag?: TagRow; onDone?: () => void }) {
  const t = useTranslations();
  const fieldError = useFieldError();
  const errorMessage = useErrorMessage();
  const formRef = useRef<HTMLFormElement>(null);
  const [state, action] = useActionState(saveTagAction, null);
  const fe = state && !state.ok ? state.fieldErrors : undefined;
  useEffect(() => {
    if (!state) return;
    if (state.ok) {
      toast.success(t("tags.saved"));
      formRef.current?.reset();
      onDone?.();
    } else if (!state.fieldErrors) toast.error(errorMessage(state.error));
  }, [state, t, errorMessage, onDone]);
  const error = fieldError(fe, "name") ?? fieldError(fe, "_");
  return (
    <form ref={formRef} action={action} className="flex flex-1 flex-col gap-1">
      {tag && <input type="hidden" name="id" value={tag.id} />}
      <div className="flex gap-2">
        <Input
          name="name"
          defaultValue={tag?.name}
          required
          maxLength={100}
          placeholder={t("tags.placeholder")}
          aria-label={t("tags.name")}
          autoFocus={!!tag}
        />
        {tag ? (
          <>
            <SubmitButton size="icon" aria-label={t("common.save")}>
              <Check />
            </SubmitButton>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={t("common.cancel")}
              onClick={onDone}
            >
              <X />
            </Button>
          </>
        ) : (
          <SubmitButton>
            <Plus /> {t("tags.add")}
          </SubmitButton>
        )}
      </div>
      {error && <p className="text-destructive text-sm">{error}</p>}
    </form>
  );
}

export function TagsManager({ tags }: { tags: TagRow[] }) {
  const t = useTranslations("tags");
  const [editing, setEditing] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<TagRow | null>(null);
  return (
    <div className="max-w-2xl space-y-4">
      <div className="bg-card rounded-xl border p-4">
        <TagForm />
      </div>
      {tags.length === 0 ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <TagsIcon />
            </EmptyMedia>
            <EmptyTitle>{t("emptyTitle")}</EmptyTitle>
            <EmptyDescription>{t("emptyText")}</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <ul className="bg-card divide-y rounded-xl border">
          {tags.map((tag) => (
            <li key={tag.id} className="flex items-center gap-2 px-3 py-2 sm:px-4">
              {editing === tag.id ? (
                <TagForm tag={tag} onDone={() => setEditing(null)} />
              ) : (
                <>
                  <Badge variant="outline" className="text-sm">
                    {tag.name}
                  </Badge>
                  <span className="text-muted-foreground text-xs">
                    {t("usage", { count: tag.usage })}
                  </span>
                  <span className="ml-auto flex">
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label={t("rename")}
                      onClick={() => setEditing(tag.id)}
                    >
                      <Pencil />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label={t("delete")}
                      onClick={() => setDeleting(tag)}
                    >
                      <Trash2 />
                    </Button>
                  </span>
                </>
              )}
            </li>
          ))}
        </ul>
      )}
      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={t("deleteTitle")}
        description={deleting ? t("deleteText", { name: deleting.name }) : undefined}
        successMessage={t("deleted")}
        onConfirm={() => deleteTagAction(deleting!.id)}
      />
    </div>
  );
}
