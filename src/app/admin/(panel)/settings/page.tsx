import { AdminForm, ImageField, Repeater } from "@/components/admin/client";
import { EmailTest } from "@/components/admin/email-test";
import { IvrTools } from "@/components/admin/ivr-tools";
import { MetaLeadTools } from "@/components/admin/meta-lead-tools";
import { AdminHeader, Card, Checkbox, Field, Input, NotSetUp, Select, Textarea } from "@/components/admin/ui";
import { IVR_LINES } from "@/db/schema";
import { saveIvrSettings } from "@/lib/admin/actions/ivr";
import { saveLeadTeam } from "@/lib/admin/actions/lead-work";
import { ivrApiHost, ivrConfigured, ivrKeyVar, IVR_LINE_LABELS } from "@/lib/ivr/omni";
import { metaLeadsConfig } from "@/lib/leads/meta-leads";
import { TEMPLATE_NAMES } from "@/lib/whatsapp/templates";
import { WhatsAppTools } from "@/components/admin/whatsapp-tools";
import { saveAbout, saveSiteSettings, saveTracking, saveWhatsApp } from "@/lib/admin/actions/settings";
import { requireAdmin } from "@/lib/auth/dal";
import { getAboutSettings, getFormOptions, getIvrSettings, getLeadTeam, getSiteSettings, getTrackingSettings, getWhatsAppSettings } from "@/lib/data/public";
import { LEAD_TYPE_LABELS } from "@/lib/format";
import { CONVERSION_OUTCOMES, OUTCOME_LABELS } from "@/lib/leads/conversions";
import { leadEmailFrom } from "@/lib/leads/notify";
import { siteUrl } from "@/lib/utils";
import { whatsappApiHost } from "@/lib/whatsapp/meta";

export const metadata = { title: "Settings" };

export default async function SettingsAdmin() {
  await requireAdmin("admin");
  const [site, tracking, about, wa, ivr, options, team] = await Promise.all([
    getSiteSettings(),
    getTrackingSettings(),
    getAboutSettings(),
    getWhatsAppSettings(),
    getIvrSettings(),
    getFormOptions(),
    getLeadTeam(),
  ]);
  const notify = [process.env.RESEND_API_KEY ? `Email via Resend from ${leadEmailFrom()}` : null, process.env.LEAD_WEBHOOK_URL ? "Webhook" : null].filter(Boolean);
  const metaConnected = Boolean(process.env.WHATSAPP_ACCESS_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID);
  const ivrAny = IVR_LINES.some(ivrConfigured);
  const metaLeadsReady = Boolean(metaLeadsConfig());
  // EV enquiries are no longer offered; their label slot shows only if one was saved before.
  const labelTypes = Object.entries(LEAD_TYPE_LABELS).filter(([k]) => k !== "ev_enquiry" || tracking.googleAdsLabels[k]);
  const webhookReady = Boolean(process.env.WHATSAPP_WEBHOOK_TOKEN || (process.env.WHATSAPP_APP_SECRET && process.env.WHATSAPP_WEBHOOK_VERIFY_TOKEN));

  return (
    <>
      <AdminHeader title="Settings" subtitle="Contact details, notifications and marketing tags." />
      <div className="space-y-8">
        <AdminForm action={saveSiteSettings} submitLabel="Save contact settings">
          <Card title="Dealership & contact" description="Used in the header, footer, click-to-call, WhatsApp buttons and structured data.">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Brand name"><Input name="brandName" defaultValue={site.brandName} /></Field>
              <Field label="Dealer name"><Input name="dealerName" defaultValue={site.dealerName} /></Field>
              <Field label="Tagline" className="sm:col-span-2"><Input name="tagline" defaultValue={site.tagline} /></Field>
              <Field label="Sales phone"><Input name="salesPhone" defaultValue={site.salesPhone} placeholder="+91 …" /></Field>
              <Field label="Service phone"><Input name="servicePhone" defaultValue={site.servicePhone} /></Field>
              <Field label="Sales WhatsApp number" hint="10-digit mobile; used for click-to-chat across the site"><Input name="whatsappNumber" defaultValue={site.whatsappNumber} /></Field>
              <Field label="WhatsApp greeting"><Input name="whatsappGreeting" defaultValue={site.whatsappGreeting} /></Field>
              <Field label="Service WhatsApp number" hint="Used on the service and workshop pages and after a service request. Leave empty to use the sales WhatsApp number.">
                <Input name="serviceWhatsappNumber" defaultValue={site.serviceWhatsappNumber} />
              </Field>
              <Field label="Sales email"><Input type="email" name="salesEmail" defaultValue={site.salesEmail} /></Field>
              <Field label="Service email"><Input type="email" name="serviceEmail" defaultValue={site.serviceEmail} /></Field>
            </div>
            <Field label="Logo (replaces the dealer name in the header)" className="mt-4"><ImageField name="logoUrl" initial={site.logoUrl} /></Field>
          </Card>
          <Card title="Lead notifications" description={`Every lead is saved first, then alerts go out. Active channels: ${notify.length ? notify.join(", ") : "none yet. Set RESEND_API_KEY (email) or LEAD_WEBHOOK_URL (signed webhook) in the hosting environment"}.`}>
            <Field label="Notify these emails about every new lead" hint="Separate with commas"><Textarea name="notifyEmails" rows={2} defaultValue={site.notifyEmails.join(", ")} /></Field>
            {process.env.RESEND_API_KEY && <EmailTest />}
          </Card>
          <Card title="Social profiles">
            <div className="grid gap-4 sm:grid-cols-2">
              {(["facebook", "instagram", "youtube", "x", "linkedin"] as const).map((k) => (
                <Field key={k} label={k[0].toUpperCase() + k.slice(1)}><Input type="url" name={`social.${k}`} defaultValue={site.socials[k] ?? ""} /></Field>
              ))}
            </div>
          </Card>
        </AdminForm>

        <AdminForm action={saveWhatsApp} submitLabel="Save WhatsApp settings">
          <Card
            title="WhatsApp alerts"
            description="Automatic WhatsApp confirmations to customers and lead alerts to your team for test drive and service enquiries, sent through the WhatsApp Business API."
          >
            <ul className="mb-5 space-y-1.5 rounded-xl bg-mist/60 px-4 py-3 text-[13px]">
              <li>
                <b>WhatsApp API:</b>{" "}
                {metaConnected
                  ? `connected through ${whatsappApiHost()}`
                  : "not set up yet. Leads save and email as normal; no WhatsApp messages are queued. To switch it on, add WHATSAPP_ACCESS_TOKEN and WHATSAPP_PHONE_NUMBER_ID in the hosting environment."}
              </li>
              <li>
                <b>Delivery reports and replies:</b>{" "}
                {webhookReady ? `ready. Webhook URL: ${siteUrl("/api/whatsapp/webhook")}` : "not set up yet. Add WHATSAPP_WEBHOOK_TOKEN (provider forwarding) or WHATSAPP_APP_SECRET and WHATSAPP_WEBHOOK_VERIFY_TOKEN (Meta app)."}
              </li>
              {process.env.VERCEL_ENV !== "production" && (
                <li><b>Test mode:</b> outside production, only numbers listed in WHATSAPP_TEST_RECIPIENTS receive messages.</li>
              )}
            </ul>
            <div className="grid gap-4 sm:grid-cols-2">
              <Checkbox name="enabled" defaultChecked={wa.enabled} label="Send WhatsApp messages for new leads" hint="Master switch. Turn off to stop all automatic messages." />
              <Checkbox name="customerConfirmations" defaultChecked={wa.customerConfirmations} label="Confirmation to the customer" hint="Only for customers who ticked the consent box, which every form requires." />
              <Checkbox name="teamAlerts" defaultChecked={wa.teamAlerts} label="Lead alert to the team" hint="Test drives go to sales, service requests to the service team." />
              <Checkbox name="alertLocationNumbers" defaultChecked={wa.alertLocationNumbers} label="Also alert the chosen showroom or workshop" hint="Uses the WhatsApp number saved on each location." />
              <Checkbox
                name="enquiryTemplates"
                defaultChecked={wa.enquiryTemplates}
                label="Enquiry confirmations and alerts"
                hint={`For price requests, offers, Das WeltAuto, Meta lead ads and every other type that isn't a test drive or service. Tick only once Meta shows ${TEMPLATE_NAMES.enquiryReceived} and ${TEMPLATE_NAMES.teamEnquiry} as Approved under Check templates.`}
              />
              <Checkbox
                name="missedCallAlerts"
                defaultChecked={wa.missedCallAlerts}
                label="Missed-call alerts"
                hint={`Tells the sales or service team about each IVR call nobody answered, with a link to the caller's lead. Tick only once Meta shows ${TEMPLATE_NAMES.teamMissedCall} as Approved under Check templates.`}
              />
              <Checkbox
                name="notificationOnlyNumber"
                defaultChecked={wa.notificationOnlyNumber}
                label="Nobody reads replies on this number"
                hint="Tick only for a send-only number: customer replies then get a link to the team's WhatsApp and are emailed to the team. Leave unticked when it is your main WhatsApp number."
              />
              <Field label="Sales team numbers" hint="One mobile per line"><Textarea name="salesRecipients" rows={3} defaultValue={wa.salesRecipients.join("\n")} placeholder="98300 12345" /></Field>
              <Field label="Service team numbers" hint="Alerts for service, insurance and accessories enquiries. One mobile per line. Left empty, the sales team gets them."><Textarea name="serviceRecipients" rows={3} defaultValue={wa.serviceRecipients.join("\n")} placeholder="90070 54321" /></Field>
            </div>
          </Card>
        </AdminForm>

        <Card title="WhatsApp connection" description="Check the API key and number, and send the message templates to Meta for approval. The key stays in the hosting environment.">
          {metaConnected ? (
            <WhatsAppTools />
          ) : (
            <NotSetUp what="The WhatsApp Business API is not connected">
              Customers can still chat through the WhatsApp buttons on the site. Automatic confirmations and team alerts start once WHATSAPP_ACCESS_TOKEN, WHATSAPP_PHONE_NUMBER_ID and WHATSAPP_BUSINESS_ACCOUNT_ID are set in Vercel and the templates are approved by Meta.
            </NotSetUp>
          )}
        </Card>

        <Card
          title="Meta lead ads"
          description="Brings Facebook and Instagram instant-form leads into Leads within seconds, with a Lead ID and the same WhatsApp alerts. Needs META_LEADS_ACCESS_TOKEN, META_LEADS_PAGE_ID, META_APP_SECRET and META_WEBHOOK_VERIFY_TOKEN (README → Meta lead ads). A daily sync catches anything the webhook misses."
        >
          {metaLeadsReady ? (
            <MetaLeadTools />
          ) : (
            <NotSetUp what="Meta lead ads are not connected">
              Facebook and Instagram instant-form leads are not imported yet. Website enquiries from Meta ads are still saved with their campaign. To connect, add META_LEADS_ACCESS_TOKEN, META_LEADS_PAGE_ID, META_APP_SECRET and META_WEBHOOK_VERIFY_TOKEN in Vercel, then redeploy.
            </NotSetUp>
          )}
        </Card>

        <div id="lead-owners" className="scroll-mt-24">
          <AdminForm action={saveLeadTeam} submitLabel="Save lead owners">
            <Card
              title="Lead owners"
              description="The CR callers who follow up leads. Each team's names are offered as owners on its leads list and lead pages, grouped by branch."
            >
              <div className="grid gap-8 xl:grid-cols-2">
                {(
                  [
                    ["sales", "Sales team"],
                    ["after_sales", "After-sales (service) team"],
                  ] as const
                ).map(([key, title]) => (
                  <div key={key}>
                    <h3 className="mb-3 text-sm font-bold">{title}</h3>
                    <Repeater
                      name={key}
                      addLabel="Add person"
                      initial={team[key].map((m) => ({ ...m }))}
                      fields={[
                        { key: "name", label: "Name", placeholder: "Full name", width: "sm:col-span-5" },
                        { key: "branch", label: "Branch", placeholder: key === "sales" ? "Pahal" : "Bhanpur", width: "sm:col-span-3" },
                        { key: "phone", label: "Mobile", placeholder: "10 digits", width: "sm:col-span-4" },
                      ]}
                    />
                  </div>
                ))}
              </div>
            </Card>
          </AdminForm>
        </div>

        <div id="ivr" className="scroll-mt-24 space-y-8">
          <AdminForm action={saveIvrSettings} submitLabel="Save IVR settings">
            <Card
              title="IVR calls"
              description="Calls to the sales and service IVRs appear under Calls, filed under the caller's lead. The API keys live in the hosting environment, never here."
            >
              <ul className="mb-5 space-y-1.5 rounded-xl bg-mist/60 px-4 py-3 text-[13px]">
                {IVR_LINES.map((line) => (
                  <li key={line}>
                    <b>{IVR_LINE_LABELS[line]} IVR:</b>{" "}
                    {ivrConfigured(line) ? `connected through ${ivrApiHost()}` : `not set up yet. Add IVR_API_URL and ${ivrKeyVar(line)} (the ${line} account's API key from the IVR provider) in Vercel.`}
                  </li>
                ))}
                <li>
                  <b>Live calls:</b>{" "}
                  {process.env.IVR_WEBHOOK_TOKEN
                    ? <>in the IVR flow, add a WebHookUrl step that calls <span className="break-all font-mono text-xs">{siteUrl("/api/ivr/webhook")}?line=sales&amp;token=…</span> (line=service for the service IVR) with the IVR_WEBHOOK_TOKEN value.</>
                    : "add IVR_WEBHOOK_TOKEN in Vercel to accept calls live from the IVR flow. Without it, calls arrive when the admin syncs (every few minutes while it's open, and daily)."}
                </li>
              </ul>
              <Checkbox
                name="createLeads"
                defaultChecked={ivr.createLeads}
                label="Create leads from calls"
                hint="A call from a number with no lead in the last 30 days becomes a lead: sales IVR calls under Sales (Callback), service IVR calls under After-sales (Service booking). Calls from a number with a recent lead are added to it."
              />
              <div className="mt-6 grid gap-8 lg:grid-cols-2">
                {IVR_LINES.map((line) => (
                  <div key={line} className="space-y-4">
                    <p className="text-[13px] font-semibold">{IVR_LINE_LABELS[line]} IVR</p>
                    <Field label="IVR numbers" hint="The numbers customers dial, one per line">
                      <Textarea name={`${line}.numbers`} rows={2} defaultValue={ivr[line].numbers.join("\n")} placeholder="8000000000" />
                    </Field>
                    <Field label="Click-to-call caller ID" hint="The number customers see when the IVR calls them from a lead. Leave empty until the IVR provider enables click-to-call on this account.">
                      <Input name={`${line}.clickToCallCallerId`} defaultValue={ivr[line].clickToCallCallerId} inputMode="tel" />
                    </Field>
                    <div>
                      <p className="mb-2 text-xs font-semibold">Menu: key pressed → showroom or workshop</p>
                      <div className="grid grid-cols-[auto_1fr] items-center gap-x-3 gap-y-2">
                        {["1", "2", "3", "4", "5", "6", "7", "8", "9", "0"].map((k) => (
                          <label key={k} className="contents">
                            <span className="font-mono text-sm text-muted">{k}</span>
                            <Select name={`${line}.menu.${k}`} defaultValue={ivr[line].menu[k] ?? ""} aria-label={`${IVR_LINE_LABELS[line]} key ${k}`}>
                              <option value="">Not used</option>
                              {options.locations.map((l) => <option key={l.slug} value={l.slug}>{l.name}</option>)}
                            </Select>
                          </label>
                        ))}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          </AdminForm>
          <Card title="IVR connection" description="Checks each IVR provider account's key and reads its call report. Sends nothing and places no calls.">
            {ivrAny ? (
              <IvrTools />
            ) : (
              <NotSetUp what="No IVR is connected">
                Calls, missed-call alerts and click-to-call stay off, and leads save as normal. To connect one, add IVR_API_URL, IVR_SALES_API_KEY and IVR_SERVICE_API_KEY (and IVR_WEBHOOK_TOKEN for live calls) in Vercel, then redeploy.
              </NotSetUp>
            )}
          </Card>
        </div>

        <AdminForm action={saveTracking} submitLabel="Save tracking">
          <Card title="Analytics & advertising" description="Tags load only when an ID is set. An ID left empty here falls back to its NEXT_PUBLIC_* environment variable. Lead forms fire GA4 'generate_lead', a Meta 'Lead' event and Google Ads conversions.">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Google Tag Manager ID"><Input name="gtmId" defaultValue={tracking.gtmId} placeholder="GTM-XXXXXXX" /></Field>
              <Field label="GA4 Measurement ID"><Input name="ga4Id" defaultValue={tracking.ga4Id} placeholder="G-XXXXXXXXXX" /></Field>
              <Field label="Meta Pixel ID"><Input name="metaPixelId" defaultValue={tracking.metaPixelId} placeholder="123456789012345" /></Field>
              <Field label="Google Ads ID"><Input name="googleAdsId" defaultValue={tracking.googleAdsId} placeholder="AW-123456789" /></Field>
            </div>
            <p className="mt-6 mb-3 text-[13px] font-semibold">Google Ads conversion labels</p>
            <div className="grid gap-3 sm:grid-cols-3">
              <Field label="Default (all leads)"><Input name="label.default" defaultValue={tracking.googleAdsLabels.default ?? ""} /></Field>
              {labelTypes.map(([k, label]) => (
                <Field key={k} label={label}><Input name={`label.${k}`} defaultValue={tracking.googleAdsLabels[k] ?? ""} /></Field>
              ))}
            </div>
            <p className="mt-8 text-[13px] font-semibold">Lead outcomes reported to the ad platforms</p>
            <p className="mt-1 mb-3 text-xs text-muted">
              When a lead from a Meta ad reaches an outcome, the site sends the Meta event through the Conversions API. Leads from Google Ads clicks go in the upload file in Admin → Campaigns
              under the Google Ads conversion name, which must match a conversion action in Google Ads exactly. Leave a name empty to not report that outcome. The value (₹) is optional and goes
              to both.
            </p>
            <div className="space-y-4">
              {CONVERSION_OUTCOMES.map((o) => (
                <div key={o} className="grid gap-3 sm:grid-cols-[1fr_1.3fr_1.1fr_0.7fr]">
                  <div className="text-sm sm:pt-7">
                    <p className="font-semibold">{OUTCOME_LABELS[o].label}</p>
                    <p className="text-xs text-muted">{OUTCOME_LABELS[o].reached}</p>
                  </div>
                  <Field label="Google Ads conversion name"><Input name={`outcome.${o}.google`} defaultValue={tracking.outcomeConversions[o].googleName} maxLength={100} /></Field>
                  <Field label="Meta event"><Input name={`outcome.${o}.meta`} defaultValue={tracking.outcomeConversions[o].metaEvent} maxLength={40} /></Field>
                  <Field label="Value (₹)"><Input name={`outcome.${o}.value`} defaultValue={tracking.outcomeConversions[o].value ?? ""} inputMode="decimal" /></Field>
                </div>
              ))}
            </div>
          </Card>
        </AdminForm>

        <AdminForm action={saveAbout} submitLabel="Save About page">
          <Card title="About page" description="Do not add history, awards or achievements unless they can be verified.">
            <Field label="Introduction"><Textarea name="intro" rows={2} defaultValue={about.intro} /></Field>
            <Field label="Body" className="mt-4" hint="## Heading, - bullet, **bold**"><Textarea name="body" rows={16} defaultValue={about.body} className="font-mono text-[13px]" /></Field>
          </Card>
        </AdminForm>
      </div>
    </>
  );
}
