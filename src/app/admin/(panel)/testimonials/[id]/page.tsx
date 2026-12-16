import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { AdminForm, ConfirmButton } from "@/components/admin/client";
import { AdminHeader, Card, Checkbox, Field, Input, Textarea } from "@/components/admin/ui";
import { db } from "@/db";
import { testimonials } from "@/db/schema";
import { deleteTestimonial, saveTestimonial } from "@/lib/admin/actions/content";
import { requireAdmin } from "@/lib/auth/dal";

export const metadata = { title: "Testimonial" };

export default async function TestimonialEdit({ params }: PageProps<"/admin/testimonials/[id]">) {
  await requireAdmin();
  const { id } = await params;
  const isNew = id === "new";
  const [t] = isNew ? [undefined] : await db.select().from(testimonials).where(eq(testimonials.id, Number(id) || 0)).limit(1);
  if (!isNew && !t) notFound();
  return (
    <>
      <AdminHeader back={{ href: "/admin/testimonials", label: "Testimonials" }} title={t ? t.customerName : "New testimonial"} actions={t && <form action={deleteTestimonial}><input type="hidden" name="id" value={t.id} /><ConfirmButton>Delete</ConfirmButton></form>} />
      <AdminForm action={saveTestimonial} submitLabel={t ? "Save" : "Create"}>
        {t && <input type="hidden" name="id" value={t.id} />}
        <Card title="Testimonial">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Customer name *"><Input name="customerName" required defaultValue={t?.customerName} /></Field>
            <Field label="Locality"><Input name="locality" defaultValue={t?.locality} placeholder="Salt Lake" /></Field>
            <Field label="Vehicle"><Input name="vehicle" defaultValue={t?.vehicle} placeholder="Volkswagen Taigun" /></Field>
            <Field label="Rating (1–5, optional)"><Input type="number" min={1} max={5} name="rating" defaultValue={t?.rating ?? ""} /></Field>
            <Field label="Sort order"><Input type="number" name="sortOrder" defaultValue={t?.sortOrder ?? 100} /></Field>
          </div>
          <Field label="Quote *" className="mt-4"><Textarea name="quote" rows={4} required defaultValue={t?.quote} /></Field>
          <div className="mt-4 space-y-3">
            <Checkbox name="hasConsent" label="Customer consented to publication" defaultChecked={t?.hasConsent} />
            <Checkbox name="isPublished" label="Published" defaultChecked={t?.isPublished} />
          </div>
        </Card>
      </AdminForm>
    </>
  );
}
