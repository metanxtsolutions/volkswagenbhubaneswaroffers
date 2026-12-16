import { asc } from "drizzle-orm";
import Link from "next/link";
import { AdminHeader, AdminLink, Badge, Empty, Table } from "@/components/admin/ui";
import { db } from "@/db";
import { offers } from "@/db/schema";
import { requireAdmin } from "@/lib/auth/dal";
import { formatDate } from "@/lib/format";
import { todayIST } from "@/lib/utils";

export const metadata = { title: "Offers" };

export default async function OffersAdmin() {
  await requireAdmin();
  const rows = await db.select().from(offers).orderBy(asc(offers.sortOrder), asc(offers.validTo));
  const today = todayIST();
  return (
    <>
      <AdminHeader title="Offers & promotions" subtitle="An offer appears on the site only while it is published, verified and within its dates." actions={<AdminLink href="/admin/offers/new">Add offer</AdminLink>} />
      {rows.length === 0 ? <Empty>No offers yet.</Empty> : (
        <Table head={["Offer", "Validity", "Status"]}>
          {rows.map((o) => {
            const live = o.isPublished && o.isVerified && o.validFrom <= today && o.validTo >= today;
            const expired = o.validTo < today;
            return (
              <tr key={o.id} className="hover:bg-mist/40">
                <td className="px-4 py-3"><Link href={`/admin/offers/${o.id}`} className="font-semibold text-vw-blue hover:underline">{o.title}</Link></td>
                <td className="px-4 py-3 whitespace-nowrap">{formatDate(o.validFrom)} – {formatDate(o.validTo)}</td>
                <td className="px-4 py-3 space-x-1">
                  {live ? <Badge tone="green">Live</Badge> : expired ? <Badge tone="red">Expired</Badge> : o.isPublished ? <Badge tone="amber">Scheduled</Badge> : <Badge>Draft</Badge>}
                  {!o.isVerified && <Badge tone="amber">Unverified</Badge>}
                </td>
              </tr>
            );
          })}
        </Table>
      )}
    </>
  );
}
