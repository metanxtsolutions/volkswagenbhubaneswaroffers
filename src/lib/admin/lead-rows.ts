/** What the leads list shows and edits for each lead (components/admin/lead-board.tsx), cut down from the full row. */
import type { Lead, LeadStatus } from "@/db/schema";
import { LEAD_TYPE_LABELS } from "@/lib/format";
import { AD_PLATFORM_LABELS } from "@/lib/leads/campaign";
import { CHANNEL_LABELS } from "@/lib/leads/channel";

export type LeadRow = {
  id: string;
  /** Changes whenever the lead is saved, so the list redraws a row someone else changed. */
  version: string;
  leadCode: string;
  /** "11 Dec, 4:05 pm" in IST; formatted on the server so the browser shows the same text. */
  received: string;
  name: string;
  phone: string;
  enquiry: string;
  vehicleName: string | null;
  locationName: string | null;
  source: string;
  fromIvr: boolean;
  status: LeadStatus;
  assignedTo: string | null;
  followUpOn: string | null;
  visitOn: string | null;
  lastRemark: string | null;
  /** When and by whom, e.g. "11 Dec, 4:05 pm · Arpita Dutta". */
  lastRemarkMeta: string | null;
  whatsapp: string | null;
};

const SHORT = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" });
const shortDateTime = (d: Date) => SHORT.format(d);

export function toLeadRow(l: Lead, whatsapp: string | null = null): LeadRow {
  return {
    id: l.id,
    version: l.updatedAt.toISOString(),
    leadCode: l.leadCode,
    received: shortDateTime(l.createdAt),
    name: l.name,
    phone: l.phone,
    enquiry: LEAD_TYPE_LABELS[l.enquiryType] ?? l.enquiryType,
    vehicleName: l.vehicleName,
    locationName: l.locationName,
    source: [l.adPlatform ? AD_PLATFORM_LABELS[l.adPlatform] : CHANNEL_LABELS[l.channel ?? "direct"], l.campaignName].filter(Boolean).join(" · "),
    fromIvr: l.formId?.startsWith("ivr:") ?? false,
    status: l.status,
    assignedTo: l.assignedTo,
    followUpOn: l.followUpOn,
    visitOn: l.visitOn,
    lastRemark: l.lastRemark,
    lastRemarkMeta: l.lastRemarkAt ? [shortDateTime(l.lastRemarkAt), l.lastRemarkBy].filter(Boolean).join(" · ") : null,
    whatsapp,
  };
}
