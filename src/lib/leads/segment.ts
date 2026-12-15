/**
 * Sales and after-sales: the two halves of the dealership that leads are split between in the admin.
 * After-sales covers what the workshop and service desk handle (service bookings, insurance renewals, accessories
 * fitting) and Das WeltAuto pre-owned enquiries (buying a certified pre-owned car or selling your car); every other
 * enquiry, Meta lead ads included, is a sales lead.
 */
import { LEAD_TYPES, type LeadType } from "@/db/schema";

export const LEAD_SEGMENTS = ["sales", "after_sales"] as const;
export type LeadSegment = (typeof LEAD_SEGMENTS)[number];

/** Enquiries handled by the service team; everything else is a sales enquiry. */
export const AFTER_SALES_TYPES: readonly LeadType[] = ["service", "insurance", "accessories", "used_car"];

export const SEGMENT_TYPES: Record<LeadSegment, readonly LeadType[]> = {
  sales: LEAD_TYPES.filter((t) => !AFTER_SALES_TYPES.includes(t)),
  after_sales: LEAD_TYPES.filter((t) => AFTER_SALES_TYPES.includes(t)),
};

export const SEGMENT_LABELS: Record<LeadSegment, string> = { sales: "Sales", after_sales: "After-sales" };

/** The admin list for each segment. `/admin/leads` itself redirects to one of these. */
export const SEGMENT_PATHS = { sales: "/admin/leads/sales", after_sales: "/admin/leads/after-sales" } as const satisfies Record<LeadSegment, string>;

export function leadSegment(type: LeadType): LeadSegment {
  return AFTER_SALES_TYPES.includes(type) ? "after_sales" : "sales";
}

/**
 * The team a lead's WhatsApp alert goes to: after-sales enquiries to the service team, everything else to sales.
 * With no service team numbers set, after-sales alerts go to the sales team rather than to nobody.
 */
export function alertTeam(type: LeadType, serviceTeamNumbers: number): "sales" | "service" {
  return leadSegment(type) === "after_sales" && serviceTeamNumbers > 0 ? "service" : "sales";
}

export function isLeadSegment(v: unknown): v is LeadSegment {
  return LEAD_SEGMENTS.includes(v as LeadSegment);
}
