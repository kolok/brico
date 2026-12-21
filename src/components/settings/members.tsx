"use client";

import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { UserMinus, UserPlus } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { ConfirmDialog } from "@/components/common/confirm-button";
import { SubmitButton } from "@/components/common/submit-button";
import {
  useActionToast,
  useErrorMessage,
  useFieldError,
} from "@/components/common/use-action-feedback";
import { userInitials } from "@/components/layout/user-menu";
import {
  addMemberAction,
  changeMemberRoleAction,
  removeMemberAction,
} from "@/server/actions/members";

const ROLES = ["ADMIN", "WRITER", "READER"] as const;

export type MemberRow = {
  id: string;
  role: (typeof ROLES)[number];
  user: { id: string; name: string | null; email: string; image: string | null };
};

function AddMemberForm() {
  const t = useTranslations();
  const fieldError = useFieldError();
  const errorMessage = useErrorMessage();
  const formRef = useRef<HTMLFormElement>(null);
  const [state, action] = useActionState(addMemberAction, null);
  const fe = state && !state.ok ? state.fieldErrors : undefined;
  useEffect(() => {
    if (!state) return;
    if (state.ok) {
      toast.success(t("members.added"));
      formRef.current?.reset();
    } else if (!state.fieldErrors) toast.error(errorMessage(state.error));
  }, [state, t, errorMessage]);
  const emailError = fieldError(fe, "email");
  return (
    <form ref={formRef} action={action} className="bg-card rounded-xl border p-4">
      <h2 className="mb-1 font-medium">{t("members.addTitle")}</h2>
      <p className="text-muted-foreground mb-3 text-sm">{t("members.addText")}</p>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Input
          name="email"
          type="email"
          required
          placeholder="email@example.com"
          aria-label={t("auth.email")}
          aria-invalid={!!emailError}
          className="sm:flex-1"
        />
        <NativeSelect
          name="role"
          defaultValue="WRITER"
          aria-label={t("members.role")}
          className="w-full sm:w-40"
        >
          {ROLES.map((r) => (
            <NativeSelectOption key={r} value={r}>
              {t(`roles.${r}`)}
            </NativeSelectOption>
          ))}
        </NativeSelect>
        <SubmitButton>
          <UserPlus /> {t("members.add")}
        </SubmitButton>
      </div>
      {emailError && <p className="text-destructive mt-2 text-sm">{emailError}</p>}
    </form>
  );
}

export function Members({
  members,
  currentUserId,
  canManage,
}: {
  members: MemberRow[];
  currentUserId: string;
  canManage: boolean;
}) {
  const t = useTranslations();
  const toastResult = useActionToast();
  const [pending, start] = useTransition();
  const [removing, setRemoving] = useState<MemberRow | null>(null);

  return (
    <div className="space-y-6">
      {canManage && <AddMemberForm />}
      <section className="space-y-3">
        <div className="grid gap-2 text-sm sm:grid-cols-3">
          {ROLES.map((r) => (
            <div key={r} className="bg-muted/30 rounded-lg border p-3">
              <div className="font-medium">{t(`roles.${r}`)}</div>
              <div className="text-muted-foreground text-xs">{t(`roles.${r}_desc`)}</div>
            </div>
          ))}
        </div>
        <ul className="bg-card divide-y rounded-xl border">
          {members.map((m) => (
            <li key={m.id} className="flex flex-col gap-3 p-3 sm:flex-row sm:items-center sm:px-4">
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <Avatar className="size-9">
                  {m.user.image && <AvatarImage src={m.user.image} alt="" />}
                  <AvatarFallback className="text-xs">
                    {userInitials(m.user.name, m.user.email)}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0">
                  <div className="truncate font-medium">
                    {m.user.name || m.user.email}
                    {m.user.id === currentUserId && (
                      <Badge variant="secondary" className="ml-2">
                        {t("members.you")}
                      </Badge>
                    )}
                  </div>
                  <div className="text-muted-foreground truncate text-xs">{m.user.email}</div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {canManage ? (
                  <NativeSelect
                    value={m.role}
                    disabled={pending}
                    aria-label={t("members.role")}
                    className="w-full sm:w-40"
                    onChange={(e) => {
                      const role = e.target.value;
                      start(async () => {
                        toastResult(
                          await changeMemberRoleAction(m.id, role),
                          t("members.roleChanged"),
                        );
                      });
                    }}
                  >
                    {ROLES.map((r) => (
                      <NativeSelectOption key={r} value={r}>
                        {t(`roles.${r}`)}
                      </NativeSelectOption>
                    ))}
                  </NativeSelect>
                ) : (
                  <Badge variant="outline">{t(`roles.${m.role}`)}</Badge>
                )}
                {canManage && m.user.id !== currentUserId && (
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={t("members.remove")}
                    onClick={() => setRemoving(m)}
                  >
                    <UserMinus />
                  </Button>
                )}
              </div>
            </li>
          ))}
        </ul>
      </section>
      <ConfirmDialog
        open={removing !== null}
        onOpenChange={(o) => !o && setRemoving(null)}
        title={t("members.removeTitle")}
        description={
          removing
            ? t("members.removeText", { name: removing.user.name || removing.user.email })
            : undefined
        }
        confirmLabel={t("members.remove")}
        successMessage={t("members.removed")}
        onConfirm={() => removeMemberAction(removing!.id)}
      />
    </div>
  );
}
