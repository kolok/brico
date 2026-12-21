import { redirect } from "next/navigation";
import { requireUser } from "@/lib/session";

/** Platform administration: super-admins only. */
export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  const user = await requireUser();
  if (!user.isSuperAdmin) redirect("/forbidden");
  return children;
}
