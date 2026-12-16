import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { Trash2 } from "lucide-react";
import { ConfirmButton } from "@/components/admin/client";
import { CallStatusBadge } from "@/components/admin/call-status";
import { IvrCallForm } from "@/components/admin/ivr-tools";
import { LeadStatusBadge } from "@/components/admin/lead-status";
import { NotificationBadge } from "@/components/admin/notification-status";
import { LeadDetailsEditor, LeadWorkPanel } from "@/components/admin/lead-work";
import { AdminHeader, Card } from "@/components/admin/ui";
import { db } from "@/db";
import { contactOptOuts, leads, users, type LeadEvent } from "@/db/schema";
import { deleteLead, sendMissedWhatsApp } from "@/lib/admin/actions/leads";
import { resendWhatsApp } from "@/lib/admin/actions/settings";
import { leadNotificationsFor, leadOwners } from "@/lib/admin/queries";
import { requireAdmin } from "@/lib/auth/dal";
import { getFormOptions, getIvrSettings, getLeadTeam, getSiteSettings, getWhatsAppSettings } from "@/lib/data/public";
import { ivrConfigured, IVR_LINE_LABELS } from "@/lib/ivr/omni";
import { formatSeconds } from "@/lib/ivr/parse";
import { callsForLead } from "@/lib/ivr/queries";
import {
  LEAD_TYPE_LABELS,
  NOTIFICATION_AUDIENCE_LABELS,
  SKIP_REASON_LABELS,
  formatDate,
  formatDateTime,
  whatsappHref,
} from "@/lib/format";
import { customerMessage, displayMobile, fromWhatsAppNumber, teamMessage } from "@/lib/whatsapp/templates";
import { leadTouch } from "@/lib/admin/campaigns";
import { AD_PLATFORM_LABELS, campaignDetails } from "@/lib/leads/campaign";
import { CHANNEL_LABELS, leadChannel, touchLabel } from "@/lib/leads/channel";
import { leadSegment, SEGMENT_LABELS, SEGMENT_PATHS } from "@/lib/leads/segment";
import { followUpState, istToday, remarkOf, VISIT_LABELS } from "@/lib/leads/status";

export const metadata = { title: "Lead" };

export default async function LeadDetail({ params }: PageProps<"/admin/leads/[id]">) {
  const user = await requireAdmin();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const [[l], site, messages, wa] = await Promise.all([
    db.select().from(leads).where(eq(leads.id, id)).limit(1),
    getSiteSettings(),
    leadNotificationsFor(id),
    getWhatsAppSettings(),
  ]);
  if (!l) notFound();
  const segment = leadSegment(l.enquiryType);
  const [[optOut], calls, ivr, [me], team, usedOwners, options] = await Promise.all([
    db.select().from(contactOptOuts).where(eq(contactOptOuts.phone, l.phone)).limit(1),
    callsForLead(l),
    getIvrSettings(),
    db.select({ phone: users.phone }).from(users).where(eq(users.id, user.id)).limit(1),
    getLeadTeam(),
    leadOwners(segment),
    getFormOptions(),
  ]);
  // A lead with no messages can get them now if today's settings would send some for it.
  const templateOptions = { enquiryTemplates: wa.enquiryTemplates };
  const canSendMissed =
    messages.length === 0 &&
    wa.enabled &&
    Boolean((wa.customerConfirmations && customerMessage(l, templateOptions)) || (wa.teamAlerts && teamMessage(l, templateOptions)));

  const ivrLine = segment === "after_sales" ? "service" : "sales";
  const canCall = ivrConfigured(ivrLine) && Boolean(ivr[ivrLine].clickToCallCallerId);
  const fromIvr = l.formId?.startsWith("ivr:") ?? false;
  const sales = segment === "sales";
  const rows: [string, string | null | undefined][] = [
    ["Enquiry type", `${LEAD_TYPE_LABELS[l.enquiryType]} (${SEGMENT_LABELS[segment].toLowerCase()})`],
    ["Customer name", l.name],
    ["Contact number", l.phone],
    ["Email", l.email],
    [sales ? "Interested model" : "Car model", l.vehicleName],
    ["Variant / fuel", l.variant],
    ["Exchange car", l.exchangeCar === null ? null : l.exchangeCar ? "Yes" : "No"],
    [sales ? "Showroom" : "Workshop", l.locationName],
    ["Preferred date", l.preferredDate ? formatDate(l.preferredDate) : null],
    ["Preferred time", l.preferredTime],
    ["Registration number", l.registrationNumber],
    [l.enquiryType === "used_car" ? "Pre-owned requirement" : "Service requirement", l.serviceType],
    ["Offer", l.offerSlug],
    ["Message", l.message],
    ["Submitted", formatDateTime(l.createdAt)],
    ["Consent to contact", l.consent ? ["Yes", l.consentAt && formatDateTime(l.consentAt), l.consentWording && `wording ${l.consentWording}`].filter(Boolean).join(", ") : "No"],
    ["WhatsApp opt-out", optOut ? `Replied STOP on ${formatDateTime(optOut.createdAt)}` : null],
    ["Notification sent", l.notified ? "Yes" : fromIvr ? "No email (lead created from a phone call)" : "No (check notification settings)"],
  ];
  const last = leadTouch(l);
  const ad = campaignDetails(last);
  const firstChannel = l.firstTouch ? leadChannel(l.firstTouch) : null;
  const attribution: [string, string | null | undefined][] = [
    ["Channel", `${CHANNEL_LABELS[l.channel ?? "direct"]}${firstChannel && firstChannel !== (l.channel ?? "direct") ? ` (first visit: ${CHANNEL_LABELS[firstChannel]})` : ""}`],
    ["Ad platform", ad.platform ? [AD_PLATFORM_LABELS[ad.platform], ad.publisher].filter(Boolean).join(" · ") : null],
    ["Campaign", ad.platform ? ad.label : l.campaignName ?? l.utmCampaign],
    ["Offer", l.campaignName && l.campaignName !== l.utmCampaign ? l.campaignName : null],
    [ad.platform === "meta_ads" ? "Ad set" : "Ad group", ad.platform ? ad.adGroup : null],
    ["Ad", ad.platform ? ad.ad : null],
    ["Keyword", ad.keyword ? `${ad.keyword}${ad.matchType ? ` (${ad.matchType.toLowerCase()} match)` : ""}` : null],
    ["Placement", ad.placement],
    ["Device", ad.device],
    ["Campaign ID", ad.campaignId],
    ["Lead source (utm_source)", l.utmSource],
    ["Medium", l.utmMedium],
    ["Term", ad.platform ? null : l.utmTerm],
    ["Content", ad.platform ? null : l.utmContent],
    ["GCLID", l.gclid],
    ["GBRAID / WBRAID", last.gbraid ?? last.wbraid],
    ["FBCLID", l.fbclid],
    ["Referrer", l.referrer],
    ["Landing page", l.landingPage],
    ["Form page", l.sourcePage],
    ["Meta lead form", l.metaLeadId ? `${l.formId?.replace(/^meta:/, "Form ") ?? "Instant form"} · lead ${l.metaLeadId}` : null],
  ];
  const journey = l.journey?.touches?.length ? l.journey.touches : l.firstTouch ? [l.firstTouch, last].filter((t, i, a) => i === 0 || touchLabel(t) !== touchLabel(a[0])) : [];

  const today = istToday();
  const teamOptions = team[segment].map((m) => ({ name: m.name, branch: m.branch }));
  const otherOwners = usedOwners.filter((o) => !teamOptions.some((m) => m.name === o));
  const due = followUpState(l.followUpOn, l.status, today);
  const timeline = groupHistory(l.history);
  const locationType = sales ? "showroom" : "workshop";
  const locationOptions = options.locations.filter((x) => x.type === locationType || x.type === "showroom_workshop");

  return (
    <>
      <AdminHeader
        back={{ href: SEGMENT_PATHS[segment], label: `${SEGMENT_LABELS[segment]} leads` }}
        title={`${l.leadCode} · ${l.name}`}
        subtitle={
          <span className="inline-flex flex-wrap items-center gap-x-2 gap-y-1">
            {LEAD_TYPE_LABELS[l.enquiryType]} <LeadStatusBadge status={l.status} segment={segment} />
            <span>· {l.assignedTo ? `Owner ${l.assignedTo}` : "No owner"}</span>
            {l.followUpOn && (
              <span className={due === "overdue" ? "font-semibold text-danger" : due === "today" ? "font-semibold text-[#9a5b00]" : undefined}>
                · Follow-up {due === "today" ? "today" : formatDate(l.followUpOn, { weekday: "short" })}
                {due === "overdue" ? " (overdue)" : ""}
              </span>
            )}
          </span>
        }
        actions={
          <>
            <a href={`tel:+91${l.phone}`} className="inline-flex h-10 items-center rounded-lg bg-vw-blue px-4 text-sm font-semibold text-white">Call {l.phone}</a>
            <a
              href={whatsappHref(l.phone, `Hello ${l.name}, this is ${site.dealerName} regarding your enquiry ${l.leadCode}${l.vehicleName ? ` for the ${l.vehicleName}` : ""}.`)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-10 items-center rounded-lg bg-whatsapp px-4 text-sm font-semibold text-[#073b1d]"
            >
              WhatsApp
            </a>
          </>
        }
      />
      <div className="grid gap-6 lg:grid-cols-5">
        <div className="space-y-6 lg:col-span-3">
          <Card title="Log a call" description="After every call: pick the status, add a remark and set the next follow-up. Saved together in Activity.">
            <LeadWorkPanel
              id={l.id}
              segment={segment}
              status={l.status}
              assignedTo={l.assignedTo}
              followUpOn={l.followUpOn}
              visitOn={l.visitOn}
              team={teamOptions}
              otherOwners={otherOwners}
              today={today}
            />
            {!teamOptions.length && user.role === "admin" && (
              <p className="mt-3 text-xs text-muted">
                Owners come from <a href="/admin/settings#lead-owners" className="font-semibold text-vw-blue hover:underline">Settings → Lead owners</a>.
              </p>
            )}
          </Card>
          <Card title="Remarks & activity" description={l.visitOn ? `${VISIT_LABELS[segment]}: ${formatDate(l.visitOn, { weekday: "short" })}` : undefined}>
            <ol className="relative space-y-5 border-l-2 border-line pl-5 text-sm">
              {timeline.map((g, i) => (
                <li key={i} className="relative">
                  <span className={`absolute top-1 -left-[1.6rem] size-2.5 rounded-full ring-4 ring-white ${g.remark ? "bg-vw-blue" : "bg-line"}`} aria-hidden />
                  <p className="text-xs text-muted">{formatDateTime(g.at)} · {AUTHOR_LABELS[g.by] ?? g.by}</p>
                  {g.remark && <p className="mt-1 rounded-lg bg-mist px-3 py-2 whitespace-pre-line">{g.remark}</p>}
                  {g.events.map((e, j) =>
                    e.status ? (
                      <p key={j} className="mt-1 flex items-center gap-1.5 text-ink/80">Status <LeadStatusBadge status={e.status} segment={segment} /></p>
                    ) : (
                      <p key={j} className={g.remark ? "mt-1 text-ink/70" : "mt-0.5 font-medium"}>{e.action}</p>
                    ),
                  )}
                </li>
              ))}
            </ol>
          </Card>
          <Card title="Marketing attribution">
            <dl className="divide-y divide-line text-sm">
              {attribution.filter(([, v]) => v).map(([k, v]) => (
                <div key={k} className="grid grid-cols-3 gap-4 py-2.5"><dt className="text-muted">{k}</dt><dd className="col-span-2 font-medium break-all">{v}</dd></div>
              ))}
            </dl>
          </Card>
          {journey.length > 0 && (
            <Card
              title="Journey"
              description={`How the customer reached the site before enquiring${l.journey?.visits ? `, over ${l.journey.visits} visit${l.journey.visits === 1 ? "" : "s"}` : ""}. Visits typed in or from a bookmark are not listed.`}
            >
              <ol className="space-y-3 text-sm">
                {journey.map((t, i) => (
                  <li key={i} className="border-l-2 border-line pl-3">
                    <p className="font-medium break-all">{touchLabel(t)}</p>
                    <p className="text-xs break-all text-muted">
                      {[t.at && formatDateTime(t.at), t.landing_page?.split(/[?#]/)[0], i === 0 && "first visit", i === journey.length - 1 && "led to the enquiry"].filter(Boolean).join(" · ")}
                    </p>
                  </li>
                ))}
              </ol>
            </Card>
          )}
        </div>
        <div className="space-y-6 lg:col-span-2">
          <LeadDetailsEditor
            id={l.id}
            segment={segment}
            lead={l}
            vehicles={options.vehicles}
            locations={locationOptions}
          >
            <dl className="divide-y divide-line text-sm">
              {rows.filter(([, v]) => v).map(([k, v]) => (
                <div key={k} className="grid grid-cols-5 gap-3 py-2.5"><dt className="col-span-2 text-muted">{k}</dt><dd className="col-span-3 font-medium break-words whitespace-pre-line">{v}</dd></div>
              ))}
            </dl>
          </LeadDetailsEditor>
          {(calls.length > 0 || canCall) && (
            <Card title="Calls" description={calls.length ? `Calls with ${l.phone} through the sales and service IVRs.` : undefined}>
              {canCall && (
                <div className={calls.length ? "mb-4 border-b border-line pb-4" : ""}>
                  <IvrCallForm leadId={l.id} agentPhone={me?.phone ?? ""} lineLabel={IVR_LINE_LABELS[ivrLine].toLowerCase()} />
                </div>
              )}
              {calls.length > 0 && (
                <ul className="divide-y divide-line text-sm">
                  {calls.map((c) => (
                    <li key={c.id} className="py-3 first:pt-0 last:pb-0">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-semibold">
                          {c.direction === "outbound" ? `Called by ${c.placedBy ?? "the team"}` : `${IVR_LINE_LABELS[c.line]} IVR`}
                          {c.menuKey && <span className="font-normal text-muted"> · pressed {c.menuKey}{c.locationName ? ` (${c.locationName})` : ""}</span>}
                        </span>
                        <CallStatusBadge status={c.status} />
                      </div>
                      <p className="mt-1 text-xs text-muted">
                        {[
                          formatDateTime(c.startedAt),
                          c.agentPhone && `${c.status === "answered" && c.direction === "inbound" ? "answered by" : "rang"} ${displayMobile(c.agentPhone)}`,
                          c.direction === "inbound" && c.status === "missed" && !c.menuKey && !c.agentPhone && "hung up in the menu",
                          c.talkSec ? `talked ${formatSeconds(c.talkSec)}` : null,
                          c.leadId && c.leadId !== l.id && "filed under another lead",
                        ]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                      {c.recordingUrl && <audio controls preload="none" src={c.recordingUrl} className="mt-2 h-8 w-full" />}
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          )}
          <Card title="WhatsApp messages">
            {messages.length === 0 ? (
              canSendMissed ? (
                <div className="space-y-3 text-sm">
                  <p className="text-muted">
                    None sent. This lead came in while WhatsApp alerts, or alerts for this enquiry type, were switched off. Send the
                    customer confirmation and the team alert now, as for a new lead.
                  </p>
                  <form action={sendMissedWhatsApp}>
                    <input type="hidden" name="id" value={l.id} />
                    <button className="text-xs font-semibold text-vw-blue hover:underline">Send WhatsApp messages</button>
                  </form>
                </div>
              ) : (
                <p className="text-sm text-muted">None queued. WhatsApp alerts were switched off, or this enquiry type has no message template.</p>
              )
            ) : (
              <ul className="divide-y divide-line text-sm">
                {messages.map((m) => {
                  const times = [
                    m.sentAt && `Sent ${formatDateTime(m.sentAt)}`,
                    m.deliveredAt && `Delivered ${formatDateTime(m.deliveredAt)}`,
                    m.readAt && `Read ${formatDateTime(m.readAt)}`,
                    m.failedAt && `Failed ${formatDateTime(m.failedAt)}`,
                    m.status === "retry" && `Next try ${formatDateTime(m.nextAttemptAt)}`,
                    m.attempts > 1 && `${m.attempts} attempts`,
                  ].filter(Boolean);
                  return (
                    <li key={m.id} className="py-3 first:pt-0 last:pb-0">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-semibold">{NOTIFICATION_AUDIENCE_LABELS[m.audience]} · {displayMobile(fromWhatsAppNumber(m.recipient))}</span>
                        <NotificationBadge status={m.status} />
                      </div>
                      <p className="mt-1 font-mono text-[11px] break-all text-muted">{m.template}{m.providerMessageId ? ` · ${m.providerMessageId}` : ""}</p>
                      {times.length > 0 && <p className="mt-1 text-xs text-muted">{times.join(" · ")}</p>}
                      {m.status === "skipped" && m.skipReason && <p className="mt-1 text-xs text-[#9a5b00]">{SKIP_REASON_LABELS[m.skipReason] ?? m.skipReason}</p>}
                      {m.lastError && (m.status === "failed" || m.status === "retry") && (
                        <p className="mt-1 text-xs text-danger">{m.lastErrorCode ? `${m.lastErrorCode}: ` : ""}{m.lastError}</p>
                      )}
                      {(m.status === "failed" || m.status === "skipped" || m.status === "retry") && (
                        <form action={resendWhatsApp}>
                          <input type="hidden" name="id" value={m.id} />
                          <button className="mt-2 text-xs font-semibold text-vw-blue hover:underline">Resend now</button>
                        </form>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>
          {user.role === "admin" && (
            <Card
              title="Delete lead"
              description={`For test or duplicate enquiries. The lead and its WhatsApp message records are removed for good.${l.metaLeadId ? " The Meta sync will not import this lead again." : ""}`}
            >
              <form action={deleteLead}>
                <input type="hidden" name="id" value={l.id} />
                <ConfirmButton message={`Delete ${l.leadCode} (${l.name})? It is removed for good and cannot be undone.`}>
                  <Trash2 className="size-4" aria-hidden /> Delete {l.leadCode}
                </ConfirmButton>
              </form>
            </Card>
          )}
        </div>
      </div>
    </>
  );
}

/** System authors of history entries, as people should read them. */
const AUTHOR_LABELS: Record<string, string> = { ivr: "IVR", meta: "Meta lead ads", website: "Website" };

type ActivityGroup = { at: string; by: string; remark: string | null; events: LeadEvent[] };

/**
 * History newest first, one entry per save: a call logged on the lead page writes its status, dates and remark with the
 * same time, so they show together, with the remark on top.
 */
function groupHistory(history: LeadEvent[]): ActivityGroup[] {
  const groups: ActivityGroup[] = [];
  for (const e of [...history].reverse()) {
    let g = groups.at(-1);
    if (!g || g.at !== e.at || g.by !== e.by) groups.push((g = { at: e.at, by: e.by, remark: null, events: [] }));
    const remark = remarkOf(e);
    if (remark && !g.remark) g.remark = remark;
    else g.events.push(e);
  }
  // Within a save the remark leads; keep the other entries in the order they were written.
  for (const g of groups) g.events.reverse();
  return groups;
}
