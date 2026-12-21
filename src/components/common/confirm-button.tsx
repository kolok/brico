"use client";

import { useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import type { ActionResult } from "@/lib/action";
import { useActionToast } from "./use-action-feedback";

type ConfirmProps = {
  title: string;
  description?: React.ReactNode;
  confirmLabel?: string;
  onConfirm: () => Promise<ActionResult<unknown>>;
  successMessage?: string;
  destructive?: boolean;
};

/** Controlled confirmation dialog running a Server Action. */
export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel,
  onConfirm,
  successMessage,
  destructive = true,
}: ConfirmProps & { open: boolean; onOpenChange: (open: boolean) => void }) {
  const t = useTranslations("common");
  const [pending, start] = useTransition();
  const toastResult = useActionToast();
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          {description && <AlertDialogDescription>{description}</AlertDialogDescription>}
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>{t("cancel")}</AlertDialogCancel>
          <Button
            variant={destructive ? "destructive" : "default"}
            disabled={pending}
            onClick={() =>
              start(async () => {
                const result = await onConfirm();
                if (toastResult(result, successMessage)) onOpenChange(false);
              })
            }
          >
            {pending && <Spinner />}
            {confirmLabel ?? t("confirm")}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

/** A button that asks for confirmation, then runs a Server Action. */
export function ConfirmButton({
  variant = "destructive",
  size,
  children,
  className,
  ...confirm
}: ConfirmProps & {
  variant?: React.ComponentProps<typeof Button>["variant"];
  size?: React.ComponentProps<typeof Button>["size"];
  children?: React.ReactNode;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button
        type="button"
        variant={variant}
        size={size}
        className={className}
        onClick={() => setOpen(true)}
      >
        {children}
      </Button>
      <ConfirmDialog
        {...confirm}
        destructive={variant === "destructive"}
        open={open}
        onOpenChange={setOpen}
      />
    </>
  );
}
