import { redirect } from "next/navigation";
import { LEAD_TYPES } from "@/db/schema";
import { isLeadSegment, leadSegment, SEGMENT_PATHS } from "@/lib/leads/segment";

/** This page only redirects, so there is no UI to validate for instant navigation. */
export const instant = false;

/**
 * Leads are listed by segment. Old /admin/leads links (dashboard tiles, emails, bookmarks) land on the
 * segment their enquiry type belongs to, or on Sales, with every filter kept.
 */
export default async function LeadsIndex({ searchParams }: PageProps<"/admin/leads">) {
  const sp = await searchParams;
  const qs = new URLSearchParams(Object.entries(sp).flatMap(([k, v]) => (Array.isArray(v) ? v : v == null ? [] : [v]).map((x) => [k, x])));
  const type = LEAD_TYPES.find((t) => t === sp.type);
  const segment = isLeadSegment(sp.segment) ? sp.segment : type ? leadSegment(type) : "sales";
  qs.delete("segment");
  redirect(`${SEGMENT_PATHS[segment]}${qs.size ? `?${qs}` : ""}`);
}
