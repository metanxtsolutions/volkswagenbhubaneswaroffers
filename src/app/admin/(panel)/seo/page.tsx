import { asc } from "drizzle-orm";
import { AdminForm, ConfirmButton, ImageField } from "@/components/admin/client";
import { AdminHeader, Card, Field, Input, Textarea } from "@/components/admin/ui";
import { db } from "@/db";
import { seoPages } from "@/db/schema";
import { deleteSeoPage, saveSeoPage } from "@/lib/admin/actions/settings";
import { requireAdmin } from "@/lib/auth/dal";

export const metadata = { title: "SEO" };

export default async function SeoAdmin() {
  await requireAdmin();
  const rows = await db.select().from(seoPages).orderBy(asc(seoPages.path));
  return (
    <>
      <AdminHeader title="SEO" subtitle="Meta titles and descriptions for site pages. Vehicles, offers, locations and posts have SEO fields in their own editors." />
      <div className="space-y-6">
        {rows.map((r) => (
          <Card key={r.id} title={r.path}>
            <AdminForm action={saveSeoPage} submitLabel="Save">
              <input type="hidden" name="path" value={r.path} />
              <Field label={`Meta title (${r.title.length}/60)`}><Input name="title" defaultValue={r.title} /></Field>
              <Field label={`Meta description (${r.description.length}/155)`}><Textarea name="description" rows={2} defaultValue={r.description} /></Field>
              <Field label="Social share image (1200×630)"><ImageField name="ogImage" initial={r.ogImage} /></Field>
            </AdminForm>
            <form action={deleteSeoPage} className="mt-2">
              <input type="hidden" name="id" value={r.id} />
              <ConfirmButton message="Remove this override? The page will use its default title.">Remove override</ConfirmButton>
            </form>
          </Card>
        ))}
        <Card title="Add a page override" description="Use the page path, for example /cars/category/suv">
          <AdminForm action={saveSeoPage} submitLabel="Add">
            <Field label="Path *"><Input name="path" required placeholder="/cars/category/suv" /></Field>
            <Field label="Meta title"><Input name="title" /></Field>
            <Field label="Meta description"><Textarea name="description" rows={2} /></Field>
          </AdminForm>
        </Card>
      </div>
    </>
  );
}
