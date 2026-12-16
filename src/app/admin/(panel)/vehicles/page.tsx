import { asc } from "drizzle-orm";
import Link from "next/link";
import { AdminHeader, AdminLink, Badge, Table } from "@/components/admin/ui";
import { db } from "@/db";
import { vehicles } from "@/db/schema";
import { requireAdmin } from "@/lib/auth/dal";
import { CATEGORY_LABELS, formatLakh } from "@/lib/format";

export const metadata = { title: "Vehicles" };

export default async function VehiclesAdmin() {
  await requireAdmin();
  const rows = await db.select().from(vehicles).orderBy(asc(vehicles.sortOrder), asc(vehicles.name));
  return (
    <>
      <AdminHeader title="Vehicles" subtitle={`${rows.length} models`} actions={<AdminLink href="/admin/vehicles/new">Add vehicle</AdminLink>} />
      <Table head={["Model", "Category", "Price", "Images", "Status", "Order"]}>
        {rows.map((v) => (
          <tr key={v.id} className="hover:bg-mist/40">
            <td className="px-4 py-3"><Link href={`/admin/vehicles/${v.id}`} className="font-semibold text-vw-blue hover:underline">{v.name}</Link><div className="text-xs text-muted">/cars/{v.slug}</div></td>
            <td className="px-4 py-3">{CATEGORY_LABELS[v.category] ?? "Fleet (not on the site)"}</td>
            <td className="px-4 py-3">{v.startingPrice && v.priceSourceUrl ? formatLakh(v.startingPrice) : <span className="text-muted">On request</span>}</td>
            <td className="px-4 py-3">{v.cardImage ? <Badge tone="green">Uploaded</Badge> : <Badge tone="amber">Illustration</Badge>}</td>
            <td className="px-4 py-3 space-x-1">
              {v.isPublished ? <Badge tone="green">Published</Badge> : <Badge>Hidden</Badge>}
              {v.isFeatured && <Badge tone="blue">Featured</Badge>}
              {v.isNewLaunch && <Badge tone="teal">New</Badge>}
            </td>
            <td className="px-4 py-3 text-muted">{v.sortOrder}</td>
          </tr>
        ))}
      </Table>
    </>
  );
}
