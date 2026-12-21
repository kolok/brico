import { prisma } from "@/lib/db";
import { getCurrentUser, getOrgContext } from "@/lib/session";
import { can } from "@/lib/permissions";
import { criteriaToCsv } from "@/lib/import/export";
import { naturalSortBy } from "@/lib/natural-sort";

/** CSV export of a library (re-importable). Org libraries: library:view; global: any signed-in user. */
export async function GET(
  _request: Request,
  { params }: RouteContext<"/api/libraries/[id]/export">,
) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) return new Response("Unauthorized", { status: 401 });
  const library = await prisma.auditLibrary.findUnique({
    where: { id },
    include: { criteria: { include: { tags: { select: { name: true } } } } },
  });
  if (!library) return new Response("Not found", { status: 404 });
  if (library.organizationId) {
    const ctx = await getOrgContext();
    if (!ctx || ctx.organization.id !== library.organizationId || !can(ctx.role, "library:view")) {
      return new Response("Not found", { status: 404 });
    }
  }
  const csv = criteriaToCsv(
    library.slug,
    naturalSortBy(library.criteria, (c) => c.publicId),
  );
  return new Response(`\uFEFF${csv}`, {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="${library.slug}.csv"`,
    },
  });
}
