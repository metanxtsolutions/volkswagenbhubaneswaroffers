import { asc, eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { AdminForm, ConfirmButton, ImageField } from "@/components/admin/client";
import { AdminHeader, Card, Checkbox, Field, Input, Select, Textarea } from "@/components/admin/ui";
import { db } from "@/db";
import { banners, vehicles } from "@/db/schema";
import { deleteBanner, saveBanner } from "@/lib/admin/actions/content";
import { requireAdmin } from "@/lib/auth/dal";

export const metadata = { title: "Banner" };

export default async function BannerEdit({ params }: PageProps<"/admin/banners/[id]">) {
  await requireAdmin();
  const { id } = await params;
  const isNew = id === "new";
  const [[b], models] = await Promise.all([
    isNew ? Promise.resolve([undefined]) : db.select().from(banners).where(eq(banners.id, Number(id) || 0)).limit(1),
    db.select({ slug: vehicles.slug, name: vehicles.name }).from(vehicles).orderBy(asc(vehicles.sortOrder)),
  ]);
  if (!isNew && !b) notFound();
  return (
    <>
      <AdminHeader back={{ href: "/admin/banners", label: "Banners" }} title={b ? b.title : "New banner"} actions={b && <form action={deleteBanner}><input type="hidden" name="id" value={b.id} /><ConfirmButton>Delete</ConfirmButton></form>} />
      <AdminForm action={saveBanner} submitLabel={b ? "Save banner" : "Create banner"}>
        {b && <input type="hidden" name="id" value={b.id} />}
        <Card title="Content">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Eyebrow"><Input name="eyebrow" defaultValue={b?.eyebrow} placeholder="New launch" /></Field>
            <Field label="Title *"><Input name="title" required defaultValue={b?.title} /></Field>
          </div>
          <Field label="Subtitle" className="mt-4" hint="Prices must match Volkswagen India's published figures."><Textarea name="subtitle" rows={2} defaultValue={b?.subtitle} /></Field>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <Field label="Primary button label"><Input name="ctaLabel" defaultValue={b?.ctaLabel ?? "Explore"} /></Field>
            <Field label="Primary button link"><Input name="ctaHref" defaultValue={b?.ctaHref ?? "/cars"} /></Field>
            <Field label="Secondary button label"><Input name="secondaryCtaLabel" defaultValue={b?.secondaryCtaLabel ?? ""} /></Field>
            <Field label="Secondary button link"><Input name="secondaryCtaHref" defaultValue={b?.secondaryCtaHref ?? ""} /></Field>
          </div>
        </Card>
        <Card title="Visual">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Vehicle (for illustration fallback)">
              <Select name="vehicleSlug" defaultValue={b?.vehicleSlug ?? ""}>
                <option value="">None</option>
                {models.map((m) => <option key={m.slug} value={m.slug}>{m.name}</option>)}
              </Select>
            </Field>
            <Field label="Banner type"><Select name="theme" defaultValue={b?.theme === "artwork" ? "artwork" : "dark"}><option value="dark">Photo: show the headline and buttons over it</option><option value="artwork">Artwork with its own text: show as is</option></Select></Field>
          </div>
          <div className="mt-4 grid gap-6 sm:grid-cols-2">
            <Field label="Background image (desktop, 2400×1200)"><ImageField name="image" initial={b?.image} /></Field>
            <Field label="Mobile image (optional)"><ImageField name="mobileImage" initial={b?.mobileImage} /></Field>
          </div>
        </Card>
        <Card title="Schedule">
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Start date"><Input type="date" name="startsAt" defaultValue={b?.startsAt ?? ""} /></Field>
            <Field label="End date"><Input type="date" name="endsAt" defaultValue={b?.endsAt ?? ""} /></Field>
            <Field label="Sort order"><Input type="number" name="sortOrder" defaultValue={b?.sortOrder ?? 100} /></Field>
          </div>
          <div className="mt-4"><Checkbox name="isActive" label="Active" defaultChecked={b?.isActive ?? true} /></div>
        </Card>
      </AdminForm>
    </>
  );
}
