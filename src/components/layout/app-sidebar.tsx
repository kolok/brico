"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import {
  Bot,
  Building2,
  FolderKanban,
  Globe,
  LayoutDashboard,
  Library,
  ShieldCheck,
  Tags,
  Users,
} from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  useSidebar,
} from "@/components/ui/sidebar";
import { OrgSwitcher, type OrgSwitcherProps } from "./org-switcher";

type Item = { href: string; label: string; icon: React.ComponentType<{ className?: string }> };

export function AppSidebar({
  org,
  canManageOrg,
  isSuperAdmin,
}: {
  org: OrgSwitcherProps;
  canManageOrg: boolean;
  isSuperAdmin: boolean;
}) {
  const t = useTranslations("nav");
  const pathname = usePathname();
  const { setOpenMobile } = useSidebar();

  const main: Item[] = [
    { href: "/dashboard", label: t("dashboard"), icon: LayoutDashboard },
    { href: "/projects", label: t("projects"), icon: FolderKanban },
    { href: "/libraries", label: t("libraries"), icon: Library },
  ];
  const settings: Item[] = [
    { href: "/settings/organization", label: t("organization"), icon: Building2 },
    { href: "/settings/members", label: t("members"), icon: Users },
    ...(canManageOrg
      ? [
          { href: "/settings/tags", label: t("tags"), icon: Tags },
          { href: "/settings/ai-providers", label: t("aiProviders"), icon: Bot },
        ]
      : []),
  ];
  const admin: Item[] = [
    { href: "/admin/libraries", label: t("globalLibraries"), icon: Globe },
    { href: "/admin/users", label: t("users"), icon: ShieldCheck },
  ];

  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

  const renderGroup = (label: string | null, items: Item[]) => (
    <SidebarGroup>
      {label && <SidebarGroupLabel>{label}</SidebarGroupLabel>}
      <SidebarGroupContent>
        <SidebarMenu>
          {items.map((item) => (
            <SidebarMenuItem key={item.href}>
              <SidebarMenuButton
                isActive={isActive(item.href)}
                tooltip={item.label}
                render={<Link href={item.href} onClick={() => setOpenMobile(false)} />}
              >
                <item.icon />
                <span>{item.label}</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          ))}
        </SidebarMenu>
      </SidebarGroupContent>
    </SidebarGroup>
  );

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <OrgSwitcher {...org} />
      </SidebarHeader>
      <SidebarContent>
        {renderGroup(null, main)}
        {renderGroup(t("settings"), settings)}
        {isSuperAdmin && renderGroup(t("platform"), admin)}
      </SidebarContent>
      <SidebarFooter>
        <div className="text-sidebar-foreground/50 px-2 pb-1 text-[11px] group-data-[collapsible=icon]:hidden">
          COSQUA
        </div>
      </SidebarFooter>
      <SidebarRail label={t("toggleSidebar")} />
    </Sidebar>
  );
}
