"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Download, MoreHorizontal, Pencil, Trash2, Upload } from "lucide-react";
import Link from "next/link";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ConfirmDialog } from "@/components/common/confirm-button";
import { deleteLibraryAction } from "@/server/actions/libraries";
import { LibraryForm } from "./library-form";

export function LibraryActions({
  library,
  scope,
  editable,
  importHref,
}: {
  library: { id: string; name: string; description: string; tags: string[] };
  scope: "org" | "global";
  editable: boolean;
  importHref: string;
}) {
  const t = useTranslations();
  const [dialog, setDialog] = useState<"edit" | "delete" | null>(null);
  return (
    <>
      <a
        href={`/api/libraries/${library.id}/export`}
        className={buttonVariants({ variant: "outline" })}
      >
        <Download /> {t("libraries.export")}
      </a>
      {editable && (
        <DropdownMenu>
          <DropdownMenuTrigger
            render={<Button variant="outline" size="icon" aria-label={t("common.actions")} />}
          >
            <MoreHorizontal />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => setDialog("edit")}>
              <Pencil /> {t("common.edit")}
            </DropdownMenuItem>
            <DropdownMenuItem render={<Link href={importHref} />}>
              <Upload /> {t("libraries.importInto")}
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem variant="destructive" onClick={() => setDialog("delete")}>
              <Trash2 /> {t("common.delete")}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      )}
      <Dialog open={dialog === "edit"} onOpenChange={(o) => !o && setDialog(null)}>
        <DialogContent className="sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>{t("libraries.edit")}</DialogTitle>
            <DialogDescription>{library.name}</DialogDescription>
          </DialogHeader>
          {dialog === "edit" && (
            <LibraryForm scope={scope} library={library} onSaved={() => setDialog(null)} />
          )}
        </DialogContent>
      </Dialog>
      <ConfirmDialog
        open={dialog === "delete"}
        onOpenChange={(o) => !o && setDialog(null)}
        title={t("libraries.deleteTitle")}
        description={t("libraries.deleteText", { name: library.name })}
        confirmLabel={t("common.delete")}
        onConfirm={() => deleteLibraryAction(library.id)}
      />
    </>
  );
}
