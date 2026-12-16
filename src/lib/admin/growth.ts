import type { Lead, LeadStatus } from "@/db/schema";
import { leadChannel, LEAD_CHANNELS, ORGANIC_CHANNELS, type LeadChannel } from "@/lib/leads/channel";
import { leadSegment } from "@/lib/leads/segment";

export type GrowthRow = Pick<Lead, "channel" | "enquiryType" | "status" | "landingPage" | "locationName" | "vehicleName" | "firstTouch">;

const BOOKED: readonly LeadStatus[] = ["booked", "converted"];
const TEST_DRIVE_OR_LATER: readonly LeadStatus[] = ["test_drive_scheduled", "test_drive_done", "booked", "converted"];

export type Funnel = {
  leads: number;
  sales: number;
  service: number;
  testDriveRequests: number;
  testDrivesScheduled: number;
  booked: number;
  converted: number;
  lost: number;
  organic: number;
};

export const emptyFunnel = (): Funnel => ({ leads: 0, sales: 0, service: 0, testDriveRequests: 0, testDrivesScheduled: 0, booked: 0, converted: 0, lost: 0, organic: 0 });

/** Adds one lead to a funnel. `channel` decides whether it counts as organic. */
export function add(f: Funnel, r: Pick<GrowthRow, "enquiryType" | "status">, channel: LeadChannel) {
  f.leads++;
  if (leadSegment(r.enquiryType) === "after_sales") f.service++;
  else f.sales++;
  if (r.enquiryType === "test_drive") f.testDriveRequests++;
  if (TEST_DRIVE_OR_LATER.includes(r.status)) f.testDrivesScheduled++;
  if (BOOKED.includes(r.status)) f.booked++;
  if (r.status === "converted") f.converted++;
  if (r.status === "lost" || r.status === "lost_to_competitor") f.lost++;
  if (ORGANIC_CHANNELS.includes(channel)) f.organic++;
}

/** "/cars/volkswagen-taigun?utm_source=gbp" → "/cars/volkswagen-taigun". */
export function landingPath(page: string | null) {
  if (!page) return "(not recorded)";
  return page.split(/[?#]/)[0] || "/";
}

function grouped(rows: GrowthRow[], key: (r: GrowthRow) => string | null) {
  const map = new Map<string, Funnel>();
  for (const r of rows) {
    const k = key(r);
    if (!k) continue;
    if (!map.has(k)) map.set(k, emptyFunnel());
    add(map.get(k)!, r, r.channel ?? "direct");
  }
  return [...map.entries()].map(([label, f]) => ({ label, ...f })).sort((a, b) => b.leads - a.leads || a.label.localeCompare(b.label));
}

/** Lead counts and outcomes by channel, landing page, location and model, for the Growth report. */
export function summariseLeads(rows: GrowthRow[]) {
  const total = emptyFunnel();
  let organicFirstTouch = 0;
  for (const r of rows) {
    add(total, r, r.channel ?? "direct");
    if (ORGANIC_CHANNELS.includes(leadChannel(r.firstTouch))) organicFirstTouch++;
  }
  const byChannel = LEAD_CHANNELS.map((c) => {
    const f = emptyFunnel();
    for (const r of rows) if ((r.channel ?? "direct") === c) add(f, r, c);
    return { channel: c, ...f };
  }).filter((c) => c.leads > 0);
  return {
    total,
    organicFirstTouch,
    byChannel,
    byLandingPage: grouped(rows, (r) => landingPath(r.landingPage)).slice(0, 25),
    byLocation: grouped(rows, (r) => r.locationName ?? "(no location chosen)"),
    byModel: grouped(rows, (r) => r.vehicleName),
  };
}
