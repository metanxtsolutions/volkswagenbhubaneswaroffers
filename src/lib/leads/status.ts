/**
 * Lead statuses as the sales and service CR teams use them (their LMS sheets' status dropdowns), and the follow-up
 * dates they work from. Pure, with type-only imports, so client components can use it.
 */
import type { LeadStatus } from "../../db/schema";
import type { LeadSegment } from "./segment";

/** Each team's status list, in the order the sheets had them. Closed stays for duplicates and test leads. */
export const SEGMENT_STATUSES: Record<LeadSegment, readonly LeadStatus[]> = {
  sales: [
    "new",
    "contacted",
    "follow_up",
    "test_drive_scheduled",
    "test_drive_done",
    "booked",
    "converted",
    "not_reachable",
    "lost",
    "lost_to_competitor",
    "closed",
  ],
  after_sales: ["new", "contacted", "follow_up", "booked", "converted", "not_reachable", "lost", "complaint", "closed"],
};

/** Labels where the team is not known (filters across both lists, reports). */
export const STATUS_LABELS: Record<LeadStatus, string> = {
  new: "New",
  contacted: "Contacted",
  follow_up: "Follow-up",
  not_reachable: "Not reachable",
  test_drive_scheduled: "Test drive scheduled",
  test_drive_done: "Test drive done",
  booked: "Booked",
  converted: "Delivered / serviced",
  complaint: "Complaint",
  lost: "Not interested",
  lost_to_competitor: "Lost to competitor",
  closed: "Closed",
};

const SEGMENT_LABEL_OVERRIDES: Record<LeadSegment, Partial<Record<LeadStatus, string>>> = {
  sales: { converted: "Delivered" },
  after_sales: { converted: "Serviced" },
};

/** "Delivered" for a sales lead, "Serviced" for an after-sales one; other statuses read the same for both. */
export function statusLabel(status: LeadStatus | string, segment?: LeadSegment) {
  return (segment && SEGMENT_LABEL_OVERRIDES[segment][status as LeadStatus]) ?? STATUS_LABELS[status as LeadStatus] ?? status;
}

/** Statuses a lead leaves the follow-up queue with. Booked leads stay open until delivered or serviced. */
export const CLOSED_STATUSES: readonly LeadStatus[] = ["converted", "lost", "lost_to_competitor", "closed"];

export const isOpenStatus = (status: LeadStatus) => !CLOSED_STATUSES.includes(status);

export type StatusTone = "neutral" | "blue" | "green" | "amber" | "red" | "teal";

/** Badge colours, close to the sheets' cell colours: booked green, not reachable grey, complaint red. */
export const STATUS_TONES: Record<LeadStatus, StatusTone> = {
  new: "blue",
  contacted: "amber",
  follow_up: "amber",
  not_reachable: "neutral",
  test_drive_scheduled: "teal",
  test_drive_done: "teal",
  booked: "green",
  converted: "green",
  complaint: "red",
  lost: "red",
  lost_to_competitor: "red",
  closed: "neutral",
};

/** One-tap remarks for the outcome of a call, taken from what the teams write in their sheets. */
export const QUICK_REMARKS: Record<LeadSegment, readonly string[]> = {
  sales: [
    "Ringing, no answer",
    "Call cut",
    "Switched off",
    "Busy, call back later",
    "Wants price / quotation",
    "Will visit showroom",
    "Test drive done",
    "Booked",
    "Not interested",
    "Wrong number",
  ],
  after_sales: [
    "Ringing, no answer",
    "Call cut",
    "Switched off",
    "Busy, call back later",
    "Service booked",
    "Will inform later",
    "Same number, already called",
    "Complaint raised",
    "Wrong number",
  ],
};

/** What the date beside a lead's status means: test drive for sales, the booked service for after-sales. */
export const VISIT_LABELS: Record<LeadSegment, string> = { sales: "Test drive date", after_sales: "Service date" };

/* ----------------------------- Follow-up dates ----------------------------- */

/** Today in India as yyyy-MM-dd: follow-up dates are calendar days in IST. */
export function istToday(now = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(now);
}

/** A yyyy-MM-dd day `n` days later (or earlier, for negative `n`). */
export function addDays(day: string, n: number) {
  const d = new Date(`${day}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export type FollowUpState = "overdue" | "today" | "upcoming";

/** Whether a follow-up date has passed, is today or is still to come. Closed leads have nothing due. */
export function followUpState(day: string | null | undefined, status: LeadStatus, today: string): FollowUpState | null {
  if (!day || !isOpenStatus(status)) return null;
  return day < today ? "overdue" : day === today ? "today" : "upcoming";
}

/** Quick choices for the next follow-up, relative to today. */
export const FOLLOW_UP_SHORTCUTS: readonly { label: string; days: number }[] = [
  { label: "Today", days: 0 },
  { label: "Tomorrow", days: 1 },
  { label: "In 3 days", days: 3 },
  { label: "Next week", days: 7 },
];

/** The list's follow-up filter: due = today or earlier; none = open leads without a date. */
export const FOLLOW_UP_FILTERS = ["due", "today", "overdue", "upcoming", "none"] as const;
export type FollowUpFilter = (typeof FOLLOW_UP_FILTERS)[number];

export const FOLLOW_UP_FILTER_LABELS: Record<FollowUpFilter, string> = {
  due: "Follow-up due",
  today: "Follow-up today",
  overdue: "Follow-up overdue",
  upcoming: "Follow-up later",
  none: "No follow-up date",
};

/** "Note: Ringing" (before remarks had their own field) or a remark event's text; null for other events. */
export function remarkOf(event: { action: string; remark?: string }) {
  if (event.remark) return event.remark;
  return event.action.startsWith("Note: ") ? event.action.slice(6) : null;
}
