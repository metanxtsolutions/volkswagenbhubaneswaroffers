import type { NotificationStatus } from "@/db/schema";
import { NOTIFICATION_STATUS_LABELS } from "@/lib/format";
import { Badge } from "./ui";

const TONES: Record<NotificationStatus, "neutral" | "blue" | "green" | "amber" | "red" | "teal"> = {
  pending: "neutral",
  sending: "neutral",
  retry: "amber",
  sent: "blue",
  delivered: "green",
  read: "teal",
  failed: "red",
  skipped: "amber",
};

export function NotificationBadge({ status }: { status: NotificationStatus }) {
  return <Badge tone={TONES[status]}>{NOTIFICATION_STATUS_LABELS[status]}</Badge>;
}
