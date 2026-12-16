import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { callStatus, extractRows, formatSeconds, normalisePhone, parseCallTime, parseIvrRecord, parseSeconds, recordingUrl, syntheticCallId } from "./parse";

describe("parseCallTime", () => {
  it("reads the provider's report format as India time", () => {
    assert.equal(parseCallTime("09-Dec-2026 06:49:23 PM")?.toISOString(), "2026-12-09T13:19:23.000Z");
    assert.equal(parseCallTime("09-Dec-2026 12:05:00 AM")?.toISOString(), "2026-12-08T18:35:00.000Z");
  });

  it("reads ISO-like and day-first dates", () => {
    assert.equal(parseCallTime("2026-12-09 18:49:23")?.toISOString(), "2026-12-09T13:19:23.000Z");
    assert.equal(parseCallTime("2026-12-09T18:49:23")?.toISOString(), "2026-12-09T13:19:23.000Z");
    assert.equal(parseCallTime("09/12/2026 18:49")?.toISOString(), "2026-12-09T13:19:00.000Z");
    assert.equal(parseCallTime("2026-12-09T13:19:23Z")?.toISOString(), "2026-12-09T13:19:23.000Z");
    assert.equal(parseCallTime("2026-12-09T18:49:23+05:30")?.toISOString(), "2026-12-09T13:19:23.000Z");
  });

  it("reads Unix seconds and milliseconds", () => {
    assert.equal(parseCallTime(1796821763)?.toISOString(), "2026-12-09T13:09:23.000Z");
    assert.equal(parseCallTime("1796821763000")?.toISOString(), "2026-12-09T13:09:23.000Z");
  });

  it("returns null for anything else", () => {
    assert.equal(parseCallTime(""), null);
    assert.equal(parseCallTime("yesterday"), null);
    assert.equal(parseCallTime("31-Foo-2026 10:00"), null);
  });
});

describe("normalisePhone", () => {
  it("keeps 10 digits for Indian mobiles", () => {
    assert.equal(normalisePhone("+919800000001"), "9800000001");
    assert.equal(normalisePhone("09800000001"), "9800000001");
    assert.equal(normalisePhone("98000 00001"), "9800000001");
  });

  it("keeps other numbers' digits", () => {
    assert.equal(normalisePhone("08000000002"), "8000000002"); // 10 digits like a mobile: stored the same way as in Settings
    assert.equal(normalisePhone("03340001234"), "03340001234");
    assert.equal(normalisePhone("7900000001"), "7900000001");
    assert.equal(normalisePhone(""), null);
    assert.equal(normalisePhone("anonymous"), null);
  });
});

describe("parseSeconds", () => {
  it("reads plain, decimal and clock durations", () => {
    assert.equal(parseSeconds("91.127258"), 91);
    assert.equal(parseSeconds("69"), 69);
    assert.equal(parseSeconds("00:01:31"), 91);
    assert.equal(parseSeconds("1:31"), 91);
    assert.equal(parseSeconds("1m 31s"), 91);
    assert.equal(parseSeconds(""), null);
    assert.equal(parseSeconds("-"), null);
  });
});

describe("callStatus", () => {
  it("maps the provider's statuses", () => {
    assert.equal(callStatus("A-ANSWERED", 69), "answered");
    assert.equal(callStatus("ANSWERED", null), "answered");
    assert.equal(callStatus("NOANSWER", 0), "missed");
    assert.equal(callStatus("NO ANSWER", null), "missed");
    assert.equal(callStatus("Not Answered", null), "missed");
    assert.equal(callStatus("CANCEL", null), "missed");
    assert.equal(callStatus("MISSED", null), "missed");
    assert.equal(callStatus("BUSY", null), "busy");
    assert.equal(callStatus("CONGESTION", null), "failed");
  });

  it("falls back to the talk time", () => {
    assert.equal(callStatus("X-SOMETHING", 12), "answered");
    assert.equal(callStatus(null, 0), "missed");
    assert.equal(callStatus(null, null), null);
  });
});

describe("parseIvrRecord", () => {
  it("reads a row shaped like the CDR report", () => {
    const c = parseIvrRecord({
      CallDate: "09-Dec-2026 06:49:23 PM",
      Channel: "7900000001",
      Caller: "+919800000001",
      Circle: "NA",
      Duration: "91.127258",
      CallSec: "69",
      Cost: "0.000000",
      ExtensionKey: "1",
      Destination: "09800000099",
      CallStatus: "A-ANSWERED",
      RecordingFile: "6659_09_Dec_26_00000000.wav",
    });
    assert.deepEqual(c, {
      providerCallId: null,
      startedAt: new Date("2026-12-09T13:19:23.000Z"),
      callerPhone: "9800000001",
      ivrNumber: "7900000001",
      menuKey: "1",
      agentPhone: "9800000099",
      status: "answered",
      providerStatus: "A-ANSWERED",
      durationSec: 91,
      talkSec: 69,
      recording: "6659_09_Dec_26_00000000.wav",
    });
  });

  it("reads a real provider getivrreports row (numbers changed)", () => {
    const c = parseIvrRecord({
      cdrId: 8878877,
      callDateTime: "2026-12-09T18:49:23",
      caller: "+919800000001",
      duration: 91.127258,
      actionType: "AgentTransfer",
      billedPulses: 3,
      billedSeconds: 69,
      destination: "09800000099",
      startTime: "2026-12-09T18:49:23",
      answeredTime: "2026-12-09T18:49:45",
      endTime: "2026-12-09T18:50:54",
      ivrChannel: "7900000001",
      disposition: "A-ANSWERED",
      callRecordingFileId: "6659_09_Dec_26_00000000-0000-4000-8000-000000000000.wav",
      reason: "1796822363.4277303",
      inputValue: "1",
      uniqueId: "1796822363.4277303",
      contextName: "NormalIncoming",
      aiData: "",
      leadOutcome: null,
    });
    assert.deepEqual(c, {
      providerCallId: "1796822363.4277303",
      startedAt: new Date("2026-12-09T13:19:23.000Z"),
      callerPhone: "9800000001",
      ivrNumber: "7900000001",
      menuKey: "1",
      agentPhone: "9800000099",
      status: "answered",
      providerStatus: "A-ANSWERED",
      durationSec: 91,
      talkSec: 69,
      recording: "6659_09_Dec_26_00000000-0000-4000-8000-000000000000.wav",
    });
  });

  it("counts a call that only reached the IVR menu, or rang out, as missed", () => {
    const menuOnly = { callDateTime: "2026-12-03T11:56:36", caller: "+919800000002", duration: 28.4, actionType: "AudioFileWithGather", billedSeconds: 0, destination: "", answeredTime: "0001-01-01T00:00:00", disposition: "ANSWERED", inputValue: "", callRecordingFileId: "" };
    const c = parseIvrRecord(menuOnly);
    assert.equal(c?.status, "missed");
    assert.equal(c?.menuKey, null);
    assert.equal(c?.agentPhone, null);
    assert.equal(c?.recording, null);
    const rangOut = parseIvrRecord({ ...menuOnly, actionType: "AgentTransfer", disposition: "NOANSWER", inputValue: "3", destination: "09800000099" });
    assert.equal(rangOut?.status, "missed");
    assert.equal(rangOut?.agentPhone, "9800000099");
    assert.equal(parseIvrRecord({ ...menuOnly, disposition: "CANCEL" })?.status, "missed");
    // "Calling" (hung up while the team's phone rang) has no final word: the report sync treats it as missed.
    assert.equal(parseIvrRecord({ ...menuOnly, disposition: "Calling", billedSeconds: null })?.status, null);
  });

  it("reads snake_case and nested webhook fields", () => {
    const c = parseIvrRecord({ data: { call_id: "abc-1", caller_number: "9800000001", did: "08000000002", dtmf: "3", start_time: "2026-12-10 11:00:05" } });
    assert.equal(c?.providerCallId, "abc-1");
    assert.equal(c?.callerPhone, "9800000001");
    assert.equal(c?.ivrNumber, "8000000002");
    assert.equal(c?.menuKey, "3");
    assert.equal(c?.status, null);
    assert.equal(c?.startedAt?.toISOString(), "2026-12-10T05:30:05.000Z");
  });

  it("ignores a key that isn't a menu key, and a record without a caller", () => {
    assert.equal(parseIvrRecord({ caller: "9800000001", extension: "SALES" })?.menuKey, null);
    assert.equal(parseIvrRecord({ CallDate: "09-Dec-2026 06:49:23 PM", Caller: "" }), null);
  });
});

describe("extractRows", () => {
  it("finds the rows wherever the response puts them", () => {
    const row = { Caller: "9800000001" };
    assert.deepEqual(extractRows([row]), [row]);
    assert.deepEqual(extractRows({ status: true, data: [row] }), [row]);
    assert.deepEqual(extractRows({ errorCode: "0", response: { records: [row] } }), [row]);
    assert.deepEqual(extractRows({ ok: 1, calls: [row] }), [row]);
    assert.deepEqual(extractRows({ message: "No data" }), []);
    assert.deepEqual(extractRows("nothing"), []);
  });
});

describe("helpers", () => {
  it("builds recording links from URLs, paths and provider file names", () => {
    assert.equal(recordingUrl("https://x.test/a.wav", "https://ivr.example.com"), "https://x.test/a.wav");
    assert.equal(recordingUrl("/TempRecordFile/a.wav", "https://ivr.example.com/"), "https://ivr.example.com/TempRecordFile/a.wav");
    assert.equal(recordingUrl("6659_09_Dec_26_4b.wav", "https://ivr.example.com"), "https://ivr.example.com/TempRecordFile/6659_09_Dec_26_4b.wav");
    assert.equal(recordingUrl("not a file", "https://ivr.example.com"), null);
  });

  it("links only full recording URLs while no IVR provider is set up", () => {
    assert.equal(recordingUrl("https://x.test/a.wav", ""), "https://x.test/a.wav");
    assert.equal(recordingUrl("/TempRecordFile/a.wav", ""), null);
    assert.equal(recordingUrl("6659_09_Dec_26_4b.wav", ""), null);
  });

  it("gives a report row without an ID a stable one", () => {
    const at = new Date("2026-12-09T13:19:23.000Z");
    assert.equal(syntheticCallId({ startedAt: at, callerPhone: "9800000001" }), "t:2026-12-09T13:19:23.000Z:9800000001");
  });

  it("formats durations", () => {
    assert.equal(formatSeconds(45), "45s");
    assert.equal(formatSeconds(69), "1m 09s");
    assert.equal(formatSeconds(3720), "1h 02m");
    assert.equal(formatSeconds(null), "");
  });
});
