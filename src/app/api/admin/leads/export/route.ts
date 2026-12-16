import { and, desc, eq } from "drizzle-orm";
import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/db";
import { leadNotifications, leads } from "@/db/schema";
import { leadWhere, parseLeadFilters } from "@/lib/admin/queries";
import { getAdminUser } from "@/lib/auth/dal";
import { LEAD_TYPE_LABELS, NOTIFICATION_STATUS_LABELS } from "@/lib/format";
import { leadTouch } from "@/lib/admin/campaigns";
import { istDateTime as ist, istStamp, sheetDay, sheetResponse, type SheetColumn } from "@/lib/admin/spreadsheet";
import { AD_PLATFORM_LABELS, campaignDetails } from "@/lib/leads/campaign";
import { CHANNEL_LABELS, leadChannel, touchLabel } from "@/lib/leads/channel";
import { leadSegment, SEGMENT_LABELS } from "@/lib/leads/segment";
import { remarkOf, statusLabel } from "@/lib/leads/status";

const COLUMNS: SheetColumn[] = [
  { header: "Lead ID", key: "leadCode", width: 16 },
  { header: "Submitted (IST)", key: "createdAt", width: 20 },
  { header: "Customer Name", key: "name", width: 24 },
  { header: "Contact Number", key: "phone", width: 16 },
  { header: "Email ID", key: "email", width: 28 },
  { header: "Enquiry Type", key: "enquiryType", width: 18 },
  { header: "Segment", key: "segment", width: 12 },
  { header: "Interested Model", key: "vehicleName", width: 22 },
  { header: "Dealership Location", key: "locationName", width: 26 },
  { header: "Preferred Date", key: "preferredDate", width: 14 },
  { header: "Preferred Time", key: "preferredTime", width: 14 },
  { header: "Registration No.", key: "registrationNumber", width: 16 },
  { header: "Service / Pre-owned Requirement", key: "serviceType", width: 28 },
  { header: "Message", key: "message", width: 40 },
  // The team's follow-up columns, as in the LMS sheets (Owner, Date 1, Remarks 1, Next Follow-up, Test Drive Date, Status).
  { header: "Owner", key: "assignedTo", width: 18 },
  { header: "Last Contacted (IST)", key: "lastRemarkAt", width: 20 },
  { header: "Last Remark", key: "lastRemark", width: 40 },
  { header: "Next Follow-up", key: "followUpOn", width: 14 },
  { header: "Test Drive / Service Date", key: "visitOn", width: 14 },
  { header: "Lead Status", key: "status", width: 18 },
  { header: "Variant / Fuel", key: "variant", width: 18 },
  { header: "Exchange Car?", key: "exchangeCar", width: 12 },
  { header: "All Remarks", key: "remarks", width: 60 },
  { header: "Channel", key: "channel", width: 20 },
  { header: "Ad Platform", key: "adPlatform", width: 14 },
  { header: "Lead Source", key: "utmSource", width: 16 },
  { header: "Medium", key: "utmMedium", width: 14 },
  { header: "Campaign Name", key: "campaignName", width: 24 },
  { header: "UTM Campaign", key: "utmCampaign", width: 28 },
  { header: "Campaign ID", key: "campaignId", width: 18 },
  { header: "Ad Set / Ad Group", key: "adGroup", width: 24 },
  { header: "Ad", key: "ad", width: 24 },
  { header: "Keyword", key: "keyword", width: 20 },
  { header: "Placement / Network", key: "placement", width: 20 },
  { header: "Device", key: "device", width: 10 },
  { header: "UTM Term", key: "utmTerm", width: 16 },
  { header: "UTM Content", key: "utmContent", width: 16 },
  { header: "GCLID", key: "gclid", width: 16 },
  { header: "GBRAID", key: "gbraid", width: 16 },
  { header: "WBRAID", key: "wbraid", width: 16 },
  { header: "FBCLID", key: "fbclid", width: 16 },
  { header: "First Touch", key: "firstTouchLabel", width: 28 },
  { header: "First Touch Channel", key: "firstChannel", width: 20 },
  { header: "Visits", key: "visits", width: 8 },
  { header: "Journey", key: "journeyLabel", width: 50 },
  { header: "Referrer", key: "referrer", width: 28 },
  { header: "Landing Page", key: "landingPage", width: 28 },
  { header: "Form Page", key: "sourcePage", width: 24 },
  { header: "WhatsApp (customer)", key: "waStatus", width: 18 },
  { header: "WhatsApp Sent (IST)", key: "waSentAt", width: 20 },
  { header: "WhatsApp Message ID", key: "waMessageId", width: 30 },
];

export async function GET(request: NextRequest) {
  const user = await getAdminUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const sp = Object.fromEntries(request.nextUrl.searchParams.entries());
  const filters = parseLeadFilters(sp);
  const rows = await db
    .select({ lead: leads, wa: { status: leadNotifications.status, messageId: leadNotifications.providerMessageId, sentAt: leadNotifications.sentAt } })
    .from(leads)
    .leftJoin(leadNotifications, and(eq(leadNotifications.leadId, leads.id), eq(leadNotifications.audience, "customer")))
    .where(leadWhere(filters))
    .orderBy(desc(leads.createdAt))
    .limit(50000);
  const data = rows.map(({ lead: r, wa }) => {
    const last = leadTouch(r);
    const ad = campaignDetails(last);
    return {
      ...r,
      adPlatform: ad.platform ? AD_PLATFORM_LABELS[ad.platform] : "",
      campaignId: ad.campaignId ?? "",
      adGroup: ad.platform ? ad.adGroup ?? "" : "",
      ad: ad.platform ? ad.ad ?? "" : "",
      keyword: ad.keyword ?? "",
      placement: [ad.publisher, ad.placement].filter(Boolean).join(" · "),
      device: ad.device ?? "",
      gbraid: last.gbraid ?? "",
      wbraid: last.wbraid ?? "",
      firstTouchLabel: r.firstTouch ? touchLabel(r.firstTouch) : "",
      firstChannel: r.firstTouch ? CHANNEL_LABELS[leadChannel(r.firstTouch)] : "",
      visits: r.journey?.visits ?? "",
      journeyLabel: (r.journey?.touches ?? []).map((t) => touchLabel(t)).join(" → "),
      createdAt: ist(r.createdAt),
      enquiryType: LEAD_TYPE_LABELS[r.enquiryType] ?? r.enquiryType,
      segment: SEGMENT_LABELS[leadSegment(r.enquiryType)],
      status: statusLabel(r.status, leadSegment(r.enquiryType)),
      assignedTo: r.assignedTo ?? "",
      lastRemarkAt: r.lastRemarkAt ? ist(r.lastRemarkAt) : "",
      lastRemark: r.lastRemark ?? "",
      followUpOn: sheetDay(r.followUpOn),
      visitOn: sheetDay(r.visitOn),
      variant: r.variant ?? "",
      exchangeCar: r.exchangeCar === null ? "" : r.exchangeCar ? "Yes" : "No",
      // Oldest first, like Remarks 1, 2, 3 in the sheet.
      remarks: r.history
        .map((e) => ({ e, remark: remarkOf(e) }))
        .filter((x) => x.remark)
        .map(({ e, remark }) => `${ist(new Date(e.at))} ${e.by}: ${remark}`)
        .join("\n"),
      channel: CHANNEL_LABELS[r.channel ?? "direct"],
      utmSource: r.utmSource ?? "",
      waStatus: wa?.status ? NOTIFICATION_STATUS_LABELS[wa.status] : "",
      waSentAt: wa?.sentAt ? ist(wa.sentAt) : "",
      waMessageId: wa?.messageId ?? "",
    };
  });
  // vwb-sales-leads-2026-11-13.xlsx, vwb-after-sales-leads-…, or vwb-leads-… for every lead.
  const fileName = `vwb-${filters.segment ? `${filters.segment.replace("_", "-")}-` : ""}leads-${istStamp()}`;
  return sheetResponse({ columns: COLUMNS, rows: data, fileName, format: sp.format === "xlsx" ? "xlsx" : "csv", sheetName: "Leads" });
}
