import { NextResponse, type NextRequest } from "next/server";
import { CALL_STATUS_LABELS } from "@/components/admin/call-status";
import { istDateTime, istStamp, sheetResponse, type SheetColumn } from "@/lib/admin/spreadsheet";
import { getAdminUser } from "@/lib/auth/dal";
import { LEAD_STATUS_LABELS } from "@/lib/format";
import { IVR_LINE_LABELS } from "@/lib/ivr/omni";
import { formatSeconds } from "@/lib/ivr/parse";
import { exportCalls, parseCallFilters } from "@/lib/ivr/queries";

/* Admin → Calls → Excel / CSV: the calls the page's filters and line tab show, all of them rather than one page. */

const COLUMNS: SheetColumn[] = [
  { header: "Call Time (IST)", key: "startedAt", width: 20 },
  { header: "Line", key: "line", width: 10 },
  { header: "Direction", key: "direction", width: 14 },
  { header: "Caller Number", key: "callerPhone", width: 16 },
  { header: "IVR Number", key: "ivrNumber", width: 14 },
  { header: "Key Pressed", key: "menuKey", width: 11 },
  { header: "Option Chosen", key: "locationName", width: 28 },
  { header: "Team Phone", key: "agentPhone", width: 14 },
  { header: "Status", key: "status", width: 12 },
  { header: "Note", key: "note", width: 26 },
  { header: "Talk Time", key: "talk", width: 10 },
  { header: "Talk Seconds", key: "talkSec", width: 12 },
  { header: "Call Seconds", key: "durationSec", width: 12 },
  { header: "Lead ID", key: "leadCode", width: 18 },
  { header: "Lead Name", key: "leadName", width: 22 },
  { header: "Lead Status", key: "leadStatus", width: 18 },
  { header: "Recording", key: "recordingUrl", width: 50 },
  { header: "Called By", key: "placedBy", width: 18 },
  { header: "Omnisutra Status", key: "providerStatus", width: 18 },
  { header: "Omnisutra Call ID", key: "providerCallId", width: 18 },
];

export async function GET(request: NextRequest) {
  const user = await getAdminUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const sp = Object.fromEntries(request.nextUrl.searchParams.entries());
  const filters = parseCallFilters(sp);
  const rows = (await exportCalls(filters)).map(({ call: c, leadCode, leadName, leadStatus }) => {
    const inbound = c.direction === "inbound";
    const unanswered = c.status === "missed" || c.status === "busy";
    return {
      startedAt: istDateTime(c.startedAt),
      line: IVR_LINE_LABELS[c.line],
      direction: inbound ? "Inbound" : "Click-to-call",
      callerPhone: c.callerPhone,
      ivrNumber: c.ivrNumber ?? "",
      menuKey: c.menuKey ?? "",
      locationName: c.locationName ?? "",
      agentPhone: c.agentPhone ?? "",
      status: CALL_STATUS_LABELS[c.status],
      note: inbound && c.status === "missed" && !c.menuKey && !c.agentPhone ? "Hung up in the menu" : inbound && unanswered && c.agentPhone ? "Team phone rang, not answered" : "",
      talk: c.talkSec ? formatSeconds(c.talkSec) : "",
      talkSec: c.talkSec ?? "",
      durationSec: c.durationSec ?? "",
      leadCode: leadCode ?? "",
      leadName: leadName ?? "",
      leadStatus: leadStatus ? LEAD_STATUS_LABELS[leadStatus] ?? leadStatus : "",
      recordingUrl: c.recordingUrl ?? "",
      placedBy: c.placedBy ?? "",
      providerStatus: c.providerStatus ?? "",
      providerCallId: c.providerCallId ?? "",
    };
  });
  // osl-calls-2026-12-10, osl-sales-calls-…, osl-service-calls-…
  const fileName = `osl-${filters.line ? `${filters.line}-` : ""}calls-${istStamp()}`;
  return sheetResponse({ columns: COLUMNS, rows, fileName, format: sp.format === "xlsx" ? "xlsx" : "csv", sheetName: "Calls" });
}
