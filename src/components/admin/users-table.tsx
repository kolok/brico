"use client";

import { useTransition } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useActionToast } from "@/components/common/use-action-feedback";
import { setSuperAdminAction } from "@/server/actions/admin";

export type AdminUserRow = {
  id: string;
  name: string | null;
  email: string;
  createdAt: string;
  isSuperAdmin: boolean;
  organizations: number;
  providers: string[];
};

export function UsersTable({
  users,
  currentUserId,
}: {
  users: AdminUserRow[];
  currentUserId: string;
}) {
  const t = useTranslations("admin");
  const format = useFormatter();
  const toastResult = useActionToast();
  const [pending, start] = useTransition();
  return (
    <div className="bg-card overflow-x-auto rounded-xl border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>{t("user")}</TableHead>
            <TableHead className="hidden md:table-cell">{t("signIn")}</TableHead>
            <TableHead className="hidden text-right sm:table-cell">{t("organizations")}</TableHead>
            <TableHead className="hidden lg:table-cell">{t("createdAt")}</TableHead>
            <TableHead className="text-right">{t("superAdmin")}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {users.map((u) => (
            <TableRow key={u.id}>
              <TableCell className="max-w-56">
                <div className="truncate font-medium">{u.name || "—"}</div>
                <div className="text-muted-foreground truncate text-xs">{u.email}</div>
              </TableCell>
              <TableCell className="hidden md:table-cell">
                <div className="flex flex-wrap gap-1">
                  {u.providers.map((p) => (
                    <Badge key={p} variant="outline">
                      {p}
                    </Badge>
                  ))}
                </div>
              </TableCell>
              <TableCell className="hidden text-right tabular-nums sm:table-cell">
                {u.organizations}
              </TableCell>
              <TableCell className="text-muted-foreground hidden lg:table-cell">
                {format.dateTime(new Date(u.createdAt), { dateStyle: "medium" })}
              </TableCell>
              <TableCell className="text-right">
                <Switch
                  checked={u.isSuperAdmin}
                  disabled={pending || u.id === currentUserId}
                  aria-label={t("superAdmin")}
                  onCheckedChange={(value) =>
                    start(async () => {
                      toastResult(await setSuperAdminAction(u.id, value), t("updated"));
                    })
                  }
                />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
