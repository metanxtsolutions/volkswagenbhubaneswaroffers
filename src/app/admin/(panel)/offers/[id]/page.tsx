import { asc, eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { AdminForm, ConfirmButton, ImageField } from "@/components/admin/client";
import { AdminHeader, Card, Checkbox, Field, Input, Select, Textarea } from "@/components/admin/ui";
import { db } from "@/db";
import { offers, vehicles } from "@/db/schema";
import { deleteOffer, saveOffer } from "@/lib/admin/actions/content";
import { requireAdmin } from "@/lib/auth/dal";

export const metadata = { title: "Offer" };

export default async function OfferEdit({ params }: PageProps<"/admin/offers/[id]">) {
  await requireAdmin();
  const { id } = await params;
  const isNew = id === "new";
  const [[o], models] = await Promise.all([
    isNew ? Promise.resolve([undefined]) : db.select().from(offers).where(eq(offers.id, Number(id) || 0)).limit(1),
    db.select({ slug: vehicles.slug, name: vehicles.name }).from(vehicles).orderBy(asc(vehicles.sortOrder)),
  ]);
  if (!isNew && !o) notFound();
  return (
    <>
      <AdminHeader
        back={{ href: "/admin/offers", label: "Offers" }}
        title={o ? o.title : "New offer"}
        actions={o && <form action={deleteOffer}><input type="hidden" name="id" value={o.id} /><ConfirmButton>Delete</ConfirmButton></form>}
      />
      <AdminForm action={saveOffer} submitLabel={o ? "Save offer" : "Create offer"}>
        {o && <input type="hidden" name="id" value={o.id} />}
        <Card title="Campaign">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Title *"><Input name="title" required defaultValue={o?.title} /></Field>
            <Field label="URL slug"><Input name="slug" defaultValue={o?.slug} /></Field>
            <Field label="Subtitle"><Input name="subtitle" defaultValue={o?.subtitle} /></Field>
            <Field label="Type">
              <Select name="offerType" defaultValue={o?.offerType ?? "dealership"}>
                <option value="dealership">Dealership offer</option><option value="exchange">Exchange benefit</option><option value="finance">Finance scheme</option>
                <option value="corporate">Corporate offer</option><option value="festival">Festive campaign</option><option value="limited">Limited period</option>
              </Select>
            </Field>
            <Field label="Valid from *"><Input type="date" name="validFrom" required defaultValue={o?.validFrom} /></Field>
            <Field label="Valid to *"><Input type="date" name="validTo" required defaultValue={o?.validTo} /></Field>
            <Field label="Button label"><Input name="ctaLabel" defaultValue={o?.ctaLabel ?? "Enquire Now"} /></Field>
            <Field label="Sort order"><Input type="number" name="sortOrder" defaultValue={o?.sortOrder ?? 100} /></Field>
          </div>
          <Field label="Offer description" className="mt-4"><Textarea name="description" rows={5} defaultValue={o?.description} /></Field>
          <Field label="Terms & conditions" className="mt-4" hint="Required to publish"><Textarea name="terms" rows={5} defaultValue={o?.terms} /></Field>
        </Card>
        <Card title="Eligible models">
          <div className="grid gap-3 sm:grid-cols-3">
            {models.map((m) => <Checkbox key={m.slug} name="vehicleSlugs" value={m.slug} label={m.name} defaultChecked={o?.vehicleSlugs.includes(m.slug)} />)}
          </div>
        </Card>
        <Card title="Campaign banner"><ImageField name="bannerImage" initial={o?.bannerImage} /></Card>
        <Card title="Publishing">
          <div className="space-y-4">
            <Checkbox name="isVerified" label="Verified" hint="I confirm this offer has been approved and its details are accurate." defaultChecked={o?.isVerified} />
            <Checkbox name="isPublished" label="Published" hint="Visible on the website between the validity dates." defaultChecked={o?.isPublished} />
          </div>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <Field label="Meta title"><Input name="seoTitle" defaultValue={o?.seoTitle ?? ""} /></Field>
            <Field label="Meta description"><Input name="seoDescription" defaultValue={o?.seoDescription ?? ""} /></Field>
          </div>
        </Card>
      </AdminForm>
    </>
  );
}
