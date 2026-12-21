"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Check, ChevronsUpDown, Plus } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { SidebarMenu, SidebarMenuButton, SidebarMenuItem } from "@/components/ui/sidebar";
import { switchOrganizationAction } from "@/server/actions/preferences";

export type OrgSwitcherProps = {
  current: { id: string; name: string };
  role: string;
  organizations: { id: string; name: string; role: string }[];
};

function initials(name: string) {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");
}

export function OrgSwitcher({ current, role, organizations }: OrgSwitcherProps) {
  const t = useTranslations();
  const router = useRouter();
  const [pending, start] = useTransition();

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <SidebarMenuButton
                size="lg"
                className="data-popup-open:bg-sidebar-accent"
                disabled={pending}
              />
            }
          >
            <div className="bg-sidebar-primary text-sidebar-primary-foreground flex aspect-square size-8 items-center justify-center rounded-lg text-xs font-semibold">
              {initials(current.name)}
            </div>
            <div className="grid flex-1 text-left text-sm leading-tight">
              <span className="truncate font-medium">{current.name}</span>
              <span className="text-sidebar-foreground/60 truncate text-xs">
                {t(`roles.${role}` as "roles.ADMIN")}
              </span>
            </div>
            <ChevronsUpDown className="ml-auto" />
          </DropdownMenuTrigger>
          <DropdownMenuContent className="min-w-60" align="start" side="bottom">
            <DropdownMenuGroup>
              <DropdownMenuLabel>{t("nav.organizations")}</DropdownMenuLabel>
              {organizations.map((o) => (
                <DropdownMenuItem
                  key={o.id}
                  onClick={() =>
                    o.id !== current.id &&
                    start(async () => {
                      await switchOrganizationAction(o.id);
                      router.push("/dashboard");
                      router.refresh();
                    })
                  }
                >
                  <div className="flex size-6 items-center justify-center rounded-md border text-[10px] font-semibold">
                    {initials(o.name)}
                  </div>
                  <span className="flex-1 truncate">{o.name}</span>
                  {o.id === current.id && <Check className="size-4" />}
                </DropdownMenuItem>
              ))}
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => router.push("/onboarding")}>
              <Plus className="size-4" />
              {t("nav.createOrganization")}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}
