import type { Lead } from "@/db/schema";
import type { LeadSegment } from "@/lib/leads/segment";
import { statusLabel, STATUS_TONES } from "@/lib/leads/status";
import { Badge } from "./ui";

/** The lead's status, labelled as its team says it (Delivered for sales, Serviced for after-sales) when `segment` is given. */
export function LeadStatusBadge({ status, segment }: { status: Lead["status"]; segment?: LeadSegment }) {
  return <Badge tone={STATUS_TONES[status]}>{statusLabel(status, segment)}</Badge>;
}
