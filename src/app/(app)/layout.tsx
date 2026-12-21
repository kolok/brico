import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { Separator } from "@/components/ui/separator";
import { AppSidebar } from "@/components/layout/app-sidebar";
import { UserMenu } from "@/components/layout/user-menu";
import { requireOrgContext } from "@/lib/session";
import { can } from "@/lib/permissions";
import { cookies } from "next/headers";
import { getTranslations } from "next-intl/server";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const ctx = await requireOrgContext();
  const t = await getTranslations("nav");
  const sidebarOpen = (await cookies()).get("sidebar_state")?.value !== "false";
  return (
    <SidebarProvider defaultOpen={sidebarOpen}>
      <AppSidebar
        org={{
          current: { id: ctx.organization.id, name: ctx.organization.name },
          role: ctx.role,
          organizations: ctx.organizations.map((o) => ({ id: o.id, name: o.name, role: o.role })),
        }}
        canManageOrg={can(ctx.role, "org:update")}
        isSuperAdmin={ctx.user.isSuperAdmin}
      />
      <SidebarInset className="min-w-0">
        <header className="bg-background/80 supports-[backdrop-filter]:bg-background/60 sticky top-0 z-20 flex h-14 shrink-0 items-center gap-2 border-b px-3 backdrop-blur sm:px-4">
          <SidebarTrigger className="-ml-1" label={t("toggleSidebar")} />
          <Separator orientation="vertical" className="mr-1 h-5" />
          <span className="text-muted-foreground truncate text-sm font-medium">
            {ctx.organization.name}
          </span>
          <div className="ml-auto flex items-center gap-2">
            <UserMenu user={ctx.user} />
          </div>
        </header>
        <div id="content" className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}
