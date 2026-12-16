import { AdminForm, ImageField, Repeater } from "@/components/admin/client";
import { Card, Checkbox, Field, Input, Select, Textarea } from "@/components/admin/ui";
import type { Vehicle } from "@/db/schema";
import { saveVehicle } from "@/lib/admin/actions/vehicles";

const FUELS = ["Petrol", "Diesel", "CNG", "Electric"];
const TRANSMISSIONS = ["Manual", "AMT", "Automatic", "DCA"];

export function VehicleForm({ v }: { v?: Vehicle }) {
  const ev = v?.ev ?? null;
  return (
    <AdminForm action={saveVehicle} submitLabel={v ? "Save vehicle" : "Create vehicle"}>
      {v && <input type="hidden" name="id" value={v.id} />}

      <Card title="Basics">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Model name *"><Input name="name" required defaultValue={v?.name} placeholder="Volkswagen Taigun" /></Field>
          <Field label="Short name" hint="Used in menus. Defaults to the name without 'Volkswagen'"><Input name="shortName" defaultValue={v?.shortName} placeholder="Taigun" /></Field>
          <Field label="URL slug" hint="/cars/<slug>. Changing it breaks existing links."><Input name="slug" defaultValue={v?.slug} placeholder="volkswagen-taigun" /></Field>
          <Field label="Tagline"><Input name="tagline" defaultValue={v?.tagline} /></Field>
          <Field label="Category *">
            <Select name="category" defaultValue={v?.category ?? "suv"}>
              <option value="suv">SUV</option><option value="sedan">Sedan</option><option value="performance">Performance</option>
            </Select>
          </Field>
          <Field label="Body type"><Input name="bodyType" defaultValue={v?.bodyType} placeholder="Compact SUV" /></Field>
          <Field label="Seating"><Input name="seating" defaultValue={v?.seating} placeholder="5" /></Field>
          <Field label="Sort order" hint="Lower numbers appear first"><Input name="sortOrder" type="number" defaultValue={v?.sortOrder ?? 100} /></Field>
        </div>
        <div className="mt-4 grid gap-4">
          <Field label="Short description" hint="Shown on cards (1–2 sentences)"><Textarea name="shortDescription" rows={2} defaultValue={v?.shortDescription} /></Field>
          <Field label="Overview"><Textarea name="overview" rows={5} defaultValue={v?.overview} /></Field>
        </div>
        <div className="mt-4 grid gap-6 sm:grid-cols-2">
          <fieldset>
            <legend className="mb-2 text-[13px] font-semibold">Fuel types</legend>
            <div className="flex flex-wrap gap-4">{FUELS.map((f) => <Checkbox key={f} name="fuelTypes" value={f} label={f} defaultChecked={v?.fuelTypes.includes(f)} />)}</div>
          </fieldset>
          <fieldset>
            <legend className="mb-2 text-[13px] font-semibold">Transmissions</legend>
            <div className="flex flex-wrap gap-4">{TRANSMISSIONS.map((t) => <Checkbox key={t} name="transmissions" value={t} label={t} defaultChecked={v?.transmissions.includes(t)} />)}</div>
          </fieldset>
        </div>
        <div className="mt-6 flex flex-wrap gap-6">
          <Checkbox name="isPublished" label="Published" defaultChecked={v?.isPublished ?? true} />
          <Checkbox name="isFeatured" label="Featured on homepage" defaultChecked={v?.isFeatured} />
          <Checkbox name="isNewLaunch" label="New launch" defaultChecked={v?.isNewLaunch} />
          <Checkbox name="isElectric" label="Electric vehicle" defaultChecked={v?.isElectric} />
        </div>
      </Card>

      <Card title="Price" description="Shown only when an official source URL is given. Leave blank to show 'Price on request'.">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Starting ex-showroom price (₹)"><Input name="startingPrice" inputMode="numeric" defaultValue={v?.startingPrice ?? ""} placeholder="739000" /></Field>
          <Field label="Price label"><Input name="priceLabel" defaultValue={v?.priceLabel ?? "Starting from"} /></Field>
          <Field label="Official source URL"><Input name="priceSourceUrl" type="url" defaultValue={v?.priceSourceUrl ?? ""} placeholder="https://www.volkswagen.co.in/…" /></Field>
          <Field label="Verified on"><Input name="priceVerifiedAt" type="date" defaultValue={v?.priceVerifiedAt ?? ""} /></Field>
        </div>
        <Field label="Price note" className="mt-4"><Input name="priceNote" defaultValue={v?.priceNote} placeholder="Ex-showroom price as shown on volkswagen.co.in." /></Field>
      </Card>

      <Card title="Images" description="Official Volkswagen India media assets (dealer media kit) or licensed photos. Hero banner 1920×925, mobile banner 1080×1300, card image a transparent cut-out (PNG/WebP). Without images, a vector illustration is shown.">
        <div className="grid gap-6 sm:grid-cols-3">
          <Field label="Hero banner (desktop)"><ImageField name="heroImage" initial={v?.heroImage} /></Field>
          <Field label="Hero banner (mobile)"><ImageField name="heroImageMobile" initial={v?.heroImageMobile} /></Field>
          <Field label="Card image (cut-out)"><ImageField name="cardImage" initial={v?.cardImage} /></Field>
        </div>
        <div className="mt-6 space-y-6">
          <Field label="Exterior gallery"><Repeater name="exteriorGallery" addLabel="Add exterior image" initial={(v?.exteriorGallery ?? []).map((g) => ({ ...g }))} fields={[{ key: "src", label: "Image", type: "image", width: "sm:col-span-7" }, { key: "alt", label: "Alt text (SEO)", width: "sm:col-span-5" }]} /></Field>
          <Field label="Interior gallery"><Repeater name="interiorGallery" addLabel="Add interior image" initial={(v?.interiorGallery ?? []).map((g) => ({ ...g }))} fields={[{ key: "src", label: "Image", type: "image", width: "sm:col-span-7" }, { key: "alt", label: "Alt text (SEO)", width: "sm:col-span-5" }]} /></Field>
        </div>
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <Field label="Illustration style" hint="Used when no image is uploaded">
            <Select name="silhouette" defaultValue={v?.silhouette ?? "suv"}>
              <option value="hatchback">Hatchback</option><option value="sedan">Sedan</option><option value="compact-suv">Compact SUV</option><option value="suv">SUV</option><option value="coupe-suv">SUV coupé</option><option value="boxy-suv">Boxy SUV</option>
            </Select>
          </Field>
          <Field label="Accent colour"><Input name="accentColor" type="color" defaultValue={v?.accentColor ?? "#1E50A2"} className="h-11 p-1" /></Field>
        </div>
      </Card>

      <Card title="Highlights & features" description="One item per line.">
        <div className="grid gap-4 lg:grid-cols-3">
          <Field label="Card highlights (3–4)"><Textarea name="highlights" rows={6} defaultValue={v?.highlights.join("\n")} /></Field>
          <Field label="Key features"><Textarea name="keyFeatures" rows={6} defaultValue={v?.keyFeatures.join("\n")} /></Field>
          <Field label="Technology & infotainment"><Textarea name="technology" rows={6} defaultValue={v?.technology.join("\n")} /></Field>
        </div>
      </Card>

      <Card title="Engine & performance">
        <Repeater
          name="powertrains"
          addLabel="Add engine / motor"
          initial={(v?.powertrains ?? []).map((p) => ({ name: p.name, fuel: p.fuel, power: p.power ?? "", torque: p.torque ?? "", transmission: p.transmission ?? "" }))}
          fields={[
            { key: "name", label: "Name", width: "sm:col-span-4" },
            { key: "fuel", label: "Fuel", width: "sm:col-span-2" },
            { key: "power", label: "Power", width: "sm:col-span-2" },
            { key: "torque", label: "Torque", width: "sm:col-span-2" },
            { key: "transmission", label: "Transmission", width: "sm:col-span-2" },
          ]}
        />
      </Card>

      <Card title="Electric vehicle details" description="Only used when 'Electric vehicle' is ticked.">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Battery"><Input name="ev.battery" defaultValue={ev?.battery ?? ""} placeholder="45 kWh" /></Field>
          <Field label="Certified range"><Input name="ev.range" defaultValue={ev?.range ?? ""} placeholder="489 km ARAI (MIDC P1+P2)" /></Field>
          <Field label="Real-world range"><Input name="ev.realWorldRange" defaultValue={ev?.realWorldRange ?? ""} /></Field>
          <Field label="Battery warranty"><Input name="ev.warranty" defaultValue={ev?.warranty ?? ""} /></Field>
          <Field label="V2L"><Input name="ev.v2l" defaultValue={ev?.v2l ?? ""} /></Field>
          <Field label="V2V"><Input name="ev.v2v" defaultValue={ev?.v2v ?? ""} /></Field>
        </div>
        <Field label="Charging" className="mt-4">
          <Repeater name="ev.charging" addLabel="Add charging method" initial={(ev?.charging ?? []).map((c) => ({ ...c }))} fields={[{ key: "method", label: "Method" }, { key: "time", label: "Time" }]} />
        </Field>
      </Card>

      <Card title="Safety">
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Rating"><Input name="safety.rating" defaultValue={v?.safety.rating ?? ""} placeholder="5-Star Bharat NCAP" /></Field>
          <Field label="Airbags"><Input name="safety.airbags" defaultValue={v?.safety.airbags ?? ""} placeholder="6" /></Field>
          <Field label="ADAS"><Input name="safety.adas" defaultValue={v?.safety.adas ?? ""} /></Field>
        </div>
        <Field label="Safety features (one per line)" className="mt-4"><Textarea name="safety.features" rows={6} defaultValue={v?.safety.features?.join("\n")} /></Field>
      </Card>

      <Card title="Variants & colours">
        <Field label="Variants"><Repeater name="variants" addLabel="Add variant" initial={(v?.variants ?? []).map((x) => ({ name: x.name, highlights: x.highlights ?? "" }))} fields={[{ key: "name", label: "Variant", width: "sm:col-span-4" }, { key: "highlights", label: "Highlights", width: "sm:col-span-8" }]} /></Field>
        <Field label="Colours" className="mt-6"><Repeater name="colours" addLabel="Add colour" initial={(v?.colours ?? []).map((c) => ({ name: c.name, hex: c.hex ?? "" }))} fields={[{ key: "name", label: "Colour name" }, { key: "hex", label: "Swatch", type: "color" }]} /></Field>
      </Card>

      <Card title="Technical specifications" description="Rows are grouped by 'Group' on the vehicle page.">
        <Repeater name="specs" addLabel="Add specification" initial={(v?.specs ?? []).map((x) => ({ ...x }))} fields={[{ key: "group", label: "Group", width: "sm:col-span-3" }, { key: "label", label: "Label", width: "sm:col-span-4" }, { key: "value", label: "Value", width: "sm:col-span-5" }]} />
      </Card>

      <Card title="FAQs">
        <Repeater name="faqs" addLabel="Add FAQ" initial={(v?.faqs ?? []).map((x) => ({ ...x }))} fields={[{ key: "q", label: "Question", width: "sm:col-span-12" }, { key: "a", label: "Answer", type: "textarea" }]} />
      </Card>

      <Card title="SEO & source">
        <div className="grid gap-4">
          <Field label="Meta title" hint="~60 characters"><Input name="seoTitle" defaultValue={v?.seoTitle ?? ""} /></Field>
          <Field label="Meta description" hint="~155 characters"><Textarea name="seoDescription" rows={2} defaultValue={v?.seoDescription ?? ""} /></Field>
          <Field label="Official product page (source)"><Input name="sourceUrl" type="url" defaultValue={v?.sourceUrl ?? ""} /></Field>
        </div>
      </Card>
    </AdminForm>
  );
}
