"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useFormatter, useTranslations } from "next-intl";
import { MessageSquare, Pencil, Trash2 } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Spinner } from "@/components/ui/spinner";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { ConfirmDialog } from "@/components/common/confirm-button";
import { Markdown } from "@/components/common/markdown";
import { useActionToast } from "@/components/common/use-action-feedback";
import { userInitials } from "@/components/layout/user-menu";
import {
  addCommentAction,
  deleteCommentAction,
  updateCommentAction,
} from "@/server/actions/comments";

export type CommentView = {
  id: string;
  body: string;
  createdAt: string;
  updatedAt: string;
  author: { id: string; name: string | null; email: string; image: string | null };
};

function CommentEditor({
  initial = "",
  onSubmit,
  onCancel,
  submitLabel,
}: {
  initial?: string;
  onSubmit: (body: string) => Promise<boolean>;
  onCancel?: () => void;
  submitLabel: string;
}) {
  const t = useTranslations("common");
  const tc = useTranslations("comments");
  const [body, setBody] = useState(initial);
  const [pending, start] = useTransition();
  return (
    <form
      className="space-y-2"
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          if (await onSubmit(body)) setBody("");
        });
      }}
    >
      <Textarea
        value={body}
        onChange={(e) => setBody(e.target.value)}
        rows={3}
        placeholder={tc("placeholder")}
        aria-label={tc("placeholder")}
        onKeyDown={(e) => {
          if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) e.currentTarget.form?.requestSubmit();
        }}
      />
      <div className="flex justify-end gap-2">
        {onCancel && (
          <Button type="button" variant="ghost" size="sm" onClick={onCancel}>
            {t("cancel")}
          </Button>
        )}
        <Button type="submit" size="sm" disabled={pending || !body.trim()}>
          {pending && <Spinner />} {submitLabel}
        </Button>
      </div>
    </form>
  );
}

export function Comments({
  auditCriterionId,
  comments,
  currentUserId,
  canCreate,
  canModerate,
}: {
  auditCriterionId: string;
  comments: CommentView[];
  currentUserId: string;
  canCreate: boolean;
  canModerate: boolean;
}) {
  const t = useTranslations("comments");
  const format = useFormatter();
  const router = useRouter();
  const toastResult = useActionToast();
  const [editing, setEditing] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);

  return (
    <div className="space-y-4">
      {comments.length === 0 ? (
        <Empty className="border border-dashed">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <MessageSquare />
            </EmptyMedia>
            <EmptyTitle>{t("emptyTitle")}</EmptyTitle>
            <EmptyDescription>{t("emptyText")}</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <ol className="space-y-3">
          {comments.map((c) => {
            const mine = c.author.id === currentUserId;
            return (
              <li key={c.id} className="flex gap-3">
                <Avatar className="mt-0.5 size-8">
                  {c.author.image && <AvatarImage src={c.author.image} alt="" />}
                  <AvatarFallback className="text-xs">
                    {userInitials(c.author.name, c.author.email)}
                  </AvatarFallback>
                </Avatar>
                <div className="bg-card min-w-0 flex-1 rounded-xl border px-3 py-2">
                  <div className="flex flex-wrap items-center gap-x-2 text-sm">
                    <span className="font-medium">{c.author.name || c.author.email}</span>
                    <time className="text-muted-foreground text-xs" dateTime={c.createdAt}>
                      {format.relativeTime(new Date(c.createdAt))}
                    </time>
                    {c.updatedAt !== c.createdAt && (
                      <span className="text-muted-foreground text-xs">· {t("edited")}</span>
                    )}
                    <span className="ml-auto flex gap-0.5">
                      {mine && canCreate && editing !== c.id && (
                        <Button
                          variant="ghost"
                          size="icon-xs"
                          aria-label={t("edit")}
                          onClick={() => setEditing(c.id)}
                        >
                          <Pencil />
                        </Button>
                      )}
                      {((mine && canCreate) || canModerate) && (
                        <Button
                          variant="ghost"
                          size="icon-xs"
                          aria-label={t("delete")}
                          onClick={() => setDeleting(c.id)}
                        >
                          <Trash2 />
                        </Button>
                      )}
                    </span>
                  </div>
                  {editing === c.id ? (
                    <div className="mt-2">
                      <CommentEditor
                        initial={c.body}
                        submitLabel={t("save")}
                        onCancel={() => setEditing(null)}
                        onSubmit={async (body) => {
                          const ok = toastResult(await updateCommentAction(c.id, body));
                          if (ok) {
                            setEditing(null);
                            router.refresh();
                          }
                          return false;
                        }}
                      />
                    </div>
                  ) : (
                    <Markdown className="mt-1">{c.body}</Markdown>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      )}
      {canCreate && (
        <CommentEditor
          submitLabel={t("add")}
          onSubmit={async (body) => {
            const ok = toastResult(await addCommentAction(auditCriterionId, body));
            if (ok) router.refresh();
            return ok;
          }}
        />
      )}
      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={t("deleteTitle")}
        description={t("deleteText")}
        onConfirm={async () => {
          const result = await deleteCommentAction(deleting!);
          if (result.ok) router.refresh();
          return result;
        }}
      />
    </div>
  );
}
