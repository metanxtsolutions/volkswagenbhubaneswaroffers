import { AdminForm, SectionOrder } from "@/components/admin/client";
import { AdminHeader, Card, Field, Input, Textarea } from "@/components/admin/ui";
import { saveHomepage } from "@/lib/admin/actions/settings";
import { requireAdmin } from "@/lib/auth/dal";
import { getHomepageSettings } from "@/lib/data/public";
import { SECTION_LABELS } from "@/lib/settings-types";

export const metadata = { title: "Homepage" };

export default async function HomepageAdmin() {
  await requireAdmin();
  const home = await getHomepageSettings();
  return (
    <>
      <AdminHeader title="Homepage" subtitle="Hero copy and the order and visibility of homepage sections. Edit hero slides under Banners." />
      <AdminForm action={saveHomepage}>
        <Card title="Hero">
          <div className="grid gap-4">
            <Field label="Headline"><Input name="heroHeadline" defaultValue={home.heroHeadline} /></Field>
            <Field label="Supporting text"><Textarea name="heroSubline" rows={2} defaultValue={home.heroSubline} /></Field>
          </div>
        </Card>
        <Card title="Sections" description="Tick to show, use the arrows to reorder, and edit the headings.">
          <SectionOrder name="sections" initial={home.sections} labels={SECTION_LABELS} />
        </Card>
      </AdminForm>
    </>
  );
}
