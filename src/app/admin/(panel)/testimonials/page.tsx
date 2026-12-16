import { asc } from "drizzle-orm";
import Link from "next/link";
import { AdminHeader, AdminLink, Badge, Empty, Table } from "@/components/admin/ui";
import { db } from "@/db";
import { testimonials } from "@/db/schema";
import { requireAdmin } from "@/lib/auth/dal";

export const metadata = { title: "Testimonials" };

export default async function TestimonialsAdmin() {
  await requireAdmin();
  const rows = await db.select().from(testimonials).orderBy(asc(testimonials.sortOrder));
  return (
    <>
      <AdminHeader title="Customer testimonials" subtitle="Add only genuine feedback, with the customer's permission. The homepage section stays hidden until one is published." actions={<AdminLink href="/admin/testimonials/new">Add testimonial</AdminLink>} />
      {rows.length === 0 ? <Empty>No testimonials yet.</Empty> : (
        <Table head={["Customer", "Vehicle", "Consent", "Status"]}>
          {rows.map((t) => (
            <tr key={t.id} className="hover:bg-mist/40">
              <td className="px-4 py-3"><Link href={`/admin/testimonials/${t.id}`} className="font-semibold text-vw-blue hover:underline">{t.customerName}</Link></td>
              <td className="px-4 py-3">{t.vehicle}</td>
              <td className="px-4 py-3">{t.hasConsent ? <Badge tone="green">Yes</Badge> : <Badge tone="red">No</Badge>}</td>
              <td className="px-4 py-3">{t.isPublished ? <Badge tone="green">Published</Badge> : <Badge>Draft</Badge>}</td>
            </tr>
          ))}
        </Table>
      )}
    </>
  );
}
