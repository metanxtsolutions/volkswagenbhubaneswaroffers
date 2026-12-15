import type { CallStatus } from "@/db/schema";
import { Badge } from "./ui";

export const CALL_STATUS_LABELS: Record<CallStatus, string> = {
  answered: "Answered",
  missed: "Missed",
  busy: "Busy",
  failed: "Failed",
  in_progress: "In progress",
  initiated: "Call placed",
};

const TONES: Record<CallStatus, "neutral" | "blue" | "green" | "amber" | "red" | "teal"> = {
  answered: "green",
  missed: "red",
  busy: "amber",
  failed: "red",
  in_progress: "blue",
  initiated: "blue",
};

export function CallStatusBadge({ status }: { status: CallStatus }) {
  return <Badge tone={TONES[status]}>{CALL_STATUS_LABELS[status]}</Badge>;
}
