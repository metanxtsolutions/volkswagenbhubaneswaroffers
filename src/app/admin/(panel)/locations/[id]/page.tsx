import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { AdminForm, ConfirmButton, ImageField, Repeater } from "@/components/admin/client";
import { AdminHeader, Card, Checkbox, Field, Input, Select, Textarea } from "@/components/admin/ui";
import { db } from "@/db";
import { locations } from "@/db/schema";
import { deleteLocation, saveLocation } from "@/lib/admin/actions/content";
import { requireAdmin } from "@/lib/auth/dal";
import { businessProfileUrl } from "@/lib/leads/channel";
import { siteUrl } from "@/lib/utils";

export const metadata = { title: "Location" };

export default async function LocationEdit({ params }: PageProps<"/admin/locations/[id]">) {
  const user = await requireAdmin();
  const { id } = await params;
  const isNew = id === "new";
  const [l] = isNew ? [undefined] : await db.select().from(locations).where(eq(locations.id, Number(id) || 0)).limit(1);
  if (!isNew && !l) notFound();
  return (
    <>
      <AdminHeader
        back={{ href: "/admin/locations", label: "Locations" }}
        title={l ? l.name : "New location"}
        actions={l && user.role === "admin" && <form action={deleteLocation}><input type="hidden" name="id" value={l.id} /><ConfirmButton>Delete</ConfirmButton></form>}
      />
      <AdminForm action={saveLocation} submitLabel={l ? "Save location" : "Create location"}>
        {l && <input type="hidden" name="id" value={l.id} />}
        <Card title="Details">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Name *"><Input name="name" required defaultValue={l?.name} /></Field>
            <Field label="URL slug"><Input name="slug" defaultValue={l?.slug} /></Field>
            <Field label="Type"><Select name="type" defaultValue={l?.type ?? "showroom"}><option value="showroom">Showroom</option><option value="workshop">Workshop</option><option value="showroom_workshop">Showroom & workshop</option></Select></Field>
            <Field label="Sort order"><Input type="number" name="sortOrder" defaultValue={l?.sortOrder ?? 100} /></Field>
          </div>
          <Field label="Description" className="mt-4"><Textarea name="description" rows={3} defaultValue={l?.description} /></Field>
        </Card>
        <Card title="Address & contact">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Street address" className="sm:col-span-2"><Input name="addressLine" defaultValue={l?.addressLine} /></Field>
            <Field label="Locality"><Input name="locality" defaultValue={l?.locality} /></Field>
            <Field label="City / district"><Input name="city" defaultValue={l?.city ?? "Bhubaneswar"} /></Field>
            <Field label="State"><Input name="state" defaultValue={l?.state ?? "West Bengal"} /></Field>
            <Field label="PIN code"><Input name="pincode" defaultValue={l?.pincode} /></Field>
            <Field label="Phone"><Input name="phone" defaultValue={l?.phone} /></Field>
            <Field label="WhatsApp" hint="Leave blank to use the main number"><Input name="whatsapp" defaultValue={l?.whatsapp} /></Field>
            <Field label="Email"><Input type="email" name="email" defaultValue={l?.email} /></Field>
          </div>
        </Card>
        <Card title="Map" description="Coordinates give the most accurate map pin. In Google Maps, right-click the building and copy the numbers.">
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Latitude"><Input name="latitude" defaultValue={l?.latitude ?? ""} placeholder="22.5600" /></Field>
            <Field label="Longitude"><Input name="longitude" defaultValue={l?.longitude ?? ""} placeholder="88.3900" /></Field>
            <Field label="Google Maps link (optional)"><Input name="mapsUrl" defaultValue={l?.mapsUrl ?? ""} /></Field>
          </div>
        </Card>
        <Card title="Hours & facilities">
          <Field label="Opening hours" hint="Write days as “Monday to Saturday” or “Sunday” and hours as “9:30 AM – 6:30 PM” (or “Closed”) so Google can read them. Keep them the same as the Business Profile.">
            <Repeater name="hours" addLabel="Add hours" initial={(l?.hours ?? []).map((h) => ({ ...h }))} fields={[{ key: "days", label: "Days", placeholder: "Monday to Saturday" }, { key: "hours", label: "Hours", placeholder: "9:30 AM – 6:30 PM" }]} />
          </Field>
          <Field label="Facilities (one per line)" className="mt-4"><Textarea name="facilities" rows={4} defaultValue={l?.facilities.join("\n")} /></Field>
          <Field label="Photo" className="mt-4"><ImageField name="image" initial={l?.image} /></Field>
        </Card>
        <Card title="Local search" description="Shown on the location page and in its search data. Keep it specific to this centre.">
          <div className="grid gap-4">
            <Field label="Areas served (one per line)" hint="Neighbourhoods and towns customers come from, e.g. Patia, Chandrasekharpur, Cuttack.">
              <Textarea name="areasServed" rows={4} defaultValue={l?.areasServed.join("\n")} />
            </Field>
            <Field label="Getting here & good to know" hint="Markdown: ## for headings, - for list items, [text](/link) for links. Landmarks, parking, languages spoken, nearest workshop.">
              <Textarea name="localInfo" rows={8} defaultValue={l?.localInfo} />
            </Field>
            <Field label="Google review link" hint="From the Business Profile: Ask for reviews → copy link. Adds a “Google reviews” button to the page.">
              <Input name="reviewUrl" defaultValue={l?.reviewUrl ?? ""} placeholder="https://g.page/r/…/review" />
            </Field>
            {l && (
              <Field label="Business Profile website link" hint="Paste this as the website in this centre's Google Business Profile, so its visits and enquiries show as Google Business Profile in Admin → Growth.">
                <Input readOnly value={businessProfileUrl(siteUrl(`/locations/${l.slug}`), l.slug)} className="font-mono text-xs" />
              </Field>
            )}
          </div>
        </Card>
        <Card title="Publishing & SEO">
          <div className="space-y-3">
            <Checkbox name="isVerified" label="Details verified" hint="Address, phone and hours confirmed by the dealership." defaultChecked={l?.isVerified} />
            <Checkbox name="isPublished" label="Published" defaultChecked={l?.isPublished ?? true} />
          </div>
          <div className="mt-4 grid gap-4">
            <Field label="Meta title"><Input name="seoTitle" defaultValue={l?.seoTitle ?? ""} /></Field>
            <Field label="Meta description"><Textarea name="seoDescription" rows={2} defaultValue={l?.seoDescription ?? ""} /></Field>
          </div>
        </Card>
      </AdminForm>
    </>
  );
}
