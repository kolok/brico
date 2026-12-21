"use client";

import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { ConfirmButton } from "@/components/common/confirm-button";
import { useActionToast } from "@/components/common/use-action-feedback";
import {
  deleteOrganizationAction,
  setDefaultOrganizationAction,
} from "@/server/actions/organizations";
import { leaveOrganizationAction } from "@/server/actions/members";
import { useTransition } from "react";

export function OrganizationPreferences({
  isDefault,
  canDelete,
  name,
}: {
  isDefault: boolean;
  canDelete: boolean;
  name: string;
}) {
  const t = useTranslations("organization");
  const router = useRouter();
  const toastResult = useActionToast();
  const [pending, start] = useTransition();
  return (
    <div className="space-y-6">
      <div className="bg-card flex flex-col gap-3 rounded-xl border p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="font-medium">{t("defaultTitle")}</h3>
          <p className="text-muted-foreground text-sm">
            {isDefault ? t("isDefault") : t("defaultText")}
          </p>
        </div>
        {!isDefault && (
          <Button
            variant="outline"
            disabled={pending}
            onClick={() =>
              start(async () => {
                toastResult(await setDefaultOrganizationAction(), t("defaultSet"));
              })
            }
          >
            {t("makeDefault")}
          </Button>
        )}
      </div>
      <div className="border-destructive/30 space-y-3 rounded-xl border p-4">
        <h3 className="text-destructive font-medium">{t("dangerZone")}</h3>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-muted-foreground text-sm">{t("leaveText")}</p>
          <ConfirmButton
            variant="outline"
            title={t("leaveTitle")}
            description={t("leaveConfirm", { name })}
            confirmLabel={t("leave")}
            onConfirm={async () => {
              const result = await leaveOrganizationAction();
              if (result.ok) {
                router.push("/dashboard");
                router.refresh();
              }
              return result;
            }}
          >
            {t("leave")}
          </ConfirmButton>
        </div>
        {canDelete && (
          <div className="flex flex-col gap-3 border-t pt-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-muted-foreground text-sm">{t("deleteText")}</p>
            <ConfirmButton
              title={t("deleteTitle")}
              description={t("deleteConfirm", { name })}
              confirmLabel={t("delete")}
              onConfirm={() => deleteOrganizationAction()}
            >
              {t("delete")}
            </ConfirmButton>
          </div>
        )}
      </div>
    </div>
  );
}
