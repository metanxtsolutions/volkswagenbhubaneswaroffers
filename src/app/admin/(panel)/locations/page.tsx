import { asc } from "drizzle-orm";
import Link from "next/link";
import { AdminHeader, AdminLink, Badge, Table } from "@/components/admin/ui";
import { db } from "@/db";
import { locations } from "@/db/schema";
import { requireAdmin } from "@/lib/auth/dal";
import { LOCATION_TYPE_LABELS } from "@/lib/maps";

export const metadata = { title: "Locations" };

export default async function LocationsAdmin() {
  await requireAdmin();
  const rows = await db.select().from(locations).orderBy(asc(locations.sortOrder));
  return (
    <>
      <AdminHeader title="Showrooms & workshops" subtitle="Unverified addresses were taken from public directory listings. Please confirm them." actions={<AdminLink href="/admin/locations/new">Add location</AdminLink>} />
      <Table head={["Location", "Type", "Address", "Phone", "Status"]}>
        {rows.map((l) => (
          <tr key={l.id} className="hover:bg-mist/40">
            <td className="px-4 py-3"><Link href={`/admin/locations/${l.id}`} className="font-semibold text-vw-blue hover:underline">{l.name}</Link></td>
            <td className="px-4 py-3">{LOCATION_TYPE_LABELS[l.type]}</td>
            <td className="px-4 py-3 text-xs">{l.addressLine || <span className="text-danger">Missing</span>}</td>
            <td className="px-4 py-3 text-xs">{l.phone || <span className="text-danger">Missing</span>}</td>
            <td className="px-4 py-3 space-x-1">{l.isVerified ? <Badge tone="green">Verified</Badge> : <Badge tone="amber">Needs verification</Badge>}{!l.isPublished && <Badge>Hidden</Badge>}</td>
          </tr>
        ))}
      </Table>
    </>
  );
}
