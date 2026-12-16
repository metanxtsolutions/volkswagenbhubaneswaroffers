/*
 * IVR provider call records → one shape. The call report API (POST /api/v1/Ivr/Inbound/getivrreports) documents its
 * request but not its response, and the flow builder's WebHookUrl step sends whatever fields it is set up with, so
 * fields are found by name, case and punctuation ignored ("CallDate", "call_date" and "callDate" are the same),
 * from the columns of the provider's IVR CDR report: call date, channel (the IVR number dialled), caller, duration, call
 * seconds, extension key (the menu key pressed), destination (the agent's phone), call status and the recording.
 * Pure functions, no database: see store.ts for saving.
 */

import type { CallStatus } from "@/db/schema";

export type ParsedCall = {
  providerCallId: string | null;
  startedAt: Date | null;
  callerPhone: string;
  ivrNumber: string | null;
  menuKey: string | null;
  agentPhone: string | null;
  status: CallStatus | null; // null: the record doesn't say (a webhook sent while the call is still going)
  providerStatus: string | null;
  durationSec: number | null;
  talkSec: number | null;
  recording: string | null; // a URL, or the recording file name the provider gave
};

type Raw = Record<string, unknown>;

const norm = (k: string) => k.toLowerCase().replace(/[^a-z0-9]/g, "");

/** Field names the provider (or a webhook set up in its flow builder) may use for each value, normalised. */
const FIELDS = {
  id: ["callid", "uniqueid", "calluniqueid", "cdrid", "sessionid", "callsid", "calluuid", "uuid", "messageid", "recordid", "id"],
  time: ["calldate", "calldatetime", "calltime", "starttime", "startdatetime", "startdate", "callstarttime", "datetime", "calledon", "createdat", "createddate", "date", "timestamp", "time"],
  caller: ["caller", "callernumber", "callerid", "callerno", "callfrom", "fromnumber", "from", "customernumber", "customer", "mobile", "mobilenumber", "msisdn", "cli", "ani", "src", "source"],
  ivrNumber: ["ivrchannel", "channel", "did", "didnumber", "callednumber", "dialednumber", "diallednumber", "virtualnumber", "ivrnumber", "longcode", "dnis", "tonumber", "to", "called"],
  key: ["inputvalue", "extensionkey", "keypressed", "dtmf", "dtmfinput", "menukey", "option", "digit", "digits", "input", "extension", "key"],
  agent: ["destination", "agentnumber", "agent", "agentphone", "answeredby", "transferto", "transferredto", "forwardto", "receivernumber", "receiver", "dst"],
  status: ["callstatus", "dialstatus", "disposition", "status", "callresult", "result"],
  duration: ["duration", "totalduration", "callduration", "durationsec", "totalsec"],
  talk: ["billedseconds", "callsec", "callsecs", "billsec", "talktime", "talkduration", "talksec", "conversationduration", "answeredduration", "billduration"],
  recording: ["callrecordingfileid", "recordingurl", "recording", "recordurl", "recordingfile", "recordfile", "recordingpath", "callrecording", "recordingfilename", "filename", "file", "download"],
} as const;

/** The record's fields by normalised name; nested objects (e.g. { data: { … } }) are flattened one level. */
function index(raw: Raw) {
  const out = new Map<string, unknown>();
  for (const [k, v] of Object.entries(raw)) {
    if (v && typeof v === "object" && !Array.isArray(v)) {
      for (const [k2, v2] of Object.entries(v as Raw)) if (!out.has(norm(k2))) out.set(norm(k2), v2);
    } else out.set(norm(k), v);
  }
  return out;
}

function pick(fields: Map<string, unknown>, names: readonly string[]) {
  for (const n of names) {
    const v = fields.get(n);
    if (v === null || v === undefined) continue;
    const s = String(v).trim();
    if (s && s.toLowerCase() !== "null" && s !== "-" && s.toLowerCase() !== "na") return s;
  }
  return null;
}

const MONTHS: Record<string, number> = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };
const pad = (n: number | string) => String(n).padStart(2, "0");

/**
 * A call time. Times without a zone are India time, as the provider shows them: "09-Dec-2026 06:49:23 PM",
 * "2026-12-09 18:49:23", "09/12/2026 18:49" (day first), ISO with a zone, or Unix seconds / milliseconds.
 */
export function parseCallTime(value: string | number | null | undefined): Date | null {
  if (value === null || value === undefined || value === "") return null;
  if (typeof value === "number" || /^\d{10}(\d{3})?$/.test(String(value).trim())) {
    const n = Number(value);
    const d = new Date(n < 1e12 ? n * 1000 : n);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  const s = String(value).trim();
  if (/[zZ]$|[+-]\d{2}:?\d{2}$/.test(s) && /^\d{4}-\d{2}-\d{2}T/.test(s)) {
    const d = new Date(s);
    return Number.isNaN(d.getTime()) ? null : d;
  }

  let y: number, mo: number, d: number;
  let rest: string;
  let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})[T\s]*(.*)$/);
  if (m) [y, mo, d, rest] = [+m[1], +m[2], +m[3], m[4]];
  else if ((m = s.match(/^(\d{1,2})[-/ ]([A-Za-z]{3})[A-Za-z]*[-/ ,]+(\d{4})[T\s,]*(.*)$/))) {
    const month = MONTHS[m[2].toLowerCase()];
    if (!month) return null;
    [y, mo, d, rest] = [+m[3], month, +m[1], m[4]];
  } else if ((m = s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})[T\s,]*(.*)$/))) [y, mo, d, rest] = [+m[3], +m[2], +m[1], m[4]];
  else return null;

  let h = 0,
    min = 0,
    sec = 0;
  const t = rest.trim().match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?(?:\.\d+)?\s*([AaPp][Mm])?/);
  if (t) {
    [h, min, sec] = [+t[1], +t[2], +(t[3] ?? 0)];
    const ampm = t[4]?.toLowerCase();
    if (ampm === "pm" && h < 12) h += 12;
    if (ampm === "am" && h === 12) h = 0;
  }
  if (mo < 1 || mo > 12 || d < 1 || d > 31 || h > 23 || min > 59 || sec > 59) return null;
  const date = new Date(`${y}-${pad(mo)}-${pad(d)}T${pad(h)}:${pad(min)}:${pad(sec)}+05:30`);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** An Indian mobile → its 10 digits; any other number → its digits, without a leading + or 00. */
export function normalisePhone(value: string | null | undefined): string | null {
  if (!value) return null;
  const digits = value.replace(/\D/g, "").replace(/^00/, "");
  if (!digits) return null;
  const mobile = digits.replace(/^(91|0)(?=[6-9]\d{9}$)/, "");
  return /^[6-9]\d{9}$/.test(mobile) ? mobile : digits;
}

/** Seconds from "91.127258", "91", "00:01:31" or "1m 31s". */
export function parseSeconds(value: string | null | undefined): number | null {
  if (!value) return null;
  const s = value.trim();
  const hms = s.match(/^(?:(\d+):)?(\d{1,2}):(\d{2})$/);
  if (hms) return (+(hms[1] ?? 0)) * 3600 + +hms[2] * 60 + +hms[3];
  const ms = s.match(/^(?:(\d+)\s*m(?:in)?)?\s*(?:(\d+)\s*s(?:ec)?)?$/i);
  if (ms && (ms[1] || ms[2])) return +(ms[1] ?? 0) * 60 + +(ms[2] ?? 0);
  const n = Number(s.replace(/[^\d.]/g, ""));
  return s && Number.isFinite(n) && /\d/.test(s) ? Math.round(n) : null;
}

/**
 * The provider's call status → ours. "A-ANSWERED" and "ANSWERED" are answered; no answer, cancelled, abandoned and
 * missed calls are missed. A status it doesn't recognise falls back to the talk time: any talk time is answered.
 */
export function callStatus(providerStatus: string | null, talkSec: number | null): CallStatus | null {
  const s = (providerStatus ?? "").toUpperCase().replace(/[^A-Z]/g, "");
  if (s) {
    if (/NOTANSWER|UNANSWER|NOANSWER|MISSED|CANCEL|ABANDON|NORESPONSE|TIMEOUT|DROPPED|VOICEMAIL/.test(s)) return "missed";
    if (/ANSWER|CONNECTED|COMPLETED|SUCCESS/.test(s)) return "answered";
    if (/BUSY/.test(s)) return "busy";
    if (/FAIL|CONGESTION|UNAVAIL|INVALID|ERROR|REJECT/.test(s)) return "failed";
    if (/RINGING|PROGRESS|INITIATED|QUEUED|LIVE/.test(s)) return "in_progress";
  }
  if (talkSec !== null) return talkSec > 0 ? "answered" : "missed";
  return null;
}

/**
 * The provider reports a call that only reached the IVR menu (the caller hung up before pressing a key or being put
 * through) as ANSWERED with no talk time: nobody at the dealership spoke to them, so it counts as missed.
 */
function answeredByIvrOnly(status: CallStatus | null, talkSec: number | null): CallStatus | null {
  return status === "answered" && talkSec === 0 ? "missed" : status;
}

/** One call record from the report or a webhook, or null when it has no caller number. */
export function parseIvrRecord(raw: Raw): ParsedCall | null {
  const f = index(raw);
  const callerPhone = normalisePhone(pick(f, FIELDS.caller));
  if (!callerPhone) return null;
  const providerStatus = pick(f, FIELDS.status);
  const talkSec = parseSeconds(pick(f, FIELDS.talk));
  const key = pick(f, FIELDS.key);
  return {
    providerCallId: pick(f, FIELDS.id),
    startedAt: parseCallTime(pick(f, FIELDS.time)),
    callerPhone,
    ivrNumber: normalisePhone(pick(f, FIELDS.ivrNumber)),
    menuKey: key && /^[0-9*#]{1,3}$/.test(key) ? key : null,
    agentPhone: normalisePhone(pick(f, FIELDS.agent)),
    status: answeredByIvrOnly(callStatus(providerStatus, talkSec), talkSec),
    providerStatus,
    durationSec: parseSeconds(pick(f, FIELDS.duration)),
    talkSec,
    recording: pick(f, FIELDS.recording),
  };
}

/** The call rows in a report response: the response itself if it's a list, else the first list of records in it. */
export function extractRows(body: unknown, depth = 0): Raw[] {
  const isRecord = (v: unknown): v is Raw => Boolean(v) && typeof v === "object" && !Array.isArray(v);
  if (Array.isArray(body)) return body.filter(isRecord);
  if (!isRecord(body) || depth > 3) return [];
  for (const k of ["data", "response", "result", "results", "records", "rows", "items", "cdr", "cdrs", "reports", "report"]) {
    const hit = Object.entries(body).find(([key]) => key.toLowerCase() === k)?.[1];
    if (Array.isArray(hit)) return hit.filter(isRecord);
    if (isRecord(hit)) {
      const nested = extractRows(hit, depth + 1);
      if (nested.length) return nested;
    }
  }
  for (const v of Object.values(body)) {
    if (Array.isArray(v) && v.some(isRecord)) return v.filter(isRecord);
  }
  return [];
}

/**
 * A recording's address: a full URL as given, a path on the provider's host, or for a bare file name (the
 * provider's callRecordingFileId, e.g. 6659_09_Dec_26_<uuid>.wav) the address its dashboard plays it from.
 * With no provider host (IVR_API_URL not set) only a full URL can be linked.
 */
export function recordingUrl(recording: string | null, apiBase: string): string | null {
  if (!recording) return null;
  const base = apiBase.replace(/\/$/, "");
  if (/^https?:\/\//i.test(recording)) return recording;
  if (!/^https?:\/\//i.test(base)) return null;
  if (recording.startsWith("/")) return `${base}${recording}`;
  if (/^[\w.-]+\.(wav|mp3|ogg|m4a|gsm)$/i.test(recording)) return `${base}/TempRecordFile/${encodeURIComponent(recording)}`;
  return null;
}

/** Stable ID for a report row that carries none: the same call always gets the same ID, so re-syncs don't duplicate it. */
export function syntheticCallId(c: Pick<ParsedCall, "startedAt" | "callerPhone">) {
  return `t:${c.startedAt ? c.startedAt.toISOString() : "unknown"}:${c.callerPhone}`;
}

/** "1m 09s", "45s", or "" for nothing. */
export function formatSeconds(sec: number | null | undefined) {
  if (sec === null || sec === undefined) return "";
  if (sec < 60) return `${sec}s`;
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  return h ? `${h}h ${pad(m)}m` : `${m}m ${pad(s)}s`;
}
