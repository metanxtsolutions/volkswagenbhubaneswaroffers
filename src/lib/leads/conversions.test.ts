import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { LeadEvent, LeadJourney } from "@/db/schema";
import {
  DEFAULT_OUTCOME_CONVERSIONS,
  googleClick,
  googleConversionRows,
  googleConversionsCsv,
  googleConversionTime,
  isMetaLead,
  metaClick,
  outcomesReached,
  outcomesToReport,
  outcomeTimes,
  parseOutcomeConversions,
  shouldReport,
  type GoogleConversionLead,
  type OutcomeConversions,
} from "./conversions";

const ev = (at: string, action: string, extra: Partial<LeadEvent> = {}): LeadEvent => ({ at, by: "Asha", action, ...extra });
const GCLID = "Cj0KCQiA_test-gclid_1234567890";

describe("outcomesReached", () => {
  it("counts every outcome up to the status", () => {
    assert.deepEqual(outcomesReached("new"), []);
    assert.deepEqual(outcomesReached("follow_up"), []);
    assert.deepEqual(outcomesReached("test_drive_scheduled"), ["test_drive_scheduled"]);
    assert.deepEqual(outcomesReached("test_drive_done"), ["test_drive_scheduled"]);
    assert.deepEqual(outcomesReached("not_reachable"), []);
    assert.deepEqual(outcomesReached("booked"), ["test_drive_scheduled", "booked"]);
    assert.deepEqual(outcomesReached("converted"), ["test_drive_scheduled", "booked", "converted"]);
    assert.deepEqual(outcomesReached("lost"), []);
  });
});

describe("outcomeTimes", () => {
  it("reads old text entries and new structured ones, keeping the first time each outcome was reached", () => {
    const times = outcomeTimes([
      ev("2026-11-01T10:00:00.000Z", "Lead created"),
      ev("2026-11-02T10:00:00.000Z", "Status: new → contacted"),
      ev("2026-11-03T10:00:00.000Z", "Status: contacted → test_drive_scheduled"),
      ev("2026-11-04T10:00:00.000Z", "Note: Status: new → booked"),
      ev("2026-11-06T10:00:00.000Z", "Status: test_drive_scheduled → booked", { status: "booked" }),
      ev("2026-11-07T10:00:00.000Z", "Status: booked → lost", { status: "lost" }),
      ev("2026-11-08T10:00:00.000Z", "Status: lost → booked", { status: "booked" }),
    ]);
    assert.deepEqual(times, { test_drive_scheduled: new Date("2026-11-03T10:00:00.000Z"), booked: new Date("2026-11-06T10:00:00.000Z") });
  });

  it("gives skipped steps the time of the step that implied them", () => {
    const times = outcomeTimes([ev("2026-11-05T08:30:00.000Z", "Status: new → converted", { status: "converted" })]);
    const at = new Date("2026-11-05T08:30:00.000Z");
    assert.deepEqual(times, { test_drive_scheduled: at, booked: at, converted: at });
  });
});

describe("outcomesToReport and shouldReport", () => {
  const sent = ev("2026-11-03T10:00:01.000Z", "Meta Conversions API: Qualified (QualifiedLead) sent", {
    conversion: { platform: "meta_ads", outcomes: ["test_drive_scheduled"], result: "sent" },
  });
  const failed = ev("2026-11-03T10:00:01.000Z", "Meta Conversions API: … not sent", {
    conversion: { platform: "meta_ads", outcomes: ["test_drive_scheduled"], result: "failed" },
  });
  const downloaded = ev("2026-11-04T10:00:00.000Z", "Google Ads conversions file downloaded", {
    conversion: { platform: "google_ads", outcomes: ["test_drive_scheduled", "booked"], result: "downloaded" },
  });

  it("leaves out outcomes the platform already has", () => {
    assert.deepEqual(outcomesToReport([], "booked", "meta_ads"), ["test_drive_scheduled", "booked"]);
    assert.deepEqual(outcomesToReport([sent], "booked", "meta_ads"), ["booked"]);
    assert.deepEqual(outcomesToReport([sent, downloaded], "converted", "meta_ads"), ["booked", "converted"]);
    assert.deepEqual(outcomesToReport([downloaded], "booked", "google_ads"), []);
    assert.deepEqual(outcomesToReport([failed], "test_drive_scheduled", "meta_ads"), ["test_drive_scheduled"]);
  });

  it("reports on a status change, or on any save after a failed try", () => {
    assert.equal(shouldReport([], "booked", true, "meta_ads"), true);
    assert.equal(shouldReport([], "booked", false, "meta_ads"), false);
    assert.equal(shouldReport([], "lost", true, "meta_ads"), false);
    assert.equal(shouldReport([sent], "test_drive_scheduled", true, "meta_ads"), false);
    assert.equal(shouldReport([failed], "test_drive_scheduled", false, "meta_ads"), true);
  });
});

describe("click IDs", () => {
  const base = { gclid: null, fbclid: null, lastTouch: null, firstTouch: null, journey: null, createdAt: new Date("2026-11-01T00:00:00Z") };

  it("prefers gclid, then wbraid, then gbraid, on the newest touch", () => {
    assert.deepEqual(googleClick({ ...base, lastTouch: { gbraid: "0AAAAAgbraid01", wbraid: "CjwKwbraid01", at: "2026-10-30T00:00:00Z" } }), {
      kind: "wbraid",
      id: "CjwKwbraid01",
      at: new Date("2026-10-30T00:00:00Z"),
    });
    assert.equal(googleClick({ ...base, gclid: GCLID, lastTouch: { wbraid: "CjwKwbraid01" } })?.id, GCLID);
  });

  it("falls back to the newest Google click in the journey", () => {
    const journey: LeadJourney = {
      visits: 3,
      touches: [
        { utm_source: "google", gclid: "Cj0KCQold-click-000", at: "2026-10-01T00:00:00Z" },
        { utm_source: "google", gclid: "Cj0KCQnew-click-111", at: "2026-10-20T00:00:00Z" },
        { utm_source: "google", utm_medium: "organic", at: "2026-10-25T00:00:00Z" },
      ],
    };
    const click = googleClick({ ...base, lastTouch: { utm_source: "google", utm_medium: "organic" }, journey });
    assert.deepEqual(click, { kind: "gclid", id: "Cj0KCQnew-click-111", at: new Date("2026-10-20T00:00:00Z") });
    assert.equal(googleClick(base), null);
    assert.equal(googleClick({ ...base, gclid: 'bad,"id"value' }), null);
  });

  it("finds Meta clicks and Meta leads", () => {
    assert.equal(metaClick({ ...base, journey: { visits: 1, touches: [{ fbclid: "IwAR0abcdef", at: "2026-10-20T00:00:00Z" }] } })?.fbclid, "IwAR0abcdef");
    assert.equal(isMetaLead({ ...base, adPlatform: "meta_ads" }), true);
    assert.equal(isMetaLead({ ...base, adPlatform: null, fbclid: "IwAR0abcdef" }), true);
    assert.equal(isMetaLead({ ...base, adPlatform: "google_ads", gclid: GCLID }), false);
    // Instant-form leads from Meta lead ads never visited the website, so they aren't sent as website events.
    assert.equal(isMetaLead({ ...base, adPlatform: "meta_ads", metaLeadId: "1234567890" }), false);
  });
});

describe("Google Ads conversion file", () => {
  const lead = (over: Partial<GoogleConversionLead>): GoogleConversionLead => ({
    id: "lead-1",
    leadCode: "VWB-S-2611-0001",
    gclid: GCLID,
    fbclid: null,
    lastTouch: { gclid: GCLID, at: "2026-11-01T09:00:00.000Z" },
    firstTouch: null,
    journey: null,
    createdAt: new Date("2026-11-01T09:05:00.000Z"),
    history: [ev("2026-11-01T09:05:00.000Z", "Lead created")],
    ...over,
  });
  const period = { from: new Date("2026-11-05T00:00:00.000Z"), to: new Date("2026-11-12T00:00:00.000Z"), onlyNew: true };
  const names: OutcomeConversions = { ...DEFAULT_OUTCOME_CONVERSIONS, booked: { ...DEFAULT_OUTCOME_CONVERSIONS.booked, value: 5000 } };

  it("lists each outcome reached in the period, with the time it was reached", () => {
    const { rows } = googleConversionRows(
      [
        lead({
          history: [
            ev("2026-11-03T10:00:00.000Z", "Status: new → test_drive_scheduled"), // before the period
            ev("2026-11-06T08:30:00.000Z", "Status: test_drive_scheduled → booked", { status: "booked" }),
          ],
        }),
        lead({ id: "lead-2", leadCode: "VWB-S-2611-0002", history: [ev("2026-11-06T09:00:00.000Z", "Status: new → contacted", { status: "contacted" })] }),
      ],
      names,
      period,
    );
    assert.deepEqual(
      rows.map((r) => [r.leadCode, r.name, r.click.id, r.time.toISOString(), r.value]),
      [["VWB-S-2611-0001", "Lead booked", GCLID, "2026-11-06T08:30:00.000Z", 5000]],
    );
  });

  it("skips outcomes already downloaded unless asked for all, and outcomes without a name", () => {
    const history = [
      ev("2026-11-06T08:30:00.000Z", "Status: new → booked", { status: "booked" }),
      ev("2026-11-07T08:30:00.000Z", "Google Ads conversions file downloaded", { conversion: { platform: "google_ads", outcomes: ["test_drive_scheduled"], result: "downloaded" } }),
    ];
    assert.deepEqual(googleConversionRows([lead({ history })], names, period).rows.map((r) => r.outcome), ["booked"]);
    assert.deepEqual(googleConversionRows([lead({ history })], names, { ...period, onlyNew: false }).rows.map((r) => r.outcome), ["test_drive_scheduled", "booked"]);
    const unnamed = { ...names, test_drive_scheduled: { ...names.test_drive_scheduled, googleName: "" } };
    assert.deepEqual(googleConversionRows([lead({ history })], unnamed, { ...period, onlyNew: false }).rows.map((r) => r.outcome), ["booked"]);
  });

  it("counts iPhone clicks with only a GBRAID/WBRAID, and clicks too old for Google", () => {
    const history = [ev("2026-11-06T08:30:00.000Z", "Status: new → test_drive_scheduled", { status: "test_drive_scheduled" })];
    const braid = lead({ gclid: null, lastTouch: { wbraid: "CjwKwbraid01" }, history });
    const old = lead({ id: "lead-3", lastTouch: { gclid: GCLID, at: "2026-07-01T00:00:00.000Z" }, history });
    const out = googleConversionRows([braid, old], names, period);
    assert.deepEqual([out.rows.length, out.braidOnly, out.expired], [0, 1, 1]);
    assert.equal(googleConversionRows([lead({ gclid: null, lastTouch: null })], names, period).rows.length, 0);
  });

  it("writes Google's import format in India time", () => {
    assert.equal(googleConversionTime(new Date("2026-11-06T08:30:05.000Z")), "2026-11-06 14:00:05+0530");
    assert.equal(googleConversionTime(new Date("2026-11-06T20:00:00.000Z")), "2026-11-07 01:30:00+0530");
    const click = { kind: "gclid" as const, id: GCLID, at: null };
    const csv = googleConversionsCsv([
      { leadId: "a", leadCode: "VWB-S-2611-0001", outcome: "test_drive_scheduled", click, name: "Qualified lead", time: new Date("2026-11-06T08:30:05.000Z"), value: null },
      { leadId: "a", leadCode: "VWB-S-2611-0001", outcome: "booked", click, name: 'Booked, "car"', time: new Date("2026-11-07T04:00:00.000Z"), value: 5000 },
    ]);
    assert.equal(
      csv,
      [
        "Parameters:TimeZone=Asia/Kolkata",
        "Google Click ID,Conversion Name,Conversion Time,Conversion Value,Conversion Currency",
        `${GCLID},Qualified lead,2026-11-06 14:00:05+0530,,`,
        `${GCLID},"Booked, ""car""",2026-11-07 09:30:00+0530,5000,INR`,
        "",
      ].join("\r\n"),
    );
    assert.equal(googleConversionsCsv([]).split("\r\n").length, 3);
  });
});

describe("parseOutcomeConversions", () => {
  const form = (over: Record<string, string> = {}) => {
    const fields: Record<string, string> = {
      "outcome.test_drive_scheduled.google": "Qualified lead",
      "outcome.test_drive_scheduled.meta": "QualifiedLead",
      "outcome.booked.google": "  Lead   booked ",
      "outcome.booked.meta": "LeadBooked",
      "outcome.booked.value": "₹5,000",
      "outcome.converted.google": "",
      "outcome.converted.meta": "",
      ...over,
    };
    return (k: string) => (fields[k] ?? "").trim();
  };

  it("reads names and values, and allows leaving an outcome out", () => {
    assert.deepEqual(parseOutcomeConversions(form()), {
      value: {
        test_drive_scheduled: { googleName: "Qualified lead", metaEvent: "QualifiedLead", value: null },
        booked: { googleName: "Lead booked", metaEvent: "LeadBooked", value: 5000 },
        converted: { googleName: "", metaEvent: "", value: null },
      },
    });
  });

  it("rejects names Meta or Google would misread", () => {
    const err = (over: Record<string, string>) => {
      const r = parseOutcomeConversions(form(over));
      return "error" in r ? r.error : null;
    };
    assert.match(err({ "outcome.booked.meta": "Lead booked" }) ?? "", /letters, digits and underscores/);
    assert.match(err({ "outcome.booked.meta": "Lead" }) ?? "", /already sent for every enquiry/);
    assert.match(err({ "outcome.converted.meta": "Purchase" }) ?? "", /needs a value/);
    assert.equal(err({ "outcome.converted.meta": "Purchase", "outcome.converted.value": "750000" }), null);
    assert.match(err({ "outcome.converted.google": "qualified LEAD" }) ?? "", /its own Google Ads conversion name/);
    assert.match(err({ "outcome.booked.google": "=HYPERLINK()" }) ?? "", /not start with/);
    assert.match(err({ "outcome.booked.value": "-5" }) ?? "", /amount in rupees/);
  });
});
