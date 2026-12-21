"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { ExternalLink, Link2, MoreHorizontal, Pencil, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { ConfirmDialog } from "@/components/common/confirm-button";
import { deleteResourceAction } from "@/server/actions/resources";
import { ResourceDialog, type ResourceValue } from "./resource-dialog";

export function ResourceList({
  projectId,
  resources,
  canCreate,
  canUpdate,
  canDelete,
}: {
  projectId: string;
  resources: ResourceValue[];
  canCreate: boolean;
  canUpdate: boolean;
  canDelete: boolean;
}) {
  const t = useTranslations();
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<ResourceValue | null>(null);
  const [deleting, setDeleting] = useState<ResourceValue | null>(null);

  const addButton = canCreate && (
    <Button onClick={() => setCreating(true)} size="sm">
      <Plus /> {t("resources.new")}
    </Button>
  );

  return (
    <>
      {resources.length === 0 ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <Link2 />
            </EmptyMedia>
            <EmptyTitle>{t("resources.emptyTitle")}</EmptyTitle>
            <EmptyDescription>{t("resources.emptyText")}</EmptyDescription>
          </EmptyHeader>
          {addButton && <EmptyContent>{addButton}</EmptyContent>}
        </Empty>
      ) : (
        <div className="space-y-3">
          {addButton && <div className="flex justify-end">{addButton}</div>}
          <ul className="bg-card divide-y rounded-xl border">
            {resources.map((r) => (
              <li key={r.id} className="flex items-start gap-3 p-4">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium break-words">{r.name}</span>
                    <Badge variant="secondary">
                      {t(`resourceTypes.${r.type}` as "resourceTypes.FRONTEND_CODE")}
                    </Badge>
                  </div>
                  {r.url && (
                    <a
                      href={r.url}
                      target="_blank"
                      rel="noreferrer noopener"
                      className="text-primary mt-1 inline-flex max-w-full items-center gap-1 text-sm hover:underline"
                    >
                      <span className="truncate">{r.url}</span>
                      <ExternalLink className="size-3.5 shrink-0" />
                    </a>
                  )}
                  {r.description && (
                    <p className="text-muted-foreground mt-1 text-sm whitespace-pre-line">
                      {r.description}
                    </p>
                  )}
                </div>
                {(canUpdate || canDelete) && (
                  <DropdownMenu>
                    <DropdownMenuTrigger
                      render={
                        <Button variant="ghost" size="icon-sm" aria-label={t("common.actions")} />
                      }
                    >
                      <MoreHorizontal />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      {canUpdate && (
                        <DropdownMenuItem onClick={() => setEditing(r)}>
                          <Pencil /> {t("common.edit")}
                        </DropdownMenuItem>
                      )}
                      {canDelete && (
                        <DropdownMenuItem variant="destructive" onClick={() => setDeleting(r)}>
                          <Trash2 /> {t("common.delete")}
                        </DropdownMenuItem>
                      )}
                    </DropdownMenuContent>
                  </DropdownMenu>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
      <ResourceDialog projectId={projectId} open={creating} onOpenChange={setCreating} />
      <ResourceDialog
        key={editing?.id}
        projectId={projectId}
        resource={editing ?? undefined}
        open={editing !== null}
        onOpenChange={(o) => !o && setEditing(null)}
      />
      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={t("resources.deleteTitle")}
        description={deleting ? t("resources.deleteText", { name: deleting.name }) : undefined}
        confirmLabel={t("common.delete")}
        successMessage={t("resources.deleted")}
        onConfirm={() => deleteResourceAction(deleting!.id)}
      />
    </>
  );
}
