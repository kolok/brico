"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Archive, ArchiveRestore, MoreHorizontal, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ConfirmDialog } from "@/components/common/confirm-button";
import { deleteAuditAction, setAuditStatusAction } from "@/server/actions/audits";

export function AuditActions({
  audit,
  canUpdate,
  canDelete,
  variant = "ghost",
}: {
  audit: { id: string; name: string; status: "ACTIVE" | "ARCHIVED" };
  canUpdate: boolean;
  canDelete: boolean;
  variant?: "ghost" | "outline";
}) {
  const t = useTranslations();
  const [dialog, setDialog] = useState<"archive" | "unarchive" | "delete" | null>(null);
  if (!canUpdate && !canDelete) return null;
  const archived = audit.status === "ARCHIVED";
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              variant={variant}
              size={variant === "ghost" ? "icon-sm" : "icon"}
              aria-label={t("common.actions")}
            />
          }
        >
          <MoreHorizontal />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {canUpdate && (
            <DropdownMenuItem onClick={() => setDialog(archived ? "unarchive" : "archive")}>
              {archived ? <ArchiveRestore /> : <Archive />}
              {archived ? t("audits.unarchive") : t("audits.archive")}
            </DropdownMenuItem>
          )}
          {canDelete && (
            <DropdownMenuItem variant="destructive" onClick={() => setDialog("delete")}>
              <Trash2 /> {t("common.delete")}
            </DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
      <ConfirmDialog
        open={dialog === "archive" || dialog === "unarchive"}
        onOpenChange={(o) => !o && setDialog(null)}
        destructive={false}
        title={dialog === "unarchive" ? t("audits.unarchiveTitle") : t("audits.archiveTitle")}
        description={
          dialog === "unarchive"
            ? t("audits.unarchiveText")
            : t("audits.archiveText", { name: audit.name })
        }
        confirmLabel={dialog === "unarchive" ? t("audits.unarchive") : t("audits.archive")}
        successMessage={dialog === "unarchive" ? t("audits.unarchived") : t("audits.archived")}
        onConfirm={() => setAuditStatusAction(audit.id, archived ? "ACTIVE" : "ARCHIVED")}
      />
      <ConfirmDialog
        open={dialog === "delete"}
        onOpenChange={(o) => !o && setDialog(null)}
        title={t("audits.deleteTitle")}
        description={t("audits.deleteText", { name: audit.name })}
        confirmLabel={t("common.delete")}
        onConfirm={() => deleteAuditAction(audit.id)}
      />
    </>
  );
}
