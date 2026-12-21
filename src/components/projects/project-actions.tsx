"use client";

import { useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ConfirmDialog } from "@/components/common/confirm-button";
import { deleteProjectAction } from "@/server/actions/projects";

export function ProjectActions({
  project,
  canUpdate,
  canDelete,
}: {
  project: { id: string; slug: string; name: string };
  canUpdate: boolean;
  canDelete: boolean;
}) {
  const t = useTranslations();
  const [deleting, setDeleting] = useState(false);
  if (!canUpdate && !canDelete) return null;
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={<Button variant="outline" size="icon" aria-label={t("common.actions")} />}
        >
          <MoreHorizontal />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {canUpdate && (
            <DropdownMenuItem render={<Link href={`/projects/${project.slug}/edit`} />}>
              <Pencil /> {t("common.edit")}
            </DropdownMenuItem>
          )}
          {canDelete && (
            <DropdownMenuItem variant="destructive" onClick={() => setDeleting(true)}>
              <Trash2 /> {t("common.delete")}
            </DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
      <ConfirmDialog
        open={deleting}
        onOpenChange={setDeleting}
        title={t("projects.deleteTitle")}
        description={t("projects.deleteText", { name: project.name })}
        confirmLabel={t("common.delete")}
        onConfirm={() => deleteProjectAction(project.id)}
      />
    </>
  );
}
