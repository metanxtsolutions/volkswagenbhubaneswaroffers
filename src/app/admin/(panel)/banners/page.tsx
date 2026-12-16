import { asc } from "drizzle-orm";
import Link from "next/link";
import { AdminHeader, AdminLink, Badge, Empty, Table } from "@/components/admin/ui";
import { db } from "@/db";
import { banners } from "@/db/schema";
import { requireAdmin } from "@/lib/auth/dal";

export const metadata = { title: "Banners" };

export default async function BannersAdmin() {
  await requireAdmin();
  const rows = await db.select().from(banners).orderBy(asc(banners.sortOrder));
  return (
    <>
      <AdminHeader title="Homepage banners" subtitle="Slides in the homepage hero, shown in sort order." actions={<AdminLink href="/admin/banners/new">Add banner</AdminLink>} />
      {rows.length === 0 ? <Empty>No banners.</Empty> : (
        <Table head={["Banner", "Link", "Image", "Status", "Order"]}>
          {rows.map((b) => (
            <tr key={b.id} className="hover:bg-mist/40">
              <td className="px-4 py-3"><Link href={`/admin/banners/${b.id}`} className="font-semibold text-vw-blue hover:underline">{b.title}</Link><div className="text-xs text-muted">{b.eyebrow}</div></td>
              <td className="px-4 py-3 text-xs text-muted">{b.ctaHref}</td>
              <td className="px-4 py-3">{b.image ? <Badge tone="green">Photo</Badge> : <Badge tone="amber">Illustration</Badge>}</td>
              <td className="px-4 py-3">{b.isActive ? <Badge tone="green">Active</Badge> : <Badge>Inactive</Badge>}</td>
              <td className="px-4 py-3 text-muted">{b.sortOrder}</td>
            </tr>
          ))}
        </Table>
      )}
    </>
  );
}
